// Comprueba que la última captura de posiciones midió todas las keywords
// configuradas. No va a CI: una keyword añadida entre dos capturas lo pondría
// en rojo hasta la siguiente (NRD-564).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { rankCoverage } from "./lib/rank-coverage.mjs";

const config = JSON.parse(await readFile(".claude/harness.json", "utf8"));
const { keywords, historyDir } = config.seo.rankTracking;
const text = await readFile(join(historyDir, "history.jsonl"), "utf8");
const names = keywords.map((k) => k.keyword);
const { date, measured, missing } = rankCoverage(names, text.split("\n"));

if (missing.length > 0) {
  console.log(`FAIL ${date}: missing ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`PASS ${date}: ${measured.length}/${names.length}`);
