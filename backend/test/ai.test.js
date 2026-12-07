const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");
const Anthropic = require("@anthropic-ai/sdk");

const User = require("../models/User");
const {
  generateOfferDescription,
  normalizeOfferFields,
  buildPrompt,
  setClient,
  setFetch,
} = require("../services/aiService");
const { generateInternshipDescription } = require("../controllers/internshipController");

const AnthropicClient = Anthropic.default || Anthropic;

const fakeClient = (handler) => ({ beta: { messages: { create: handler } } });

test.afterEach(() => {
  test.mock.restoreAll();
  setClient(null);
  setFetch(null);
  for (const key of ["ANTHROPIC_API_KEY", "AI_API_KEY", "AI_BASE_URL", "AI_MODEL"]) {
    process.env[key] = "";
  }
});

const useOpenAiCompatible = (handler) => {
  process.env.AI_API_KEY = "cle-de-test";
  process.env.AI_BASE_URL = "https://ia.example.com/v1/";
  process.env.AI_MODEL = "modele-gratuit";
  setFetch(handler);
};

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test("le titre est obligatoire pour générer", () => {
  assert.throws(() => normalizeOfferFields({ title: "a" }), {
    name: "AiServiceError",
    statusCode: 400,
  });
});

test("le prompt reprend les champs saisis", () => {
  const fields = normalizeOfferFields(
    {
      title: "Développeur React",
      domain: "Web",
      city: "Sousse",
      durationValue: 3,
      durationUnit: "month",
      requiredSkills: ["React", "TypeScript"],
      missions: ["Créer des composants"],
    },
    "Acme"
  );
  const prompt = buildPrompt(fields);

  assert.match(prompt, /Développeur React/);
  assert.match(prompt, /Acme/);
  assert.match(prompt, /3 mois/);
  assert.match(prompt, /React, TypeScript/);
  assert.match(prompt, /Créer des composants/);
});

test("la description générée est assainie", async () => {
  let request;
  setClient(
    fakeClient(async (params) => {
      request = params;
      return {
        stop_reason: "end_turn",
        content: [
          {
            type: "text",
            text: "```html\n<p>Mission <strong>stimulante</strong>.</p><script>alert(1)</script>\n```",
          },
        ],
      };
    })
  );

  const html = await generateOfferDescription(normalizeOfferFields({ title: "Stage Data" }));

  assert.equal(html, "<p>Mission <strong>stimulante</strong>.</p>");
  assert.equal(request.messages[0].role, "user");
  assert.ok(request.system);
  assert.ok(request.model);
});

test("refus du modèle → 422", async () => {
  setClient(fakeClient(async () => ({ stop_reason: "refusal", content: [] })));

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 422 }
  );
});

test("réponse vide → 502", async () => {
  setClient(
    fakeClient(async () => ({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "<script>x</script>" }],
    }))
  );

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 502 }
  );
});

test("sans clé API → 503", async () => {
  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 503 }
  );
});

test("limite de débit du service IA → 429", async () => {
  setClient(
    fakeClient(async () => {
      throw new AnthropicClient.RateLimitError(429, {}, "rate limited", new Headers());
    })
  );

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 429 }
  );
});

test("contrôleur : renvoie la description ou un message d'erreur clair", async () => {
  test.mock.method(User, "findById", () => query({ companyProfile: { companyName: "Acme" } }));
  setClient(
    fakeClient(async () => ({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "<p>Bonjour</p>" }],
    }))
  );
  const company = { id: objectId(), role: "company" };

  const ok = await run(generateInternshipDescription, {
    user: company,
    body: { title: "Stage Web" },
  });
  const ko = await run(generateInternshipDescription, {
    user: company,
    body: { title: "" },
  });

  assert.equal(ok.res.statusCode, 200);
  assert.equal(ok.res.body.description, "<p>Bonjour</p>");
  assert.equal(ko.res.statusCode, 400);
  assert.equal(ko.error, null);
});

test("format OpenAI : requête et description assainie", async () => {
  let call;
  useOpenAiCompatible(async (url, options) => {
    call = { url, options, body: JSON.parse(options.body) };
    return jsonResponse(200, {
      choices: [
        {
          finish_reason: "stop",
          message: { content: "<p>Mission <em>formatrice</em>.</p><img src=x onerror=alert(1)>" },
        },
      ],
    });
  });

  const html = await generateOfferDescription(normalizeOfferFields({ title: "Stage Data" }));

  assert.equal(html, "<p>Mission <em>formatrice</em>.</p>");
  assert.equal(call.url, "https://ia.example.com/v1/chat/completions");
  assert.equal(call.options.headers.Authorization, "Bearer cle-de-test");
  assert.equal(call.body.model, "modele-gratuit");
  assert.equal(call.body.messages[0].role, "system");
  assert.match(call.body.messages[1].content, /Stage Data/);
});

test("format OpenAI : configuration incomplète → 503", async () => {
  test.mock.method(console, "error", () => {});
  process.env.AI_API_KEY = "cle-de-test";

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 503 }
  );
});

test("format OpenAI : erreurs HTTP traduites", async () => {
  test.mock.method(console, "error", () => {});
  const cases = [
    [429, 429],
    [401, 503],
    [403, 503],
    [500, 502],
  ];

  for (const [status, expected] of cases) {
    useOpenAiCompatible(async () => jsonResponse(status, { error: { message: "x" } }));
    await assert.rejects(
      generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
      { statusCode: expected },
      `HTTP ${status}`
    );
  }
});

test("format OpenAI : service injoignable → 502", async () => {
  test.mock.method(console, "error", () => {});
  useOpenAiCompatible(async () => {
    throw new Error("ECONNREFUSED");
  });

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 502 }
  );
});

test("format OpenAI : contenu filtré → 422", async () => {
  useOpenAiCompatible(async () =>
    jsonResponse(200, {
      choices: [{ finish_reason: "content_filter", message: { content: "" } }],
    })
  );

  await assert.rejects(
    generateOfferDescription(normalizeOfferFields({ title: "Stage Data" })),
    { statusCode: 422 }
  );
});

test("US33 : les mots-clés saisis sont transmis à l'IA (liste ou texte)", () => {
  const fromList = buildPrompt(
    normalizeOfferFields({ title: "Stage Mobile", keywords: ["Flutter", " agile ", ""] })
  );
  assert.match(fromList, /Mots-clés à intégrer : Flutter, agile/);

  const fromText = normalizeOfferFields({ title: "Stage Mobile", keywords: "a, b,, c" });
  assert.deepEqual(fromText.keywords, ["a", "b", "c"]);

  const none = buildPrompt(normalizeOfferFields({ title: "Stage Mobile" }));
  assert.equal(none.includes("Mots-clés"), false);
});
