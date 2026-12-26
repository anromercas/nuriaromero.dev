import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  chmodSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { isDraft } from "../scripts/lib/blog-posts.mjs";
import {
  PUBLISH_LABEL,
  isBlogPost,
  publishedPosts,
  parseLabels,
  checkPublishApproval,
  NOTICE_MARKER,
  latestNotice,
  labelProblem,
  parseJsonStream,
} from "../scripts/lib/publish-approval.mjs";

const CLI = resolve("scripts/check-publish-approval.mjs");
// Every post has a cover (the scaffold rejects one without it); the guard
// reads it and fails closed when it cannot.
const COVER_YAML = 'cover:\n  src: "../../assets/blog/a.jpg"\n';
const draft = `---\ntitle: A\n${COVER_YAML}draft: true\n---\nBody\n`;
const flipped = `---\ntitle: A\n${COVER_YAML}draft: false\n---\nBody\n`;
const removed = `---\ntitle: A\n${COVER_YAML}---\nBody\n`;
const A = "src/content/blog/a.md";

test("isDraft reads the frontmatter flag only", () => {
  assert.equal(isDraft(draft), true);
  assert.equal(isDraft(flipped), false);
  assert.equal(isDraft(removed), false);
  assert.equal(isDraft("---\ntitle: A\n---\ndraft: true\n"), false);
});

test("isDraft fails closed on ambiguous frontmatter", () => {
  const fm = (line) => `---\ntitle: A\n${line}\n---\nBody\n`;
  assert.equal(isDraft(fm("draft: true # keep hidden")), true);
  assert.equal(isDraft(fm("draft: True")), false);
  assert.equal(isDraft(fm('draft: "true"')), false);
  assert.equal(isDraft(fm("draft: 'true'")), false);
  assert.equal(isDraft(fm("draft: yes")), false);
  assert.equal(isDraft(fm("draft: true\ndraft: false")), false);
  assert.equal(isDraft(fm("draft: false\ndraft: true")), false);
  assert.equal(isDraft("draft: true\nBody"), false);
});

test("isBlogPost matches flat md/mdx posts only", () => {
  assert.equal(isBlogPost(A), true);
  assert.equal(isBlogPost("src/content/blog/a.mdx"), true);
  assert.equal(isBlogPost("src/content/blog/sub/a.md"), true);
  assert.equal(isBlogPost("src/content/blog/a.markdown"), true);
  assert.equal(isBlogPost("src/content/blog/a/cover.png"), false);
  assert.equal(isBlogPost("src/content/blogger/a.md"), false);
  assert.equal(isBlogPost("src/pages/a.md"), false);
});

test("publishedPosts lists flipped, draft-removed and new posts", () => {
  assert.deepEqual(
    publishedPosts([{ path: A, before: draft, after: flipped }]),
    [{ path: A, reason: "flipped" }],
  );
  assert.deepEqual(
    publishedPosts([{ path: A, before: draft, after: removed }]),
    [{ path: A, reason: "draft-removed" }],
  );
  assert.deepEqual(
    publishedPosts([{ path: A, before: null, after: removed }]),
    [{ path: A, reason: "new" }],
  );
});

test("publishedPosts ignores changes that do not publish", () => {
  const none = [
    { path: A, before: null, after: draft },
    { path: A, before: draft, after: draft + "more" },
    { path: "src/content/blog/b.md", before: flipped, after: flipped },
    { path: A, before: draft, after: null },
    { path: "src/pages/x.md", before: null, after: removed },
  ];
  assert.deepEqual(publishedPosts(none), []);
});

test("publishedPosts lists a content change to a published post as revised", () => {
  assert.deepEqual(
    publishedPosts([{ path: A, before: flipped, after: flipped + "more" }]),
    [{ path: A, reason: "revised" }],
  );
  assert.deepEqual(
    publishedPosts([{ path: A, before: removed, after: removed + "more" }]),
    [{ path: A, reason: "revised" }],
  );
  // unchanged content (for example a pure rename) is not a revision
  assert.deepEqual(
    publishedPosts([{ path: A, before: removed, after: removed }]),
    [],
  );
});

test("publishedPosts is fail-closed for nested paths, other extensions and special files", () => {
  for (const path of [
    "src/content/blog/x/post.md",
    "src/content/blog/post.markdown",
  ]) {
    assert.deepEqual(publishedPosts([{ path, before: null, after: removed }]), [
      { path, reason: "new" },
    ]);
    assert.deepEqual(
      publishedPosts([{ path, before: draft, after: flipped }]),
      [{ path, reason: "flipped" }],
    );
  }
  assert.deepEqual(
    publishedPosts([{ path: A, before: draft, after: null, special: true }]),
    [{ path: A, reason: "special-file" }],
  );
});

test("before side treats ambiguous draft values as draft", () => {
  const fm = (line) => `---\ntitle: A\n${line}\n---\nBody\n`;
  for (const line of ["draft: yes", "draft: True", 'draft: "true"']) {
    assert.deepEqual(
      publishedPosts([{ path: A, before: fm(line), after: flipped }]),
      [{ path: A, reason: "flipped" }],
      line,
    );
    assert.deepEqual(
      publishedPosts([{ path: A, before: fm(line), after: removed }]),
      [{ path: A, reason: "draft-removed" }],
      line,
    );
  }
  // strict published before stays published; absent key is published
  assert.deepEqual(
    publishedPosts([{ path: A, before: flipped, after: flipped }]),
    [],
  );
  assert.deepEqual(
    publishedPosts([{ path: A, before: removed, after: removed }]),
    [],
  );
  assert.deepEqual(
    publishedPosts([
      { path: A, before: fm("draft: false # x"), after: removed },
    ]),
    [{ path: A, reason: "revised" }],
  );
});

