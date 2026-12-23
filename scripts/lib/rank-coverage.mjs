// Compares the configured keywords with the rows of the latest date in the
// rank history (NRD-564). A keyword counts as measured only when it has a
// row with status "ok" on that date; the position is not looked at (NRD-569).

export class RankHistoryError extends Error {
  constructor(message) {
    super(message);
    this.name = "RankHistoryError";
  }
}

// Parses the history lines; `path` only feeds the error messages.
function parseRows(lines, path) {
  const rows = [];
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      throw new RankHistoryError(
        `rank history ${path} line ${i + 1} is not valid JSON`,
      );
    }
    if (
      !row ||
      typeof row.date !== "string" ||
      typeof row.keyword !== "string"
    ) {
      throw new RankHistoryError(
        `rank history ${path} line ${i + 1} has no date or keyword`,
      );
    }
    rows.push(row);
  });
  if (rows.length === 0) {
    throw new RankHistoryError(`rank history ${path} is empty`);
  }
  return rows;
}

export function rankCoverage(keywords, lines, path = "history") {
  const rows = parseRows(lines, path);
  const date = rows.reduce((max, r) => (r.date > max ? r.date : max), "");
  const seen = new Set(
    rows
      .filter((r) => r.date === date && r.status === "ok")
      .map((r) => r.keyword),
  );
  return {
    date,
    measured: keywords.filter((k) => seen.has(k)),
    missing: keywords.filter((k) => !seen.has(k)),
  };
}

// Keywords of the configured list that a run capped at `cap` queries would
// leave unmeasured (the ones past the cap).
export function unmeasuredKeywords(keywords, cap) {
  return keywords.slice(cap).map((k) => k.keyword);
}
