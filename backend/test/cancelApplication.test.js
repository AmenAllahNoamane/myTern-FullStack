const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Application = require("../models/Application");
const { cancelApplication } = require("../controllers/applicationController");

test.afterEach(() => test.mock.restoreAll());

const studentId = objectId();
const req = (id = objectId()) => ({
  user: { id: studentId, role: "student" },
  params: { id },
});

test("annulation : candidature introuvable → 404", async () => {
  test.mock.method(Application, "findById", async () => null);
  const { res } = await run(cancelApplication, req());
  assert.equal(res.statusCode, 404);
});

test("annulation : un autre étudiant ne peut pas annuler → 403", async () => {
  test.mock.method(Application, "findById", async () =>
    doc({ student: objectId(), status: "pending" })
  );
  const { res } = await run(cancelApplication, req());
  assert.equal(res.statusCode, 403);
});

test("annulation : impossible si le statut n'est pas « en attente »", async () => {
  for (const status of ["preselected", "accepted", "rejected", "cancelled"]) {
    test.mock.method(Application, "findById", async () =>
      doc({ student: studentId, status })
    );
    const { res } = await run(cancelApplication, req());
    assert.equal(res.statusCode, 400, status);
    test.mock.restoreAll();
  }
});

test("annulation : statut modifié entre-temps → 409", async () => {
  test.mock.method(Application, "findById", async () =>
    doc({ _id: objectId(), student: studentId, status: "pending" })
  );
  test.mock.method(Application, "findOneAndUpdate", async () => null);

  const { res } = await run(cancelApplication, req());

  assert.equal(res.statusCode, 409);
});

test("annulation : mise à jour conditionnelle et historique", async () => {
  const id = objectId();
  test.mock.method(Application, "findById", async () =>
    doc({ _id: id, student: studentId, status: "pending" })
  );
  let call;
  test.mock.method(Application, "findOneAndUpdate", async (filter, update) => {
    call = { filter, update };
    return { _id: id, status: "cancelled" };
  });

  const { res } = await run(cancelApplication, req(id));

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.application.status, "cancelled");
  assert.equal(call.filter.status, "pending");
  assert.equal(call.filter.student, studentId);
  assert.equal(call.update.$set.status, "cancelled");
  assert.equal(call.update.$push.statusHistory.changedBy, studentId);
});
