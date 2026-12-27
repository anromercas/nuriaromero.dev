// Origin of a blog topic (ADR 0024): a topic may be approved automatically
// only when it comes from an entry of the approved calendar, an idea the owner
// approved, or (revise mode only) the story that asks for the revision.
// Provisional: removed by NRD-621.

import { isDraft } from "./blog-posts.mjs";

const IDEA_OK = ["aprobada", "en curso", "publicada"];

function line(text, name) {
  const match = new RegExp(`^- ${name}:[ \\t]*(.*)$`, "m").exec(text ?? "");
  return match ? match[1].trim() : null;
}

/**
 * A topic with the line `- Descartado:` is accepted only when its post is a
 * draft or was never written (NRD-777).
 * @param {{ tema: string, post?: string | null }} input post: source of
 *   src/content/blog/<slug>.md, or null when the file does not exist
 * @returns {string | null} the problem; null without the line or when valid
 */
export function discardProblem({ tema, post }) {
  if (line(tema, "Descartado") === null) return null;
  const slug = line(tema, "Slug");
  if (!slug) return "tema.md says it was discarded but has no '- Slug:' line";
  if (post === null) return null;
  if (post === undefined)
    return `Descartado: the source of the post ${slug} was not given`;
  return isDraft(post)
    ? null
    : `Descartado: the post ${slug} is not a draft, a discarded post cannot be published`;
}

// Date rules of a discarded topic of the calendar (calendario.md, «Si un post
// se cae»): its date must be given up, to another post or to «sin tema».
function discardedDateProblem({ origin, date, discarded, slug, calendar }) {
  if (discarded !== date)
    return `Origen ${origin}: Descartado '${discarded}' is not the date ${date} of the origin`;
  const entry = (calendar.entries ?? []).find((e) => e.date === date);
  if (!entry) return `Origen ${origin}: no entry of ${date} in the calendar`;
  if (entry.noTopic) return null;
  if (entry.slug === slug)
    return `Origen ${origin}: the entry of ${date} still has slug ${slug}`;
  return entry.slug
    ? null
    : `Origen ${origin}: the entry of ${date} has no slug and is not «sin tema»`;
}

/**
 * @param {{ tema: string, calendar: object, ideas: object[] | { ideas: object[] }, post?: string | null }} input
 * @returns {string | null} the problem, or null when the origin is valid
 */
export function topicOriginProblem({ tema, calendar, ideas, post }) {
  const discard = discardProblem({ tema, post });
  if (discard) return discard;
  const origin = line(tema, "Origen");
  if (!origin) return "tema.md has no '- Origen:' line";
  const slug = line(tema, "Slug");

  let match = /^calendario (\d{4}-\d{2}-\d{2})$/.exec(origin);
  if (match) {
    if (calendar?.status !== "aprobado")
      return `Origen ${origin}: the calendar is not approved`;
    const discarded = line(tema, "Descartado");
    if (discarded !== null)
      return discardedDateProblem({
        origin,
        date: match[1],
        discarded,
        slug,
        calendar,
      });
    const entry = (calendar.entries ?? []).find(
      (e) => e.date === match[1] && e.slug === slug,
    );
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
