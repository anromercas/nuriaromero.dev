// Reference blogs as a source of topic seeds: validates the list of blogs and
// the seed files saved by the scheduled SEO run, and matches each seed with
// the keyword exports of the same run. Only title and URL of a reference post
// are ever kept. Pure functions except readReferences.
import { readFile } from "node:fs/promises";
import { normaliseTerm } from "./keyword-ownership.mjs";
import { questionOf } from "./topic-shortlist.mjs";
import { classifyTopic } from "./blog-pillars.mjs";
import { admissionOf } from "./topic-intent.mjs";

export const DEFAULT_REFERENCES_PATH = "seo/contenido/referencias.json";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BLOG_URL = /^https:\/\/[^\s/]+\/(\S*\/)?$/;
const POST_FIELDS = ["title", "url", "keyword"];

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function parseReferences(json) {
  if (json?.version !== 1) throw new Error("references: version must be 1");
  if (!Array.isArray(json.blogs))
    throw new Error("references: blogs must be an array");
  const ids = new Set();
  const blogs = json.blogs.map((blog, index) => {
    const bad = (field, problem) => {
      throw new Error(`references: blog ${index}: ${field}: ${problem}`);
    };
    if (!isObject(blog)) bad("entry", "must be an object");
    if (!isText(blog.id) || !KEBAB.test(blog.id))
      bad("id", "must be kebab-case");
    if (ids.has(blog.id)) bad("id", "duplicate");
    ids.add(blog.id);
    if (!isText(blog.name)) bad("name", "required");
    if (!isText(blog.url) || !BLOG_URL.test(blog.url))
      bad("url", "must be an absolute https:// URL ending in /");
    if (!isText(blog.added) || !DATE.test(blog.added))
      bad("added", "must be YYYY-MM-DD");
    return { id: blog.id, name: blog.name, url: blog.url, added: blog.added };
  });
  return { version: 1, blogs };
}

export async function readReferences(path) {
  return parseReferences(JSON.parse(await readFile(path, "utf8")));
}

export function parseSeedFile(json, references, file) {
  const fail = (message) => {
    throw new Error(`${file}: ${message}`);
  };
  if (json?.version !== 1) fail("version must be 1");
  const blog = references.blogs.find((b) => b.id === json.blog);
  if (!blog) fail(`blog: "${json.blog}" is not listed in the references`);
  if (!isText(json.date) || !DATE.test(json.date))
    fail("date: must be YYYY-MM-DD");
  if (!Array.isArray(json.posts)) fail("posts must be an array");
  return json.posts.map((post, index) => {
    const bad = (problem) => fail(`post ${index}: ${problem}`);
    if (!isObject(post)) bad("must be an object");
    for (const field of Object.keys(post))
      if (!POST_FIELDS.includes(field)) bad(`field "${field}" is not allowed`);
    if (!isText(post.title)) bad("title: required");
    if (!isText(post.url) || !post.url.startsWith(blog.url))
      bad(`url: must start with ${blog.url}`);
    if (post.keyword !== undefined && !isText(post.keyword))
      bad("keyword: must be a non-empty string");
    return {
      blog: blog.id,
      date: json.date,
      title: post.title,
      url: post.url,
      keyword: post.keyword,
    };
  });
}

/**
 * A seed is measured only when an export of the run holds its normalised
 * keyword with a non-null volume and the admission rule of any idea does not
 * exclude it (brand, or a navigational, commercial or transactional intent).
 * @returns {{ measured: { seed, candidate }[], pending: { seed }[], excluded: { seed, reason }[] }}
 */
export function matchSeeds(seeds, datasets) {
  const measured = [];
  const pending = [];
  const excluded = [];
  for (const seed of seeds) {
    const wanted = seed.keyword ? normaliseTerm(seed.keyword) : null;
    let found = null;
    let reason = null;
    if (wanted)
      for (const dataset of datasets) {
        const item = dataset.items.find(
          (it) => normaliseTerm(it.keyword) === wanted && it.volume !== null,
        );
        if (!item) continue;
        const admission = admissionOf(item, "informational");
        if (admission.admitted || admission.reason.kind === "no-signal") {
          found = { dataset, item };
          break;
        }
        reason ??= admission.reason;
      }
    if (!found) {
      if (reason) excluded.push({ seed, reason });
      else pending.push({ seed });
      continue;
    }
    const { dataset, item } = found;
    const question = questionOf(item);
    const fit = classifyTopic(`${question} ${item.keyword}`);
    measured.push({
      seed,
      candidate: {
        key: normaliseTerm(question),
        question,
        keyword: item.keyword,
        kind: item.kind,
        volume: item.volume,
        difficulty: item.difficulty,
        intent: item.intent,
        sources: [{ name: dataset.source, date: dataset.date }],
        variants: [],
        pillar: fit?.pillar ?? null,
        target: fit?.target ?? null,
        fit: fit ? 1 : 0,
        reference: { url: seed.url, date: seed.date },
      },
    });
  }
  return { measured, pending, excluded };
}
