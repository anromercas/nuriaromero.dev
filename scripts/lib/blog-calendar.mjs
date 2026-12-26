// Publishing calendar of the blog (seo/contenido/calendario.md).
// Pure functions: callers pass all data in. Dates are "YYYY-MM-DD", computed in UTC.
import { coveredBy } from "./topic-dedup.mjs";

const DAY_MS = 86_400_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NETWORKS = [
  ["instagram", /\binstagram\b/i],
  ["facebook", /\bfacebook\b/i],
  ["tiktok", /\btiktok\b/i],
  ["x", /\bX\b/],
  ["threads", /\bthreads\b/i],
];

// Days before the publication date at which each approval is due (ADR 0020 steps).
const APPROVAL_OFFSETS = { 1: -14, 2: -11, 3: -8, 4: -5, 5: -1 };

// ADR 0024: a post has one owner approval, "Aprobación única (post terminado)",
// due five days before its date. The two posts that were already under way
// keep the approvals they had. Provisional: removed by NRD-621.
const SINGLE_APPROVAL_OFFSET = -5;
const LEGACY_DATES = ["2027-01-19", "2027-04-06"];

const toMs = (date) => Date.parse(`${date}T00:00:00Z`);
const toDate = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (date, days) => toDate(toMs(date) + days * DAY_MS);
const weekday = (date) => new Date(toMs(date)).getUTCDay(); // 0 = Sunday
const isDate = (value) => typeof value === "string" && DATE.test(value);
// A date that has the shape and exists in the calendar (2027-02-30 does not).
const isRealDate = (value) => {
  if (!isDate(value)) return false;
  const ms = toMs(value);
  return !Number.isNaN(ms) && toDate(ms) === value;
};

function isoWeek(date) {
  const thursday = toMs(date) + (4 - (weekday(date) || 7)) * DAY_MS;
  const year = new Date(thursday).getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = Math.floor((thursday - jan1) / DAY_MS / 7) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** First and third Tuesdays of each month, from `start` (inclusive). */
export function publishDates(start, count) {
  const dates = [];
  let cursor = toMs(start);
  for (let guard = 0; dates.length < count && guard < 3660; guard += 1) {
    const date = toDate(cursor);
    const day = Number(date.slice(8));
    if (weekday(date) === 2 && (day <= 7 || (day >= 15 && day <= 21)))
      dates.push(date);
    cursor += DAY_MS;
  }
  return dates;
}

/** Last day for each approval of a post dated `date`. */
export function approvalDeadlines(date) {
  return Object.fromEntries(
    Object.entries(APPROVAL_OFFSETS).map(([step, offset]) => [
      Number(step),
      addDays(date, offset),
    ]),
  );
}

/** Last day of the single owner approval of a post dated `date` (D-5). */
export function singleApprovalDeadline(date) {
  return addDays(date, SINGLE_APPROVAL_OFFSET);
}

/**
 * TikTok publications of `month` ("YYYY-MM"): the strategy has a piece on
 * Monday, Wednesday, Thursday and Friday (`base`). Adding a Tuesday piece
 * per new post gives `add`; moving the blog piece gives `move` (= base).
 */
export function tiktokPieces(month, postDates) {
  const [year, mon] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  let base = 0;
  for (let day = 1; day <= days; day += 1) {
    if (
      [1, 3, 4, 5].includes(new Date(Date.UTC(year, mon - 1, day)).getUTCDay())
    )
      base += 1;
  }
  const posts = postDates.filter((date) => date.startsWith(`${month}-`)).length;
  return { base, add: base + posts, move: base };
}

// ---------------------------------------------------------------- parsing

function splitSections(markdown) {
  const sections = [];
  let current = { name: "", lines: [] };
  for (const line of markdown.split("\n")) {
    const heading = /^## (.+?)\s*$/.exec(line);
    if (heading) {
      sections.push(current);
      current = { name: heading[1], lines: [] };
    } else current.lines.push(line);
  }
  sections.push(current);
  return sections.map(({ name, lines }) => ({ name, body: lines.join("\n") }));
}

const field = (body, key) => {
  const match = new RegExp(`^- ${key}:[ \\t]*(.*)$`, "m").exec(body);
  return match ? match[1].trim() : null;
};

const firstWord = (text) =>
  text ? (/^[\p{L}-]+/u.exec(text)?.[0] ?? null) : null;

export function findNetworks(text) {
  return NETWORKS.filter(([, pattern]) => pattern.test(text ?? "")).map(
    ([name]) => name,
  );
}

function tableRows(body) {
  return body
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) =>
      line
        .replace(/^\||\|\s*$/g, "")
        .split("|")
        .map((cell) => cell.trim()),
    )
    .filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell)));
}