// Each case must list the post with its reason, block without the label and
// pass with it. The message names the path and the label either way.
function assertGuardReason({ before, after, reason, name }) {
  const changes = [{ path: A, before, after }];
  assert.deepEqual(publishedPosts(changes), [{ path: A, reason }], name);
  const blocked = checkPublishApproval({ changes, labels: [] });
  assert.equal(blocked.ok, false, name);
  assert.ok(blocked.message.includes(A), name);
  assert.ok(blocked.message.includes(PUBLISH_LABEL), name);
  const approved = checkPublishApproval({
    changes,
    labels: [PUBLISH_LABEL],
    approval: { ok: true },
  });
  assert.equal(approved.ok, true, name);
}

test("NRD-577 AC1 SCpublish-approval-guard-1", () => {
  const post = (line) => `---\ntitle: A\n${line}\n---\nBody\n`;
  for (const key of ['"draft"', "'draft'"]) {
    const before = post(`${key}: false`);
    const cases = [
      {
        name: `${key} kept`,
        after: `${post(`${key}: false`)}More body\n`,
        reason: "draft-removed",
      },
      {
        name: `${key} removed`,
        after: "---\ntitle: A\n---\nBody\nMore body\n",
        reason: "draft-removed",
      },
      {
        name: `${key} turned into plain draft: false`,
        after: `${post("draft: false")}More body\n`,
        reason: "flipped",
      },
    ];
    for (const c of cases) assertGuardReason({ before, ...c });
  }
});

test("NRD-577 AC2 SCpublish-approval-guard-2", () => {
  const bom = "\uFEFF";
  const post = (line) =>
    `${bom}---\ntitle: A\n${line ? `${line}\n` : ""}---\nBody\n`;
  const cases = [
    { line: "draft: false", reason: "revised" },
    { line: "", reason: "revised" },
    { line: '"draft": false', reason: "draft-removed" },
    { line: "'draft': false", reason: "draft-removed" },
  ];
  for (const { line, reason } of cases) {
    assertGuardReason({
      before: post(line),
      after: `${post(line)}More body\n`,
      reason,
      name: `BOM with ${line || "no draft key"}`,
    });
  }
});

test("parseLabels handles JSON, empty and null", () => {
  assert.deepEqual(parseLabels('["a","publish-approved"]'), [
    "a",
    "publish-approved",
  ]);
  assert.deepEqual(parseLabels(""), []);
  assert.deepEqual(parseLabels(undefined), []);
  assert.deepEqual(parseLabels("null"), []);
});

test("checkPublishApproval blocks without the label and names path and label", () => {
  const changes = [{ path: A, before: draft, after: flipped }];
  const blocked = checkPublishApproval({ changes, labels: ["pr-approved"] });
  assert.equal(blocked.ok, false);
  assert.equal(
    blocked.message,
    `Publish approval guard: ${A} goes from draft to published (flipped) and the PR lacks the GitHub label "publish-approved". Only the owner adds it.`,
  );
  const ok = checkPublishApproval({
    changes,
    labels: ["pr-approved", PUBLISH_LABEL],
    approval: { ok: true },
  });
  assert.equal(ok.ok, true);
  assert.match(ok.message, /approved by the GitHub label "publish-approved"/);
});

test("AC8 SCweb-price-guide-post-5: checkPublishApproval blocks a revised post without the label", () => {
  const changes = [{ path: A, before: removed, after: removed + "more" }];
  const blocked = checkPublishApproval({ changes, labels: [] });
  assert.equal(blocked.ok, false);
  assert.equal(
    blocked.message,
    `Publish approval guard: ${A} revises a published post and the PR lacks the GitHub label "publish-approved". Only the owner adds it.`,
  );
  const ok = checkPublishApproval({
    changes,
    labels: [PUBLISH_LABEL],
    approval: { ok: true },
  });
  assert.equal(ok.ok, true);
  assert.equal(
    ok.message,
    `Publish approval guard: ${A} revises a published post, approved by the GitHub label "publish-approved".`,
  );
});

test("checkPublishApproval passes with nothing published and no labels", () => {
  const r = checkPublishApproval({ changes: [], labels: [] });
  assert.equal(r.ok, true);
  assert.equal(
    r.message,
    "Publish approval guard: no blog post is published or revised in this PR.",
  );
});

// Real git run
function git(cwd, ...args) {
  const r = spawnSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd, encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

function setupRepo(headContent) {
  const dir = mkdtempSync(join(tmpdir(), "publish-guard-"));
  git(dir, "init", "-q", "-b", "main");
  mkdirSync(join(dir, "src/content/blog"), { recursive: true });
  mkdirSync(join(dir, "src/assets/blog"), { recursive: true });
  writeFileSync(join(dir, "src/assets/blog/a.jpg"), "cover");
  writeFileSync(join(dir, A), draft);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  const base = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "-b", "feature");
  writeFileSync(join(dir, A), headContent);
  git(dir, "commit", "-q", "-am", "change");
  return { dir, base, head: git(dir, "rev-parse", "HEAD") };
}

function runCli(dir, env) {
  return spawnSync("node", [CLI], {
    cwd: dir,
    encoding: "utf8",
    env: { PATH: process.env.PATH, ...env },
  });
}

