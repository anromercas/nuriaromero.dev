import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { repoPath } from "../scripts/lib/repo-root.mjs";

test("NRD-568 AC3 SCblog-topic-dedup-7: Windows paths are named with /", () => {
  const w = path.win32;
  const root = "C:\\repo";
  assert.equal(
    repoPath("C:\\repo\\src\\content\\blog\\borrador.md", root, w),
    "src/content/blog/borrador.md",
  );
  assert.equal(
    repoPath("C:\\otros\\borrador.md", root, w),
    "C:/otros/borrador.md",
  );
  assert.equal(
    repoPath("D:\\posts\\borrador.md", root, w),
    "D:/posts/borrador.md",
  );
  assert.equal(repoPath("C:\\repo\\..x\\a.md", root, w), "..x/a.md");
});

test("NRD-568 AC2 SCblog-topic-dedup-6: POSIX inside, outside and sibling with shared prefix", () => {
  const p = path.posix;
  assert.equal(repoPath("/repo/src/a.md", "/repo", p), "src/a.md");
  assert.equal(repoPath("/other/a.md", "/repo", p), "/other/a.md");
  assert.equal(repoPath("/repo-2/a.md", "/repo", p), "/repo-2/a.md");
});

const repo = fileURLToPath(new URL("..", import.meta.url));
const fixtures = path.join(repo, "tests/fixtures/blog-pipeline/dedup");

test("NRD-568 AC2 SCblog-topic-dedup-1 SCblog-topic-dedup-6: the shortlist names a draft outside the repository with its full path", (t) => {
  const tmp = realpathSync(mkdtempSync(path.join(tmpdir(), "nrd568-")));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  cpSync(path.join(fixtures, "posts"), path.join(tmp, "posts"), {
    recursive: true,
  });
  const out = spawnSync(
    process.execPath,
    [
      path.join(repo, "scripts/blog-shortlist.mjs"),
      path.join(fixtures, "keywords.json"),
      "--queue",
      path.join(fixtures, "ideas.json"),
      "--posts",
      path.join(tmp, "posts"),
    ],
    { cwd: repo, encoding: "utf8" },
  );
  assert.equal(out.status, 0, out.stderr);
  assert.ok(
    out.stdout.includes(
      `Ya tiene un borrador en ${path.join(tmp, "posts", "borrador.md")}`,
    ),
    out.stdout,
  );
  assert.ok(!out.stdout.includes("../"));
});

