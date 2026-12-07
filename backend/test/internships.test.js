const { run, query, doc, objectId, flush } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Internship = require("../models/Internship");
const Application = require("../models/Application");
const User = require("../models/User");
const Notification = require("../models/Notification");
const {
  createInternship,
  getInternships,
  getInternshipById,
  getMyInternships,
  updateInternship,
  deleteInternship,
} = require("../controllers/internshipController");

test.afterEach(() => test.mock.restoreAll());

const companyId = objectId();
const company = { id: companyId, role: "company" };
const student = { id: objectId(), role: "student" };
const future = new Date(Date.now() + 86400000 * 10);
const validOffer = {
  title: "Stage React",
  description: "<p>Une mission passionnante.</p>",
  type: "PFE",
  domain: "Web",
  city: "Tunis",
  durationValue: 4,
  durationUnit: "month",
  deadline: future.toISOString(),
  requiredSkills: ["React", " ", "Node.js"],
  missions: ["Interface"],
};

// --- US07 / US09 : liste et filtres -----------------------------------------------

const captureFind = () => {
  const calls = {};
  test.mock.method(Internship, "find", (filter) => {
    calls.filter = filter;
    const chain = query([]);
    chain.skip = (n) => {
      calls.skip = n;
      return chain;
    };
    chain.limit = (n) => {
      calls.limit = n;
      return chain;
    };
    return chain;
  });
  test.mock.method(Internship, "countDocuments", async () => 20);
  test.mock.method(User, "findById", () => query({ studentProfile: {} }));
  return calls;
};

test("US07 : seules les offres actives et non expirées, paginées", async () => {
  const calls = captureFind();
  const { res } = await run(getInternships, { user: student, query: { page: "2", limit: "9" } });

  assert.equal(res.statusCode, 200);
  assert.equal(calls.filter.status, "active");
  assert.ok(calls.filter.deadline.$gte instanceof Date);
  assert.equal(calls.skip, 9);
  assert.equal(calls.limit, 9);
  assert.deepEqual(res.body.pagination, { currentPage: 2, pageSize: 9, totalItems: 20, totalPages: 3 });
});

test("US09 : filtres combinables (type, ville, domaine, durée, compétences)", async () => {
  const calls = captureFind();
  await run(getInternships, {
    user: student,
    query: {
      type: "PFE",
      city: "Tunis",
      domain: "securite",
      durationUnit: "month",
      minDuration: "2",
      maxDuration: "6",
      skills: "React, Node.js",
    },
  });
  const { filter } = calls;
  assert.ok(filter.type.test("pfe"));
  assert.ok(filter.city.test("TUNIS"));
  assert.ok(filter.domain.test("Cybersécurité"));
  assert.equal(filter.durationUnit, "month");
  assert.deepEqual(filter.durationValue, { $gte: 2, $lte: 6 });
  assert.equal(filter.requiredSkills.$all.length, 2);
});

test("US09 : valeurs de filtre invalides → 400", async () => {
  captureFind();
  assert.equal((await run(getInternships, { user: student, query: { durationUnit: "year" } })).res.statusCode, 400);
  assert.equal((await run(getInternships, { user: student, query: { minDuration: "0" } })).res.statusCode, 400);
});

// --- US08 : détail -------------------------------------------------------------------

test("US08 : un étudiant ne voit pas le détail d'une offre clôturée", async () => {
  test.mock.method(Internship, "findById", () =>
    query({ _id: objectId(), status: "closed", deadline: future, company: { _id: objectId() } })
  );
  const { res } = await run(getInternshipById, { user: student, params: { id: objectId() } });
  assert.equal(res.statusCode, 404);
});

test("US08 : détail avec description, missions, prérequis et date limite", async () => {
  const offer = {
    _id: objectId(),
    ...validOffer,
    deadline: future,
    requirements: ["Git"],
    status: "active",
    company: { _id: objectId() },
  };
  test.mock.method(Internship, "findById", () => query(offer));
  test.mock.method(User, "findById", () => query({ studentProfile: {} }));
  const { res } = await run(getInternshipById, { user: student, params: { id: offer._id } });
  assert.equal(res.statusCode, 200);
  for (const field of ["description", "missions", "requirements", "deadline"]) {
    assert.ok(res.body.internship[field], field);
  }
});

// --- US20 : publier ---------------------------------------------------------------------

