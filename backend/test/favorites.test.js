const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../models/User");
const Internship = require("../models/Internship");
const {
  addFavorite,
  removeFavorite,
  getFavorites,
  getFavoriteIds,
} = require("../controllers/favoriteController");

test.afterEach(() => test.mock.restoreAll());

const student = { id: objectId(), role: "student" };
const future = new Date(Date.now() + 86400000);

test("favoris : identifiant d'offre invalide → 404", async () => {
  const { res } = await run(addFavorite, {
    user: student,
    params: { internshipId: "x" },
  });
  assert.equal(res.statusCode, 404);
});

test("favoris : une offre clôturée ne peut pas être ajoutée", async () => {
  test.mock.method(Internship, "findById", () =>
    query({ _id: objectId(), status: "closed", deadline: future })
  );

  const { res } = await run(addFavorite, {
    user: student,
    params: { internshipId: objectId() },
  });

  assert.equal(res.statusCode, 404);
});

test("favoris : ajout sans doublon ($addToSet) pour l'étudiant connecté", async () => {
  const internshipId = objectId();
  test.mock.method(Internship, "findById", () =>
    query({ _id: internshipId, status: "active", deadline: future })
  );
  let call;
  test.mock.method(User, "updateOne", async (filter, update) => {
    call = { filter, update };
    return { matchedCount: 1 };
  });

  const { res } = await run(addFavorite, {
    user: student,
    params: { internshipId },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.favorite, true);
  assert.equal(call.filter._id, student.id);
  assert.equal(call.filter.role, "student");
  assert.equal(call.update.$addToSet["studentProfile.favorites"], internshipId);
});

test("favoris : limite atteinte → 400", async () => {
  test.mock.method(Internship, "findById", () =>
    query({ _id: objectId(), status: "active", deadline: future })
  );
  test.mock.method(User, "updateOne", async () => ({ matchedCount: 0 }));

  const { res } = await run(addFavorite, {
    user: student,
    params: { internshipId: objectId() },
  });

  assert.equal(res.statusCode, 400);
});

test("favoris : retrait avec $pull", async () => {
  const internshipId = objectId();
  let update;
  test.mock.method(User, "updateOne", async (filter, value) => {
    update = value;
    return { matchedCount: 1 };
  });

  const { res } = await run(removeFavorite, {
    user: student,
    params: { internshipId },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.favorite, false);
  assert.equal(update.$pull["studentProfile.favorites"], internshipId);
});

test("favoris : liste du plus récent au plus ancien, offres indisponibles signalées", async () => {
  const first = objectId();
  const second = objectId();
  test.mock.method(User, "findById", () =>
    query({ studentProfile: { favorites: [first, second] } })
  );
  test.mock.method(Internship, "find", () =>
    query([
      { _id: first, title: "Ancienne", status: "closed", deadline: future, description: "x" },
      { _id: second, title: "Récente", status: "active", deadline: future, description: "y" },
    ])
  );

  const { res } = await run(getFavorites, { user: student });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    res.body.favorites.map((item) => item.title),
    ["Récente", "Ancienne"]
  );
  assert.equal(res.body.favorites[0].available, true);
  assert.equal(res.body.favorites[1].available, false);
  assert.equal(res.body.favorites[1].description, undefined);
});

test("favoris : identifiants seuls", async () => {
  const id = objectId();
  test.mock.method(User, "findById", () =>
    query({ studentProfile: { favorites: [id] } })
  );

  const { res } = await run(getFavoriteIds, { user: student });

  assert.deepEqual(res.body.ids, [id]);
});