// A copy of what the idea commands read, so a run can write without touching
// the repository's queue.
function repoCopy(t) {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "nrd568-copy-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(path.join(repo, "scripts"), path.join(dir, "scripts"), {
    recursive: true,
  });
  cpSync(path.join(repo, "src/data"), path.join(dir, "src/data"), {
    recursive: true,
  });
  cpSync(
    path.join(repo, "seo/contenido/ideas.json"),
    path.join(dir, "seo/contenido/ideas.json"),
    {
      recursive: true,
    },
  );
  cpSync(
    path.join(repo, "seo/contenido/referencias.json"),
    path.join(dir, "seo/contenido/referencias.json"),
  );
  mkdirSync(path.join(dir, "src/content/blog"), { recursive: true });
  cpSync(
    path.join(fixtures, "posts/borrador.md"),
    path.join(dir, "src/content/blog/borrador.md"),
  );
  return dir;
}
function launchFolder(t) {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "nrd568-cwd-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const keywords = path.join(fixtures, "keywords.json");
const run = (copy, cwd, script, ...args) =>
  spawnSync(process.execPath, [path.join(copy, "scripts", script), ...args], {
    cwd,
    encoding: "utf8",
  });
const refreshArgs = [keywords, "--date", "2026-12-14"];

test("NRD-568 AC1 SCblog-topic-dedup-5: refresh and shortlist from another folder name the draft relative to the repository root", (t) => {
  const copy = repoCopy(t);
  const cwd = launchFolder(t);
  const idea = {
    id: "elegir-hosting",
    question: "¿Cómo elegir un hosting para mi web?",
    keyword: "como elegir un hosting para mi web",
    intent: "informacional",
    volume: 100,
    difficulty: 20,
    target: "/blog/",
    pillar: "web",
    score: 0.5,
    source: { name: "paa", date: "2026-11-09" },
    status: "propuesta",
    added: "2026-11-09",
  };
  writeFileSync(
    path.join(copy, "seo/contenido/ideas.json"),
    JSON.stringify({ version: 1, ideas: [idea] }),
  );
  const expected = "Ya tiene un borrador en src/content/blog/borrador.md";
  const refresh = run(
    copy,
    cwd,
    "blog-ideas-refresh.mjs",
    ...refreshArgs,
    "--dry-run",
  );
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.ok(refresh.stdout.includes(expected), refresh.stdout);
  const shortlist = run(copy, cwd, "blog-shortlist.mjs", keywords);
  assert.equal(shortlist.status, 0, shortlist.stderr);
  assert.ok(shortlist.stdout.includes(expected), shortlist.stdout);
});

test("NRD-568 AC5 SCblog-idea-queue-1: the refresh from another folder reads, prints and saves the same as from the root", (t) => {
  const here = repoCopy(t);
  const there = repoCopy(t);
  const cwd = launchFolder(t);
  const a = run(here, here, "blog-ideas-refresh.mjs", ...refreshArgs);
  const b = run(there, cwd, "blog-ideas-refresh.mjs", ...refreshArgs);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(b.status, 0, b.stderr);
  assert.equal(b.stdout, a.stdout);
  const queue = "seo/contenido/ideas.json";
  assert.equal(
    readFileSync(path.join(there, queue), "utf8"),
    readFileSync(path.join(here, queue), "utf8"),
  );
  assert.deepEqual(readdirSync(cwd), []);
});

test("NRD-568 AC5 SCblog-idea-queue-2: the dry run from another folder leaves the queue byte-identical", (t) => {
  const here = repoCopy(t);
  const there = repoCopy(t);
  const cwd = launchFolder(t);
  const queue = path.join(there, "seo/contenido/ideas.json");
  const before = readFileSync(queue);
  const a = run(
    here,
    here,
    "blog-ideas-refresh.mjs",
    ...refreshArgs,
    "--dry-run",
  );
  const b = run(
    there,
    cwd,
    "blog-ideas-refresh.mjs",
    ...refreshArgs,
    "--dry-run",
  );
  assert.equal(b.status, 0, b.stderr);
  assert.equal(b.stdout, a.stdout);
  assert.ok(readFileSync(queue).equals(before));
  assert.deepEqual(readdirSync(cwd), []);
});

test("NRD-568 AC1 SCblog-idea-queue-3: typed paths stay relative to the launch folder", (t) => {
  const copy = repoCopy(t);
  const cwd = launchFolder(t);
  mkdirSync(path.join(cwd, "posts"));
  writeFileSync(
    path.join(cwd, "ideas.json"),
    JSON.stringify({ version: 1, ideas: [] }),
  );
  const out = run(
    copy,
    cwd,
    "blog-ideas-refresh.mjs",
    ...refreshArgs,
    "--posts",
    "posts",
    "--queue",
    "ideas.json",
  );
  assert.equal(out.status, 0, out.stderr);
  assert.ok(!out.stdout.includes("Ya tiene un borrador"), out.stdout);
  const saved = JSON.parse(readFileSync(path.join(cwd, "ideas.json"), "utf8"));
  assert.ok(saved.ideas.length > 0);
  assert.equal(
    readFileSync(path.join(copy, "seo/contenido/ideas.json"), "utf8"),
    readFileSync(path.join(repo, "seo/contenido/ideas.json"), "utf8"),
  );
});

test("NRD-568 AC4 SCblog-idea-queue-4: the dedup and shortlist tests pass from another folder", (t) => {
  const cwd = launchFolder(t);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const out = spawnSync(
    process.execPath,
    [
      "--test",
      path.join(repo, "tests/blog-topic-dedup.test.js"),
      path.join(repo, "tests/blog-shortlist.test.js"),
    ],
    { cwd, env, encoding: "utf8" },
  );
  assert.equal(out.status, 0, out.stdout.slice(-2000));
});