const dash = (cell) => (cell === undefined || cell === "-" ? null : cell);

function parseEntry(heading, body) {
  const match = /^### (\d{4}-\d{2}-\d{2}), (\d{2}:\d{2}): (.+)$/.exec(heading);
  const entry = {
    heading,
    date: match ? match[1] : null,
    time: match ? match[2] : null,
    title: match ? match[3].trim() : null,
    noTopic: false,
    reason: field(body, "Motivo"),
    topic: field(body, "Tema"),
    slugText: field(body, "Slug"),
    slug: null,
    storyText: field(body, "Historia"),
    story: null,
    keyword: field(body, "Búsqueda principal"),
    volume: null,
    source: null,
    measured: null,
    dataDate: null,
    savedIn: null,
    page: field(body, "Página de servicio"),
    step: null,
    stepText: field(body, "Paso del pipeline"),
    approvals: {},
    singleApproval: null,
    merge: field(body, "Fusión"),
    distribution: null,
    warning: field(body, "Aviso"),
  };
  entry.noTopic = entry.title === "sin tema";
  if (entry.slugText && !/^sin definir/.test(entry.slugText))
    entry.slug = entry.slugText.split(/\s/)[0];
  entry.story = /NRD-\d+/.exec(entry.storyText ?? "")?.[0] ?? null;

  const volume = field(body, "Volumen");
  if (volume !== null) {
    entry.volumeText = volume;
    const number = /^(\d[\d.]*)\b/.exec(volume);
    entry.volume = number ? Number(number[1].replace(/\./g, "")) : null;
    const inner = /\(([^)]*)\)/.exec(volume)?.[1] ?? "";
    entry.source = inner.split(",")[0].trim() || null;
    entry.measured = /medición (\d{4}-\d{2}-\d{2})/.exec(inner)?.[1] ?? null;
    entry.dataDate = /dato (\d{4}-\d{2}-\d{2})/.exec(inner)?.[1] ?? null;
    entry.savedIn = /`([^`]+)`/.exec(inner)?.[1] ?? null;
  }
  const step = /^(\d+)/.exec(entry.stepText ?? "");
  entry.step = step ? Number(step[1]) : null;

  for (const line of body.split("\n")) {
    const approval =
      /^\s+- Aprobación (\d) \([^)]*\): (\d{4}-\d{2}-\d{2})/.exec(line);
    if (approval) entry.approvals[Number(approval[1])] = approval[2];
  }

  entry.singleApproval =
    /\d{4}-\d{2}-\d{2}/.exec(
      field(body, "Aprobación única \\(post terminado\\)") ?? "",
    )?.[0] ?? null;

  const distribution = field(body, "Difusión");
  if (distribution !== null) {
    const head = distribution.split(";")[0];
    entry.distribution = {
      date: /\d{4}-\d{2}-\d{2}/.exec(head)?.[0] ?? null,
      networks: findNetworks(head),
      waits: /espera/i.test(distribution),
      text: distribution,
    };
  }
  return entry;
}

function parseEntries(body) {
  const entries = [];
  const parts = body
    .split(/^(?=### )/m)
    .filter((part) => part.startsWith("### "));
  for (const part of parts) {
    const [heading, ...rest] = part.split("\n");
    entries.push(parseEntry(heading.trim(), rest.join("\n")));
  }
  return entries;
}

export function parseCalendar(markdown) {
  const sections = splitSections(markdown ?? "");
  const named = (pattern) => sections.find((s) => pattern.test(s.name));
  const intro = sections[0]?.body ?? "";
  const decisionBody = named(/^Decisión abierta/)?.body ?? "";
  const publishedBody = named(/^Posts ya publicados/)?.body ?? "";
  const distributionBody = named(/^Difusión/)?.body ?? "";
  const dropBody = named(/^Si un post se cae/)?.body ?? "";

  const tiktok = tableRows(decisionBody)
    .filter((cells) => /^\d{4}-\d{2}$/.test(cells[0]))
    .map(([month, base, add, move]) => ({
      month,
      base: Number(base),
      add: Number(add),
      move: Number(move),
    }));

  const published = tableRows(publishedBody)
    .slice(1)
    .map(([slug, status, piece, week, day, networks]) => ({
      slug,
      status,
      piece: dash(piece) ? (/`([^`]+)`/.exec(piece)?.[1] ?? piece) : null,
      pieceState: /\(([^)]+)\)/.exec(piece ?? "")?.[1] ?? null,
      week: dash(week) ?? null,
      day: dash(day) ?? null,
      networks: findNetworks(dash(networks) ?? ""),
    }));

  return {
    status: firstWord(field(intro, "Estado")),
    decision: firstWord(field(decisionBody, "Estado")),
    tiktok,
    rules: `${distributionBody}\n${dropBody}`.trim(),
    distributionRules: distributionBody.trim(),
    dropRules: dropBody.trim(),
    entries: parseEntries(named(/^Posts$/)?.body ?? ""),
    published,
  };
}

