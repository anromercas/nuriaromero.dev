// Pure rules of the municipality demand and competition study (NRD-740).
// Offline: no network, no file access. The CLI is scripts/municipality-study.mjs.
import { normaliseTerm } from "./keyword-ownership.mjs";

export const MAX_CALLS = 15;
export const MAX_VOLUME_CALLS = 7;
export const BLOCK_SIZE = 10;
export const MIN_VOLUME = 10;
export const MAX_DEDICATED = 3;
export const BATCH_MAX = 3;
export const BATCH_MIN = 2;
export const VOLUME_TOOL = "kw_data_google_ads_search_volume";

const RINCONADA = "La Rinconada";
const SAN_JOSE = "San José de la Rinconada";
// Owned although absent from the site registry (D7): the Rinconada exception.
const EXTRA_OWNED = ["consultor seo en la rinconada"];
const STATUSES = ["measured", "no-data", "not-measured"];
const KINDS = ["provider", "directory", "other"];

const lower = (text) => text.toLowerCase();

/** The four measured searches of a municipality, in the order of AC7. */
export function queriesFor(municipality) {
  const name = lower(municipality);
  return [
    `diseño web ${name}`,
    `seo ${name}`,
    `consultor seo ${name}`,
    `agencia seo ${name}`,
  ];
}

