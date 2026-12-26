// Demand check on saved figures (ADR 0024): the volume of an entry or idea
// must not come from one peak month. Pure arithmetic, no external service.
// Provisional: removed by NRD-621.

const isCount = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0;

/**
 * @param {{ volume: number | null | undefined, months: { month: string, volume: number }[] }} input
 * @returns {{ result: "holds" | "weak" | "no-data", peak: number | null, rest: number | null }}
 */
export function checkDemand({ volume, months }) {
  const values = (months ?? []).map((m) => m.volume).filter(isCount);
  if (!isCount(volume) || volume === 0 || values.length < 2)
    return { result: "no-data", peak: null, rest: null };
  const peak = Math.max(...values);
  const others = [...values];
  others.splice(values.indexOf(peak), 1);
  const mean = others.reduce((a, b) => a + b, 0) / others.length;
  return {
    result: mean * 2 >= volume ? "holds" : "weak",
    peak,
    rest: Math.round(mean),
  };
}

/** One Spanish line for `tema.md` and the approval notice. */
export function demandLine({ volume, date, result, peak, rest }) {
  if (result === "no-data")
    return `no hay datos mensuales para comprobar la demanda (medición del ${date}).`;
  const figures = `pico mensual ${peak}, media del resto ${rest}, volumen ${volume} (medición del ${date})`;
  return result === "holds"
    ? `la demanda se sostiene: ${figures}.`
    : `la demanda no se sostiene, el volumen sale de un solo mes: ${figures}.`;
}
