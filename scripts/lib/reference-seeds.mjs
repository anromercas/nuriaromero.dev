// Reference blogs as a source of topic seeds: validates the list of blogs and
// the seed files saved by the scheduled SEO run, and matches each seed with
// the keyword exports of the same run. Only title and URL of a reference post
// are ever kept. Pure functions except readReferences.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { REPO_ROOT } from "./repo-root.mjs";
import { normaliseTerm } from "./keyword-ownership.mjs";
import { questionOf } from "./topic-shortlist.mjs";
import { classifyTopic } from "./blog-pillars.mjs";
import { admissionOf } from "./topic-intent.mjs";
import { clip } from "./report-text.mjs";

export const DEFAULT_REFERENCES_PATH = join(
  REPO_ROOT,
  "seo/contenido/referencias.json",
);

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

const hostOf = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:"
      ? parsed.hostname.replace(/^www\./, "")
      : null;
  } catch {
    return null;
  }
};

/** True when `url` is an absolute https URL on the same host as `blogUrl` (a leading www. ignored). */
export function sameSite(url, blogUrl) {
  const host = hostOf(url);
  return host !== null && host === hostOf(blogUrl);
}

// What follows `https:` and any `/` or `\` up to the next `/`, `\`, `?` or
// `#`, as browsers read it. `new URL()` silently drops tabs, line breaks and
// `:443`, so spaces, users and ports are read from the raw text.
const rawAuthority = (url) =>
  /^https?:[/\\]*([^/\\?#]*)/i.exec(url)?.[1] ?? null;

// Everything between the scheme and the first `/` or `\`: a raw `?` or `#`
// there can hide userinfo from `rawAuthority`, so the `@` check reads this.
const beforePath = (url) => /^https?:[/\\]*([^/\\]*)/i.exec(url)?.[1] ?? "";

const UNSAFE = /[\s\u0000-\u001f\u007f]/;

const parsed = (url) => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

const hasPort = (authority) => {
  const rest = authority.startsWith("[")
    ? authority.slice(authority.indexOf("]") + 1)
    : authority;
  return authority.startsWith("[") ? rest.startsWith(":") : rest.includes(":");
};

/**
 * The first reason an address is not clean, or null when it is: no space or
 * line break, a readable https URL, no user or password, no written port and
 * the same site as `blogUrl`.
 */
export function addressProblem(url, blogUrl) {
  if (UNSAFE.test(url)) return "dirección con espacios o saltos de línea";
  if (hostOf(url) === null) return "dirección no válida";
  const authority = rawAuthority(url);
  if (authority === null) return "dirección no válida";
  const address = parsed(url);
  if (beforePath(url).includes("@") || address.username || address.password)
    return "dirección con usuario o contraseña";
  if (hasPort(authority) || address.port) return "dirección con puerto";
  if (!sameSite(url, blogUrl))
    return `dirección de otro sitio (se esperaba ${hostOf(blogUrl)})`;
  return null;
}

/**
 * The address as it may be shown or kept: untouched without `@` or when the
 * `@` is in the path of a readable http(s) address with no user, password or
 * port; otherwise only the scheme and what follows the last `@`.
 */
export function withoutCredentials(url) {
  if (!url.includes("@")) return url;
  const scheme = /^https?:[/\\]*/i.exec(url)?.[0] ?? "";
  const authority = rawAuthority(url);
  const address = parsed(url);
  if (
    scheme !== "" &&
    authority !== null &&
    address !== null &&
    !UNSAFE.test(url) &&
    !address.username &&
    !address.password &&
    !beforePath(url).includes("@") &&
    !hasPort(authority)
  )
    return url;
  return `${scheme}[credenciales omitidas]@${url.slice(url.lastIndexOf("@") + 1)}`;
}

/**
 * File-level problems throw naming the file; post-level problems become
 * entries of `rejected` ({ index, title, url, reason }). The value of a field
 * that is not allowed is never copied.
 */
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
  const seeds = [];
  const rejected = [];
  json.posts.forEach((post, index) => {
    const reject = (reason) =>
      rejected.push({
        index,
        title: isObject(post) && isText(post.title) ? post.title : null,
        url:
          isObject(post) && isText(post.url)
            ? withoutCredentials(post.url)
            : null,
        reason,
      });
    if (!isObject(post)) return reject("entrada no válida");
    const extra = Object.keys(post).find((f) => !POST_FIELDS.includes(f));
    if (extra !== undefined)
      return reject(`campo «${clip(extra)}» no permitido`);
    if (!isText(post.title)) return reject("sin título");
    if (!isText(post.url)) return reject("dirección no válida");
    const problem = addressProblem(post.url, blog.url);
    if (problem !== null) return reject(problem);
    if (post.keyword !== undefined && !isText(post.keyword))
      return reject("palabra clave vacía");
    seeds.push({
      blog: blog.id,
      date: json.date,
      title: post.title,
      url: post.url,
      keyword: post.keyword,
    });
  });
  return { seeds, rejected };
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
