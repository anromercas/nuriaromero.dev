// Normalised keyword-data contract for the blog pipeline.
// Adapters: normalised format, DataForSEO API envelope, bare DataForSEO Labs
// result, condensed per-call DataForSEO export (as saved by the SEO runs in
// .claude/state/seo/raw/), Search Console response.
import { normaliseTerm } from "./keyword-ownership.mjs";

const KINDS = ["paa", "keyword", "gsc", "client-question"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const QUESTION_STARTS = [
  "que",
  "como",
  "cuanto",
  "cuanta",
  "cuantos",
  "cuantas",
  "cual",
  "cuales",
  "cuando",
  "donde",
  "por que",
  "quien",
  "quienes",
  "para que",
  "es",
  "se puede",
  "puedo",
  "merece la pena",
  "vale la pena",
];

export function isQuestion(text) {
  if (/[¿?]/.test(text)) return true;
  const norm = normaliseTerm(text);
  return QUESTION_STARTS.some((s) => norm === s || norm.startsWith(`${s} `));
}

const num = (value) => (typeof value === "number" ? value : null);
const str = (value) =>
  typeof value === "string" && value.trim() ? value : null;

function unknown(file) {
  return new Error(`unknown keyword-data shape: ${file ?? "<input>"}`);
}

function fromNormalized(json, file) {
  const items = json.items.map((raw, index) => {
    const question = str(raw?.question);
    const keyword =
      str(raw?.keyword) ?? (question ? normaliseTerm(question) : null);
    if (!keyword)
      throw new Error(
        `invalid keyword-data item ${index}: needs keyword or question: ${file ?? "<input>"}`,
      );
    if (!KINDS.includes(raw.kind))
      throw new Error(
        `invalid keyword-data item ${index}: kind must be one of ${KINDS.join(", ")}: ${file ?? "<input>"}`,
      );
    const item = {
      kind: raw.kind,
      keyword,
      question,
      volume: num(raw.volume),
      difficulty: num(raw.difficulty),
      intent: str(raw.intent),
    };
    if (raw.impressions !== undefined) item.impressions = num(raw.impressions);
    return item;
  });
  return { source: json.source, date: json.date, items };
}

const KEYWORD_ENDPOINTS = [
  "dataforseo_labs_google_keyword_overview",
  "dataforseo_labs_google_keyword_ideas",
  "dataforseo_labs_google_related_keywords",
  "dataforseo_labs_google_keyword_suggestions",
  "kw_data_google_ads_search_volume",
];
const PAA_ENDPOINTS = ["serp_organic_live_advanced"];

// A Labs item: the keyword sits on the item or, for Related Keywords, under
// `keyword_data`.
function labsItem(it) {
  const data = typeof it?.keyword === "string" ? it : it?.keyword_data;
  if (typeof data?.keyword !== "string") return null;
  return {
    kind: "keyword",
    keyword: data.keyword,
    question: null,
    volume: num(data.keyword_info?.search_volume),
    difficulty: num(data.keyword_properties?.keyword_difficulty),
    intent: str(data.search_intent_info?.main_intent),
  };
}

function paaItem(title) {
  return {
    kind: "paa",
    keyword: normaliseTerm(title),
    question: title,
    volume: null,
    difficulty: null,
    intent: null,
  };
}

function itemsFromList(list) {
  const items = [];
  for (const it of list) {
    if (it?.type === "people_also_ask") {
      for (const q of it.items ?? []) {
        const title = str(q?.title);
        if (title) items.push(paaItem(title));
      }
      continue;
    }
    const item = labsItem(it);
    if (item) items.push(item);
    // other SERP item types (organic, ads, ...) carry no topic: ignored
  }
  return items;
}

const folderDate = (folder) => {
  const m = /^(\d{4}-\d{2}-\d{2})(?:-|$)/.exec(folder ?? "");
  return m ? m[1] : null;
};

function fromDataForSeo(json, options) {
  const task = json.tasks[0];
  const results = Array.isArray(task?.result) ? task.result : [];
  const items = [];
  for (const entry of results) {
    if (typeof entry?.keyword === "string" && "search_volume" in entry) {
      items.push({
        kind: "keyword",
        keyword: entry.keyword,
        question: null,
        volume: num(entry.search_volume),
        difficulty: null,
        intent: null,
      });
    } else if (Array.isArray(entry?.items)) {
      items.push(...itemsFromList(entry.items));
    } else {
      throw unknown(options.file);
    }
  }
  const datetime = str(results[0]?.datetime);
  const date =
    options.date ??
    (datetime ? datetime.slice(0, 10) : null) ??
    folderDate(options.folder);
  if (!date || !DATE.test(date))
    throw new Error(
      `DataForSEO export needs a date (pass the date option): ${options.file ?? "<input>"}`,
    );
  const fn = str(task?.data?.function);
  return { source: fn ? `dataforseo:${fn}` : "dataforseo", date, items };
}

function resolveDate(options, extra) {
  const date = options.date ?? extra ?? folderDate(options.folder);
  if (!date || !DATE.test(date))
    throw new Error(
      `DataForSEO export needs a date (pass the date option or keep it in a YYYY-MM-DD-... folder): ${options.file ?? "<input>"}`,
    );
  return date;
}

// Bare DataForSEO Labs result: { items: [...] } without the API envelope.
function fromLabsResult(json, options) {
  const datetime = str(json.datetime);
  return {
    source: "dataforseo:labs",
    date: resolveDate(options, datetime ? datetime.slice(0, 10) : null),
    items: itemsFromList(json.items),
  };
}

// Condensed per-call export written by the SEO runs: { endpoint, status,
// returned?: [...], paa?: { questions: [...] } }.
function fromCondensed(json, options) {
  const file = options.file ?? "<input>";
  const endpoint = json.endpoint;
  const status = str(json.status);
  const skipped = (why) => ({
    source: `dataforseo:${endpoint}`,
    date: options.date ?? folderDate(options.folder),
    items: [],
    notice: `${file}: skipped, ${why}`,
  });
  if (status && /^ERROR/i.test(status))
    return skipped(`the call failed (${status})`);
  const isKeywordEndpoint = KEYWORD_ENDPOINTS.includes(endpoint);
  const isPaaEndpoint = PAA_ENDPOINTS.includes(endpoint);
  if (!isKeywordEndpoint && !isPaaEndpoint) {
    if (Array.isArray(json.returned))
      throw new Error(`${file}: unknown DataForSEO endpoint ${endpoint}`);
    return skipped(`${endpoint} has no keywords to propose`);
  }
  const items = [];
  if (isKeywordEndpoint) {
    if (!Array.isArray(json.returned))
      return skipped(`${endpoint} returned no keyword rows`);
    for (const row of json.returned) {
      const keyword = str(row?.keyword);
      if (!keyword) continue;
      items.push({
        kind: "keyword",
        keyword,
        question: null,
        volume: num(row.search_volume),
        difficulty: num(row.keyword_difficulty),
        intent: str(row.intent),
      });
    }
  } else {
    const questions = json.paa?.questions;
    if (Array.isArray(questions))
      for (const q of questions) {
        const title = str(q);
        if (title) items.push(paaItem(title));
      }
  }
  return {
    source: `dataforseo:${endpoint}`,
    date: resolveDate(options, null),
    items,
  };
}

function fromSearchConsole(json, options) {
  if (!options.date || !DATE.test(options.date))
    throw new Error(
      `Search Console export needs a date (pass the date option): ${options.file ?? "<input>"}`,
    );
  const items = json.rows.map((row) => {
    const query = str(row?.keys?.[0]);
    if (!query) throw unknown(options.file);
    return {
      kind: "gsc",
      keyword: normaliseTerm(query),
      question: null,
      volume: null,
      difficulty: null,
      intent: null,
      impressions: num(row.impressions),
    };
  });
  return { source: "gsc", date: options.date, items };
}

export function normaliseKeywordData(json, options = {}) {
  if (json === null || typeof json !== "object" || Array.isArray(json))
    throw unknown(options.file);
  if (
    typeof json.source === "string" &&
    typeof json.date === "string" &&
    DATE.test(json.date) &&
    Array.isArray(json.items)
  )
    return fromNormalized(json, options.file);
  if (Array.isArray(json.tasks) && json.tasks.length > 0)
    return fromDataForSeo(json, options);
  if (Array.isArray(json.rows)) return fromSearchConsole(json, options);
  if (typeof json.endpoint === "string") return fromCondensed(json, options);
  if (
    Array.isArray(json.items) &&
    json.items.some((it) => labsItem(it) || it?.type === "people_also_ask")
  )
    return fromLabsResult(json, options);
  throw unknown(options.file);
}
