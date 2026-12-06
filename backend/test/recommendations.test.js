const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Recommendation = require("../models/Recommendation");
const Application = require("../models/Application");
const {
  createRecommendation,
  updateRecommendation,
  deleteRecommendation,
  getMyRecommendations,
  getStudentRecommendations,
  getMyInterns,
  normalizeContent,
} = require("../controllers/recommendationController");

test.afterEach(() => test.mock.restoreAll());

const companyId = objectId();
const company = { id: companyId, role: "company" };
const content =
  "Étudiant rigoureux et autonome, il a livré une application complète en avance.";

test("contenu normalisé : caractères de contrôle supprimés", () => {
  assert.equal(normalizeContent("  Bonjour\u0000\r\n\n\n\nmonde  "), "Bonjour\n\nmonde");
});

test("création : candidature invalide → 400", async () => {
  const { res } = await run(createRecommendation, {
    user: company,
    body: { applicationId: "x", content },
  });
  assert.equal(res.statusCode, 400);
});

test("création : texte trop court → 400", async () => {
  const { res } = await run(createRecommendation, {
    user: company,
    body: { applicationId: objectId(), content: "Bien." },
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /30/);
});

test("création : candidat d'une autre entreprise → 403", async () => {
  test.mock.method(Application, "findById", async () =>
    doc({ company: objectId(), status: "accepted" })
  );

  const { res } = await run(createRecommendation, {
    user: company,
    body: { applicationId: objectId(), content },
  });

  assert.equal(res.statusCode, 403);
});

test("création : refusée si la candidature n'est pas acceptée", async () => {
  for (const status of ["pending", "preselected", "rejected", "cancelled"]) {
    test.mock.method(Application, "findById", async () =>
      doc({ company: companyId, status })
    );

    const { res } = await run(createRecommendation, {
      user: company,
      body: { applicationId: objectId(), content },
    });

    assert.equal(res.statusCode, 400, status);
    assert.match(res.body.message, /accepté/);
    test.mock.restoreAll();
  }
});

test("création : enregistrée pour l'étudiant de la candidature", async () => {
  const application = doc({
    _id: objectId(),
    company: companyId,
    student: objectId(),
    internship: objectId(),
    status: "accepted",
  });
  test.mock.method(Application, "findById", async () => application);
  let created;
  test.mock.method(Recommendation, "create", async (data) => {
    created = data;
    return { _id: objectId(), ...data };
  });

  const { res } = await run(createRecommendation, {
    user: company,
    body: { applicationId: application._id, content: `  ${content}  ` },
  });

  assert.equal(res.statusCode, 201);
  assert.equal(created.company, companyId);
  assert.equal(created.student, application.student);
  assert.equal(created.application, application._id);
  assert.equal(created.content, content);
});

test("création : une seule recommandation par candidature → 409", async () => {
  test.mock.method(Application, "findById", async () =>
    doc({ _id: objectId(), company: companyId, student: objectId(), status: "accepted" })
  );
  test.mock.method(Recommendation, "create", async () => {
    const error = new Error("duplicate");
    error.code = 11000;
    throw error;
  });

  const { res } = await run(createRecommendation, {
    user: company,
    body: { applicationId: objectId(), content },
  });

  assert.equal(res.statusCode, 409);
});

test("modification et suppression réservées à l'entreprise auteure", async () => {
  test.mock.method(Recommendation, "findById", async () =>
    doc({ _id: objectId(), company: objectId(), content })
  );

  const update = await run(updateRecommendation, {
    user: company,
    params: { id: objectId() },
    body: { content },
  });
  const remove = await run(deleteRecommendation, {
    user: company,
    params: { id: objectId() },
  });

  assert.equal(update.res.statusCode, 403);
  assert.equal(remove.res.statusCode, 403);
});

test("modification par l'auteure", async () => {
  const recommendation = doc({ _id: objectId(), company: companyId, content });
  test.mock.method(Recommendation, "findById", async () => recommendation);
  const next = `${content} Je le recommande vivement.`;

  const { res } = await run(updateRecommendation, {
    user: company,
    params: { id: recommendation._id },
    body: { content: next },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(recommendation.content, next);
  assert.equal(recommendation.saved, 1);
});

test("étudiant : liste de ses recommandations", async () => {
  const studentId = objectId();
  let filter;
  test.mock.method(Recommendation, "find", (value) => {
    filter = value;
    return query([
      {
        _id: objectId(),
        content,
        createdAt: new Date(),
        company: { _id: objectId(), companyProfile: { companyName: "Acme", logoPath: "" } },
      },
    ]);
  });

  const { res } = await run(getMyRecommendations, {
    user: { id: studentId, role: "student" },
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(filter, { student: studentId });
  assert.equal(res.body.recommendations[0].company.companyProfile.companyName, "Acme");
});

test("entreprise : recommandations d'un candidat qui ne lui a pas postulé → 403", async () => {
  test.mock.method(Application, "exists", async () => null);

  const { res } = await run(getStudentRecommendations, {
    user: company,
    params: { studentId: objectId() },
  });

  assert.equal(res.statusCode, 403);
});

test("entreprise : recommandations d'un candidat avec repérage des siennes", async () => {
  const applicationId = objectId();
  test.mock.method(Application, "exists", async () => ({ _id: objectId() }));
  test.mock.method(Recommendation, "find", () =>
    query([
      {
        _id: objectId(),
        content,
        application: applicationId,
        company: { _id: companyId, companyProfile: { companyName: "Moi", logoPath: "" } },
      },
      {
        _id: objectId(),
        content,
        application: objectId(),
        company: { _id: objectId(), companyProfile: { companyName: "Autre", logoPath: "" } },
      },
    ])
  );

  const { res } = await run(getStudentRecommendations, {
    user: company,
    params: { studentId: objectId() },
  });

  const [mine, other] = res.body.recommendations;
  assert.equal(mine.isMine, true);
  assert.equal(String(mine.application), applicationId);
  assert.equal(other.isMine, false);
  assert.equal(other.application, undefined);
});

test("stagiaires : candidatures acceptées de l'entreprise avec sa recommandation", async () => {
  const withRecommendation = objectId();
  const withoutRecommendation = objectId();
  let applicationFilter;
  let recommendationFilter;
  test.mock.method(Application, "find", (filter) => {
    applicationFilter = filter;
    return query([
      {
        _id: withRecommendation,
        statusUpdatedAt: new Date(),
        internship: { title: "Stage React" },
        student: { _id: objectId(), fullName: "Amel", studentProfile: { avatarPath: "" } },
      },
      {
        _id: withoutRecommendation,
        statusUpdatedAt: new Date(),
        internship: { title: "Stage Data" },
        student: { _id: objectId(), fullName: "Sami", studentProfile: {} },
      },
      { _id: objectId(), student: null },
    ]);
  });
  test.mock.method(Recommendation, "find", (filter) => {
    recommendationFilter = filter;
    return query([{ _id: objectId(), application: withRecommendation, content }]);
  });

  const { res } = await run(getMyInterns, { user: company });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(applicationFilter, { company: companyId, status: "accepted" });
  assert.equal(recommendationFilter.company, companyId);
  assert.equal(res.body.interns.length, 2);
  assert.equal(res.body.interns[0].recommendation.content, content);
  assert.equal(res.body.interns[1].recommendation, null);
  assert.equal(res.body.interns[0].student.studentProfile.avatarPath, undefined);
});
