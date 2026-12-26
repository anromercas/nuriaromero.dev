// Pure parts of the approval notice of a blog post (ADR 0024): the table of
// checked sources, the notes of the team and the comment itself.
// Provisional: removed by NRD-621.

export const COMMENT_LIMIT = 65536; // characters GitHub accepts in a comment
const RESULTS = ["respalda", "no comprobada"];
const OWN_HOSTS = ["nuriaromero.dev", "www.nuriaromero.dev"];

const cells = (line) =>
  line
    .replace(/^\s*\|/, "")
    .replace(/\|\s*$/, "")
    .split("|")
    .map((c) => c.trim());

/**
 * Rows of `fuentes.md`:
 * `| Dato o afirmación | Fuente | Abierta el | Resultado | Nota |`.
 * A row with no date or a result other than `respalda` / `no comprobada`
 * is a problem that names it.
 */
export function parseSources(markdown) {
  const rows = [];
  const problems = [];
  let header = true;
  for (const line of String(markdown ?? "").split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const c = cells(line);
    if (c.every((x) => /^:?-+:?$/.test(x))) continue;
    if (header) {
      header = false; // the first table row is the header
      continue;
    }
    const [claim = "", source = "", date = "", result = "", note = ""] = c;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      problems.push(`fuentes.md: the row «${claim}» has no date (Abierta el)`);
    else if (!RESULTS.includes(result))
      problems.push(
        `fuentes.md: the row «${claim}» has the result «${result}», expected respalda or no comprobada`,
      );
    else if (!source)
      problems.push(`fuentes.md: the row «${claim}» has no source`);
    rows.push({ claim, source, date, result, note });
  }
  return { rows, problems };
}

const URL_PATTERN =
  /(?:https?:)?\/\/[^\s)>\]"'<|]+|(?<![/.\p{L}\p{N}])www\.[^\s)>\]"'<|]+/giu;
const INVALID = "UNPARSABLE: ";

// Absolute form of a link, or null when it is not a web link.
function normalizeUrl(text) {
  const href = resolveDestination(text);
  return href && /^https?:/.test(href) ? href : null;
}

const SITE = "https://nuriaromero.dev/";
// Destinations of inline links and images, reference definitions, html
// href/src, autolinks and bare URLs.
const DESTINATIONS = [
  /\]\(\s*<?([^)\s>]+)/g,
  /^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)/g,
  /\b(?:href|src)\s*=\s*["']?([^"'\s>]+)/gi,
  /<((?:https?:)?\/\/[^>\s]+)>/g,
  /((?:https?:)?\/\/[^\s)>\]"'<|]+)/g,
  /(?<![/.\p{L}\p{N}])(www\.[^\s)>\]"'<|]+)/giu,
];

