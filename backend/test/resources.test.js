const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Resource = require("../models/Resource");
const { getResourcesForSkills, loadFileResources } = require("../services/resourceService");
const { getResources } = require("../controllers/resourceController");
const { buildOperations } = require("../scripts/seedResources");
const { getDictionary, resolveSkill } = require("../utils/skills");

test.afterEach(() => test.mock.restoreAll());

test("US35 : le fichier couvre chaque compétence du dictionnaire, sans erreur", () => {
  const resources = loadFileResources();
  const { errors, uncovered, operations } = buildOperations(resources);
  assert.deepEqual(errors, []);
  assert.deepEqual(uncovered, []);
  assert.equal(operations.length, resources.length);
  assert.equal(operations[0].updateOne.upsert, true);
  assert.ok(getDictionary().skills.size <= resources.length);
  for (const item of resources) {
    assert.ok(item.title && item.source && item.url && item.level, item.url);
  }
});

test("US35 : le seed signale une compétence inconnue ou un lien invalide", () => {
  const { errors } = buildOperations([
    { skill: "inconnue", title: "x", source: "y", url: "http://x", level: "débutant" },
  ]);
  assert.equal(errors.length, 2);
});

test("US35 : la base a la priorité, puis le fichier, puis un lien de recherche", async () => {
  test.mock.method(Resource, "find", () =>
    query([{ skill: "docker", title: "Cours en base", source: "Base", url: "https://db.example/docker", level: "avancé" }])
  );

  const items = await getResourcesForSkills(["Docker", "nodejs", "Node.js", "Blockchain"]);

  assert.deepEqual(items.map((i) => i.key), ["docker", "node.js", "blockchain"]);
  assert.equal(items[0].resources[0].origin, "database");
  assert.equal(items[1].skill, resolveSkill("node.js").label);
  assert.equal(items[1].resources[0].origin, "catalog");
  assert.equal(items[2].resources[0].origin, "search");
  assert.match(items[2].resources[0].url, /^https:\/\/www\.youtube\.com\/results\?search_query=/);
  for (const item of items) assert.ok(item.resources.length >= 1 && item.resources.length <= 3);
});

test("US35 : base indisponible → ressources du fichier", async () => {
  test.mock.method(Resource, "find", () => {
    throw new Error("hors ligne");
  });
  test.mock.method(console, "error", () => {});
  const [item] = await getResourcesForSkills(["React"]);
  assert.equal(item.resources[0].origin, "catalog");
  // Triées du niveau débutant vers avancé.
  assert.equal(item.resources[0].level, "débutant");
});

test("US35 : route GET /api/resources?skills=", async () => {
  test.mock.method(Resource, "find", () => query([]));
  const { res } = await run(getResources, {
    user: { id: objectId(), role: "student" },
    query: { skills: "React, Docker,," },
  });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.items.length, 2);

  const empty = await run(getResources, { user: { id: objectId(), role: "student" }, query: {} });
  assert.deepEqual(empty.res.body.items, []);
});
