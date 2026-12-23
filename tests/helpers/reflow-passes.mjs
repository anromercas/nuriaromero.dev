// Test helper (NRD-615): the passes of `check:reflow:dist` found by what they
// measure, not by position, and the measures a document states.
import { readFileSync } from "node:fs";
import { parseArgs, resolveWidths } from "../../scripts/lib/reflow-sweep.mjs";
import { narrowestBar } from "../../scripts/lib/header-bar.mjs";

const read = (rel) =>
  readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

const SWEEP = "node scripts/reflow-sweep.mjs ";

// The sweep commands chained in a package script (default: check:reflow:dist).
export function reflowPasses(script) {
  const text =
    script ?? JSON.parse(read("package.json")).scripts["check:reflow:dist"];
  return text.split(" && ").map((command) => {
    if (!command.startsWith(SWEEP))
      throw new Error(`not a sweep pass: ${command}`);
    const argv = command.slice(SWEEP.length).trim().split(/\s+/);
    return { command, argv, args: parseArgs(argv) };
  });
}

// The passes that measure at one text size; throws naming the size when none.
export function passAt(passes, text) {
  const found = passes.filter((p) => p.args.text === text);
  if (found.length !== 1)
    throw new Error(`text ${text} %: ${found.length} passes, expected 1`);
  return found[0];
}

// The windows of a pass in pixels: the width words are resolved from the sources.
export function pixelWidths(pass) {
  const header = read("src/components/Header.astro");
  const layout = read("src/layouts/Layout.astro");
  return resolveWidths(pass.args.widths, pass.args.text, (band) =>
    narrowestBar({ header, layout, band, text: pass.args.text }),
  );
}

// expected: [{ text, widths: [px, ...] }]. One line per window no pass measures.
export function missingMeasures(passes, expected) {
  const lines = [];
  for (const { text, widths } of expected) {
    const measured = new Set(
      passes.filter((p) => p.args.text === text).flatMap(pixelWidths),
    );
    for (const w of widths)
      if (!measured.has(w)) lines.push(`text ${text} %: ${w} px not measured`);
  }
  return lines;
}

// `<size> %: <w>, <w> y|and <w> px` groups of a text, as { text: widths[] }.
export function statedMeasures(text) {
  const flat = text.replace(/\s+/g, " ");
  const out = {};
  for (const m of flat.matchAll(/(\d+) %: ((?:\d+(?:, | y | and ))*\d+) px/g))
    out[m[1]] = m[2].split(/, | y | and /).map(Number);
  return out;
}
