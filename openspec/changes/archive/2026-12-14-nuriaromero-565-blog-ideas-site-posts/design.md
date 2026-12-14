## Context

The scheduled SEO run's post-run command `scripts/blog-ideas-weekly.mjs` passes every `ref-<id>.json` of the day's exports to `scripts/blog-ideas-refresh.mjs --seeds <file>` and exits with its status (`scripts/blog-ideas-weekly.mjs:73-94`). The refresh parses each seed file with `parseSeedFile` (`scripts/blog-ideas-refresh.mjs:94-105`), which throws on the first bad post (`scripts/lib/reference-seeds.mjs:60-77`); the `catch` at `blog-ideas-refresh.mjs:157-159` turns that into exit 1 and nothing is refreshed.

The URL rule is `post.url.startsWith(blog.url)` (`reference-seeds.mjs:66-67`) with `blog.url = "https://danillamazares.com/blog/"` (`seo/contenido/referencias.json:7`), but that blog publishes posts at the domain root. The 2026-12-14 file (`.claude/state/seo/exports/2026-12-14/ref-danillamazares.json`, untracked) has five such posts; the day has no volume export, only `client-questions.json`.

Seed rows are reported in the «Semillas de blogs de referencia» table built from `seedRows` (`blog-ideas-refresh.mjs:147-155`, `:192-202`).

## Goals / Non-Goals

**Goals:** accept any post on the reference blog's site; skip and name invalid posts instead of failing the run; keep file-level errors fatal; no new dependency or call.

**Non-Goals:** writing reference files by script; saving volume responses; a new field in `referencias.json`.

## Decisions

### D1 The site is derived from the index URL

A post is on the blog's site when `new URL(post.url)` parses, its protocol is `https:`, and its host equals the host of `new URL(blog.url)`, both with a leading `www.` removed. Deriving the site from the existing `url` avoids a format change in `referencias.json` (and in its README and validation); the index URL keeps its meaning as the page the strategist reads (`.claude/harness/seo.md:41`). The `www.` tolerance covers the same blog linked with or without it.

### D2 Post problems are rejections, file problems stay errors

`parseSeedFile(json, references, file)` returns `{ seeds, rejected }`. File-level checks (version, listed blog, date, `posts` array) still throw `"<file>: <problem>"`. Every post-level problem (not an object, a field outside `title`/`url`/`keyword`, no title, URL not valid or on another site, empty `keyword`) becomes `{ index, title, url, reason }` in `rejected`, where `title` and `url` are kept only when they are non-empty strings and `reason` is a short Spanish phrase. A disallowed field's value is never copied into the rejection, so the "only title and URL" rule holds for skipped posts too.

### D3 Rejected posts are rows of the existing seeds table

`blog-ideas-refresh.mjs` collects `rejected` from every file and appends, after the seed rows, one row per rejected post: title (or empty), URL (or «sin dirección»), status `descartada: <reason>`. Reasons: «dirección de otro sitio (se esperaba <host>)», «dirección no válida», «sin título», «campo «<name>» no permitido», «palabra clave vacía», «entrada no válida». The table reuses `cell()` so a `|` in a URL cannot break it. Exit status is 0 when only posts were rejected.

### D4 The real 2026-12-14 files become a fixture

`ref-danillamazares.json` and `client-questions.json` of 2026-12-14 are copied verbatim into `tests/fixtures/blog-pipeline/references/2026-12-14/` (titles, URLs, Seville keywords and public client questions; no post text). The weekly test points `SEO_EXPORTS_DIR` at that folder with `--dry-run`, a scratch queue copy and an empty posts folder, so AC3 is proven on the files that failed, with the repository's real `referencias.json`.

## Files

- `scripts/lib/reference-seeds.mjs` (app): `sameSite(url, blogUrl)` helper; `parseSeedFile` returns `{ seeds, rejected }` per D1-D2.
- `scripts/blog-ideas-refresh.mjs` (app): use `{ seeds, rejected }`; add rejected rows to the seeds table (D3).
- `tests/reference-seeds.test.js` (app): adapt the two `parseSeedFile` tests; add same-site and rejection cases.
- `tests/blog-ideas-refresh.test.js` (app): the "invalid seed file exits 1" test becomes a file-level case (unlisted blog); add the mixed-file case.
- `tests/blog-ideas-weekly.test.js` (app): AC1 root-URL case and AC3 run on the 2026-12-14 fixture.
- `tests/fixtures/blog-pipeline/references/2026-12-14/ref-danillamazares.json`, `.../2026-12-14/client-questions.json` (app, new), `tests/fixtures/blog-pipeline/references/seeds-mixed.json` (app, new: one valid post, one foreign, one without `url`, one with `url: "not a url"`).
- `seo/contenido/README.md` (shared path, routed to the app subtask): one sentence after line 39: the post URL may have any path on the same site as the blog's index, and an invalid post is skipped and listed in the report.

