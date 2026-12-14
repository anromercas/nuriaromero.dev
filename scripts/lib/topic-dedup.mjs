// Drops shortlist candidates the site already owns, answers or has settled.
// Pure functions: callers pass all data in. Coverage is deterministic token
// containment, not semantic similarity.
import { normaliseTerm } from "./keyword-ownership.mjs";

export const STOPWORDS = new Set(
  "a al con de del el en la las lo los mi mis o para por se su sus te tu tus u un una unas unos y".split(
    " ",
  ),
);

export const BLOCKING_STATUSES = ["rechazada", "en curso", "publicada"];

const MIN_CONTAINED_TOKENS = 2;

export function topicTokens(text) {
  const tokens = normaliseTerm(text)
    .split(" ")
    .filter((token) => token && !STOPWORDS.has(token));
  return [...new Set(tokens)].sort();
}

const containsAll = (outer, inner) =>
  inner.length >= MIN_CONTAINED_TOKENS && inner.every((t) => outer.includes(t));

export function coveredBy(candidateText, referenceText) {
  const candidate = topicTokens(candidateText);
  const reference = topicTokens(referenceText);
  return containsAll(candidate, reference) || containsAll(reference, candidate);
}

const covers = (candidate, reference) =>
  coveredBy(candidate.question, reference) ||
  coveredBy(candidate.keyword, reference);

function firstReason(
  candidate,
  { owners, intents, posts, queue, blockingStatuses = BLOCKING_STATUSES },
) {
  for (const owner of owners) {
    if (covers(candidate, owner.keyword))
      return { kind: "owned-intent", ref: owner.url, detail: owner.keyword };
  }
  for (const intent of intents) {
    if (covers(candidate, intent.topic))
      return { kind: "owned-intent", ref: intent.url, detail: intent.topic };
  }
  for (const post of posts) {
    if (!post.draft && covers(candidate, post.title))
      return {
        kind: "published-post",
        ref: `/blog/${post.slug}/`,
        detail: post.title,
      };
  }
  for (const post of posts) {
    if (post.draft && covers(candidate, post.title))
      return { kind: "draft-post", ref: post.source, detail: post.title };
  }
  for (const idea of queue?.ideas ?? []) {
    if (
      blockingStatuses.includes(idea.status) &&
      (covers(candidate, idea.question) || covers(candidate, idea.keyword))
    )
      return { kind: "queued-idea", ref: idea.id, detail: idea.status };
  }
  return null;
}

export function describeReason(reason) {
  if (reason.kind === "owned-intent")
    return `Intención con página propietaria: ${reason.ref} («${reason.detail}»)`;
  if (reason.kind === "published-post")
    return `Ya respondida por el post publicado ${reason.ref}`;
  if (reason.kind === "draft-post")
    return `Ya tiene un borrador en ${reason.ref}`;
  return `Ya en la cola como «${reason.detail}» (${reason.ref})`;
}

/**
 * Queued `propuesta` ideas whose question or keyword a post title covers: a
 * clearly published post first, else a draft. Derived on each run, never stored.
 */
export function coveredProposals(ideas, posts) {
  const covered = [];
  for (const idea of ideas) {
    if (idea.status !== "propuesta") continue;
    const published = posts.find((p) => !p.draft && covers(idea, p.title));
    if (published) {
      covered.push({
        idea,
        reason: {
          kind: "published-post",
          ref: `/blog/${published.slug}/`,
          detail: published.title,
        },
      });
      continue;
    }
    const draft = posts.find((p) => p.draft && covers(idea, p.title));
    if (draft)
      covered.push({
        idea,
        reason: { kind: "draft-post", ref: draft.source, detail: draft.title },
      });
  }
  return covered;
}

export function dedupeCandidates(candidates, context) {
  const kept = [];
  const dropped = [];
  for (const candidate of candidates) {
    const reason = firstReason(candidate, context);
    if (reason) dropped.push({ candidate, reason });
    else kept.push(candidate);
  }
  return { kept, dropped };
}

// Words that frame a question without naming its topic.
export const FRAME_WORDS = new Set(
  "que es son cual cuales como diferencia diferencias entre hay significa significado definicion vs versus o".split(
    " ",
  ),
);

export function intentCore(text) {
  return topicTokens(text).filter((token) => !FRAME_WORDS.has(token));
}

const MIN_CORE_TOKENS = 2;

const volumeRank = (volume) => (volume === null ? -1 : volume);

/**
 * Groups candidates whose intent core is the same set of at least two tokens.
 * The primary is the highest-volume member (unknown last, ties keep the
 * earlier one) and takes its own position; the rest become its `variants`.
 */
export function groupNearDuplicates(candidates) {
  const groups = new Map();
  const order = [];
  for (const candidate of candidates) {
    const core = intentCore(candidate.question);
    const key = core.length >= MIN_CORE_TOKENS ? core.join(" ") : null;
    if (key === null) {
      order.push([candidate]);
    } else if (groups.has(key)) {
      groups.get(key).push(candidate);
    } else {
      const members = [candidate];
      groups.set(key, members);
      order.push(members);
    }
  }
  const primaries = order.map((members) => {
    let primary = members[0];
    for (const member of members)
      if (volumeRank(member.volume) > volumeRank(primary.volume))
        primary = member;
    const variants = members
      .filter((member) => member !== primary)
      .map(({ question, keyword, volume, sources }) => ({
        question,
        keyword,
        volume,
        sources,
      }));
    return { primary, variants };
  });
  // Each group sits where its primary sat in the input.
  const position = new Map(candidates.map((c, index) => [c, index]));
  return primaries
    .sort((a, b) => position.get(a.primary) - position.get(b.primary))
    .map(({ primary, variants }) => ({
      ...primary,
      variants: [...(primary.variants ?? []), ...variants],
    }));
}
