import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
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

const repo = new URL("..", import.meta.url).pathname;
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
