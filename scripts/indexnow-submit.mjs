// usage: node scripts/indexnow-submit.mjs [--dry-run] [url ...]
// Notifies IndexNow (Bing and the other engines) of changed pages of nuriaromero.dev.
// Without URLs it submits every URL of the live sitemap index. Run it after a deploy that
// changes or adds pages; the key file public/<key>.txt must already be live, or the
// endpoint answers 403. --dry-run prints the payload and sends nothing. Exit 0 when the
// endpoint answers 200 or 202, exit 1 otherwise.
import { readdirSync, readFileSync } from "node:fs";
import {
  INDEXNOW_ENDPOINT,
  buildPayload,
  collectUrls,
} from "./lib/indexnow.mjs";

const SITE = "https://nuriaromero.dev";
const SITEMAP = `${SITE}/sitemap-index.xml`;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const explicitUrls = args.filter((arg) => !arg.startsWith("--"));

const keyFile = readdirSync("public").find((name) =>
  /^[0-9a-f]{32}\.txt$/.test(name),
);
if (!keyFile) {
  console.error("INDEXNOW: no key file public/<key>.txt found");
  process.exit(1);
}
const key = readFileSync(`public/${keyFile}`, "utf8").trim();

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} answered ${res.status}`);
  return res.text();
}

const urls =
  explicitUrls.length > 0
    ? explicitUrls
    : await collectUrls(SITEMAP, fetchText);
const payload = buildPayload({ site: SITE, key, urls });

if (dryRun) {
  console.log(JSON.stringify(payload, null, 2));
  console.log(
    `INDEXNOW dry run: nothing sent (${payload.urlList.length} URLs)`,
  );
  process.exit(0);
}

const res = await fetch(INDEXNOW_ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});
if (res.status === 200 || res.status === 202) {
  console.log(
    `INDEXNOW OK: ${payload.urlList.length} URLs submitted (HTTP ${res.status})`,
  );
} else {
  console.error(
    `INDEXNOW: endpoint answered HTTP ${res.status}: ${await res.text()}`,
  );
  process.exit(1);
}
