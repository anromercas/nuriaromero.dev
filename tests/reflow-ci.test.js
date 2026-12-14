import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyPath } from "../scripts/lib/seo-inventory.mjs";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const intents = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

function prdParkedPaths() {
  const prd = read("docs/PRD.md");
  const start = prd.indexOf("Out of focus for now");
  const end = prd.indexOf("Non-goals:", start);
  assert.ok(start > -1 && end > start, "PRD parked section not found");
  return [...prd.slice(start, end).matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
}

test("NRD-553 AC5 SCreflow-sweep-10 SCci-verify-9 parkedRoutes equals the PRD out-of-focus list and the inventory marks exactly those parked", () => {
  const prd = prdParkedPaths();
  assert.ok(prd.length > 0);
  assert.deepEqual(new Set(intents.parkedRoutes), new Set(prd));
  for (const p of prd)
    assert.equal(classifyPath(p, intents).status, "parked", p);
  for (const p of intents.serviceRoutes) {
    if (!prd.includes(p))
      assert.notEqual(classifyPath(p, intents).status, "parked", p);
  }
  const inventory = read("scripts/lib/seo-inventory.mjs");
  assert.doesNotMatch(inventory, /PARKED_EXTRA/);
  for (const p of prd) assert.ok(!inventory.includes(p), `${p} literal`);
});