// ----------------------------------------------------------------- checks

const REQUIRED = [
  ["topic", "Tema"],
  ["storyText", "Historia"],
  ["slugText", "Slug"],
  ["keyword", "Búsqueda principal"],
  ["volume", "Volumen"],
  ["page", "Página de servicio"],
  ["stepText", "Paso del pipeline"],
  ["merge", "Fusión"],
  ["distribution", "Difusión"],
];

function entryProblems(entry, calendar, context) {
  const label = entry.date ?? entry.heading;
  const problems = [];
  const add = (message) => problems.push(`${label}: ${message}`);

  if (!entry.date)
    return [`${label}: heading is not "### <date>, 10:00: <title>"`];
  if (!isRealDate(entry.date)) return [`${label}: not a real date`];
  if (entry.time !== "10:00") add(`time is ${entry.time}, expected 10:00`);

  if (entry.noTopic) {
    if (!entry.reason) add("«sin tema» needs a - Motivo: line");
    if (entry.keyword) add("«sin tema» must not have a main search");
    if (entry.volume !== null) add("«sin tema» must not have a volume");
    return problems;
  }

  for (const [key, label_] of REQUIRED)
    if (entry[key] === null || entry[key] === "")
      add(`missing field «${label_}»`);

  if (entry.volume !== null) {
    if (!entry.source) add("volume without a source");
    if (!isDate(entry.measured)) add("volume without a measurement date");
  }

  if (entry.page && !(context.serviceRoutes ?? []).includes(entry.page))
    add(`page ${entry.page} is not a service page`);

  if (
    entry.stepText !== null &&
    (entry.step < 1 || entry.step > 5 || entry.step === null)
  )
    add("pipeline step must be a number from 1 to 5");

  const deadlines = approvalDeadlines(entry.date);
  if (LEGACY_DATES.includes(entry.date)) {
    if (entry.step >= 1 && entry.step <= 5) {
      for (let n = entry.step; n <= 5; n += 1) {
        if (!entry.approvals[n]) add(`pending approval ${n} has no last day`);
        else if (entry.approvals[n] !== deadlines[n])
          add(
            `approval ${n} last day is ${entry.approvals[n]}, expected ${deadlines[n]}`,
          );
      }
    }
  } else {
    const expected = singleApprovalDeadline(entry.date);
    if (Object.keys(entry.approvals).length)
      add("lists numbered approvals; this post has only the single approval");
    if (!entry.singleApproval)
      add(
        `missing the single approval «Aprobación única (post terminado)» (${expected})`,
      );
    else if (entry.singleApproval !== expected)
      add(
        `single approval last day is ${entry.singleApproval}, expected ${expected}`,
      );
  }

  if (entry.merge !== null) {
    const mergeDate = /\d{4}-\d{2}-\d{2}/.exec(entry.merge)?.[0];
    if (mergeDate !== deadlines[5] || !entry.merge.includes("10:00"))
      add(`merge must be at the latest on ${deadlines[5]} at 10:00`);
  }

  const distribution = entry.distribution;
  if (distribution) {
    if (distribution.date !== entry.date)
      add(`distribution date is ${distribution.date}, expected ${entry.date}`);
    if (!distribution.networks.includes("facebook"))
      add("distribution must include Facebook");
    if (!distribution.waits)
      add("distribution must say it waits if the post is not live at 10:00");
  }

  if (entry.keyword) {
    const clash = (other, where) => {
      if (coveredBy(entry.keyword, other))
        add(`main search «${entry.keyword}» repeats «${other}» (${where})`);
    };
    for (const owner of context.owners ?? [])
      clash(owner.keyword, `owned by ${owner.url}`);
    for (const topic of context.topics ?? [])
      if (!entry.slug || topic.slug !== entry.slug)
        clash(topic.keyword, `post ${topic.slug}`);
    for (const intent of context.intents ?? [])
      clash(intent.topic, `owned by ${intent.url}`);
    for (const post of context.posts ?? [])
      if (post.title && (!entry.slug || post.slug !== entry.slug))
        clash(post.title, `post title ${post.slug}`);
    for (const other of calendar.entries)
      if (other !== entry && other.keyword)
        clash(other.keyword, `entry ${other.date}`);
  }
  return problems;
}

