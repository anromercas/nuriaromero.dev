## Why

Story [NRD-565](https://nuriaromerodev.atlassian.net/browse/NRD-565): the weekly blog idea refresh of the 2026-12-14 SEO run failed because `ref-danillamazares.json` held posts such as `https://danillamazares.com/como-hacer-seo-local/`. They are real posts: Dani Llamazares publishes at the root of his domain, while the rule demands the blog index prefix `https://danillamazares.com/blog/` (`scripts/lib/reference-seeds.mjs:66-67`, `seo/contenido/referencias.json:7`). One rejected post also throws for the whole file, so the refresh exits 1 and the week gets no ideas.

## What Changes

- A seed post is valid when its URL is an absolute `https://` URL on the same site (host) as the listed blog's index URL, whatever its path. The index URL in `referencias.json` stays the page the strategist reads.
- A post that fails (another site, no valid URL, no title, a field other than `title`, `url`, `keyword`) is skipped, the rest of the file still enters as seeds, and the report lists the skipped post with its URL and the reason under «Semillas de blogs de referencia».
- File-level problems (version, unlisted blog, date, `posts` not an array) still fail the refresh naming the file.
- `seo/contenido/README.md` explains the same-site rule.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `blog-idea-queue`: the seed-file requirement accepts any post URL on the blog's site and skips invalid posts instead of failing the file.

## Impact

- `scripts/lib/reference-seeds.mjs` (`parseSeedFile` returns `{ seeds, rejected }`), `scripts/blog-ideas-refresh.mjs` (report rows for rejected posts), `tests/reference-seeds.test.js`, `tests/blog-ideas-refresh.test.js`, `tests/blog-ideas-weekly.test.js`, new fixtures under `tests/fixtures/blog-pipeline/references/`, `seo/contenido/README.md`.
- No new dependency, no network call, no paid call, no queue format change. No radical change.

## Out of scope

- Writing the reference file by script: the SEO strategist keeps writing `ref-<id>.json` (`.claude/harness/seo.md:41`).
- Saving DataForSEO volume responses from the run so seeds get measured.
- Changing the format of `seo/contenido/referencias.json`.

## Acceptance criteria

AC1: Dado un fichero de referencia del día con posts publicados en el mismo sitio que el blog de referencia, aunque su dirección no empiece por la del índice del blog, cuando se ejecuta el refresco semanal de ideas, entonces esos posts entran como semillas.
AC2: Dado un fichero de referencia con un post de otro sitio o sin dirección válida, cuando se ejecuta el refresco semanal de ideas, entonces ese post no entra, el informe lo nombra con su dirección y el resto de posts del fichero sí entra.
AC3: Dado los ficheros de referencia del 2026-12-14, cuando se ejecuta el refresco semanal de ideas, entonces termina sin error y lista las semillas de esa semana, marcando como pendientes de medir las que no tienen volumen.
AC4: Dado que el cambio está terminado, cuando se revisan las dependencias del proyecto, entonces no hay ninguna dependencia nueva ni ninguna llamada de pago nueva.
