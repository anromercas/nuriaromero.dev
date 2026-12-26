// CLI of the publish approval guard (ADR 0021, ADR 0024).
// Env: BASE_SHA, HEAD_SHA, PR_LABELS (JSON array); REPO and PR_NUMBER (with
// GH_TOKEN) to read the approval notice and the label events through `gh api`.
// Exit: 0 ok, 1 blocked, 2 usage/git error.
import { execFileSync } from "node:child_process";
import { posix } from "node:path";
import {
  PUBLISH_LABEL,
  checkPublishApproval,
  isBlogPost,
  labelProblem,
  latestNotice,
  parseJsonStream,
  parseLabels,
  publishedPosts,
} from "./lib/publish-approval.mjs";

// Site files: what the owner sees on the public site (ADR 0024).
const SITE_PATHS = ["src", "public", "astro.config.mjs", "tailwind.config.mjs"];

class GitError extends Error {}

function git(...args) {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    const first = String(error.stderr ?? error.message)
      .split("\n")[0]
      .trim();
    throw new GitError(
      `Publish approval guard: git ${args[0]} failed: ${first}`,
    );
  }
}

const {
  BASE_SHA: base,
  HEAD_SHA: head,
  PR_LABELS: rawLabels,
  REPO: repo,
  PR_NUMBER: prNumber,
} = process.env;

function ghList(endpoint) {
  try {
    const out = execFileSync("gh", ["api", endpoint, "--paginate"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
    return parseJsonStream(out);
  } catch (error) {
    const first = String(error.stderr ?? error.message)
      .split("\n")[0]
      .trim();
    return { failed: `GitHub did not answer for ${endpoint}: ${first}` };
  }
}

// Cover of a post: `cover.src` of its frontmatter, relative to the post.
function coverOf(path, source) {
  const match =
    /^cover:[ \t]*\r?\n(?:[ \t]+.*\r?\n)*?[ \t]+src:[ \t]*["']?([^"'\r\n]+)/m.exec(
      source,
    );
  return match ? posix.join(posix.dirname(path), match[1].trim()) : null;
}

/**
 * Whether the label still covers what the owner was shown: it was added after
 * the last edit of the latest notice and the site files at the head are those
 * of the commit in that notice. Every doubt is a failure with its reason.
 */
function readApproval(mergeBase, published) {
  if (!repo || !prNumber)
    return {
      ok: false,
      reason:
        "REPO and PR_NUMBER are required to read the approval notice from GitHub",
    };
  const events = ghList(`repos/${repo}/issues/${prNumber}/events`);
  if (events.failed) return { ok: false, reason: events.failed };
  const comments = ghList(`repos/${repo}/issues/${prNumber}/comments`);
  if (comments.failed) return { ok: false, reason: comments.failed };

  const notice = latestNotice(comments);
  const problem = labelProblem({ labelEvents: events, notice });
  if (problem) return { ok: false, reason: problem };

  try {
    git("cat-file", "-e", `${notice.head}^{commit}`);
  } catch {
    return {
      ok: false,
      reason: `commit ${notice.head} of the notice is not in the repository`,
    };
  }

  // What the notice commit plus the current develop give, merged only in the
  // object database: bringing the branch up to date adds no difference.
  let tree;
  try {
    tree = git("merge-tree", "--write-tree", notice.head, mergeBase)
      .split("\n")[0]
      .trim();
  } catch {
    return {
      ok: false,
      reason: `the notice commit ${notice.head} cannot be merged with the base to compare it with the head`,
    };
  }
  const changed = new Set(
    git("diff", "--name-only", tree, head, "--", ...SITE_PATHS)
      .split("\n")
      .filter(Boolean),
  );

  // The listed posts and their covers must be those of the notice, with no
  // exception for what arrived by merging develop.
  const watched = [];
  for (const { path } of published) {
    if (!isBlogPost(path)) continue;
    watched.push(path);
    try {
      const cover = coverOf(path, git("show", `${head}:${path}`));
      if (cover) watched.push(cover);
    } catch {
      // special files have no readable content: the diff below still sees them
    }
  }
  if (watched.length)
    for (const file of git(
      "diff",
      "--name-only",
      notice.head,
      head,
      "--",
      ...watched,
    )
      .split("\n")
      .filter(Boolean))
      changed.add(file);

  if (changed.size)
    return {
      ok: false,
      reason: `the content changed after the notice (${[...changed].sort().join(", ")}); the owner has to approve again`,
    };
  return { ok: true };
}
if (!base || !head) {
  console.error(
    "Publish approval guard: BASE_SHA and HEAD_SHA are required (pull_request event).",
  );
  process.exit(2);
}

try {
  const mergeBase = git("merge-base", base, head).trim();
  const tokens = git(
    "diff",
    "--raw",
    "-z",
    "-M",
    "--diff-filter=d",
    mergeBase,
    head,
    "--",
    "src/content/blog",
  )
    .split("\0")
    .filter((token) => token !== "");

  // Entries: ":<srcmode> <dstmode> <srcsha> <dstsha> <status>", then the path
  // (two paths for renames and copies).
  const changes = [];
  for (let i = 0; i < tokens.length;) {
    const [rawSrcMode, dstMode, , , status] = tokens[i++].split(/\s+/);
    const srcMode = rawSrcMode.replace(/^:/, "");
    const twoPaths = status.startsWith("R") || status.startsWith("C");
    const oldPath = twoPaths ? tokens[i++] : null;
    const path = tokens[i++];
    if (dstMode !== "100644" && dstMode !== "100755") {
      changes.push({ path, before: null, after: null, special: true });
      continue;
    }
    const sourcePath = oldPath ?? path;
    // Trust the previous content only when the source is a regular blog post;
    // anything else (A, T, other folders, symlinks) reads as a new file.
    const trusted =
      status !== "A" &&
      !status.startsWith("T") &&
      isBlogPost(sourcePath) &&
      (srcMode === "100644" || srcMode === "100755");
    changes.push({
      path,
      before: trusted ? git("show", `${mergeBase}:${sourcePath}`) : null,
      after: git("show", `${head}:${path}`),
    });
  }

  const labels = parseLabels(rawLabels);
  const published = publishedPosts(changes);
  const approval =
    published.length > 0 && labels.includes(PUBLISH_LABEL)
      ? readApproval(mergeBase, published)
      : undefined;
  const result = checkPublishApproval({ changes, labels, approval });
  (result.ok ? console.log : console.error)(result.message);
  process.exit(result.ok ? 0 : 1);
} catch (error) {
  if (error instanceof GitError) {
    console.error(error.message);
    process.exit(2);
  }
  throw error;
}
