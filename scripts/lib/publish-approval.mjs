// Pure core of the publish approval guard (ADR 0021, ADR 0024): which blog
// posts a PR makes published, and whether the owner's label is present and
// still covers what she was shown in the last approval notice.
import { isDraft, wasDraft } from "./blog-posts.mjs";

export const PUBLISH_LABEL = "publish-approved";

// Fail-closed: the collection loads subdirectories and several markdown
// extensions, so every path under the blog folder counts except plain images.
export function isBlogPost(path) {
  return (
    path.startsWith("src/content/blog/") &&
    !/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(path)
  );
}

/** changes: [{ path, before: string | null, after: string | null, special?: boolean }] */
export function publishedPosts(changes) {
  const posts = [];
  for (const { path, before, after, special } of changes) {
    if (special) {
      // Symlinks and gitlinks cannot be read as a draft: always need the label.
      posts.push({ path, reason: "special-file" });
      continue;
    }
    if (!isBlogPost(path) || after === null) continue;
    if (isDraft(after)) continue;
    if (before !== null && !wasDraft(before)) {
      // Already published at the merge base: only a content change counts (ADR 0022).
      if (before !== after) posts.push({ path, reason: "revised" });
      continue;
    }
    const reason =
      before === null
        ? "new"
        : /^draft:\s*false\s*$/m.test(after)
          ? "flipped"
          : "draft-removed";
    posts.push({ path, reason });
  }
  return posts;
}

export function parseLabels(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((name) => typeof name === "string")
      : [];
  } catch {
    return [];
  }
}

// First line of the approval notice: the commit it describes (ADR 0024).
export const NOTICE_MARKER = /^<!-- post-approval head=([0-9a-f]{40}) -->$/;
const NOTICE_AUTHORS = ["OWNER", "MEMBER", "COLLABORATOR"];
const time = (value) => Date.parse(value ?? "");

/**
 * The latest approval notice among the comments of the PR: a comment of an
 * owner, member or collaborator whose first line is the marker.
 * Returns { head, at } (at = last edit) or null.
 */
export function latestNotice(comments) {
  let found = null;
  let foundAt = -Infinity;
  for (const comment of comments ?? []) {
    if (!NOTICE_AUTHORS.includes(comment?.author_association)) continue;
    const match = NOTICE_MARKER.exec(
      String(comment.body ?? "").split(/\r?\n/)[0],
    );
    if (!match) continue;
    const created = time(comment.created_at);
    if (Number.isNaN(created) || created < foundAt) continue;
    foundAt = created;
    found = { head: match[1], at: comment.updated_at ?? comment.created_at };
  }
  return found;
}

/**
 * Whether the label was added after the last edit of the notice.
 * labelEvents: events of the PR (`labeled` and `unlabeled`, with `label.name`
 * and `created_at`), oldest first. Returns a reason, or null.
 */
export function labelProblem({ labelEvents, notice, owner, comments }) {
  if (!notice)
    return "there is no approval notice from the owner, a member or a collaborator";
  let addedAt = null;
  let actor = null;
  for (const event of labelEvents ?? []) {
    if (event?.label?.name !== PUBLISH_LABEL) continue;
    if (event.event === "labeled") {
      addedAt = event.created_at;
      actor = event.actor?.login ?? null;
    } else if (event.event === "unlabeled") addedAt = null;
  }
  if (addedAt === null)
    return `the label "${PUBLISH_LABEL}" is not in the events of the PR`;
  // Known limit (ADR 0024): agents act under the owner's account, so this
  // check cannot tell her from them; it only rules out anyone else.
  if (
    !owner ||
    typeof actor !== "string" ||
    actor.toLowerCase() !== owner.toLowerCase()
  )
    return `the label was not added by the owner (${actor ?? "unknown actor"}, expected ${owner || "an owner login"})`;
  const added = time(addedAt);
  const edited = time(notice.at);
  if (Number.isNaN(added) || Number.isNaN(edited))
    return "the time of the label or of the notice cannot be read";
  // A deleted comment could leave an older notice as the latest one.
  const deleted = (labelEvents ?? []).find(
    (e) => e?.event === "comment_deleted" && time(e.created_at) > added,
  );
  if (deleted)
    return "a comment was deleted after the label was added, so the latest notice cannot be trusted";
  if (added <= edited)
    return `the approval is older than the notice (label ${addedAt}, notice ${notice.at}); the owner has to add the label again`;
  // A comment of a collaborator edited from the label on could have changed
  // what the owner read, with or without the marker.
  const edit = (comments ?? []).find(
    (c) =>
      NOTICE_AUTHORS.includes(c?.author_association) &&
      c.updated_at !== c.created_at &&
      time(c.updated_at) >= added,
  );
  if (edit)
    return `a comment of the owner, a member or a collaborator was edited at ${edit.updated_at}, after the label was added`;
  return null;
}

/** Values of a gh --paginate output: arrays one after another, or one object per line. */
export function parseJsonStream(text) {
  const values = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "[" || char === "{") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (char === "]" || char === "}") {
      depth -= 1;
      if (depth < 0) throw new Error("unbalanced JSON");
      if (depth === 0) {
        const value = JSON.parse(text.slice(start, i + 1));
        if (Array.isArray(value)) values.push(...value);
        else values.push(value);
      }
    } else if (depth === 0 && !/\s/.test(char)) {
      throw new Error("unexpected text between JSON values");
    }
  }
  if (depth !== 0 || inString) throw new Error("incomplete JSON");
  return values;
}

/**
 * approval: { ok, reason }, read only when a post is listed and the PR has the
 * label (ADR 0024). A label without an approval that holds does not pass.
 */
export function checkPublishApproval({ changes, labels, approval }) {
  const published = publishedPosts(changes);
  if (published.length === 0) {
    return {
      ok: true,
      published,
      message:
        "Publish approval guard: no blog post is published or revised in this PR.",
    };
  }
  const labelled = labels.includes(PUBLISH_LABEL);
  const ok = labelled && approval?.ok === true;
  const reason = approval?.reason ?? "the approval was not checked";
  const message = published
    .map(({ path, reason: how }) => {
      const what =
        how === "revised"
          ? `${path} revises a published post`
          : `${path} goes from draft to published (${how})`;
      if (ok)
        return `Publish approval guard: ${what}, approved by the GitHub label "${PUBLISH_LABEL}".`;
      if (labelled)
        return `Publish approval guard: ${what}, and the GitHub label "${PUBLISH_LABEL}" does not cover it: ${reason}.`;
      return `Publish approval guard: ${what} and the PR lacks the GitHub label "${PUBLISH_LABEL}". Only the owner adds it.`;
    })
    .join("\n");
  return { ok, published, message };
}
