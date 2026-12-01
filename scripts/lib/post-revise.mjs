// Frontmatter revision of a published blog post (ADR 0022). Line replacement
// only: the body and every line not named here stay byte-identical, and the
// draft flag is never touched.
import { wasDraft } from "./blog-posts.mjs";
import { COVER_EXTENSIONS } from "./post-frontmatter.mjs";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value) {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const nonBlank = (value) => typeof value === "string" && value.trim() !== "";

/**
 * @param {string} source  full Markdown of a published post
 * @param {{ updatedDate: string, title?: string, description?: string,
 *           cover?: { file: string, alt: string } }} input
 * @returns {{ text: string, changed: string[] }}
 * @throws Error on draft, missing frontmatter, bad or backward date, blank value, bad cover
 */
export function revisePostFrontmatter(source, input) {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error("the post has no frontmatter");
  if (wasDraft(source))
    throw new Error(
      "the post is a draft; continue it through the normal step 4 of the pipeline",
    );
  const { updatedDate, title, description, cover } = input;
  if (!validDate(updatedDate))
    throw new Error(
      `updatedDate must be a real YYYY-MM-DD date: ${updatedDate}`,
    );
  if (title !== undefined && !nonBlank(title))
    throw new Error("title must not be blank");
  if (description !== undefined && !nonBlank(description))
    throw new Error("description must not be blank");
  if (cover !== undefined) {
    const file = cover?.file;
    if (!nonBlank(file) || /[\\/]/.test(file))
      throw new Error(`cover.file must be a basename: ${file}`);
    const extension = file.split(".").pop().toLowerCase();
    if (!file.includes(".") || !COVER_EXTENSIONS.includes(extension))
      throw new Error(
        `cover.file needs one of: ${COVER_EXTENSIONS.join(", ")}`,
      );
    if (!nonBlank(cover.alt)) throw new Error("cover.alt must not be blank");
  }

  const lines = match[1].split("\n");
  const find = (re) => {
    const hits = lines.flatMap((line, i) => (re.test(line) ? [i] : []));
    if (hits.length !== 1)
      throw new Error(
        `expected exactly one ${re.source} line in the frontmatter, found ${hits.length}`,
      );
    return hits[0];
  };
  const eol = (line) => (line.endsWith("\r") ? "\r" : "");
  const pubIndex = find(/^pubDate:/);
  const pubDate = /^pubDate:\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(
    lines[pubIndex],
  )?.[1];
  if (!pubDate) throw new Error("pubDate is not a YYYY-MM-DD date");
  if (updatedDate < pubDate)
    throw new Error(
      `updatedDate ${updatedDate} is earlier than pubDate ${pubDate}`,
    );

  const changed = [];
  const hasUpdated = lines.some((line) => /^updatedDate:/.test(line));
  if (hasUpdated) {
    const i = find(/^updatedDate:/);
    const current = /^updatedDate:\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(
      lines[i],
    )?.[1];
    if (!current) throw new Error("updatedDate is not a YYYY-MM-DD date");
    if (updatedDate < current)
      throw new Error(
        `updatedDate ${updatedDate} is earlier than the current updatedDate ${current}`,
      );
    lines[i] = `updatedDate: ${updatedDate}${eol(lines[i])}`;
  } else {
    lines.splice(
      pubIndex + 1,
      0,
      `updatedDate: ${updatedDate}${eol(lines[pubIndex])}`,
    );
  }
  changed.push("updatedDate");

  const q = JSON.stringify;
  if (title !== undefined) {
    const i = find(/^title:/);
    lines[i] = `title: ${q(title)}${eol(lines[i])}`;
    changed.push("title");
  }
  if (description !== undefined) {
    const i = find(/^description:/);
    lines[i] = `description: ${q(description)}${eol(lines[i])}`;
    changed.push("description");
  }
  if (cover !== undefined) {
    const start = find(/^cover:\s*$/);
    let src = -1;
    let alt = -1;
    for (let i = start + 1; i < lines.length && /^[ \t]/.test(lines[i]); i++) {
      if (/^[ \t]+src:/.test(lines[i])) src = src === -1 ? i : -2;
      if (/^[ \t]+alt:/.test(lines[i])) alt = alt === -1 ? i : -2;
    }
    if (src < 0 || alt < 0)
      throw new Error("the frontmatter cover needs one src and one alt line");
    const indent = (i) => /^[ \t]+/.exec(lines[i])[0];
    lines[src] =
      `${indent(src)}src: ${q(`../../assets/blog/${cover.file}`)}${eol(lines[src])}`;
    lines[alt] = `${indent(alt)}alt: ${q(cover.alt)}${eol(lines[alt])}`;
    changed.push("cover.src", "cover.alt");
  }

  const text =
    source.slice(0, match.index + match[0].indexOf(match[1])) +
    lines.join("\n") +
    source.slice(match.index + match[0].indexOf(match[1]) + match[1].length);
  return { text, changed };
}
