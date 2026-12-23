// Reads the title and draft flag of every blog post (src/content/blog/*.md|mdx).
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { REPO_ROOT, repoPath } from "./repo-root.mjs";

export const DEFAULT_POSTS_DIR = join(REPO_ROOT, "src/content/blog");

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

// Frontmatter body of a post; a leading BOM does not hide it (YAML and Astro
// read such files normally).
function frontmatterOf(source) {
  return FRONTMATTER.exec(source.replace(/^\uFEFF/, ""))?.[1];
}

/**
 * True only when the frontmatter has exactly one `draft` key and it is the
 * literal `true` (optionally followed by a comment). Anything else (no
 * frontmatter, `True`, quoted values, duplicate keys) reads as published, so
 * callers that guard publication fail closed.
 */
export function isDraft(source) {
  const frontmatter = FRONTMATTER.exec(source)?.[1];
  if (frontmatter === undefined) return false;
  const lines = frontmatter
    .split(/\r?\n/)
    .filter((line) => /^draft\s*:/.test(line));
  return lines.length === 1 && /^draft:[ \t]*true[ \t]*(#.*)?$/.test(lines[0]);
}

/**
 * Lenient reading for the "before" side of a guard: a `draft` line that is not
 * the strict `draft: false` counts as draft, so a later flip still needs the
 * owner's label. No `draft` key or no frontmatter reads as published.
 */
export function wasDraft(source) {
  const frontmatter = frontmatterOf(source);
  if (frontmatter === undefined) return false;
  // A quoted key ("draft": true) is the same key for YAML, so it counts too.
  const lines = frontmatter
    .split(/\r?\n/)
    .filter((line) => /^(["']?)draft\1\s*:/.test(line));
  if (lines.length === 0) return false;
  return !(
    lines.length === 1 && /^draft:[ \t]*false[ \t]*(#.*)?$/.test(lines[0])
  );
}

/**
 * Reads every post of `dir`. `draft` follows the lenient `wasDraft` (anything
 * not clearly published counts as draft) and `source` is the file path
 * relative to `root` (the repository root by default), or its full path when
 * outside it, always with `/`.
 */
export async function readPosts(dir, { root = REPO_ROOT } = {}) {
  const names = (await readdir(dir))
    .filter((name) => /\.mdx?$/.test(name))
    .sort();
  const posts = [];
  for (const name of names) {
    const text = await readFile(join(dir, name), "utf8");
    const frontmatter = frontmatterOf(text) ?? "";
    const title = /^title:\s*(.+)$/m
      .exec(frontmatter)?.[1]
      .trim()
      .replace(/^(["'])([\s\S]*)\1$/, "$2");
    posts.push({
      slug: name.replace(/\.mdx?$/, ""),
      title: title ?? "",
      draft: wasDraft(text),
      source: repoPath(resolve(dir, name), root),
    });
  }
  return posts.sort((a, b) => a.slug.localeCompare(b.slug));
}