// Only plain URLs are read, never decoded: a destination with an entity, a
// backslash, a % in the host, userinfo, an ampersand or non-ASCII characters
// needs the owner to read it (a parser and a reader could disagree on it).
const PLAIN_URL =
  /^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9._~/-]*)?(?:\?[a-z0-9._~/=-]*)?(?:#[a-z0-9._~/-]*)?$/i;
const RELATIVE = /^(?:\/(?!\/)|\.\.?\/|#)[a-z0-9._~/#?=-]*$/i;

// Absolute form of a destination, resolved against the own site; the raw
// text when it cannot be parsed (it is then reported); null when it is not
// a web link.
function resolveDestination(dest) {
  const text = dest.replace(/[.,;:]+$/, "");
  if (/^(?:mailto|tel):/i.test(text)) return null;
  if (RELATIVE.test(text)) return null; // the own site
  const absolute = /^www\./i.test(text)
    ? `http://${text}`
    : text.startsWith("//")
      ? `https:${text}`
      : text;
  if (!PLAIN_URL.test(absolute)) return `${INVALID}${dest}`;
  try {
    return new URL(absolute).href;
  } catch {
    return `${INVALID}${dest}`;
  }
}

/** Links added by a diff: only added lines after the first hunk header. */
export function addedLinks(diff) {
  const lines = String(diff ?? "").split("\n");
  const first = lines.findIndex((l) => l.startsWith("@@"));
  if (first < 0) return [];
  const links = new Set();
  for (const line of lines.slice(first)) {
    if (!line.startsWith("+")) continue;
    for (const pattern of DESTINATIONS)
      for (const match of line.slice(1).matchAll(pattern)) {
        const href = resolveDestination(match[1]);
        if (href) links.add(href);
      }
  }
  return [...links];
}

/** A diff with content but no hunk header cannot be read for links. */
export function diffProblem(diff) {
  return String(diff ?? "").trim() && !/^@@/m.test(diff)
    ? "the diff of the post has no hunk header (binary or odd diff), so its links cannot be checked"
    : null;
}

/** External links added by the PR that have no row in the table (equal URLs). */
export function missingSources(links, rows) {
  const listed = new Set(
    rows.flatMap((row) =>
      [...String(row.source).matchAll(URL_PATTERN)]
        .map((m) => normalizeUrl(m[0]))
        .filter(Boolean),
    ),
  );
  return [
    ...new Set(
      links
        .map((l) => normalizeUrl(l) ?? l)
        .filter((href) => {
          if (href.startsWith(INVALID)) return true;
          let host;
          try {
            host = new URL(href).hostname;
          } catch {
            return true;
          }
          return !OWN_HOSTS.includes(host) && !listed.has(href);
        }),
    ),
  ];
}

/** Notes of the team: `## Otras páginas` and `## Qué ha cambiado`. */
export function parseNotes(markdown) {
  const notes = { others: "", changes: "" };
  const parts = String(markdown ?? "").split(/^## /m);
  for (const part of parts.slice(1)) {
    const [title, ...rest] = part.split("\n");
    const text = rest.join("\n").trim();
    if (/^Otras páginas\s*$/.test(title)) notes.others = text;
    if (/^Qué ha cambiado\s*$/.test(title)) notes.changes = text;
  }
  return notes;
}

// Single-line fields come from files of the post: no HTML, no markdown links.
const esc = (text) =>
  String(text ?? "")
    .replace(/\s*\r?\n\s*/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\`\[\]!|*_~#]/g, (c) => `\\${c}`);
// Free text of the team notes keeps its markdown but no HTML.
const escHtml = (text) =>
  String(text ?? "")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/**
 * The demand line of `tema.md`. A new topic (approved automatically) needs it,
 * unless it is a revision; a topic the owner approved before this line existed
 * (`aprobado (<fecha>)`, such as NRD-455's) says so instead of failing; anything
 * else, including a missing file, fails closed.
 * @returns {{ demand: string | null, problem: string | null }}
 */
export function demandFor(tema) {
  const line = /^- Aviso de demanda:[ \t]*(.+)$/m.exec(tema ?? "")?.[1].trim();
  if (line) return { demand: line, problem: null };
  if (/^- Modo: revisión/m.test(tema ?? ""))
    return { demand: null, problem: null };
  // Only a topic the owner approved herself before this line existed.
  if (/^- Estado: aprobado \(\d{4}-\d{2}-\d{2}\)[ \t]*$/m.test(tema ?? ""))
    return {
      demand:
        "sin datos de demanda (el tema se aprobó antes de que existiera este aviso).",
      problem: null,
    };
  return {
    demand: null,
    problem: "tema.md has no «- Aviso de demanda:» line",
  };
}

const COVER_PATH =
  /^src\/assets\/blog\/(?:[^/]+\/)*[^/]+\.(?:jpe?g|png|webp|avif|gif|svg)$/i;
export const isPostAsset = (path) => COVER_PATH.test(path);

const SHOT_FILES = ["movil.jpg", "escritorio.jpg"];

/**
 * @returns {{ body: string, problems: string[] }}; the body is the comment,
 * and with any problem it must not be written.
 */
export function buildNotice({
  head,
  repo,
  post,
  cover,
  sources,
  otherPages,
  notes,
  shots,
  demand,
  revision = false,
  previous,
}) {
  const problems = [...(sources.problems ?? [])];
  const encode = (segment) =>
    encodeURIComponent(segment).replace(
      /[()!'*]/g,
      (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    );
  const raw = (path) =>
    `https://raw.githubusercontent.com/${repo}/${head}/${path.split("/").map(encode).join("/")}`;

  if (!cover?.alt) problems.push("the cover has no alt text");
  if (
    !COVER_PATH.test(cover?.path ?? "") ||
    /(^|\/)\.\.?(\/|$)/.test(cover.path)
  )
    problems.push(
      `the cover must be an image under src/assets/blog/, not ${cover?.path ?? "missing"}`,
    );
  for (const file of SHOT_FILES)
    if (!shots?.[file]) problems.push(`the screenshot ${file} is missing`);
  if (sources.required && sources.rows.length === 0)
    problems.push(
      "the post adds external links and seo/contenido/<slug>/fuentes.md has no rows",
    );
  for (const page of otherPages)
    if (!notes.others.includes(page))
      problems.push(
        `the page ${page} changed and the notes do not explain it (## Otras páginas)`,
      );
  if (previous && !notes.changes)
    problems.push(
      "the PR already has a notice: the notes need «## Qué ha cambiado» that explains what changed",
    );
  if (!demand && !revision)
    problems.push("tema.md has no «- Aviso de demanda:» line");

  const checked = sources.rows.filter((r) => r.result === "respalda");
  const unchecked = sources.rows.filter((r) => r.result !== "respalda");
  const body = post.body.replace(
    /\]\(\.\.\/\.\.\/assets\//g,
    `](${raw("src/assets/")}`,
  );

  const out = [];
  out.push(`<!-- post-approval head=${head} -->`);
  out.push(`## Aviso de aprobación: ${esc(post.title)}`, "");
  out.push(`- Fecha de publicación: ${esc(post.pubDate)}`);
  out.push(`- Commit descrito: \`${head}\``);
  if (demand) out.push(`- Aviso de demanda: ${esc(demand)}`);
  out.push("", "### Portada", "");
  if (COVER_PATH.test(cover?.path ?? ""))
    out.push(`![${esc(cover.alt)}](${raw(cover.path)})`, "");
  out.push(`Texto alternativo: ${esc(cover?.alt)}`, "");

  if (previous) {
    out.push("### Qué ha cambiado desde el aviso anterior", "");
    out.push(escHtml(notes.changes), "");
    out.push(`Aviso anterior: \`${previous.head}\`. Ficheros cambiados:`, "");
    for (const file of previous.changedFiles ?? []) out.push(`- ${esc(file)}`);
    out.push("");
  }

  out.push("### Fuentes comprobadas", "");
  if (checked.length) {
    for (const r of checked)
      out.push(
        `- ${esc(r.claim)}: ${esc(r.source)} (abierta el ${esc(r.date)})`,
      );
  } else if (!unchecked.length) {
    out.push("Este cambio queda sin enlaces externos nuevos que comprobar.");
  } else out.push("Ninguna fuente se ha podido comprobar.");
  out.push("");
  if (unchecked.length) {
    out.push("### No se ha podido comprobar", "");
    for (const r of unchecked)
      out.push(
        `- ${esc(r.claim)}: ${esc(r.source)} (abierta el ${esc(r.date)})${r.note ? `. ${esc(r.note)}` : ""}`,
      );
    out.push("");
  }

  out.push("### Cambios en otras páginas", "");
  if (otherPages.length) {
    out.push(escHtml(notes.others), "");
    for (const page of otherPages) out.push(`- ${esc(page)}`);
  } else out.push("Ninguno.");
  out.push("");

  out.push("### Capturas", "");
  for (const file of SHOT_FILES)
    out.push(
      `![${file === "movil.jpg" ? "Móvil, 375 px" : "Escritorio, 1280 px"}](${raw(`seo/contenido/${post.slug}/capturas/${file}`)})`,
      "",
    );

  out.push("### Cómo decidir", "");
  out.push(
    "- Para aprobar, añade la etiqueta `publish-approved` a la PR. Solo tú la añades.",
    "- Para pedir cambios, responde a este comentario.",
    "",
  );

  // The post goes last, in a fence longer than any backtick run it contains,
  // so nothing in it can close the fence or add markup to the sections above.
  const front = post.frontmatter ? `---\n${post.frontmatter}\n---\n\n` : "";
  const longest = Math.max(
    0,
    ...(`${front}${body}`.match(/`+/g)?.map((run) => run.length) ?? []),
  );
  const fence = "`".repeat(Math.max(3, longest + 1));
  out.push("### Texto completo del post", "");
  out.push(`${fence}markdown`, `${front}${body.trim()}`, fence, "");

  const text = `${out.join("\n")}\n`;
  if (text.length > COMMENT_LIMIT)
    problems.push(
      `the notice has ${text.length} characters, over the GitHub limit of ${COMMENT_LIMIT}`,
    );
  return { body: text, problems };
}
