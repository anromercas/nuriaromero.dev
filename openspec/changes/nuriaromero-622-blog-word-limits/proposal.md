## Why

Story [NRD-622](https://nuriaromerodev.atlassian.net/browse/NRD-622). `/blog/` has one fixed word range for the whole page, `[150, 450]` (`scripts/lib/template-pages.mjs:118`), but its `<main>` lists every published post, so the count grows by 44 to 49 words with each one. With 105 own words, the eighth published post takes the page to about 478 words and CI fails, although nobody wrote too much text.

## What Changes

- `/blog/` is checked with three numbers instead of a range: at least 150 words in total (unchanged), at most 130 own words, and at most 60 words per post card. There is no maximum on the total.
- A failure says which limit broke: the own words measured and their maximum, or the post, its words and the maximum.
- The numbers live only in `scripts/lib/template-pages.mjs`; the check and the tests read them from there.
- The other template pages keep their `words` range and their messages.
- The page source does not change.

The story was written when `develop` had 350 as the maximum; PR #296 is now merged, so the figure this change removes is 450.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-index`: "The blog index stays short" limits the own text and each card instead of the total.

## Impact

`scripts/lib/page-contract.mjs`, `scripts/lib/template-pages.mjs`, `scripts/check-seo-17.mjs`, `tests/blog-word-limits.test.js` (new), `tests/blog-index-template.test.js`, `tests/blog-drafts.test.js` (layer `app`), and an amendment to ADR 0015. No dependency, no page, style or CI workflow change. Not radical.

## Out of scope

- The word ranges of the other pages.
- Pagination of `/blog/`, or a limit on how many posts it lists.
- Checking card length when a draft is written (blog pipeline scripts).
- Moving the blog to the team-harness module (NRD-621).

## Acceptance criteria

- AC1: Dado que hay ocho, doce o veinte posts publicados con tarjetas de 60 palabras o menos, cuando se ejecutan las comprobaciones del sitio, entonces /blog/ pasa sin que nadie cambie un límite a mano.
- AC2: Dado que el texto propio de /blog/ (total de `<main>` menos la suma de las tarjetas) supera las 130 palabras, cuando se ejecutan las comprobaciones, entonces fallan y dicen cuántas palabras propias hay y cuál es el máximo.
- AC3: Dado que la tarjeta de un post supera las 60 palabras, cuando se ejecutan las comprobaciones, entonces fallan y nombran el post, sus palabras y el máximo.
- AC4: Dado que existe un post en borrador (con una prueba que usa un borrador sintético), cuando se ejecutan las comprobaciones, entonces ese borrador no cuenta para el límite de /blog/.
- AC5: Dado que leo la especificación de la página y las pruebas del proyecto, cuando busco los máximos de /blog/, entonces los dos máximos son los mismos que aplica la comprobación y las pruebas los importan de una sola fuente (`scripts/lib/template-pages.mjs`), sin repetirlos a mano; el par `words` del resto de páginas sigue siendo compatible y los campos nuevos solo afectan a /blog/.
- AC6: Dado que visito /blog/ antes y después del cambio, cuando comparo las dos versiones, entonces el texto visible y el aspecto son los mismos (no se exige el mismo HTML), y las demás páginas conservan sus límites de palabras.
- AC7: Dado que /blog/ tiene menos de 150 palabras en total, cuando se ejecutan las comprobaciones, entonces falla igual que hoy (el mínimo no cambia).
