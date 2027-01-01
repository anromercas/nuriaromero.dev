// One isolated production build (ADR 0019, NRD-372): CONTEXT=production, fake
// credentials and a preloaded fetch stub. Proves a single Place Details request
// for the whole build and the reviews rendered on every page that shows them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { isolatedBuild } from "./helpers/isolated-build.mjs";
import { mainWordCount } from "../scripts/lib/page-contract.mjs";

const stub = fileURLToPath(
  new URL("./helpers/places-fetch-stub.mjs", import.meta.url),
);

const REVIEW_TEXT = "Reseña de prueba NRD-372";
const NOT_QUOTED_TEXT = "Segunda reseña NRD-376";
const STAT = "4,8 en Google";
const CHECK = fileURLToPath(
  new URL("../scripts/check-google-reviews.mjs", import.meta.url),
);

const runCheck = (file) =>
  spawnSync(process.execPath, [CHECK, file], { encoding: "utf8" });

const jsonLdBlocks = (html) =>
  [
    ...html.matchAll(
      /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((m) => m[1]);
const PAGES = [
  "",
  "seo-local-sevilla",
  "diseno-web-sevilla",
  "tienda-online-sevilla",
  "desarrollo-software-medida",
  "automatizaciones",
  "inteligencia-artificial",
  "seo-para-ia",
  "sobre-mi",
  "portfolio",
];

// NRD-784: the text approved for the price card of /automatizaciones/.
const PRICE_NOTE =
  "Precio por automatización; los packs tienen descuento. No incluye lo que cobren WhatsApp o las herramientas por su uso. Te digo cuánto sería antes de empezar.";
const POST_LINK = "/blog/como-automatizar-mensajes-whatsapp/";

// Problems of the price card note, [] when it is right.
function priceNoteProblems(html) {
  const section = html.match(
    /<section\b[^>]*\bid="precios"[^>]*>[\s\S]*?<\/section>/,
  )?.[0];
  if (!section) return ["the #precios section is missing"];
  const notes = [
    ...section.matchAll(
      /<p\b[^>]*class="[^"]*\bplan-note\b[^"]*"[^>]*>([\s\S]*?)<\/p>/g,
    ),
  ];
  if (notes.length !== 1)
    return [`expected one .plan-note in #precios, found ${notes.length}`];
  const problems = [];
  const text = notes[0][1]
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text !== PRICE_NOTE) problems.push(`the note reads «${text}»`);
  const at = notes[0].index;
  const listEnd = section.lastIndexOf("</ul>", at);
  const cta = section.indexOf('class="plan-cta"', at);
  if (listEnd < 0 || cta < 0 || !(listEnd < at && at < cta))
    problems.push("the note is not between the list and the button");
  return problems;
}

const htmlOf = (dist, page) =>
  readFileSync(join(dist, page, "index.html"), "utf8");

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

describe("production build with Places credentials", () => {
  let build;
  let logDir;
  let logFile;

  before(
    async () => {
      logDir = mkdtempSync(join(tmpdir(), "nrd-places-stub-"));
      logFile = join(logDir, "requests.log");
      build = await isolatedBuild({
        env: {
          CONTEXT: "production",
          GOOGLE_PLACES_API_KEY: "test-key",
          GOOGLE_PLACE_ID: "test-place-id",
          PLACES_STUB_LOG: logFile,
        },
        preload: [stub],
      });
    },
    { timeout: 240_000 },
  );

  after(async () => {
    await build?.cleanup();
    if (logDir) rmSync(logDir, { recursive: true, force: true });
  });

  it("makes exactly one Place Details request for the whole build", () => {
    const lines = readFileSync(logFile, "utf8").split("\n").filter(Boolean);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /\/test-place-id$/);
  });

  for (const page of PAGES) {
    it(`renders the reviews on /${page}`, () => {
      const html = htmlOf(build.dist, page);
      if (page === "portfolio") {
        assert.ok(html.includes(REVIEW_TEXT), "review quote missing");
      } else {
        assert.ok(
          html.includes(REVIEW_TEXT) || html.includes(STAT),
          "review quote and rating stat both missing",
        );
      }
    });
  }

  it("emits the reviews JSON-LD on the home", () => {
    const home = join(build.dist, "index.html");
    assert.match(readFileSync(home, "utf8"), /aggregateRating/);
  });

  it("passes check-google-reviews on the built home", () => {
    const result = runCheck(join(build.dist, "index.html"));
    assert.equal(result.status, 0, result.stderr);
  });

  it("declares exactly one Review on the home, the quoted one", () => {
    const html = htmlOf(build.dist, "");
    const reviews = [];
    const collect = (value) => {
      if (Array.isArray(value)) return value.forEach(collect);
      if (value && typeof value === "object") {
        if ([value["@type"]].flat().includes("Review")) reviews.push(value);
        Object.values(value).forEach(collect);
      }
    };
    jsonLdBlocks(html).forEach((body) => collect(JSON.parse(body)));
    assert.equal(reviews.length, 1);
    assert.equal(reviews[0].reviewBody, REVIEW_TEXT);
    assert.ok(!html.includes(NOT_QUOTED_TEXT), "not quoted review leaked");
  });

  it("fails check-google-reviews when a not visible review is declared", () => {
    const html = htmlOf(build.dist, "");
    const mutated = html.replace(
      /(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi,
      (match, open, body, close) => {
        if (!body.includes('"Review"')) return match;
        const data = JSON.parse(body);
        const inject = (value) => {
          if (Array.isArray(value)) return value.forEach(inject);
          if (value && typeof value === "object") {
            if (Array.isArray(value.review)) {
              value.review.push({
                "@type": "Review",
                author: {
                  "@type": "Person",
                  name: "Segunda clienta de prueba",
                },
                reviewRating: { "@type": "Rating", ratingValue: 4 },
                reviewBody: "Segunda reseña NRD-376 que no se cita",
              });
            }
            Object.values(value).forEach(inject);
          }
        };
        inject(data);
        return `${open}${JSON.stringify(data)}${close}`;
      },
    );
    assert.notEqual(mutated, html, "no review array was mutated");
    const dir = mkdtempSync(join(tmpdir(), "nrd-reviews-mutated-"));
    try {
      const file = join(dir, "index.html");
      writeFileSync(file, mutated);
      const result = runCheck(file);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /not visible/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("NRD-729 AC2 SCnew-tab-links-2: the Google reviews link holds the new tab notice as its last child", () => {
    const html = htmlOf(build.dist, "");
    const link = html.match(
      /<a [^>]*href="https:\/\/search\.google\.com\/local\/reviews[^"]*"[^>]*>([\s\S]*?)<\/a>/,
    );
    assert.ok(link, "the reviews link is missing");
    assert.match(
      link[1],
      /Ver todas las reseñas en Google\s*<span class="sr-only" role="img" aria-label="\(se abre en una pestaña nueva\)"><\/span>\s*$/,
    );
  });

  it("NRD-784 AC1 AC4 SCautomatizaciones-page-1 SCautomatizaciones-page-4: the price card holds the approved note after the list and before the button", () => {
    const html = htmlOf(build.dist, "automatizaciones");
    assert.deepEqual(priceNoteProblems(html), []);
    const noNotice = html.replace(
      " No incluye lo que cobren WhatsApp o las herramientas por su uso. Te digo cuánto sería antes de empezar.",
      "",
    );
    assert.notDeepEqual(priceNoteProblems(noNotice), []);
    const oneWord = html.replace("cuánto sería", "cuánto será");
    assert.notDeepEqual(priceNoteProblems(oneWord), []);
    const moved =
      html.replace(
        /(<p\b[^>]*class="[^"]*\bplan-note\b[^"]*"[^>]*>[\s\S]*?<\/p>)/,
        "",
      ) + `<p>${PRICE_NOTE}</p>`;
    assert.notDeepEqual(priceNoteProblems(moved), []);
  });

  it("NRD-784 AC3 SCautomatizaciones-page-3: the built page keeps its price, offer, title and description", () => {
    const html = htmlOf(build.dist, "automatizaciones");
    assert.match(html, /<p\b[^>]*class="price"[^>]*>\s*Desde 149\s€\s*<\/p>/);
    const offers = jsonLdBlocks(html).flatMap((b) => {
      const found = [];
      JSON.stringify(JSON.parse(b), (k, v) => {
        if (v && v["@type"] === "Offer") found.push(v);
        return v;
      });
      return found;
    });
    assert.equal(offers.length, 1);
    assert.equal(String(offers[0].price), "149");
    assert.match(
      html,
      /<title>Automatización de procesos en Sevilla desde 149 € \| n8n y Make \| Nuria Romero<\/title>/,
    );
    assert.ok(
      html.includes(
        'content="Automatización de procesos en Sevilla con n8n y Make: facturas, citas e informes que se hacen solos, desde 149 €. Más de 12 años de experiencia."',
      ),
    );
  });

  it("NRD-791 AC1 AC2 SCprice-display-1 SCprice-display-2: the built plan cards say «Desde» only before one-time prices", () => {
    const expected = {
      "diseno-web-sevilla": ["Desde 149 €", "Desde 399 €"],
      "tienda-online-sevilla": ["Desde 499 €", "Desde 499 €", "Desde 499 €"],
      "desarrollo-software-medida": ["Desde 999 €"],
      automatizaciones: ["Desde 149 €"],
      "inteligencia-artificial": ["Desde 399 €"],
      "seo-local-sevilla": ["300 €/mes + IVA", "500 €/mes + IVA"],
      "seo-para-ia": ["500 €/mes + IVA"],
    };
    for (const [page, prices] of Object.entries(expected)) {
      const found = [
        ...htmlOf(build.dist, page).matchAll(
          /<p\b[^>]*class="price"[^>]*>([\s\S]*?)<\/p>/g,
        ),
      ].map((m) => m[1].trim());
      assert.deepEqual(
        found.map((price) => price.replaceAll("\u00a0", " ")),
        prices,
        page,
      );
      for (const price of found) assert.match(price, /\d\u00a0€/, page);
    }
  });

  it("NRD-784 AC5 NRD-791 SCautomatizaciones-page-1 SCautomatizaciones-page-2 SCautomatizaciones-page-5 SCautomatizaciones-page-6: with the rating and the post link the page stays between 700 and 891 words", () => {
    const html = htmlOf(build.dist, "automatizaciones");
    assert.ok(html.includes(STAT), "the Google rating is not visible");
    const main = html.match(/<main\b[\s\S]*?<\/main>/)[0];
    const words = mainWordCount(html) + (main.includes(POST_LINK) ? 0 : 7);
    assert.ok(words >= 700 && words <= 891, `${words} words`);
  });

  it("never writes the API key into the output", () => {
    for (const file of walk(build.dist)) {
      assert.ok(
        !readFileSync(file).includes("test-key"),
        `API key leaked into ${file}`,
      );
    }
  });
});
