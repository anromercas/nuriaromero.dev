## Context

- `scripts/blog-ideas-refresh.mjs:167` defines `cell`, which only escapes `|`. The seeds table (`:240-262`) prints titles, addresses and reasons with it. The short-list sentences are at `:180-203` and `:219-231`.
- `scripts/lib/reference-seeds.mjs`: `hostOf`/`sameSite` (`:50-66`) compare `hostname` only, so a user or a port passes. `parseSeedFile` copies `post.url` whole into `rejected` and puts the disallowed field's name in the reason.
- `new URL()` silently removes tabs and line breaks and drops `:443`, so spaces and ports must be read from the raw text.
- `.claude/harness/seo.md:41` (step 4) does not say which addresses are valid.
- Tests that pin old texts: `tests/blog-ideas-refresh.test.js:94` and `:104`, `tests/queued-ideas-covered.test.js:181`. `openspec/specs/blog-topic-dedup/spec.md` "Fewer than four proposals left" still holds with the new texts and is not modified.

## Goals / Non-Goals

**Goals:** one readable row per post; no credentials anywhere in the output; clean addresses behave as today.

**Non-Goals:** changing the score, the queue or which ideas are proposed.

## Decisions

### D1 Text shaping lives in one small module, cut before escaping

`scripts/lib/report-text.mjs` exports `oneLine(text)` (every run of white space, `\u0085` included, becomes one space, trimmed), `clip(text, max = 200)` (`oneLine`, then the first `max` code points plus «… [recortado]» when longer) and `cell(text)` (`oneLine`, then `|` escaped). The order is always clip, then cell: cutting after escaping could split `\|` and break the row. A plain `…` was rejected as the mark because titles can end with one. The refresh uses `cell` for all its tables; texts without line breaks come out as today.

### D2 The disallowed field's name is clipped where the reason is built

The limit applies to the field name, not to the status cell, so «campo «<200 characters>… [recortado]» no permitido» keeps its ending. Clipping whole status cells was rejected: it could cut an idea id or a draft path.

### D3 The address check returns its own reason, read from the raw text

`addressProblem(url, blogUrl)` returns `null` for a clean address or the first reason that applies, in this order: «dirección con espacios o saltos de línea» (`/\s/` in the raw text), «dirección no válida» (not a readable `https:` URL), «dirección con usuario o contraseña» (an `@` in the raw authority), «dirección con puerto» (a `:` after the host in the raw authority, also `:443` or an empty port; a bracketed IPv6 host is skipped first), «dirección de otro sitio (se esperaba <host>)». The raw authority is what follows `https:` and any `/` or `\` up to the next `/`, `\`, `?` or `#`, as browsers read it. `sameSite` keeps its behaviour.

### D4 Credentials are removed when the post is rejected, not when it is printed

`withoutCredentials(url)` runs inside `reject`, so `rejected` never holds them. An address without `@` is returned untouched. With `@`: a readable `http(s)` URL with no user, password or port (an `@` in the path, as in `/@ana/post`) is untouched; any other keeps only its scheme and what follows its last `@`, as `https://[credenciales omitidas]@host/ruta`. Cutting at the last `@` of the whole text can hide part of a path, but it is the only rule that is safe for addresses that cannot be parsed, such as a password with `/`.

### D5 The short-list sentences are built once

After the proposals, `picked.length` 0 gives the «Sin ideas propuestas...» text and 1 to 3 the «Solo hay...» text with its singular. The «N ideas de la cola salen...» sentence stays after the table of ideas that leave, only when fewer than four remain, without the «Quedan N propuestas;» beginning. With four proposals the report is byte-identical to today's (the golden test).

**Files** (layer `app`):

- create `scripts/lib/report-text.mjs`.
- modify `scripts/lib/reference-seeds.mjs` (`addressProblem`, `withoutCredentials`, `parseSeedFile`) and `scripts/blog-ideas-refresh.mjs` (tables and sentences).
- modify `.claude/harness/seo.md`, step 4 of "Weekly blog idea refresh" (tracked shared file): one English sentence: "Keep only posts whose address is on the reference blog's own site, even when it does not start with the index address, with no user, password or port and no spaces; the refresh discards the others." Guard for `.claude/`: touch nothing else there, no permission, hook, plugin, merge or CI setting.
- create `tests/nrd-582-idea-report.test.js`; modify `tests/seo-brief-ideas.test.js`, `tests/blog-ideas-refresh.test.js` and `tests/queued-ideas-covered.test.js` (the three texts named above).

**Interfaces:**

```js
// scripts/lib/report-text.mjs
export const MAX_REPORT_TEXT = 200;
export function oneLine(text): string;
export function clip(text, max = MAX_REPORT_TEXT): string;
export function cell(text): string;
// scripts/lib/reference-seeds.mjs
export function addressProblem(url: string, blogUrl: string): string | null;
export function withoutCredentials(url: string): string;
```

**Data:** none. Accepted seeds keep the title and address as given; only the report shapes them.

**Test plan (TDD order)** in `tests/nrd-582-idea-report.test.js` unless another file is named; the refresh runs use a temporary queue and posts folder, as `tests/blog-ideas-refresh.test.js` does.

1. `NRD-582 AC2 SCblog-idea-queue-21`: `clip` at 200 and 201 characters, with an emoji at the cut, and with a `|` at position 200 followed by `cell`.
2. `NRD-582 AC1 SCblog-idea-queue-20`: refresh with a line break (`\n`, `\r\n`, `\u2028`) in an accepted title, a discarded title and a discarded address: one row of three cells each; the rows of the clean posts equal those of a run without the others.
3. `NRD-582 AC2 SCblog-idea-queue-21`: refresh with a 250-character title (accepted and discarded), address and field name.
4. `NRD-582 AC3 SCblog-idea-queue-16`: `addressProblem` for each unclean form of the scenario, plus `https://@host/`, `https:\\ana@host/x` and `https://host:/x`; then the refresh lists them as «descartada:» and adds none.
5. `NRD-582 AC3 SCblog-idea-queue-17`: `parseSeedFile` and the refresh with `ana:clave@` in posts discarded for each reason, in a readable address, one with a space, one on `http:`, one with `/` in the password and one without scheme: no `ana` nor `clave` in stdout or in `rejected`.
6. `NRD-582 AC4 SCblog-idea-queue-8 SCblog-idea-queue-18`: clean addresses give `null` and the same seeds as before; the file of 2026-12-14 gives the same rows (existing test).
7. `NRD-582 AC5 SCblog-idea-queue-19` in `tests/seo-brief-ideas.test.js`: the numbered step that names `referencias.json` states the rule.
8. `NRD-582 AC6 SCblog-idea-queue-2 SCblog-idea-queue-3 SCblog-idea-queue-4 SCblog-idea-queue-5`: 0, 1, 2 and 3 proposals, each with 0, 1 and 2 ideas that leave: every sentence of the story appears exactly once and no other form does. Four proposals: neither sentence.

Existing tests keep the scenarios copied unchanged from the living spec covered (`tests/reference-seeds.test.js`, `tests/blog-ideas-refresh.test.js`).

**Real-browser / e2e checks:** none. QA runs the refresh with `--dry-run` on a hand-made seed file and opens the section in a Markdown viewer.

**ADRs relied on:** 0020 (blog pipeline), 0008 (Spanish report text, English code). No new ADR.

## Risks / Trade-offs

- [A discarded address with `@` can lose part of its path in the row] -> the title still identifies the post; hiding credentials wins.
- [NRD-568 edits the same command in other lines] -> small merge conflict at most; the deltas touch different requirements.
