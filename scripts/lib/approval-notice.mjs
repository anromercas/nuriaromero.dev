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

/** External links added by the PR that have no row in the table. */
export function missingSources(links, rows) {
  return [
    ...new Set(
      links.filter((link) => {
        let host;
        try {
          host = new URL(link).hostname;
        } catch {
          return true;
        }
        if (OWN_HOSTS.includes(host)) return false;
        return !rows.some((row) => row.source.includes(link));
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
  const raw = (path) =>
    `https://raw.githubusercontent.com/${repo}/${head}/${path}`;

  if (!cover?.alt) problems.push("the cover has no alt text");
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
  out.push(`## Aviso de aprobación: ${post.title}`, "");
  out.push(`- Fecha de publicación: ${post.pubDate}`);
  out.push(`- Commit descrito: \`${head}\``);
  if (demand) out.push(`- Aviso de demanda: ${demand}`);
  out.push("", "### Portada", "");
  if (cover?.path) out.push(`![${cover.alt ?? ""}](${raw(cover.path)})`, "");
  out.push(`Texto alternativo: ${cover?.alt ?? ""}`, "");

  if (previous) {
    out.push("### Qué ha cambiado desde el aviso anterior", "");
    out.push(notes.changes, "");
    out.push(`Aviso anterior: \`${previous.head}\`. Ficheros cambiados:`, "");
    for (const file of previous.changedFiles ?? []) out.push(`- \`${file}\``);
    out.push("");
  }

  out.push("### Texto completo del post", "");
  out.push("<details><summary>Abrir el texto</summary>", "", body.trim(), "");
  out.push("</details>", "");

  out.push("### Fuentes comprobadas", "");
  if (checked.length) {
    for (const r of checked)
      out.push(`- ${r.claim}: ${r.source} (abierta el ${r.date})`);
  } else if (!unchecked.length) {
    out.push("Este cambio queda sin enlaces externos nuevos que comprobar.");
  } else out.push("Ninguna fuente se ha podido comprobar.");
  out.push("");
  if (unchecked.length) {
    out.push("### No se ha podido comprobar", "");
    for (const r of unchecked)
      out.push(
        `- ${r.claim}: ${r.source} (abierta el ${r.date})${r.note ? `. ${r.note}` : ""}`,
      );
    out.push("");
  }

  out.push("### Cambios en otras páginas", "");
  if (otherPages.length) {
    out.push(notes.others, "");
    for (const page of otherPages) out.push(`- \`${page}\``);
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
  );

  const text = `${out.join("\n")}\n`;
  if (text.length > COMMENT_LIMIT)
    problems.push(
      `the notice has ${text.length} characters, over the GitHub limit of ${COMMENT_LIMIT}`,
    );
  return { body: text, problems };
}
