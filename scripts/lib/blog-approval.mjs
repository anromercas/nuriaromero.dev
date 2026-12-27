// Origin of a blog topic (ADR 0024): a topic may be approved automatically
// only when it comes from an entry of the approved calendar, an idea the owner
// approved, or (revise mode only) the story that asks for the revision.
// Provisional: removed by NRD-621.

const IDEA_OK = ["aprobada", "en curso", "publicada"];

function line(text, name) {
  const match = new RegExp(`^- ${name}:[ \\t]*(.*)$`, "m").exec(text ?? "");
  return match ? match[1].trim() : null;
}

/**
 * @param {{ tema: string, calendar: object, ideas: object[] | { ideas: object[] } }} input
 * @returns {string | null} the problem, or null when the origin is valid
 */
export function topicOriginProblem({ tema, calendar, ideas }) {
  const origin = line(tema, "Origen");
  if (!origin) return "tema.md has no '- Origen:' line";
  const slug = line(tema, "Slug");

  let match = /^calendario (\d{4}-\d{2}-\d{2})$/.exec(origin);
  if (match) {
    if (calendar?.status !== "aprobado")
      return `Origen ${origin}: the calendar is not approved`;
    const entry = (calendar.entries ?? []).find(
      (e) => e.date === match[1] && e.slug === slug,
    );
    // A discarded post keeps its topic; the calendar rule gave its date to
    // another post or left it «sin tema» (calendario.md, «Si un post se cae»),
    // and the topic records it with «- Descartado: <that date>».
    if (!entry && line(tema, "Descartado") === match[1]) return null;
    return entry
      ? null
      : `Origen ${origin}: no entry of ${match[1]} with slug ${slug} in the calendar`;
  }

  match = /^idea (\S+)$/.exec(origin);
  if (match) {
    const list = Array.isArray(ideas) ? ideas : (ideas?.ideas ?? []);
    const idea = list.find((i) => i.id === match[1]);
    if (!idea) return `Origen ${origin}: idea ${match[1]} is not in the queue`;
    return IDEA_OK.includes(idea.status)
      ? null
      : `Origen ${origin}: idea ${match[1]} is ${idea.status}, not approved`;
  }

  match = /^historia (NRD-\d+)$/.exec(origin);
  if (match) {
    return /^revisión\b/.test(line(tema, "Modo") ?? "")
      ? null
      : `Origen ${origin}: a story is an origin only with '- Modo: revisión'`;
  }

  return `Origen '${origin}' is not 'calendario <date>', 'idea <id>' or 'historia NRD-<n>'`;
}
