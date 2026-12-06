require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const { createResetToken, hashToken, isResetTokenFormat } = require("../utils/tokens");
const createRateLimiter = require("../utils/rateLimit");
const { mockRes } = require("./helpers");

test("createResetToken produit un jeton hexadécimal et son empreinte", () => {
  const { token, hash } = createResetToken();
  assert.ok(isResetTokenFormat(token));
  assert.equal(hash, hashToken(token));
  assert.notEqual(hash, token);
  assert.notEqual(createResetToken().token, token);
});

test("isResetTokenFormat rejette les formats inattendus", () => {
  assert.equal(isResetTokenFormat("abc"), false);
  assert.equal(isResetTokenFormat({ $ne: null }), false);
  assert.equal(isResetTokenFormat("Z".repeat(64)), false);
});

test("le limiteur bloque au-delà du maximum avec un code 429", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "Stop" });
  const req = { ip: "1.2.3.4" };
  let passed = 0;

  for (let i = 0; i < 3; i += 1) {
    const res = mockRes();
    limiter(req, res, () => {
      passed += 1;
    });
    if (i === 2) {
      assert.equal(res.statusCode, 429);
      assert.equal(res.body.message, "Stop");
      assert.ok(res.headers["Retry-After"]);
    }
  }

  assert.equal(passed, 2);
  limiter({ ip: "5.6.7.8" }, mockRes(), () => {
    passed += 1;
  });
  assert.equal(passed, 3);
});
