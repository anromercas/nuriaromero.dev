// Compara las keywords configuradas con las filas de la fecha más reciente
// del historial de posiciones (NRD-564).
export function rankCoverage(keywords, lines) {
  const rows = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const date = rows.reduce((max, r) => (r.date > max ? r.date : max), "");
  const seen = new Set(
    rows.filter((r) => r.date === date).map((r) => r.keyword),
  );
  return {
    date,
    measured: keywords.filter((k) => seen.has(k)),
    missing: keywords.filter((k) => !seen.has(k)),
  };
}
