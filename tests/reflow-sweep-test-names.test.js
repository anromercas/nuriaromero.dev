import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("./reflow-sweep.test.js", import.meta.url),
  "utf8",
);

test("NRD-562 criteria 1 and 2 reflow-sweep test titles name other stories and criteria in words, with no loose AC id", () => {
  const loose = source.match(/\bAC\d+\b/g) ?? [];
  assert.deepEqual(loose, []);
  const count = (re) => (source.match(re) ?? []).length;
  assert.equal(count(/NRD-478 criterion 4/g), 3);
  assert.equal(count(/NRD-480 criterion 3/g), 1);
  assert.equal(count(/NRD-487 criterion 4/g), 3);
  assert.equal(count(/NRD-487 criterion 1/g), 1);
});
