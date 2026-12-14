#!/usr/bin/env node
// seo-review-window.mjs - the 28-day Search Console window of the iteration review (NRD-78, AC7)
// and the per-page totals of that same window (AC2). Prints JSON on stdout.
//
// Usage: node scripts/seo-review-window.mjs --today YYYY-MM-DD
//
// Source, read-only, through the claude-seo service-account launcher ~/.config/claude-seo/run.sh
// (gsc_query, which asks for dataState "final" by default, so it only returns consolidated days).
// The launcher's own configuration and credentials are never read here. Nothing is estimated:
// a failing launcher or an empty answer exits 1 with the reason on stderr and no figures.

import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { fromGscPageExport } from "./lib/seo-inventory.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const REQUESTED_DAYS = 28;
// SEO_REVIEW_RUN replaces the launcher in tests.
const RUN =
  process.env.SEO_REVIEW_RUN ||
  join(homedir(), ".config", "claude-seo", "run.sh");

const i = process.argv.indexOf("--today");
const today = i === -1 ? undefined : process.argv[i + 1];
if (!DATE.test(today ?? "") || Number.isNaN(Date.parse(`${today}T00:00:00Z`))) {
  console.error("--today YYYY-MM-DD is required");
  process.exit(2);
}

const addDays = (date, n) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000)
    .toISOString()
    .slice(0, 10);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function query(from, to, dimension) {
  const r = spawnSync(
    RUN,
    [
      "gsc_query",
      "query",
      "--start-date",
      from,
      "--end-date",
      to,
      "--dimensions",
      dimension,
      "--json",
    ],
    { encoding: "utf8", timeout: 90000, maxBuffer: 16 * 1024 * 1024 },
  );
  if (r.status !== 0)
    fail(
      `Search Console: ${(r.stderr || r.error?.message || "failed").trim().split("\n").pop()}`,
    );
  try {
    return JSON.parse(r.stdout);
  } catch {
    return fail("Search Console: the launcher did not return JSON");
  }
}

const dayRows = (query(addDays(today, -40), today, "date").rows ?? [])
  .map((r) => String(r.date ?? r.keys?.[0] ?? ""))
  .filter((d) => DATE.test(d));
if (dayRows.length === 0)
  fail("Search Console returned no consolidated day; nothing is estimated");

const lastFinalDay = dayRows.reduce((a, b) => (a > b ? a : b));
const window = {
  from: addDays(lastFinalDay, -(REQUESTED_DAYS - 1)),
  to: lastFinalDay,
};
const daysReturned = new Set(
  dayRows.filter((d) => d >= window.from && d <= window.to),
).size;

const { totals } = fromGscPageExport(query(window.from, window.to, "page"));
const round = (n) => Math.round(n * 100) / 100;
const pages = {};
for (const [path, t] of totals) {
  pages[path] = {
    clicks: t.clicks,
    impressions: t.impressions,
    ctr: t.impressions > 0 ? round((t.clicks / t.impressions) * 100) : null,
    position: round(t.position),
  };
}

console.log(
  JSON.stringify(
    {
      requestedDays: REQUESTED_DAYS,
      lastFinalDay,
      window,
      daysReturned,
      dataState: "final",
      source:
        "Search Console API (gsc_query), búsqueda web, todos los países y dispositivos",
      pages,
    },
    null,
    2,
  ),
);
