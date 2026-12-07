const { run, query, doc, objectId, flush } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Notification = require("../models/Notification");
const Application = require("../models/Application");
const Internship = require("../models/Internship");
const User = require("../models/User");
const {
  notifyNewApplication,
  notifyStatusChange,
  notifyNewOffer,
} = require("../services/notificationService");
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
} = require("../controllers/notificationController");
const { updateApplicationStatus } = require("../controllers/applicationController");
const { createInternship } = require("../controllers/internshipController");

test.afterEach(() => test.mock.restoreAll());

test("nouvelle candidature : l'entreprise est notifiée avec un lien direct", async () => {
  const created = [];
  test.mock.method(Notification, "create", async (data) => created.push(data));
  const application = { _id: objectId(), company: objectId() };
  const internship = { _id: objectId(), title: "Stage Data" };

  await notifyNewApplication({ application, internship, studentName: "Amel" });

  assert.equal(created.length, 1);
  assert.equal(created[0].recipient, application.company);
  assert.equal(created[0].type, "new_application");
  assert.equal(created[0].link, `/entreprise/candidatures/${application._id}`);
  assert.match(created[0].message, /Amel.*Stage Data/);
});

test("changement de statut : l'étudiant est notifié", async () => {
  const created = [];
  test.mock.method(Notification, "create", async (data) => created.push(data));
  const application = { _id: objectId(), student: objectId(), internship: objectId() };

  await notifyStatusChange({ application, internshipTitle: "Stage Web", status: "accepted" });

  assert.equal(created[0].recipient, application.student);
  assert.equal(created[0].type, "application_status");
  assert.equal(created[0].link, `/etudiant/candidatures/${application._id}`);
  assert.match(created[0].message, /acceptée/);
});

test("US17 : nouvelle offre notifiée seulement aux étudiants concernés (domaine, ville ou compétences)", async () => {
  const student = (studentProfile) => ({ _id: objectId(), studentProfile });
  const bySkill = student({ skills: ["python"], city: "Sfax" });
  const byCity = student({ skills: ["Figma"], city: "tunis" });
  const byDomain = student({ skills: [], cvDomain: "IA", city: "Sousse" });
  const unrelated = student({ skills: ["Figma"], city: "Sfax", cvDomain: "Design" });
  const empty = student(undefined);
  let studentFilter;
  test.mock.method(User, "find", (filter) => {
    studentFilter = filter;
    return query([bySkill, byCity, byDomain, unrelated, empty]);
  });
  const inserted = [];
  test.mock.method(Notification, "insertMany", async (docs) => inserted.push(...docs));
  const internship = {
    _id: objectId(),
    title: "PFE IA",
    city: "Tunis",
    domain: "IA",
    requiredSkills: ["Python", "TensorFlow"],
  };

  const total = await notifyNewOffer({ internship, companyName: "Acme" });

  assert.equal(total, 3);
  assert.deepEqual(studentFilter, { role: "student", isActive: true });
  assert.deepEqual(
    inserted.map((item) => item.recipient),
    [bySkill._id, byCity._id, byDomain._id]
  );
  assert.equal(inserted[0].link, `/etudiant/offres/${internship._id}`);
  assert.equal(inserted[0].type, "new_offer");
  assert.match(inserted[0].message, /Acme.*PFE IA.*Python.*Compatibilité : \d+ %/);
  assert.match(inserted[1].message, /Tunis/);
  assert.match(inserted[2].message, /domaine \(IA\)/);
});

test("une erreur de notification ne remonte jamais", async () => {
  test.mock.method(Notification, "create", async () => {
    throw new Error("base indisponible");
  });
  test.mock.method(console, "error", () => {});

  const result = await notifyStatusChange({
    application: { _id: objectId(), student: objectId() },
    status: "rejected",
  });

  assert.equal(result, null);
});