test("US20 : formulaire validé → 400 avec un message clair", async () => {
  for (const [body, pattern] of [
    [{ ...validOffer, title: "" }, /obligatoires/],
    [{ ...validOffer, description: "<p> </p>" }, /description/],
    [{ ...validOffer, durationValue: 0 }, /durée/],
    [{ ...validOffer, deadline: "2020-01-01" }, /date limite/],
  ]) {
    const { res } = await run(createInternship, { user: company, body });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, pattern);
  }
});

test("US20 : offre publiée active, visible côté étudiant", async () => {
  let created;
  test.mock.method(Internship, "create", async (data) => {
    created = { _id: objectId(), ...data };
    return created;
  });
  test.mock.method(User, "findById", () => query({ companyProfile: { companyName: "Acme" } }));
  test.mock.method(User, "find", () => query([]));
  test.mock.method(Notification, "insertMany", async () => []);

  const { res } = await run(createInternship, { user: company, body: validOffer });
  await flush();

  assert.equal(res.statusCode, 201);
  assert.equal(created.status, "active");
  assert.equal(created.company, companyId);
  assert.deepEqual(created.requiredSkills, ["React", "Node.js"]);
  assert.ok(created.publishedAt instanceof Date);
});

// --- US21 : mes offres -------------------------------------------------------------

test("US21 : seules mes offres, avec statut et nombre de candidatures", async () => {
  const first = { _id: objectId(), status: "active", toObject() { return { _id: this._id, status: this.status }; } };
  const second = { _id: objectId(), status: "closed", toObject() { return { _id: this._id, status: this.status }; } };
  let filter;
  test.mock.method(Internship, "find", (f) => {
    filter = f;
    return query([first, second]);
  });
  test.mock.method(Application, "aggregate", async () => [{ _id: first._id, count: 3 }]);

  const { res } = await run(getMyInternships, { user: company });

  assert.deepEqual(filter, { company: companyId });
  assert.deepEqual(
    res.body.internships.map((i) => [i.status, i.applicationCount]),
    [["active", 3], ["closed", 0]]
  );
});

// --- US22 / US23 : modifier, clôturer, supprimer ----------------------------------------------

const ownOffer = (overrides = {}) =>
  doc({
    _id: objectId(),
    company: { toString: () => companyId },
    status: "active",
    deadline: future,
    title: "Stage React",
    set(data) {
      Object.assign(this, data);
    },
    ...overrides,
  });

test("US22 : modification enregistrée ; les candidatures ne sont pas touchées", async () => {
  const offer = ownOffer();
  test.mock.method(Internship, "findById", async () => offer);
  const deleteMany = test.mock.method(Application, "deleteMany", async () => ({}));

  const { res } = await run(updateInternship, {
    user: company,
    params: { id: offer._id },
    body: { title: "Stage React avancé", requiredSkills: ["React", "TypeScript"] },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(offer.title, "Stage React avancé");
  assert.equal(offer.saved, 1);
  assert.equal(deleteMany.mock.callCount(), 0);
});

test("US22 : une entreprise ne peut pas modifier l'offre d'une autre", async () => {
  test.mock.method(Internship, "findById", async () => ownOffer({ company: { toString: () => objectId() } }));
  const { res } = await run(updateInternship, { user: company, params: { id: objectId() }, body: { title: "X" } });
  assert.equal(res.statusCode, 403);
});

test("US23 : clôture → statut closed et message", async () => {
  const offer = ownOffer();
  test.mock.method(Internship, "findById", async () => offer);
  const { res } = await run(updateInternship, { user: company, params: { id: offer._id }, body: { status: "closed" } });
  assert.equal(res.statusCode, 200);
  assert.equal(offer.status, "closed");
  assert.match(res.body.message, /clôturée/);
});

test("US23 : suppression refusée si des candidatures existent (historique conservé)", async () => {
  const offer = ownOffer();
  test.mock.method(Internship, "findById", async () => offer);
  test.mock.method(Application, "countDocuments", async () => 2);
  const { res } = await run(deleteInternship, { user: company, params: { id: offer._id } });
  assert.equal(res.statusCode, 409);
  assert.equal(offer.deleted, false);
});

test("US23 : suppression d'une offre sans candidature", async () => {
  const offer = ownOffer();
  test.mock.method(Internship, "findById", async () => offer);
  test.mock.method(Application, "countDocuments", async () => 0);
  const { res } = await run(deleteInternship, { user: company, params: { id: offer._id } });
  assert.equal(res.statusCode, 200);
  assert.equal(offer.deleted, true);
});
