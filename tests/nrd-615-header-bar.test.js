import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { narrowestBar } from "../scripts/lib/header-bar.mjs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const header = read("src/components/Header.astro");
const layout = read("src/layouts/Layout.astro");

const at = (band, text, source = header) =>
  narrowestBar({ header: source, layout, band, text });

test("NRD-615 SCreflow-sweep-15 the narrowest windows that show the bar come from the header CSS", () => {
  assert.equal(at("tablet", 100), 768);
  assert.equal(at("desktop", 100), 1024);
  assert.equal(at("tablet", 125), 927);
  assert.equal(at("desktop", 125), 1024);
  assert.equal(at("tablet", 150), null);
  assert.equal(at("desktop", 150), 1212);
  const wider = header.replace("(min-width: 43.1rem)", "(min-width: 44rem)");
  assert.notEqual(wider, header);
  assert.equal(at("tablet", 125, wider), 946);
});

test("NRD-615 AC5 SCreflow-sweep-18 no header test file defines its own block reader or threshold pattern", () => {
  const files = readdirSync(new URL("../tests/", import.meta.url)).filter(
    (f) => /^header-.*\.test\.js$/.test(f),
  );
  assert.ok(files.length >= 5);
  for (const f of files) {
    const src = read(`tests/${f}`);
    assert.doesNotMatch(src, /function block\b/, f);
    assert.doesNotMatch(src, /@container site-header \\\(min-width/, f);
  }
});
