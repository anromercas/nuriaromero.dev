import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const config = JSON.parse(
  await readFile(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);
const settings = JSON.parse(
  await readFile(new URL("../.claude/settings.json", import.meta.url), "utf8"),
);
const geo = config.seo.geo;

test("GEO tracking is on, monthly and unattended, with an explicit call cap", () => {
  assert.equal(geo.enabled, true);
  assert.deepEqual(geo.unattended, { enabled: true, everyDays: 30 });
  assert.equal(geo.maxCallsPerRun, 156);
  assert.equal(geo.runsPerQuestion, 3);
  assert.deepEqual(geo.engines, ["chatgpt", "perplexity", "gemini", "claude"]);
});

test("the question battery starts empty until the Product Owner accepts a proposal", () => {
  assert.deepEqual(geo.questions, []);
});

test("every audited page has its exact pinned allow rule", () => {
  assert.equal(geo.auditTool.version, "4.19.7");
  for (const page of geo.auditPages) {
    const rule = `Bash(uvx --from geo-optimizer-skill==4.19.7 geo audit --url 'https://nuriaromero.dev${page}' --format json)`;
    assert.ok(settings.permissions.allow.includes(rule), `${page} sin regla`);
  }
});
