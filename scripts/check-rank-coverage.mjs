// Checks that the latest rank capture measured every configured keyword.
// Not in CI: a keyword added between two captures would turn it red until
// the next one (NRD-564).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { RankHistoryError, rankCoverage } from "./lib/rank-coverage.mjs";

const config = JSON.parse(await readFile(".claude/harness.json", "utf8"));
const { keywords, historyDir } = config.seo.rankTracking;
const path = join(historyDir, "history.jsonl");
const names = keywords.map((k) => k.keyword);

try {
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    throw new RankHistoryError(
      error.code === "ENOENT"
        ? `rank history ${path} does not exist`
        : `rank history ${path} cannot be read (${error.code})`,
    );
  }
  const { date, measured, missing } = rankCoverage(
    names,
    text.split("\n"),
    path,
  );
  if (missing.length > 0) {
    console.log(`FAIL ${date}: missing ${missing.join(", ")}`);
    process.exit(1);
  }
  console.log(`PASS ${date}: ${measured.length}/${names.length}`);
} catch (error) {
  if (!(error instanceof RankHistoryError)) throw error;
  console.log(`FAIL: ${error.message}`);
  process.exit(1);
}
