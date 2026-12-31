// Smoke test: health/root must answer without a database or secrets.
// Run with: npm test   (from backend/)
process.env.VERCEL = "1"; // do not auto-listen on require
delete process.env.MONGODB_URI;

const { test, before, after } = require("node:test");
const assert = require("node:assert");

const app = require("../server");
let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test("GET /api/health answers without a database", async () => {
  const res = await fetch(`${base}/api/health`);
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.strictEqual(body.status, "OK");
  assert.strictEqual(body.db, "not-connected");
});

test("unknown API route returns JSON (503 without DB, never HTML)", async () => {
  const res = await fetch(`${base}/api/does-not-exist`);
  assert.ok([404, 503].includes(res.status));
  const body = await res.json();
  assert.strictEqual(body.success, false);
});
