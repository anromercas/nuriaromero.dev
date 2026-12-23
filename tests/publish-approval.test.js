import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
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
} from "../scripts/lib/publish-approval.mjs";

const CLI = resolve("scripts/check-publish-approval.mjs");
const draft = "---\ntitle: A\ndraft: true\n---\nBody\n";
const flipped = "---\ntitle: A\ndraft: false\n---\nBody\n";
const removed = "---\ntitle: A\n---\nBody\n";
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
  const approved = checkPublishApproval({ changes, labels: [PUBLISH_LABEL] });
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
  const ok = checkPublishApproval({ changes, labels: [PUBLISH_LABEL] });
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
    const r = runCli(dir, {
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
    const r = runCli(dir, {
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
      const ok = runCli(dir, {
        BASE_SHA: base,
        HEAD_SHA: head,
        PR_LABELS: '["publish-approved"]',
      });
      assert.equal(ok.status, 0, ok.stderr);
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
