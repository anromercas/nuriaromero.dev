// NRD-353: every published post has one preferred source link and no page
// loads the Google button library.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preferredSourceUrl } from "../src/data/site.ts";
import { preferredSourceFailures } from "./lib/preferred-source-contract.mjs";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name === "index.html") out.push(full);
  }
  return out.sort();
}

let files;
try {
  files = await walk(dist);
} catch {
  console.error("check-seo-27: dist/ is missing; run the build first");
  process.exit(1);
}

const pages = [];
for (const file of files) {
  const rel = path.relative(dist, path.dirname(file)).split(path.sep).join("/");
  pages.push({
    route: rel ? `/${rel}/` : "/",
    html: await readFile(file, "utf8"),
  });
}

const { failures, posts } = preferredSourceFailures({
  pages,
  url: preferredSourceUrl,
});
if (failures.length) {
  for (const f of failures) console.error(`check-seo-27: ${f}`);
  process.exit(1);
}
console.log(
  `check-seo-27: ${posts} posts checked, ${pages.length} pages scanned`,
);
