// NRD-520: /seo-local-sevilla/ keeps the "plan SEO" pricing H2, the La Rinconada
// direct answer with the site NAP, and the single "experto SEO en Sevilla" FAQ entry.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { SITE } from "../src/data/site.ts";
import { seoLocal } from "../src/data/services.ts";
import { seoLocalQueryFailures } from "./lib/seo-local-queries-contract.mjs";

const file = fileURLToPath(
  new URL("../dist/seo-local-sevilla/index.html", import.meta.url),
);

let html;
try {
  html = await readFile(file, "utf8");
} catch {
  console.error("check-seo-28: dist/ is missing; run the build first");
  process.exit(1);
}

const failures = seoLocalQueryFailures({
  html,
  tiers: seoLocal.pricing.tiers,
  site: SITE,
});
if (failures.length) {
  for (const f of failures) console.error(`check-seo-28: ${f}`);
  process.exit(1);
}
console.log(
  "check-seo-28: /seo-local-sevilla/ pricing H2, La Rinconada answer and experto FAQ OK",
);
