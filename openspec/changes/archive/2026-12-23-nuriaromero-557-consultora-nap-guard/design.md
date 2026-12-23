## Context

See proposal.md - Why. `scripts/lib/seo-local-queries-contract.mjs` has two expressions: `HOME_TERM` (`/consultor SEO en Sevilla/i`, line 18, used by `faqFailures`) and `NAP_HOME_TERM` (`/consultora? SEO en Sevilla/i`, line 19, used by `napFailures` on the direct answer only). `napFailures` already reads the whole NAP section with `readSection` for the address check. Today no text of the NAP block or of the «experto» answer has a form of the term; the byline link to the home (`src/pages/seo-local-sevilla.astro:217`) is outside both.

## Goals / Non-Goals

**Goals:** one expression for both rules, the NAP rule on the whole visible block, and the phrase found in both messages.

**Non-Goals:** reading attributes, watching other sections or pages, changing the page.

## Decisions

### D1 One expression, `HOME_TERM`, for both rules

`const HOME_TERM = /\bconsultor(?:a|es|as)?\s+(?:de\s+)?SEO\s+en\s+Sevilla/i;` replaces both constants. It covers the forms of AC1, AC2 and AC4 and also «consultora de SEO» and «consultoras de SEO», which cost nothing. `\s` also matches a non-breaking space after `decodeEntities`. Two expressions were rejected: their drift is this story's cause.

### D2 The NAP rule reads the section already extracted, as visible text

After the unclosed-section return, `napFailures` runs `HOME_TERM.exec(plainText(nap.html))`. `plainText` drops tags, so attributes are not read (AC2 note). The old check on `answer.text` goes: the direct answer is inside the section, and keeping both would report one phrase twice. An unclosed section keeps its own failure and is not read.

### D3 The messages show the phrase as written

`AC2 NAP section (nap-title) must not contain "<found>" (term owned by the home /)` and `AC3 FAQ answer to "<question>" must not contain "<found>" (term owned by the home /)`, where `<found>` is the match. The prefix AC2/AC3 is the rule family of the module (NRD-520), not this story's criteria.

**Files** (all layer `app`):

- modify `scripts/lib/seo-local-queries-contract.mjs`: `HOME_TERM`; remove `NAP_HOME_TERM`; `napFailures`, `faqFailures`.
- modify `tests/check-seo-28.test.js`: new tests; the two existing home-term tests of the NAP answer and `home term outside the NAP answer does not fail` stay as they are and must stay green.

**Interfaces:** `seoLocalQueryFailures({ html, tiers, site })` keeps its signature. No new export.

**Data:** none.

**Test plan (TDD order)** - `tests/check-seo-28.test.js`, with the existing `page()` builder:

1. `NRD-557 AC1 AC4 SCseo-local-page-4`: for «consultora SEO en Sevilla», «consultores SEO en Sevilla», «consultoras SEO en Sevilla», «Consultor de SEO en Sevilla», the «experto» answer (visible and JSON-LD alike) gives exactly one failure, which starts with AC3 and includes the phrase. RED today.
2. `NRD-557 AC2 AC4 SCseo-local-page-9`: the same phrases plus «consultor SEO en Sevilla», one at a time, in the NAP heading, in the address, in the Maps link text and in a paragraph after the address, give exactly one failure with `NAP section (nap-title)` and the phrase. RED today.
3. `NRD-557 AC2 SCseo-local-page-5 SCseo-local-page-6`: in the direct answer, masculine and feminine still give one failure, now with the phrase.
4. `NRD-557 AC2 SCseo-local-page-10`: the term only in an `aria-label` of the NAP section gives no failure.
5. `NRD-557 AC5 SCseo-local-page-8`: the home link outside both blocks gives no failure (guard, green before).
6. `NRD-557 AC3 SCseo-local-page-7`: the published NAP answer and the real «experto» entry of `seoLocal.faqs` (`src/data/services.ts`) give no failure (guard). The real page is covered by `pnpm build && pnpm check:seo-28:dist`.

SCseo-local-page-1 to -3 are the scenarios carried over from NRD-520; their existing tests stay.

**Real-browser / e2e checks:** none (no page change). QA compares `dist/seo-local-sevilla/index.html` with the build of the branch point.

**ADRs relied on:** 0005 (build-time SEO checks), 0006 (node:test and TDD), 0012 (keyword ownership).

## Risks / Trade-offs

- [A future NAP text could need the term] → the home owns it (ADR 0012); the failure names the phrase and the owner.
- [A word split by an inline tag, `consul<b>tor</b>`, is not found] → accepted; nobody writes it.