## Interfaces

```js
export function sameSite(url: string, blogUrl: string): boolean
export function parseSeedFile(json, references, file: string): {
  seeds: Array<{ blog, date, title, url, keyword? }>,
  rejected: Array<{ index: number, title: string | null, url: string | null, reason: string }>,
}
```

## Data

No storage or format change: `ref-<id>.json`, `referencias.json` and `ideas.json` keep their formats. Rejected posts never reach the queue.

## Test plan (TDD order)

All RED first, before touching `reference-seeds.mjs` or the refresh:

1. `tests/reference-seeds.test.js`:
   - AC1, SCblog-idea-queue-1, SCblog-idea-queue-3: `sameSite` is true for `https://danillamazares.com/como-hacer-seo-local/` and `https://www.danillamazares.com/x/` against `https://danillamazares.com/blog/`, false for `http://danillamazares.com/x/`, `https://otro.example/blog/b/` and `not a url`; `parseSeedFile(seeds-ok)` returns `seeds` with the same fields as today.
   - AC2, SCblog-idea-queue-2: `seeds-foreign-url.json` gives one seed and one rejection `{ index: 1, url: "https://otro.example/blog/b/" }`; `seeds-extra-field.json` gives a rejection naming `excerpt` whose object holds no excerpt text.
   - SCblog-idea-queue-6: an unlisted blog or `version: 2` still throws naming the file.
   - AC4, SCblog-idea-queue-7: `scripts/lib/reference-seeds.mjs` imports only `node:` and relative specifiers and no `fetch(` call. That `package.json` gains no dependency is checked in review on the PR diff (a frozen list in a test would break on every legitimate future dependency).
2. `tests/blog-ideas-refresh.test.js`:
   - AC2, SCblog-idea-queue-4: `--seeds seeds-mixed.json` exits 0, the valid post is a seed row, and the table has `| https://otro.example/blog/b/ | descartada: dirección de otro sitio` and `| sin dirección | descartada:` rows; the queue gains no idea from the rejected posts.
   - SCblog-idea-queue-6: the former "invalid seed file exits 1" test uses an unlisted blog and still asserts exit 1, the file name and the untouched queue.
3. `tests/blog-ideas-weekly.test.js`:
   - AC1, SCblog-idea-queue-3: a `ref-danillamazares.json` whose post URL is `https://danillamazares.com/palabras-clave-locales/` exits 0 and lists it as «pendiente de medir».
   - AC3, SCblog-idea-queue-5: `SEO_EXPORTS_DIR` = the 2026-12-14 fixture folder, `SEO_RUN_DATE=2026-12-14`, `--dry-run`: exit 0, five seed rows, four «pendiente de medir», «¿Cómo aparecer primero en Google Maps?» as «descartada: Intención con página propietaria» (existing owned-page rule), and no row discarded for its URL.
   - SCblog-idea-queue-8 (`tests/reference-seeds.test.js`): `keyword` `""`, `"  "` and `3` each give a rejection with reason «palabra clave vacía»; the other posts still parse.
   - SCblog-idea-queue-9 (`tests/blog-ideas-refresh.test.js`): a rejected post with no title prints an empty title cell, its URL or «sin dirección», and its «descartada:» status.
   - SCblog-idea-queue-10 (`tests/reference-seeds.test.js`): `https://www.danillamazares.com/x/` is a seed; `https://blog.danillamazares.com/x/` is rejected as «dirección de otro sitio».
4. Implement D1-D3, update the README, then `node --test tests/*.test.js` and `pnpm build`.

## Real-browser / e2e checks

None in a browser (no page changes). Manual check for QA: from the story branch, `SEO_RUN_DATE=2026-12-14 SEO_EXPORTS_DIR=.claude/state/seo/exports/2026-12-14 node scripts/blog-ideas-weekly.mjs --dry-run` exits 0 and lists the five seeds: four «pendiente de medir» and «¿Cómo aparecer primero en Google Maps?» as «descartada: Intención con página propietaria», none discarded for its URL.

## ADRs

None new. Relies on ADR 0020 (blog content pipeline) and ADR 0006 (node:test and TDD).

## Risks / Trade-offs

- [Trade-off] Same host, not same path prefix: any page of the reference site (a service page, a category) is accepted as a seed. The strategist already picks posts by hand, and the URL is only stored as a reference, so the looser rule costs nothing measurable.
- [Risk] A reference blog that moves to another domain or a subdomain (`blog.example.com` vs `example.com`) would see its posts rejected; the report names them, and the fix is updating its `url` in `referencias.json`.
- [Trade-off] Rejected posts are reported but not counted in the "Nuevas esta semana / Descartadas" line, which counts queue candidates (`blog-ideas-refresh.mjs:203-206`).
