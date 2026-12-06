const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../models/User");
const Internship = require("../models/Internship");
const { getPublicCompany } = require("../controllers/companyController");

test.afterEach(() => test.mock.restoreAll());

test("page entreprise : identifiant invalide → 404", async () => {
  const { res } = await run(getPublicCompany, { params: { id: "abc" } });
  assert.equal(res.statusCode, 404);
});

test("page entreprise : compte introuvable ou non entreprise → 404", async () => {
  let filter;
  test.mock.method(User, "findOne", (value) => {
    filter = value;
    return query(null);
  });

  const { res } = await run(getPublicCompany, { params: { id: objectId() } });

  assert.equal(res.statusCode, 404);
  assert.equal(filter.role, "company");
  assert.equal(filter.isActive, true);
});

test("page entreprise : informations publiques et offres actives seulement", async () => {
  const id = objectId();
  let selected;
  let offerFilter;
  test.mock.method(User, "findOne", () => {
    const chain = query({
      _id: id,
      companyProfile: { companyName: "Acme", sector: "Web", logoPath: "" },
    });
    const originalSelect = chain.select;
    chain.select = (fields) => {
      selected = fields;
      return originalSelect(fields);
    };
    return chain;
  });
  test.mock.method(Internship, "find", (value) => {
    offerFilter = value;
    return query([{ _id: objectId(), title: "Stage React" }]);
  });

  const { res } = await run(getPublicCompany, { params: { id } });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.company.companyProfile.companyName, "Acme");
  assert.equal(res.body.company.logoUrl, "");
  assert.equal(res.body.internships.length, 1);
  assert.equal(offerFilter.status, "active");
  assert.ok(offerFilter.deadline.$gte instanceof Date);
  assert.doesNotMatch(selected, /fullName|phone|address|email/);
});
