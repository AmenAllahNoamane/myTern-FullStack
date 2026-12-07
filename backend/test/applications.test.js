const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Application = require("../models/Application");
const Internship = require("../models/Internship");
const User = require("../models/User");
const Notification = require("../models/Notification");
const {
  createApplication,
  getMyApplications,
  getCompanyApplications,
  getApplicationCv,
  updateApplicationStatus,
} = require("../controllers/applicationController");

test.afterEach(() => test.mock.restoreAll());

const studentId = objectId();
const companyId = objectId();
const future = new Date(Date.now() + 86400000);
const student = { id: studentId, role: "student" };
const offer = (overrides = {}) => ({
  _id: objectId(),
  company: companyId,
  title: "Stage React",
  status: "active",
  deadline: future,
  coverLetter: "optional",
  ...overrides,
});
const profileCv = {
  storagePath: "profile-cvs/x/cv.pdf",
  originalName: "cv.pdf",
  mimeType: "application/pdf",
  size: 1200,
};

// --- US13 : postuler -----------------------------------------------------------

test("US13 : offre clôturée → non postulable", async () => {
  test.mock.method(Internship, "findById", async () => offer({ status: "closed" }));
  const { res } = await run(createApplication, { user: student, body: { internshipId: objectId() } });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /n'accepte plus/);
});

test("US13 : offre expirée → non postulable", async () => {
  test.mock.method(Internship, "findById", async () => offer({ deadline: new Date(Date.now() - 1000) }));
  const { res } = await run(createApplication, { user: student, body: { internshipId: objectId() } });
  assert.equal(res.statusCode, 400);
});

test("US13 : double candidature refusée avant tout envoi de fichier", async () => {
  test.mock.method(Internship, "findById", async () => offer());
  test.mock.method(Application, "exists", async () => ({ _id: objectId() }));
  const create = test.mock.method(Application, "create", async () => ({}));

  const { res } = await run(createApplication, { user: student, body: { internshipId: objectId() } });

  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /déjà postulé/);
  assert.equal(create.mock.callCount(), 0);
});

test("US13 : double clic simultané → index unique, 409", async () => {
  test.mock.method(Internship, "findById", async () => offer());
  test.mock.method(Application, "exists", async () => null);
  test.mock.method(User, "findById", async () => ({ _id: studentId, role: "student", studentProfile: { currentCv: profileCv } }));
  test.mock.method(Application, "create", async () => {
    const error = new Error("E11000");
    error.code = 11000;
    throw error;
  });
  const { res } = await run(createApplication, { user: student, body: { internshipId: objectId() } });
  assert.equal(res.statusCode, 409);
});

test("US13 : sans CV de profil ni autre CV → message clair", async () => {
  test.mock.method(Internship, "findById", async () => offer());
  test.mock.method(Application, "exists", async () => null);
  test.mock.method(User, "findById", async () => ({ _id: studentId, role: "student", studentProfile: {} }));
  const { res } = await run(createApplication, { user: student, body: { internshipId: objectId() } });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /déposer un CV/);
});

test("US13 / US18 : candidature avec le CV de profil, confirmation et entreprise notifiée", async () => {
  const internship = offer();
  test.mock.method(Internship, "findById", async () => internship);
  test.mock.method(Application, "exists", async () => null);
  test.mock.method(User, "findById", async () => ({
    _id: studentId,
    role: "student",
    fullName: "Amina",
    studentProfile: { currentCv: profileCv },
  }));
  let created;
  test.mock.method(Application, "create", async (data) => {
    created = { _id: objectId(), ...data };
    return created;
  });
  const notifications = [];
  test.mock.method(Notification, "create", async (data) => notifications.push(data));

  const { res } = await run(createApplication, { user: student, body: { internshipId: internship._id } });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.message, "Candidature envoyée avec succès.");
  assert.equal(created.cvSnapshot.source, "profile");
  assert.equal(created.status, "pending");
  assert.equal(created.company, companyId);
  assert.equal(notifications[0].recipient, companyId);
  assert.equal(notifications[0].link, `/entreprise/candidatures/${created._id}`);
});

test("US13 : un autre fichier que PDF est refusé", async () => {
  test.mock.method(Internship, "findById", async () => offer());
  test.mock.method(Application, "exists", async () => null);
  test.mock.method(User, "findById", async () => ({ _id: studentId, role: "student", studentProfile: {} }));
  const { res } = await run(createApplication, {
    user: student,
    body: { internshipId: objectId() },
    files: { cv: [{ buffer: Buffer.from("pas un pdf"), originalname: "cv.pdf", size: 10 }] },
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /PDF valide/);
});

// --- US15 : suivi des candidatures ---------------------------------------------------

test("US15 : l'étudiant ne voit que ses candidatures", async () => {
  let filter;
  test.mock.method(Application, "find", (f) => {
    filter = f;
    return query([]);
  });
  const { res } = await run(getMyApplications, { user: student });
  assert.equal(res.statusCode, 200);
  assert.equal(filter.student, studentId);
});

// --- US24 / US25 : accès limité à l'entreprise propriétaire ------------------------------

test("US24 : la liste est filtrée sur l'entreprise connectée et sur l'offre demandée", async () => {
  let filter;
  test.mock.method(Application, "find", (f) => {
    filter = f;
    return query([]);
  });
  const internshipId = objectId();
  await run(getCompanyApplications, { user: { id: companyId, role: "company" }, query: { internshipId } });
  assert.deepEqual(filter, { company: companyId, internship: internshipId });
});

test("US25 : CV d'une candidature d'une autre entreprise → 403", async () => {
  test.mock.method(Application, "findById", async () => ({
    _id: objectId(),
    company: objectId(),
    student: objectId(),
    cvSnapshot: profileCv,
  }));
  const { res } = await run(getApplicationCv, {
    user: { id: companyId, role: "company" },
    params: { id: objectId() },
  });
  assert.equal(res.statusCode, 403);
});

// --- US26 / US27 : statuts ---------------------------------------------------------

const applicationDoc = (status) =>
  doc({
    _id: objectId(),
    company: { toString: () => companyId },
    student: studentId,
    internship: objectId(),
    status,
    statusHistory: [],
  });

for (const [from, to, expected] of [
  ["pending", "preselected", 200],
  ["preselected", "accepted", 200],
  ["preselected", "rejected", 200],
  ["pending", "accepted", 400],
  ["cancelled", "preselected", 400],
]) {
  test(`US26 / US27 : ${from} → ${to} → ${expected}`, async () => {
    const application = applicationDoc(from);
    test.mock.method(Application, "findById", async () => application);
    test.mock.method(Internship, "findById", () => query({ title: "Stage React" }));
    test.mock.method(Notification, "create", async () => ({}));
    const { res } = await run(updateApplicationStatus, {
      user: { id: companyId, role: "company" },
      params: { id: application._id },
      body: { status: to },
    });
    assert.equal(res.statusCode, expected, res.body?.message);
    if (expected === 200) {
      assert.equal(application.status, to);
      assert.equal(application.statusHistory.at(-1).status, to);
    } else {
      assert.equal(application.status, from);
    }
  });
}