test("changement de statut par l'entreprise : notification créée", async () => {
  const companyId = objectId();
  const application = doc({
    _id: objectId(),
    company: companyId,
    student: objectId(),
    internship: objectId(),
    status: "pending",
    statusHistory: [],
  });
  test.mock.method(Application, "findById", async () => application);
  test.mock.method(Internship, "findById", () => query({ title: "Stage Mobile" }));
  const created = [];
  test.mock.method(Notification, "create", async (data) => created.push(data));

  const { res } = await run(updateApplicationStatus, {
    user: { id: companyId, role: "company" },
    params: { id: application._id },
    body: { status: "preselected" },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(created.length, 1);
  assert.equal(created[0].recipient, application.student);
  assert.match(created[0].message, /Stage Mobile.*présélectionnée/);
});

test("publication d'une offre : notification des étudiants en arrière-plan", async () => {
  const companyId = objectId();
  const internshipId = objectId();
  test.mock.method(Internship, "create", async (data) => ({ ...data, _id: internshipId }));
  test.mock.method(User, "findById", () =>
    query({ companyProfile: { companyName: "Acme" } })
  );
  test.mock.method(User, "find", () =>
    query([{ _id: objectId(), studentProfile: { city: "Tunis" } }])
  );
  const inserted = [];
  test.mock.method(Notification, "insertMany", async (docs) => inserted.push(...docs));

  const { res } = await run(createInternship, {
    user: { id: companyId, role: "company" },
    body: {
      title: "Stage React",
      description: "<p>Une mission passionnante.</p>",
      type: "PFE",
      domain: "Web",
      city: "Tunis",
      durationValue: 4,
      durationUnit: "month",
      deadline: new Date(Date.now() + 86400000 * 10).toISOString(),
    },
  });
  await flush();
  await flush();

  assert.equal(res.statusCode, 201);
  assert.equal(inserted.length, 1);
  assert.match(inserted[0].message, /Acme.*Stage React/);
});

test("liste paginée avec compteur de non-lues, limitée au destinataire", async () => {
  const userId = objectId();
  const filters = [];
  test.mock.method(Notification, "find", (filter) => {
    filters.push(filter);
    return query([{ _id: objectId(), title: "x" }]);
  });
  test.mock.method(Notification, "countDocuments", async (filter) => {
    filters.push(filter);
    return filter.readAt === null ? 4 : 30;
  });

  const { res } = await run(getNotifications, {
    user: { id: userId, role: "student" },
    query: { page: "2", limit: "10" },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.unreadCount, 4);
  assert.equal(res.body.pagination.totalPages, 3);
  assert.equal(res.body.pagination.currentPage, 2);
  assert.ok(filters.every((filter) => filter.recipient === userId));
});

test("marquer comme lu : seulement ses propres notifications", async () => {
  let filter;
  test.mock.method(Notification, "findOne", async (value) => {
    filter = value;
    return null;
  });

  const userId = objectId();
  const { res } = await run(markAsRead, {
    user: { id: userId, role: "company" },
    params: { id: objectId() },
  });

  assert.equal(res.statusCode, 404);
  assert.equal(filter.recipient, userId);
});

test("marquer comme lu : date de lecture enregistrée une seule fois", async () => {
  const notification = doc({ _id: objectId(), readAt: null });
  test.mock.method(Notification, "findOne", async () => notification);
  test.mock.method(Notification, "countDocuments", async () => 0);

  const req = { user: { id: objectId(), role: "student" }, params: { id: notification._id } };
  const { res } = await run(markAsRead, req);
  const firstRead = notification.readAt;
  await run(markAsRead, req);

  assert.equal(res.statusCode, 200);
  assert.ok(firstRead instanceof Date);
  assert.equal(notification.saved, 1);
  assert.equal(res.body.unreadCount, 0);
});

test("tout marquer comme lu", async () => {
  let call;
  test.mock.method(Notification, "updateMany", async (filter, update) => {
    call = { filter, update };
    return { modifiedCount: 5 };
  });
  const userId = objectId();

  const { res } = await run(markAllAsRead, { user: { id: userId, role: "student" } });

  assert.equal(res.body.updated, 5);
  assert.equal(res.body.unreadCount, 0);
  assert.deepEqual(call.filter, { recipient: userId, readAt: null });
  assert.ok(call.update.$set.readAt instanceof Date);
});