test("CLI: flipped draft without label exits 1", () => {
  const { dir, base, head } = setupRepo(flipped);
  try {
    const r = runCli(dir, {
      BASE_SHA: base,
      HEAD_SHA: head,
      PR_LABELS: '["pr-approved"]',
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /src\/content\/blog\/a\.md/);
    assert.match(r.stderr, /publish-approved/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: flipped draft with label exits 0", () => {
  const { dir, base, head } = setupRepo(flipped);
  try {
    const r = runGuarded(dir, {
      BASE_SHA: base,
      HEAD_SHA: head,
      PR_LABELS: '["publish-approved"]',
    });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: body-only edit of a draft exits 0", () => {
  const { dir, base, head } = setupRepo(draft + "more\n");
  try {
    const r = runCli(dir, { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /no blog post is published or revised/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function setupPublished(headContent) {
  const dir = mkdtempSync(join(tmpdir(), "publish-guard-"));
  git(dir, "init", "-q", "-b", "main");
  mkdirSync(join(dir, "src/content/blog"), { recursive: true });
  mkdirSync(join(dir, "src/assets/blog"), { recursive: true });
  writeFileSync(join(dir, "src/assets/blog/a.jpg"), "cover");
  writeFileSync(join(dir, A), removed);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  const base = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "-b", "feature");
  writeFileSync(join(dir, A), headContent);
  git(dir, "commit", "-q", "--allow-empty", "-am", "revise");
  return { dir, base, head: git(dir, "rev-parse", "HEAD") };
}

test("CLI: body-only edit of a published post without label exits 1", () => {
  const { dir, base, head } = setupPublished(removed + "more\n");
  try {
    const r = runCli(dir, { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(
      r.stderr,
      /src\/content\/blog\/a\.md revises a published post/,
    );
    assert.match(r.stderr, /publish-approved/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: body-only edit of a published post with label exits 0", () => {
  const { dir, base, head } = setupPublished(removed + "more\n");
  try {
    const r = runGuarded(dir, {
      BASE_SHA: base,
      HEAD_SHA: head,
      PR_LABELS: '["publish-approved"]',
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /revises a published post, approved by/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: renaming a published post without changing it lists nothing", () => {
  const { dir, base } = setupPublished(removed);
  try {
    git(dir, "mv", A, "src/content/blog/renamed.md");
    git(dir, "commit", "-q", "-m", "rename");
    const head = git(dir, "rev-parse", "HEAD");
    const r = runCli(dir, { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function setupSpecial(kind) {
  const dir = mkdtempSync(join(tmpdir(), "publish-guard-"));
  git(dir, "init", "-q", "-b", "main");
  mkdirSync(join(dir, "src/content/blog/x"), { recursive: true });
  writeFileSync(join(dir, "README.md"), "x");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  const base = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "-b", "feature");
  if (kind === "symlink") {
    symlinkSync("../../../README.md", join(dir, "src/content/blog/link.md"));
  } else if (kind === "nested") {
    mkdirSync(join(dir, "src/content/assets/blog"), { recursive: true });
    writeFileSync(join(dir, "src/content/assets/blog/a.jpg"), "cover");
    writeFileSync(join(dir, "src/content/blog/x/post.markdown"), removed);
  } else {
    git(
      dir,
      "update-index",
      "--add",
      "--cacheinfo",
      `160000,${base},src/content/blog/mod`,
    );
  }
  if (kind !== "gitlink") git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "change");
  return { dir, base, head: git(dir, "rev-parse", "HEAD") };
}

for (const kind of ["symlink", "gitlink", "nested"]) {
  test(`CLI: ${kind} under the blog folder needs the label`, () => {
    const { dir, base, head } = setupSpecial(kind);
    try {
      const r = runCli(dir, {
        BASE_SHA: base,
        HEAD_SHA: head,
        PR_LABELS: "[]",
      });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.match(r.stderr, /publish-approved/);
      const ok = runGuarded(dir, {
        BASE_SHA: base,
        HEAD_SHA: head,
        PR_LABELS: '["publish-approved"]',
      });
      // A symlink or a gitlink has no readable cover: the label cannot cover it.
      if (kind === "nested") assert.equal(ok.status, 0, ok.stderr);
      else {
        assert.equal(ok.status, 1, ok.stdout + ok.stderr);
        assert.match(ok.stderr, /cover|frontmatter/);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("CLI: renamed draft inside the blog folder stays a draft", () => {
  const { dir, base } = setupRepo(draft + "more\n");
  try {
    git(dir, "mv", A, "src/content/blog/renamed.md");
    git(dir, "commit", "-q", "-m", "rename");
    const head = git(dir, "rev-parse", "HEAD");
    const r = runCli(dir, { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: renaming a draft and publishing it in one commit needs the label", () => {
  const { dir, base } = setupRepo(draft + "more\n");
  try {
    git(dir, "mv", A, "src/content/blog/renamed.md");
    writeFileSync(join(dir, "src/content/blog/renamed.md"), flipped + "more\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "rename and publish");
    const head = git(dir, "rev-parse", "HEAD");
    const r = runCli(dir, { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /renamed\.md goes from draft to published/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: missing BASE_SHA exits 2 with usage message", () => {
  const { dir, head } = setupRepo(flipped);
  try {
    const r = runCli(dir, { HEAD_SHA: head });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /BASE_SHA and HEAD_SHA are required/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: git error exits 2", () => {
  const { dir, head } = setupRepo(flipped);
  try {
    const r = runCli(dir, { BASE_SHA: "deadbeef", HEAD_SHA: head });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Publish approval guard: git merge-base failed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- NRD-755
// The label only covers what the owner was shown (ADR 0024). Real temporary
// repositories and a fake `gh` first in PATH.

const SHA = /^[0-9a-f]{40}$/;
const T = (hour) => `2026-12-26T${hour}:00:00Z`;
const notice = (head, extra = {}) => ({
  body: `<!-- post-approval head=${head} -->\nAviso`,
  author_association: "OWNER",
  created_at: T("10"),
  updated_at: T("10"),
  ...extra,
});
const labeled = (hour, name = PUBLISH_LABEL, login = "owner") => ({
  event: "labeled",
  label: { name },
  actor: login === null ? undefined : { login },
  created_at: T(hour),
});

const FAKE_GH = `#!/usr/bin/env node
const fs = require("fs");
const dir = process.env.GH_FIXTURES;
fs.appendFileSync(dir + "/calls.log", process.argv.slice(2).join(" ") + "\\n");
if (process.env.GH_FAIL) { console.error("gh: boom"); process.exit(1); }
const endpoint = process.argv.slice(2).find((a) => a.startsWith("repos/")) || "";
const file = endpoint.endsWith("/events") ? "events.json" : endpoint.endsWith("/comments") ? "comments.json" : null;
if (!file) { console.error("gh: unexpected " + endpoint); process.exit(1); }
process.stdout.write(fs.readFileSync(dir + "/" + file, "utf8"));
`;

// Runs the guard with a fake gh. fixtures: { events, comments, fail }.
// With no fixtures, a valid owner notice for HEAD_SHA and a label added after it.
function runGuarded(dir, env, fixtures = {}) {
  const fx = mkdtempSync(join(tmpdir(), "publish-guard-gh-"));
  try {
    const events = fixtures.events ?? [labeled("11")];
    const comments = fixtures.comments ?? [notice(env.HEAD_SHA)];
    writeFileSync(join(fx, "events.json"), JSON.stringify(events));
    writeFileSync(join(fx, "comments.json"), JSON.stringify(comments));
    writeFileSync(join(fx, "gh"), FAKE_GH);
    chmodSync(join(fx, "gh"), 0o755);
    const r = spawnSync("node", [CLI], {
      cwd: dir,
      encoding: "utf8",
      env: {
        PATH: `${fx}:${process.env.PATH}`,
        GH_FIXTURES: fx,
        REPO: "owner/repo",
        PR_NUMBER: "7",
        ...(fixtures.fail ? { GH_FAIL: "1" } : {}),
        ...env,
      },
    });
    const calls = existsSync(join(fx, "calls.log"))
      ? readFileSync(join(fx, "calls.log"), "utf8")
      : "";
    return Object.assign(r, { calls });
  } finally {
    rmSync(fx, { recursive: true, force: true });
  }
}

const LABEL_ENV = (base, head) => ({
  BASE_SHA: base,
  HEAD_SHA: head,
  PR_LABELS: '["publish-approved"]',
});

// main: shared page + draft post (a published post when `published`).
// feature: publication commit, and the notice is for that commit.
function setupPublication({ published = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "publish-guard-"));
  git(dir, "init", "-q", "-b", "main");
  mkdirSync(join(dir, "src/content/blog"), { recursive: true });
  mkdirSync(join(dir, "src/pages"), { recursive: true });
  mkdirSync(join(dir, "src/assets/blog"), { recursive: true });
  mkdirSync(join(dir, "seo/contenido"), { recursive: true });
  const lines = Array.from({ length: 30 }, (_, i) => `line ${i + 1}`).join(
    "\n",
  );
  writeFileSync(join(dir, "src/pages/shared.astro"), `${lines}\n`);
  writeFileSync(join(dir, "src/assets/blog/a.jpg"), "cover-v1");
  writeFileSync(join(dir, "seo/contenido/calendario.md"), "v1\n");
  const body = (flag) =>
    `---\ntitle: A\ncover:\n  src: "../../assets/blog/a.jpg"\n${flag}---\n${lines}\n`;
  writeFileSync(join(dir, A), published ? body("") : body("draft: true\n"));
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  const base = git(dir, "rev-parse", "HEAD");
  git(dir, "checkout", "-q", "-b", "feature");
  writeFileSync(
    join(dir, A),
    published ? body("").replace("line 1\n", "line 1 edited\n") : body(""),
  );
  writeFileSync(
    join(dir, "src/pages/shared.astro"),
    `${lines.replace("line 1\n", "line 1 by the PR\n")}\n`,
  );
  git(dir, "commit", "-q", "-am", "publication");
  const head = git(dir, "rev-parse", "HEAD");
  return { dir, base, head, lines };
}

const cleanup = (dir) => rmSync(dir, { recursive: true, force: true });

test("AC6 NOTICE_MARKER and latestNotice read the first line of an owner, member or collaborator comment", () => {
  const head = "a".repeat(40);
  assert.match(`<!-- post-approval head=${head} -->`, NOTICE_MARKER);
  assert.doesNotMatch("<!-- post-approval head=abc -->", NOTICE_MARKER);
  assert.doesNotMatch(`x\n<!-- post-approval head=${head} -->`, NOTICE_MARKER);
  for (const association of ["OWNER", "MEMBER", "COLLABORATOR"])
    assert.deepEqual(
      latestNotice([notice(head, { author_association: association })]),
      { head, at: T("10") },
      association,
    );
  for (const association of ["NONE", "CONTRIBUTOR", "FIRST_TIMER", undefined])
    assert.equal(
      latestNotice([notice(head, { author_association: association })]),
      null,
      String(association),
    );
  assert.equal(latestNotice([]), null);
  assert.equal(
    latestNotice([{ ...notice(head), body: "something else" }]),
    null,
  );
});

test("AC6 latestNotice takes the latest notice and its last edit", () => {
  const first = "1".repeat(40);
  const second = "2".repeat(40);
  const found = latestNotice([
    notice(first, { created_at: T("08"), updated_at: T("09") }),
    notice(second, { created_at: T("10"), updated_at: T("12") }),
  ]);
  assert.deepEqual(found, { head: second, at: T("12") });
});

test("AC7 labelProblem needs a notice and a label added after its last edit", () => {
  const n = { head: "a".repeat(40), at: T("10") };
  assert.equal(
    labelProblem({ labelEvents: [labeled("11")], notice: n, owner: "owner" }),
    null,
  );
  assert.match(
    labelProblem({ labelEvents: [labeled("09")], notice: n, owner: "owner" }),
    /older than the notice/,
  );
  assert.match(
    labelProblem({ labelEvents: [labeled("10")], notice: n, owner: "owner" }),
    /older than the notice/,
  );
  assert.match(
    labelProblem({ labelEvents: [], notice: n, owner: "owner" }),
    /label/,
  );
  assert.match(
    labelProblem({
      labelEvents: [labeled("11")],
      notice: null,
      owner: "owner",
    }),
    /no approval notice/,
  );
  // another label, or a label withdrawn later, does not count
  assert.match(
    labelProblem({
      labelEvents: [labeled("11", "pr-approved")],
      notice: n,
      owner: "owner",
    }),
    /label/,
  );
  assert.match(
    labelProblem({
      labelEvents: [
        labeled("11"),
        {
          event: "unlabeled",
          label: { name: PUBLISH_LABEL },
          created_at: T("12"),
        },
      ],
      notice: n,
      owner: "owner",
    }),
    /label/,
  );
  // added, withdrawn and added again after the notice
  assert.equal(
    labelProblem({
      labelEvents: [
        labeled("09"),
        {
          event: "unlabeled",
          label: { name: PUBLISH_LABEL },
          created_at: T("10"),
        },
        labeled("13"),
      ],
      notice: n,
      owner: "owner",
    }),
    null,
  );
});

test("parseJsonStream reads one array, several pages and one object per line", () => {
  assert.deepEqual(parseJsonStream('[{"a":1}]'), [{ a: 1 }]);
  assert.deepEqual(parseJsonStream('[{"a":"}]"}][{"b":2}]'), [
    { a: "}]" },
    { b: 2 },
  ]);
  assert.deepEqual(parseJsonStream('{"a":1}\n{"b":2}\n'), [{ a: 1 }, { b: 2 }]);
  assert.deepEqual(parseJsonStream(""), []);
  assert.throws(() => parseJsonStream("[{"));
});

test("AC6 SCpublish-approval-guard-2 checkPublishApproval needs the approval whenever the label is the only proof", () => {
  const changes = [{ path: A, before: draft, after: flipped }];
  const missing = checkPublishApproval({ changes, labels: [PUBLISH_LABEL] });
  assert.equal(missing.ok, false);
  const stale = checkPublishApproval({
    changes,
    labels: [PUBLISH_LABEL],
    approval: { ok: false, reason: "the approval is older than the notice" },
  });
  assert.equal(stale.ok, false);
  assert.match(stale.message, /older than the notice/);
  assert.ok(stale.message.includes(A));
  assert.equal(
    checkPublishApproval({ changes, labels: [], approval: { ok: true } }).ok,
    false,
  );
});

test("AC6 SCpublish-approval-guard-2: the label, after the last notice, with the content of the head exits 0", () => {
  const { dir, base, head } = setupPublication();
  try {
    const r = runGuarded(dir, LABEL_ENV(base, head));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.calls, /repos\/owner\/repo\/issues\/7\/events/);
    assert.match(r.calls, /repos\/owner\/repo\/issues\/7\/comments/);
  } finally {
    cleanup(dir);
  }
});

test("AC6 SCpublish-approval-guard-1: published without the label exits 1 without asking GitHub", () => {
  const { dir, base, head } = setupPublication();
  try {
    const r = runGuarded(dir, {
      ...LABEL_ENV(base, head),
      PR_LABELS: '["pr-approved"]',
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /src\/content\/blog\/a\.md/);
    assert.match(r.stderr, /publish-approved/);
    assert.equal(r.calls, "");
  } finally {
    cleanup(dir);
  }
});

test("AC6 SCpublish-approval-guard-3: nothing published and no labels exits 0 and never calls gh", () => {
  const { dir, base, head } = setupRepo(draft + "more\n");
  try {
    const r = runGuarded(
      dir,
      { BASE_SHA: base, HEAD_SHA: head, PR_LABELS: "[]" },
      { fail: true },
    );
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.calls, "");
  } finally {
    cleanup(dir);
  }
});

test("AC6 SCpublish-approval-guard-4: missing commits exit non-zero with a usage message", () => {
  const { dir, base } = setupRepo(flipped);
  try {
    const r = runGuarded(dir, { BASE_SHA: base });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /BASE_SHA and HEAD_SHA are required/);
  } finally {
    cleanup(dir);
  }
});

test("AC7 SCpublish-approval-guard-5: a label from before the notice, or a notice edited after it, exits 1", () => {
  const { dir, base, head } = setupPublication();
  try {
    const before = runGuarded(dir, LABEL_ENV(base, head), {
      events: [labeled("09")],
    });
    assert.equal(before.status, 1);
    assert.match(before.stderr, /older than the notice/);
    const edited = runGuarded(dir, LABEL_ENV(base, head), {
      events: [labeled("11")],
      comments: [notice(head, { updated_at: T("12") })],
    });
    assert.equal(edited.status, 1);
    assert.match(edited.stderr, /older than the notice/);
    const second = runGuarded(dir, LABEL_ENV(base, head), {
      events: [labeled("11")],
      comments: [
        notice(head),
        notice(head, { created_at: T("13"), updated_at: T("13") }),
      ],
    });
    assert.equal(second.status, 1);
  } finally {
    cleanup(dir);
  }
});

test("AC13 SCpublish-approval-guard-6: the post, its cover or another page changed after the notice exits 1 and names the files", () => {
  for (const [file, content, expected] of [
    [A, null, "src/content/blog/a.md"],
    ["src/assets/blog/a.jpg", "cover-v2", "src/assets/blog/a.jpg"],
    ["src/pages/shared.astro", "other\n", "src/pages/shared.astro"],
    ["src/pages/new.astro", "new\n", "src/pages/new.astro"],
    ["public/llms.txt", "x\n", "public/llms.txt"],
    ["astro.config.mjs", "export default {};\n", "astro.config.mjs"],
    ["tailwind.config.mjs", "export default {};\n", "tailwind.config.mjs"],
  ]) {
    const { dir, base, head } = setupPublication();
    try {
      mkdirSync(join(dir, "public"), { recursive: true });
      writeFileSync(
        join(dir, file),
        content ??
          readFileSync(join(dir, A), "utf8").replace("line 5", "line five"),
      );
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "after the notice");
      const newHead = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, newHead), {
        comments: [notice(head)],
      });
      assert.equal(r.status, 1, `${file}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stderr.includes(expected), `${file}: ${r.stderr}`);
      assert.match(r.stderr, /approve again/);
    } finally {
      cleanup(dir);
    }
  }
});

test("AC13 SCpublish-approval-guard-7: bringing the branch up to date after the approval exits 0", () => {
  const { dir, base, head, lines } = setupPublication();
  try {
    // develop moves on: other lines of a file the PR also changes
    git(dir, "checkout", "-q", "main");
    writeFileSync(
      join(dir, "src/pages/shared.astro"),
      `${lines.replace("line 25", "line 25 by develop")}\n`,
    );
    git(dir, "commit", "-q", "-am", "develop moves on");
    const develop = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "-q", "feature");
    git(dir, "merge", "-q", "--no-edit", develop);
    const merged = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(develop, merged), {
      comments: [notice(head)],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    void base;
  } finally {
    cleanup(dir);
  }
});

test("AC13 SCpublish-approval-guard-7: a merge of develop that changes the post itself exits 1", () => {
  const { dir, head, lines } = setupPublication({ published: true });
  try {
    git(dir, "checkout", "-q", "main");
    const post = readFileSync(join(dir, A), "utf8");
    writeFileSync(join(dir, A), post.replace("line 25", "line 25 by develop"));
    git(dir, "commit", "-q", "-am", "develop edits the post");
    const develop = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "-q", "feature");
    git(dir, "merge", "-q", "--no-edit", develop);
    const merged = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(develop, merged), {
      comments: [notice(head)],
    });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(A), r.stderr);
    void lines;
  } finally {
    cleanup(dir);
  }
});

test("AC6 SCpublish-approval-guard-8: a missing notice, an unknown commit, a merge that cannot be rebuilt or GitHub failing exits non-zero with the reason", () => {
  const { dir, base, head } = setupPublication();
  try {
    const none = runGuarded(dir, LABEL_ENV(base, head), { comments: [] });
    assert.equal(none.status, 1);
    assert.match(none.stderr, /no approval notice/);
    const unknown = runGuarded(dir, LABEL_ENV(base, head), {
      comments: [notice("f".repeat(40))],
    });
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /not in the repository/);
    const down = runGuarded(dir, LABEL_ENV(base, head), { fail: true });
    assert.equal(down.status, 1);
    assert.match(down.stderr, /GitHub/);
    const noEnv = runGuarded(dir, {
      ...LABEL_ENV(base, head),
      REPO: "",
      PR_NUMBER: "",
    });
    assert.equal(noEnv.status, 1);
    assert.match(noEnv.stderr, /REPO and PR_NUMBER/);
  } finally {
    cleanup(dir);
  }
});

test("AC6 SCpublish-approval-guard-9: a comment with the marker from a stranger is ignored", () => {
  const { dir, base, head } = setupPublication();
  try {
    const only = runGuarded(dir, LABEL_ENV(base, head), {
      comments: [notice(head, { author_association: "NONE" })],
    });
    assert.equal(only.status, 1);
    assert.match(only.stderr, /no approval notice/);
    // a later stranger comment does not replace the owner's notice
    const later = runGuarded(dir, LABEL_ENV(base, head), {
      comments: [
        notice(head),
        notice("0".repeat(40), {
          author_association: "NONE",
          created_at: T("12"),
          updated_at: T("12"),
        }),
      ],
    });
    assert.equal(later.status, 0, later.stdout + later.stderr);
  } finally {
    cleanup(dir);
  }
});

test("AC13 SCpublish-approval-guard-10: files outside the site changed after the approval exit 0", () => {
  const { dir, base, head } = setupPublication();
  try {
    writeFileSync(join(dir, "seo/contenido/calendario.md"), "v2\n");
    mkdirSync(join(dir, "tests"), { recursive: true });
    writeFileSync(join(dir, "tests/x.test.js"), "// x\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "outside the site");
    const newHead = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(base, newHead), {
      comments: [notice(head)],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally {
    cleanup(dir);
  }
});

test("AC6 the notice commit can be the head itself and a revised post is covered too", () => {
  const { dir, base, head } = setupPublication({ published: true });
  try {
    const ok = runGuarded(dir, LABEL_ENV(base, head));
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /revises a published post/);
  } finally {
    cleanup(dir);
  }
});

// ---------------------------------------------- NRD-755 security review

test("labelProblem fails closed when the actor of the label is not the owner or is unknown", () => {
  const n = { head: "a".repeat(40), at: T("10") };
  const args = (event) => ({ labelEvents: [event], notice: n, owner: "owner" });
  assert.equal(labelProblem(args(labeled("11", PUBLISH_LABEL, "OWNER"))), null);
  assert.match(
    labelProblem(args(labeled("11", PUBLISH_LABEL, "stranger"))),
    /owner/,
  );
  assert.match(labelProblem(args(labeled("11", PUBLISH_LABEL, null))), /owner/);
  assert.match(
    labelProblem({ labelEvents: [labeled("11")], notice: n, owner: "" }),
    /owner/,
  );
});

test("labelProblem fails closed when a comment was deleted after the label", () => {
  const n = { head: "a".repeat(40), at: T("10") };
  const deleted = (hour) => ({ event: "comment_deleted", created_at: T(hour) });
  assert.match(
    labelProblem({
      labelEvents: [labeled("11"), deleted("12")],
      notice: n,
      owner: "owner",
    }),
    /deleted/,
  );
  assert.equal(
    labelProblem({
      labelEvents: [deleted("09"), labeled("11")],
      notice: n,
      owner: "owner",
    }),
    null,
  );
});

test("AC7 the guard exits 1 when a non-owner added the label or a comment was deleted after it", () => {
  const { dir, base, head } = setupPublication();
  try {
    const other = runGuarded(dir, LABEL_ENV(base, head), {
      events: [labeled("11", PUBLISH_LABEL, "someone-else")],
    });
    assert.equal(other.status, 1);
    assert.match(other.stderr, /owner/);
    const gone = runGuarded(dir, LABEL_ENV(base, head), {
      events: [
        labeled("11"),
        { event: "comment_deleted", created_at: T("12") },
      ],
    });
    assert.equal(gone.status, 1);
    assert.match(gone.stderr, /deleted/);
  } finally {
    cleanup(dir);
  }
});

test("AC13 a change to a build input after the notice exits 1", () => {
  for (const file of [
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "tsconfig.json",
    ".npmrc",
    "netlify.toml",
    "scripts/build-step.mjs",
    "patches/x.patch",
  ]) {
    const { dir, base, head } = setupPublication();
    try {
      mkdirSync(join(dir, file, ".."), { recursive: true });
      writeFileSync(join(dir, file), "changed\n");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "build input");
      const newHead = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, newHead), {
        comments: [notice(head)],
      });
      assert.equal(r.status, 1, `${file}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stderr.includes(file), `${file}: ${r.stderr}`);
    } finally {
      cleanup(dir);
    }
  }
});

test("AC13 a cover that is not a regular file under src, or a cover in a form that is not the canonical one, exits 1", () => {
  const cases = {
    missing: '  src: "../../assets/blog/none.jpg"',
    outside: '  src: "../../../package.json"',
    magic: '  src: "../../assets/blog/:(glob)*.jpg"',
    folder: '  src: "../../assets/blog"',
  };
  for (const [name, line] of Object.entries(cases)) {
    const { dir, base } = setupPublication();
    try {
      writeFileSync(join(dir, "package.json"), "{}\n");
      const post = readFileSync(join(dir, A), "utf8").replace(
        '  src: "../../assets/blog/a.jpg"',
        line,
      );
      writeFileSync(join(dir, A), post);
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", name);
      const head = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, head));
      assert.equal(r.status, 1, `${name}: ${r.stdout}${r.stderr}`);
      assert.match(r.stderr, /cover/);
    } finally {
      cleanup(dir);
    }
  }
  const { dir, base } = setupPublication();
  try {
    const post = readFileSync(join(dir, A), "utf8").replace(
      'cover:\n  src: "../../assets/blog/a.jpg"',
      'cover: { src: "../../assets/blog/a.jpg" }',
    );
    writeFileSync(join(dir, A), post);
    git(dir, "commit", "-q", "-am", "flow style");
    const head = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(base, head));
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /cover/);
  } finally {
    cleanup(dir);
  }
});

// ---------------------------------------------- NRD-755 second review

test("AC13 the whole tree counts except the folders that never reach the site", () => {
  for (const file of [
    ".pnpmfile.cjs",
    "postcss.config.cjs",
    "astro.config.ts",
    "tailwind.config.cjs",
    ".env.production",
    ".nvmrc",
    ".node-version",
    "netlify/functions/x.mjs",
    "something-new/file.txt",
    "docs/x.md",
    "seo/other.md",
    "odd/x.md",
    "openspec/x.md",
    ".claude/x.md",
    ".github/x.yml",
    "README.md",
  ]) {
    const { dir, base, head } = setupPublication();
    try {
      mkdirSync(join(dir, file, ".."), { recursive: true });
      writeFileSync(join(dir, file), "changed\n");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "build input");
      const newHead = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, newHead), {
        comments: [notice(head)],
      });
      assert.equal(r.status, 1, `${file}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stderr.includes(file), `${file}: ${r.stderr}`);
    } finally {
      cleanup(dir);
    }
  }
  for (const file of ["seo/contenido/calendario.md", "tests/x.js"]) {
    const { dir, base, head } = setupPublication();
    try {
      mkdirSync(join(dir, file, ".."), { recursive: true });
      writeFileSync(join(dir, file), "changed\n");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "outside");
      const newHead = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, newHead), {
        comments: [notice(head)],
      });
      assert.equal(r.status, 0, `${file}: ${r.stdout}${r.stderr}`);
    } finally {
      cleanup(dir);
    }
  }
});

test("AC13 a post with no frontmatter or no cover cannot be approved", () => {
  for (const [name, post] of [
    ["no cover", "---\ntitle: A\n---\nBody\n"],
    ["no frontmatter", "Body only\n"],
  ]) {
    const { dir, base } = setupPublication();
    try {
      writeFileSync(join(dir, A), post);
      git(dir, "commit", "-q", "-am", name);
      const head = git(dir, "rev-parse", "HEAD");
      const r = runGuarded(dir, LABEL_ENV(base, head));
      assert.equal(r.status, 1, `${name}: ${r.stdout}${r.stderr}`);
      assert.match(r.stderr, /cover/);
    } finally {
      cleanup(dir);
    }
  }
});

test("AC7 labelProblem fails closed when a collaborator comment was edited at or after the label", () => {
  const n = { head: "a".repeat(40), at: T("10") };
  const comment = (association, created, updated) => ({
    body: "any text, no marker",
    author_association: association,
    created_at: created,
    updated_at: updated,
  });
  const check = (comments) =>
    labelProblem({
      labelEvents: [labeled("11")],
      notice: n,
      owner: "owner",
      comments,
    });
  assert.match(check([comment("OWNER", T("09"), T("12"))]), /edited/);
  assert.match(check([comment("COLLABORATOR", T("09"), T("11"))]), /edited/);
  assert.equal(check([comment("OWNER", T("09"), T("10"))]), null);
  assert.equal(check([comment("OWNER", T("12"), T("12"))]), null);
  assert.equal(check([comment("NONE", T("09"), T("12"))]), null);
});

test("AC7 the guard exits 1 when an owner comment was edited after the label", () => {
  const { dir, base, head } = setupPublication();
  try {
    const r = runGuarded(dir, LABEL_ENV(base, head), {
      comments: [
        notice(head),
        {
          body: "gracias",
          author_association: "OWNER",
          created_at: T("10"),
          updated_at: T("12"),
        },
      ],
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /edited/);
  } finally {
    cleanup(dir);
  }
});

// ---------------------------------------------- NRD-755 third review

test("AC13 a site file moved into an exempt folder after the notice exits 1", () => {
  const { dir, base, head } = setupPublication();
  try {
    mkdirSync(join(dir, "docs"), { recursive: true });
    git(dir, "mv", "src/pages/shared.astro", "docs/shared.astro");
    git(dir, "commit", "-q", "-m", "move");
    const newHead = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(base, newHead), {
      comments: [notice(head)],
    });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes("src/pages/shared.astro"), r.stderr);
  } finally {
    cleanup(dir);
  }
});

test("AC13 a symlink anywhere at the head exits 1", () => {
  const { dir, base, head } = setupPublication();
  try {
    mkdirSync(join(dir, "docs"), { recursive: true });
    symlinkSync("../../docs", join(dir, "src/pages/linked"));
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "symlink");
    const newHead = git(dir, "rev-parse", "HEAD");
    const r = runGuarded(dir, LABEL_ENV(base, newHead), {
      comments: [notice(head)],
    });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /symlink|link/);
  } finally {
    cleanup(dir);
  }
});

// ---------------------------------------------- NRD-755 sixth review

test("AC13 a site file that refers to the calendar exits 1, whatever the form of the reference", () => {
  for (const [file, text] of [
    [
      "src/pages/rel.astro",
      'import c from "../../seo/contenido/calendario.md?raw";\n',
    ],
    [
      "src/pages/glob.astro",
      'const all = import.meta.glob("/seo/contenido/*.md");\n',
    ],
    [
      "src/pages/alias.astro",
      'import c from "@/../seo/contenido/calendario.md";\n',
    ],
    ["public/note.txt", "see seo/contenido/calendario.md\n"],
    [
      "astro.config.mjs",
      'import { readFileSync } from "node:fs"; readFileSync("calendario.md");\n',
    ],
  ]) {
    const repo = setupPublication();
    try {
      mkdirSync(join(repo.dir, file, ".."), { recursive: true });
      writeFileSync(join(repo.dir, file), text);
      git(repo.dir, "add", "-A");
      git(repo.dir, "commit", "-q", "-m", "reference");
      const noticed = git(repo.dir, "rev-parse", "HEAD");
      writeFileSync(join(repo.dir, "seo/contenido/calendario.md"), "v2\n");
      git(repo.dir, "commit", "-q", "-am", "calendar changes");
      const newHead = git(repo.dir, "rev-parse", "HEAD");
      const r = runGuarded(repo.dir, LABEL_ENV(repo.base, newHead), {
        comments: [notice(noticed)],
      });
      assert.equal(r.status, 1, `${file}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stderr.includes(file), `${file}: ${r.stderr}`);
    } finally {
      cleanup(repo.dir);
    }
  }
});

test("AC13 a binary-looking site file that refers to the calendar is also found", () => {
  const repo = setupPublication();
  try {
    writeFileSync(
      join(repo.dir, "public/blob.bin"),
      Buffer.concat([
        Buffer.from([0, 1, 2, 0]),
        Buffer.from("seo/contenido/calendario.md"),
      ]),
      { flag: "w" },
    );
  } catch {
    mkdirSync(join(repo.dir, "public"), { recursive: true });
    writeFileSync(
      join(repo.dir, "public/blob.bin"),
      Buffer.concat([
        Buffer.from([0, 1, 2, 0]),
        Buffer.from("seo/contenido/calendario.md"),
      ]),
    );
  }
  try {
    git(repo.dir, "add", "-A");
    git(repo.dir, "commit", "-q", "-m", "binary reference");
    const noticed = git(repo.dir, "rev-parse", "HEAD");
    writeFileSync(join(repo.dir, "seo/contenido/calendario.md"), "v2\n");
    git(repo.dir, "commit", "-q", "-am", "calendar changes");
    const newHead = git(repo.dir, "rev-parse", "HEAD");
    const r = runGuarded(repo.dir, LABEL_ENV(repo.base, newHead), {
      comments: [notice(noticed)],
    });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes("public/blob.bin"), r.stderr);
  } finally {
    cleanup(repo.dir);
  }
});
