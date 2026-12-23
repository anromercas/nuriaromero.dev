## Why

Story [NRD-557](https://nuriaromerodev.atlassian.net/browse/NRD-557). The home owns «consultor SEO en Sevilla». The build check of `/seo-local-sevilla/` still accepts «consultora SEO en Sevilla» in the answer to the «experto» question, accepts plurals and «consultor de SEO», and reads only the direct answer of the NAP block, so a text added anywhere else in the block is not watched.

## What Changes

- One expression covers every form of the home term: «consultor», «consultora», «consultores» and «consultoras», with or without «de», in any case.
- check-seo-28 applies it to the answer to the «experto» question and to all the visible text of the NAP block, and its message shows the phrase it found.
- The living spec says the rule reads the whole block and only visible text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-local-page`: the requirement on the NAP direct answer is replaced by one on the whole NAP block (REMOVED and ADDED); the requirement on the build check covers every form in the «experto» answer.

## Impact

Layer `app` only: `scripts/lib/seo-local-queries-contract.mjs` and `tests/check-seo-28.test.js`. No page, data, dependency or CI change. Not radical.

## Out of scope

- Attributes (`aria-label`, `alt`, `title`): the check reads visible text only.
- The rest of `/seo-local-sevilla/` and any other page; the link to the home in the process byline stays.
- The page copy, which already passes.

## Acceptance criteria

- AC1: Dado que la respuesta a la pregunta «experto SEO en Sevilla» de /seo-local-sevilla/ contiene «consultora SEO en Sevilla», cuando se comprueba el build, entonces la comprobación falla y nombra la frase encontrada.
- AC2: Dado que se añade «consultor SEO en Sevilla» o «consultora SEO en Sevilla» en cualquier parte del texto visible del bloque NAP de /seo-local-sevilla/, no solo en su respuesta directa, cuando se comprueba el build, entonces la comprobación falla y nombra el bloque y la frase encontrada.
- AC3: Dado el texto publicado hoy en /seo-local-sevilla/, cuando se comprueba el build, entonces la comprobación pasa sin cambiar la página.
- AC4: Dado que el bloque NAP o la respuesta a «experto» de /seo-local-sevilla/ contiene «consultores SEO en Sevilla», «consultoras SEO en Sevilla» o «consultor de SEO en Sevilla» (en mayúsculas o minúsculas), cuando se comprueba el build, entonces la comprobación falla y nombra la frase encontrada.
- AC5: Dado un enlace a la home con el texto «consultor SEO en Sevilla» fuera del bloque NAP y de la respuesta a «experto», cuando se comprueba el build, entonces la comprobación no falla por ese enlace.