/** Four queries per municipality, split into blocks of at most 10. */
export function buildPlan(municipalities) {
  const queries = municipalities.flatMap((municipality) =>
    queriesFor(municipality).map((query) => ({ municipality, query })),
  );
  const blocks = [];
  for (let i = 0; i < queries.length; i += BLOCK_SIZE) {
    blocks.push(queries.slice(i, i + BLOCK_SIZE).map((q) => q.query));
  }
  return { queries, blocks };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** D5: a month at or above 3x the median of the other months is a spike. */
export function effectiveVolume({ volume, monthly }) {
  if (!Array.isArray(monthly) || monthly.length < 2) {
    return { value: volume, spike: null, unchecked: true };
  }
  let peak = monthly[0];
  for (const entry of monthly) if (entry.volume > peak.volume) peak = entry;
  const others = monthly
    .filter((entry) => entry !== peak)
    .map((entry) => entry.volume);
  const mid = median(others);
  if (peak.volume > 0 && peak.volume >= 3 * mid) {
    return {
      value: mid,
      spike: { month: peak.month, volume: peak.volume },
      unchecked: false,
    };
  }
  return { value: volume, spike: null, unchecked: false };
}

const ownershipKey = (text) =>
  normaliseTerm(text)
    .split(" ")
    .filter((word) => word !== "en" && word !== "de")
    .join(" ");

/** D7: a query owned by another page, compared without "en" and "de". */
export function isOwned(query, owners) {
  const key = ownershipKey(query);
  const keys = [...owners.map((owner) => owner.keyword), ...EXTRA_OWNED].map(
    ownershipKey,
  );
  return keys.includes(key);
}

/** D6: does the text, or the address, name the municipality? */
export function mentions(municipality, text, { address = "" } = {}) {
  const name = normaliseTerm(municipality);
  let body = ` ${normaliseTerm(text ?? "")} `;
  let spaced = ` ${normaliseTerm(address ?? "")} `;
  let joined = spaced.replace(/ /g, "");
  if (municipality === RINCONADA) {
    const inner = normaliseTerm(SAN_JOSE);
    body = body.split(` ${inner} `).join(" ");
    spaced = spaced.split(` ${inner} `).join(" ");
    joined = joined.split(inner.replace(/ /g, "")).join("");
  }
  return (
    body.includes(` ${name} `) ||
    spaced.includes(` ${name} `) ||
    joined.includes(name.replace(/ /g, ""))
  );
}

export function validateData(data, municipalities) {
  const errors = [];
  if (data?.version !== 1) errors.push("version must be 1");
  const calls = Array.isArray(data?.calls) ? data.calls : null;
  if (!calls) errors.push("calls must be an array");
  else {
    if (calls.length > MAX_CALLS)
      errors.push(
        `more than ${MAX_CALLS} calls in total (found ${calls.length})`,
      );
    const volumeCalls = calls.filter(
      (call) => call.tool === VOLUME_TOOL,
    ).length;
    if (volumeCalls > MAX_VOLUME_CALLS) {
      errors.push(
        `more than ${MAX_VOLUME_CALLS} volume calls (found ${volumeCalls})`,
      );
    }
    for (const call of calls) {
      if (!call.tool || !call.date || !["ok", "error"].includes(call.status)) {
        errors.push(`call ${call.n}: needs tool, date and status ok|error`);
      }
    }
  }
  const planned = new Map(
    buildPlan(municipalities).queries.map((q) => [
      `${q.municipality}|${q.query}`,
      q,
    ]),
  );
  const seen = new Set();
  const volumes = Array.isArray(data?.volumes) ? data.volumes : [];
  for (const entry of volumes) {
    const id = `${entry.municipality}|${entry.query}`;
    if (!planned.has(id)) errors.push(`volume row outside the plan: ${id}`);
    else if (seen.has(id)) errors.push(`duplicate volume row: ${id}`);
    seen.add(id);
    if (!STATUSES.includes(entry.status))
      errors.push(`${id}: invalid status ${entry.status}`);
    else if (entry.status === "measured") {
      if (!Number.isFinite(entry.volume))
        errors.push(`${id}: measured needs a numeric volume`);
    } else if (entry.volume !== null)
      errors.push(`${id}: volume must be null unless measured`);
    if (entry.status !== "not-measured" && (!entry.source || !entry.date)) {
      errors.push(`${id}: needs source and date`);
    }
  }
  if (volumes.length !== planned.size || seen.size !== planned.size) {
    errors.push(
      `volumes must have all ${planned.size} rows (found ${seen.size})`,
    );
  }
  for (const entry of Array.isArray(data?.serps) ? data.serps : []) {
    const id = `${entry.municipality} (results)`;
    if (!municipalities.includes(entry.municipality))
      errors.push(`${id}: unknown municipality`);
    if (!entry.date) errors.push(`${id}: needs a date`);
    if (!Array.isArray(entry.organic))
      errors.push(`${id}: organic must be an array`);
    else {
      if (entry.organic.length > 10)
        errors.push(`${id}: more than 10 organic results`);
      for (const result of entry.organic) {
        if (!KINDS.includes(result.kind))
          errors.push(`${id}: invalid kind ${result.kind}`);
        if (typeof result.refersToMunicipality !== "boolean")
          errors.push(`${id}: refersToMunicipality must be boolean`);
        if (!result.evidence) errors.push(`${id}: every result needs evidence`);
      }
    }
    for (const listing of entry.mapPack ?? []) {
      if (
        typeof listing.refersToMunicipality !== "boolean" ||
        !listing.evidence
      ) {
        errors.push(
          `${id}: map listings need refersToMunicipality and evidence`,
        );
      }
    }
  }
  return errors;
}

function volumeRows(data, municipality, owners) {
  return queriesFor(municipality).map((query) => {
    const found = (data.volumes ?? []).find(
      (entry) =>
        entry.municipality === municipality &&
        normaliseTerm(entry.query) === normaliseTerm(query),
    );
    const status = found?.status ?? "not-measured";
    const measured =
      status === "measured" &&
      Number.isFinite(found.volume) &&
      found.volume > 0;
    const effective = measured ? effectiveVolume(found) : null;
    return {
      query,
      status: measured || status !== "measured" ? status : "no-data",
      volume: measured ? found.volume : null,
      effective: effective ? effective.value : null,
      spike: effective ? effective.spike : null,
      unchecked: effective ? effective.unchecked : false,
      source: found?.source ?? "",
      date: found?.date ?? "",
      owned: isOwned(query, owners),
    };
  });
}

// D4: the highest effective volume among queries no other page owns; if only an owned one reaches 10, that one.
function pickMain(queries) {
  const measured = queries.filter((q) => q.effective !== null);
  const best = (list) =>
    list.reduce(
      (top, q) => (top === null || q.effective > top.effective ? q : top),
      null,
    );
  const free = best(measured.filter((q) => !q.owned));
  if (free && free.effective >= MIN_VOLUME) return free;
  const owned = best(measured.filter((q) => q.owned));
  if (owned && owned.effective >= MIN_VOLUME) return owned;
  return free ?? owned;
}

/** D4: results looks still to make, within the calls left, best demand first. */
export function serpPlan(data, municipalities, owners) {
  const left = Math.max(0, MAX_CALLS - (data.calls ?? []).length);
  const done = new Set((data.serps ?? []).map((entry) => entry.municipality));
  const candidates = [];
  municipalities.forEach((municipality, order) => {
    if (done.has(municipality)) return;
    const main = pickMain(volumeRows(data, municipality, owners));
    if (main && main.effective >= MIN_VOLUME)
      candidates.push({
        municipality,
        query: main.query,
        effective: main.effective,
        order,
      });
  });
  candidates.sort((a, b) => b.effective - a.effective || a.order - b.order);
  return candidates
    .slice(0, left)
    .map(({ municipality, query }) => ({ municipality, query }));
}

function buildSheet(data, municipality, owners) {
  const queries = volumeRows(data, municipality, owners);
  const main = pickMain(queries);
  const failing = [];
  const anyMeasured = queries.some((q) => q.effective !== null);
  const demand = Boolean(main && main.effective >= MIN_VOLUME);
  if (!demand) {
    if (anyMeasured)
      failing.push(
        `menos de ${MIN_VOLUME} búsquedas al mes (${main.query}: volumen efectivo ${main.effective})`,
      );
    else if (queries.some((q) => q.status === "no-data"))
      failing.push("sin dato de volumen");
    else failing.push("sin medir: no se consultó ninguna de sus búsquedas");
  }
  const serp =
    (data.serps ?? []).find((entry) => entry.municipality === municipality) ??
    null;
  const sheet = {
    municipality,
    queries,
    mainQuery: main ?? null,
    demand,
    serpStatus: !demand ? "no necesaria" : serp ? "medido" : "sin medir",
    serpQuery: serp?.query ?? null,
    serpDate: serp?.date ?? null,
    dedicated: null,
    dedicatedPages: [],
    directories: [],
    mapPack: [],
    aiAnswer: [],
    local: null,
    ownership: main ? !main.owned : false,
    eligible: false,
    mergedInto: null,
    failing,
  };
  if (serp) {
    const top = (serp.organic ?? []).slice(0, 10);
    sheet.dedicatedPages = top.filter(
      (r) =>
        r.kind === "provider" &&
        r.refersToMunicipality === true &&
        mentions(municipality, r.title, { address: r.address }),
    );
    sheet.dedicated = sheet.dedicatedPages.length;
    sheet.directories = top.filter((r) => r.kind === "directory");
    sheet.mapPack = serp.mapPack ?? [];
    sheet.aiAnswer = serp.aiAnswer ?? [];
    sheet.local =
      top.some((r) => r.refersToMunicipality === true) ||
      sheet.mapPack.some((l) => l.refersToMunicipality === true);
  }
  if (demand && !serp) failing.push("resultados de Google sin medir");
  if (demand && serp) {
    if (!sheet.local)
      failing.push(
        "Google no la entiende como local (ningún resultado ni ficha del mapa se refiere al municipio)",
      );
    if (sheet.dedicated > MAX_DEDICATED)
      failing.push(
        `más de ${MAX_DEDICATED} páginas dedicadas (${sheet.dedicated})`,
      );
    if (!sheet.ownership)
      failing.push("su búsqueda principal es de otra página");
  }
  sheet.eligible =
    demand &&
    Boolean(serp) &&
    sheet.local === true &&
    sheet.dedicated <= MAX_DEDICATED &&
    sheet.ownership;
  return sheet;
}

export function evaluate(data, municipalities, owners) {
  const sheets = municipalities.map((municipality) =>
    buildSheet(data, municipality, owners),
  );
  const order = (sheet) => municipalities.indexOf(sheet.municipality);
  const rank = (a, b) =>
    a.dedicated - b.dedicated ||
    b.mainQuery.effective - a.mainQuery.effective ||
    order(a) - order(b);
  // D7: La Rinconada and San José de la Rinconada count as one municipality.
  const pair = sheets.filter(
    (s) =>
      s.eligible &&
      (s.municipality === RINCONADA || s.municipality === SAN_JOSE),
  );
  if (pair.length === 2) {
    const [winner, loser] = [...pair].sort(rank);
    loser.mergedInto = winner.municipality;
  }
  const ranked = sheets.filter((s) => s.eligible && !s.mergedInto).sort(rank);
  const batch = ranked.length >= BATCH_MIN;
  return {
    sheets,
    proposed: batch ? ranked.slice(0, BATCH_MAX) : [],
    substitutes: batch ? ranked.slice(BATCH_MAX) : [],
    batch,
  };
}

export const REPORT_START = "<!-- study:generated:start -->";
export const REPORT_END = "<!-- study:generated:end -->";

const cell = (text) => String(text).replace(/\|/g, "\\|");

function volumeText(q) {
  if (q.status === "not-measured") return "sin medir";
  if (q.status === "no-data" || !q.volume) return "sin dato";
  return String(q.volume);
}

function effectiveText(q) {
  if (q.effective === null || q.status !== "measured") return volumeText(q);
  if (q.spike) {
    const base =
      q.effective > 0
        ? `${q.effective} sin el pico`
        : "sin demanda fuera del pico";
    return `${base} (pico de ${q.spike.volume} en ${q.spike.month}; total ${q.volume})`;
  }
  return q.unchecked ? `${q.volume} (pico sin comprobar)` : String(q.volume);
}

function reportLines(result, data) {
  const lines = [REPORT_START, "", "### Recomendación", ""];
  const describe = (s) =>
    `${s.municipality}: «${s.mainQuery.query}», ${effectiveText(s.mainQuery)} al mes, ${s.dedicated} páginas dedicadas (resultados del ${s.serpDate})`;
  if (result.batch) {
    result.proposed.forEach((s, i) => lines.push(`${i + 1}. ${describe(s)}.`));
    if (result.substitutes.length) {
      lines.push("", "Suplentes, por orden:", "");
      result.substitutes.forEach((s) => lines.push(`- ${describe(s)}.`));
    }
    const merged = result.sheets.filter((s) => s.mergedInto);
    for (const s of merged) {
      lines.push(
        "",
        `${s.municipality} cumple las condiciones, pero cuenta como un solo municipio con ${s.mergedInto}: solo entra una página para ambos.`,
      );
    }
  } else {
    lines.push(
      `No hay tanda: menos de ${BATCH_MIN} municipios cumplen todas las condiciones. Condición que falla en cada uno:`,
      "",
    );
    for (const s of result.sheets) {
      lines.push(
        `- ${s.municipality}: ${s.eligible ? "cumple todas las condiciones" : s.failing.join("; ")}.`,
      );
    }
  }
  lines.push(
    "",
    "### Demanda por municipio",
    "",
    "| Municipio | Búsqueda principal | Volumen mensual | Fuente | Fecha |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const s of result.sheets) {
    const q = s.mainQuery;
    if (!q) {
      const text = s.queries.some((x) => x.status === "no-data")
        ? "sin dato"
        : "sin medir";
      lines.push(`| ${cell(s.municipality)} | ${text} | ${text} |  |  |`);
    } else
      lines.push(
        `| ${cell(s.municipality)} | ${cell(q.query)} | ${cell(effectiveText(q))} | ${cell(q.source)} | ${q.date} |`,
      );
  }
  lines.push("", "### Fichas", "");
  for (const s of result.sheets) {
    lines.push(`#### ${s.municipality}`, "");
    if (!s.demand) {
      lines.push(
        `- Demanda: no llega a ${MIN_VOLUME} búsquedas al mes o no hay dato; no se miraron los resultados.`,
      );
    } else if (s.serpStatus === "sin medir") {
      lines.push(
        "- Resultados de Google: sin medir (fuera del límite de consultas). No se puede elegir.",
      );
    } else {
      lines.push(
        `- Páginas dedicadas entre los 10 primeros resultados orgánicos de «${s.serpQuery}»: ${s.dedicated} (mirado el ${s.serpDate}).`,
        `- Google la entiende como local: ${s.local ? "sí" : "no la entiende como local"}.`,
        `- Aparte, sin sumar: ${s.directories.length} directorios, ${s.mapPack.length} fichas del mapa, ${s.aiAnswer.length} páginas citadas en la respuesta de IA.`,
      );
    }
    lines.push(
      `- Condiciones: ${s.eligible ? "cumple todas" : s.failing.join("; ")}.`,
      "",
    );
  }
  lines.push(
    "### Anexo: las 64 búsquedas",
    "",
    "| Municipio | Búsqueda | Volumen | Fuente | Fecha |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const s of result.sheets) {
    for (const q of s.queries) {
      lines.push(
        `| ${cell(s.municipality)} | ${cell(q.query)} | ${cell(effectiveText(q))} | ${cell(q.source)} | ${q.date} |`,
      );
    }
  }
  lines.push(
    "",
    "### Consultas hechas",
    "",
    `Consultas hechas: ${(data.calls ?? []).length} de ${MAX_CALLS}.`,
    "",
    "| N.º | Herramienta | Consulta | Estado |",
    "| --- | --- | --- | --- |",
  );
  for (const c of data.calls ?? []) {
    const what = c.params?.keyword
      ? c.params.keyword
      : `bloque ${c.params?.block} (${c.params?.keywords} búsquedas)`;
    const state = c.status === "ok" ? "ok" : `error: ${c.error ?? c.status}`;
    lines.push(`| ${c.n} | ${cell(c.tool)} | ${cell(what)} | ${cell(state)} |`);
  }
  lines.push("", REPORT_END);
  return lines;
}

/** Markdown in Spanish for the generated block of the study. */
export function renderReport(result, data) {
  return reportLines(result, data).join("\n");
}