export function calendarProblems(calendar, context = {}) {
  const problems = [];
  if (!calendar.status) problems.push("calendar: missing «Estado» line");
  if (!calendar.decision)
    problems.push("calendar: the open decision has no «Estado» line");
  if (calendar.status === "aprobado" && calendar.decision === "abierta")
    problems.push("calendar: approved but the decision is still open");

  const dates = calendar.entries.map((entry) =>
    isRealDate(entry.date) ? entry.date : null,
  );
  if (!calendar.entries.length) problems.push("calendar: no entries");
  for (const entry of calendar.entries) {
    if (
      isRealDate(entry.date) &&
      !publishDates(entry.date, 1).includes(entry.date)
    )
      problems.push(`${entry.date}: not a first or third Tuesday`);
    problems.push(...entryProblems(entry, calendar, context));
  }
  const valid = dates.filter(Boolean);
  if (valid.some((date, i) => i > 0 && date <= valid[i - 1]))
    problems.push("calendar: entry dates are not in ascending order");

  // TikTok table against the computed counts and the monthly limit.
  const months = [...new Set(valid.map((date) => date.slice(0, 7)))];
  for (const month of months) {
    const row = calendar.tiktok.find((r) => r.month === month);
    if (!row) {
      problems.push(`${month}: missing row in the TikTok table`);
      continue;
    }
    const expected = tiktokPieces(month, valid);
    for (const key of ["base", "add", "move"])
      if (row[key] !== expected[key])
        problems.push(
          `${month}: TikTok ${key} is ${row[key]}, expected ${expected[key]}`,
        );
    const quota = context.monthlyQuota;
    if (quota !== undefined && (row.add > quota || row.move > quota))
      problems.push(
        `${month}: TikTok publications exceed the limit of ${quota}`,
      );
  }

  // Published posts.
  const publishedSlugs = context.publishedSlugs ?? [];
  const tableSlugs = calendar.published.map((row) => row.slug);
  const entrySlugs = calendar.entries.map((entry) => entry.slug);
  for (const slug of publishedSlugs)
    if (!tableSlugs.includes(slug) && !entrySlugs.includes(slug))
      problems.push(`${slug}: published post missing from the table`);
  for (const slug of tableSlugs)
    if (!publishedSlugs.includes(slug))
      problems.push(`${slug}: row is not a published post`);
  for (const row of calendar.published) {
    const add = (message) => problems.push(`${row.slug}: ${message}`);
    if (row.status === "difundido") {
      if (!row.piece) add("«difundido» without a piece that links to it");
      else if (!["publicada", "programada"].includes(row.pieceState))
        add(
          `«difundido» piece is «${row.pieceState}», expected publicada or programada`,
        );
    } else if (row.status === "sin difundir") {
      if (!row.week) add("«sin difundir» without a week");
      if (!row.day) add("«sin difundir» without a day");
      else if (!isRealDate(row.day)) add(`day ${row.day} is not a real date`);
      else {
        if (row.week && isoWeek(row.day) !== row.week)
          add(`day ${row.day} is not in week ${row.week}`);
        if (valid.includes(row.day))
          add(`day ${row.day} is the date of a new post`);
      }
      if (!row.networks.includes("facebook"))
        add("networks must include Facebook");
    } else add(`status «${row.status}» is not difundido or sin difundir`);
  }
  return problems;
}
