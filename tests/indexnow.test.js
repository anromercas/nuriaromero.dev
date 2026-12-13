import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  INDEXNOW_ENDPOINT,
  isValidKey,
  sitemapLocs,
  buildPayload,
  collectUrls,
} from "../scripts/lib/indexnow.mjs";

const SITE = "https://nuriaromero.dev";

// --- key file (NRD-321) ------------------------------------------------------

function keyFiles() {
  return readdirSync("public").filter((name) =>
    /^[0-9a-f]{32}\.txt$/.test(name),
  );
}

test("public/ holds exactly one IndexNow key file named <key>.txt", () => {
  assert.equal(keyFiles().length, 1);
});

test("the key file contains only its own key, so search engines can verify it", () => {
  const [name] = keyFiles();
  const key = name.replace(/\.txt$/, "");
  assert.equal(readFileSync(`public/${name}`, "utf8").trim(), key);
  assert.ok(isValidKey(key));
});

// --- isValidKey --------------------------------------------------------------

test("isValidKey accepts 8-128 letters, digits and dashes only", () => {
  assert.ok(isValidKey("abcd1234"));
  assert.ok(isValidKey("a".repeat(128)));
  assert.ok(!isValidKey("short1"));
  assert.ok(!isValidKey("a".repeat(129)));
  assert.ok(!isValidKey("has space1"));
  assert.ok(!isValidKey("../etc/passwd"));
});

// --- sitemapLocs -------------------------------------------------------------

test("sitemapLocs reads every <loc> of a sitemap index or url set", () => {
  const xml = `<?xml version="1.0"?><sitemapindex><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap>
  <sitemap><loc> ${SITE}/sitemap-1.xml </loc></sitemap></sitemapindex>`;
  assert.deepEqual(sitemapLocs(xml), [
    `${SITE}/sitemap-0.xml`,
    `${SITE}/sitemap-1.xml`,
  ]);
});

test("sitemapLocs decodes XML entities in URLs", () => {
  assert.deepEqual(
    sitemapLocs(
      "<urlset><url><loc>https://x.dev/?a=1&amp;b=2</loc></url></urlset>",
    ),
    ["https://x.dev/?a=1&b=2"],
  );
});

// --- buildPayload ------------------------------------------------------------

test("buildPayload builds the IndexNow JSON body with host, key, keyLocation and urls", () => {
  const payload = buildPayload({
    site: SITE,
    key: "abcd1234",
    urls: [`${SITE}/`, `${SITE}/blog/`],
  });
  assert.deepEqual(payload, {
    host: "nuriaromero.dev",
    key: "abcd1234",
    keyLocation: `${SITE}/abcd1234.txt`,
    urlList: [`${SITE}/`, `${SITE}/blog/`],
  });
});

test("buildPayload drops duplicates and URLs of other hosts", () => {
  const payload = buildPayload({
    site: SITE,
    key: "abcd1234",
    urls: [
      `${SITE}/`,
      `${SITE}/`,
      "https://otro.es/",
      `http://nuriaromero.dev/x/`,
    ],
  });
  assert.deepEqual(payload.urlList, [`${SITE}/`]);
});

test("buildPayload refuses an invalid key or an empty URL list", () => {
  assert.throws(
    () => buildPayload({ site: SITE, key: "bad key", urls: [`${SITE}/`] }),
    /key/,
  );
  assert.throws(
    () => buildPayload({ site: SITE, key: "abcd1234", urls: [] }),
    /URL/,
  );
});

test("the endpoint is the shared IndexNow API, which forwards to Bing and the others", () => {
  assert.equal(INDEXNOW_ENDPOINT, "https://api.indexnow.org/indexnow");
});

// --- collectUrls -------------------------------------------------------------

test("collectUrls follows a sitemap index into its child sitemaps", async () => {
  const pages = {
    [`${SITE}/sitemap-index.xml`]: `<sitemapindex><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
    [`${SITE}/sitemap-0.xml`]: `<urlset><url><loc>${SITE}/</loc></url><url><loc>${SITE}/blog/</loc></url></urlset>`,
  };
  const fetchText = async (url) => {
    if (!(url in pages)) throw new Error(`unexpected fetch ${url}`);
    return pages[url];
  };
  assert.deepEqual(await collectUrls(`${SITE}/sitemap-index.xml`, fetchText), [
    `${SITE}/`,
    `${SITE}/blog/`,
  ]);
});

// --- CLI ---------------------------------------------------------------------

test("the CLI with --dry-run and explicit URLs prints the payload and sends nothing", () => {
  const out = execFileSync(
    process.execPath,
    [
      "scripts/indexnow-submit.mjs",
      "--dry-run",
      `${SITE}/`,
      `${SITE}/seo-local-sevilla/`,
    ],
    { encoding: "utf8" },
  );
  const payload = JSON.parse(
    out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1),
  );
  assert.equal(payload.host, "nuriaromero.dev");
  assert.deepEqual(payload.urlList, [`${SITE}/`, `${SITE}/seo-local-sevilla/`]);
  assert.match(out, /dry run: nothing sent/);
});
