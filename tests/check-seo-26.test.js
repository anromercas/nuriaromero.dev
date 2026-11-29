import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const repoRoot = new URL("../", import.meta.url).pathname;
const script = join(repoRoot, "scripts/check-seo-26.mjs");
const temps = [];
after(() =>
  Promise.all(temps.map((d) => rm(d, { recursive: true, force: true }))),
);

async function sandbox(body) {
  const root = await mkdtemp(join(tmpdir(), "check-seo-26-"));
  temps.push(root);
  await mkdir(join(root, "src/content/blog"), { recursive: true });
  await mkdir(join(root, "src/assets/blog"), { recursive: true });
  await writeFile(join(root, "src/assets/blog/x.svg"), "<svg/>");
  await writeFile(
    join(root, "src/content/blog/borrador.md"),
    `---\ntitle: x\ndraft: true\n---\n${body}\n`,
  );
  return root;
}
const run = (root, ...args) =>
  spawnSync(process.execPath, [script, "--root", root, ...args], {
    encoding: "utf8",
  });

test("draft with an image without alt exits 1 naming file and image, no dist", async () => {
  const root = await sandbox("![](../../assets/blog/x.svg)");
  const r = run(root, "src/content/blog/borrador.md");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /check-seo-26: src\/content\/blog\/borrador\.md:5:/);
  assert.match(r.stderr, /x\.svg/);
});

test("correct image exits 0 and reports the count", async () => {
  const root = await sandbox("![Diagrama](../../assets/blog/x.svg)");
  const r = run(root, "src/content/blog/borrador.md");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /check-seo-26: 1 body images checked in 1 posts/);
});

test("no arguments checks every post of the root", async () => {
  const root = await sandbox("![](../../assets/blog/x.svg)");
  assert.equal(run(root).status, 1);
});

test("root-absolute images resolve from public/", async () => {
  const root = await sandbox("![Logo](/img/a.svg)");
  await mkdir(join(root, "public/img"), { recursive: true });
  await writeFile(join(root, "public/img/a.svg"), "<svg/>");
  assert.equal(run(root).status, 0);
});

test("today's posts pass", () => {
  const r = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("package.json wires the check into check:seo:dist", () => {
  const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
  assert.match(
    pkg.scripts["check:seo:dist"],
    /node scripts\/check-seo-26\.mjs/,
  );
  assert.equal(
    pkg.scripts["check:seo-26"],
    "pnpm build && node scripts/check-seo-26.mjs",
  );
  assert.equal(
    pkg.scripts["check:seo-26:dist"],
    "node scripts/check-seo-26.mjs",
  );
});
