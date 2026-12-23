// NRD-639: ADRs cite designs under openspec/changes/ or docs/designs/. Closing
// a story archives its design, so a citation can go stale. These pure helpers
// find the cited paths and the broken ones, and propose the archived path.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ADR_DIR = "docs/adr";
const ARCHIVE = "openspec/changes/archive";
const CITATION =
  /(?<![\w./:-])(?:\.{1,2}\/)*(?:docs\/designs\/|openspec\/changes\/|(?<=\.\.\/)designs\/)[^\s`)\]>"',;|]*/g;
const PATTERN = /[{}<>*?…]|\.\.\.|\b(?:KEY|NNN|XXX|YYYY)\b/;

function normalize(raw) {
  const path = raw.replace(/^(?:\.{1,2}\/)+/, "");
  return path.startsWith("designs/") ? `docs/${path}` : path;
}

function clean(token) {
  return token
    .replace(/#.*$/, "")
    .replace(/:\d+(?:-\d+)?[.,;:]*$/, "")
    .replace(/[.,;:]+$/, "");
}

export function designPaths(markdown) {
  const found = [];
  for (const [token] of markdown.matchAll(CITATION)) {
    if (PATTERN.test(token)) continue;
    const path = normalize(clean(token));
    if (/^(?:docs\/designs|openspec\/changes)\/[^/]/.test(path)) {
      found.push(path);
    }
  }
  return found;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Archived folders of a design, oldest to newest, plus the path inside it.
function archivedMatches(root, cited) {
  const prefix = "openspec/changes/";
  if (!cited.startsWith(prefix)) return null;
  const parts = cited.slice(prefix.length).split("/");
  let name;
  let rest;
  if (parts[0] === "archive") {
    name = (parts[1] ?? "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
    rest = parts.slice(2).join("/");
  } else {
    name = parts[0];
    rest = parts.slice(1).join("/");
  }
  if (!name) return null;
  const dir = join(root, ARCHIVE);
  if (!existsSync(dir)) return null;
  const matcher = new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${escapeRegExp(name)}$`);
  const matches = readdirSync(dir)
    .filter((entry) => matcher.test(entry))
    .sort();
  const toPath = (match) =>
    rest ? `${ARCHIVE}/${match}/${rest}` : `${ARCHIVE}/${match}/`;
  return { matches, toPath };
}

// Only the newest archive is considered: the path to propose when fixing a link.
export function archivedPath(root, cited) {
  const found = archivedMatches(root, cited);
  const match = found?.matches.at(-1);
  if (!match) return null;
  const candidate = found.toPath(match);
  return existsSync(join(root, candidate)) ? candidate : null;
}

// Every archived path that exists for the design, oldest to newest.
export function archivedPaths(root, cited) {
  const found = archivedMatches(root, cited);
  if (!found) return [];
  return found.matches
    .map(found.toPath)
    .filter((candidate) => existsSync(join(root, candidate)));
}

export function brokenDesignLinks(root) {
  const dir = join(root, ADR_DIR);
  if (!existsSync(dir)) return [];
  const broken = [];
  for (const file of readdirSync(dir)
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .sort()) {
    const adr = `${ADR_DIR}/${file}`;
    const seen = new Set();
    for (const cited of designPaths(readFileSync(join(root, adr), "utf8"))) {
      if (seen.has(cited) || existsSync(join(root, cited))) continue;
      seen.add(cited);
      const archived = archivedPath(root, cited);
      const message = `${adr}: ${cited} does not exist${archived ? `; use ${archived}` : ""}`;
      broken.push({ adr, cited, archived, message });
    }
  }
  return broken;
}
