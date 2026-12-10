## Why

Story [NRD-484](https://nuriaromerodev.atlassian.net/browse/NRD-484) (M1, epic NRD-2, NRD Sprint 33). WCAG 2.2 AA 1.4.4 and 1.4.10 (PRD section 10, usable from 320 px). The TL sweep of 2026-12-09 (build of `develop` at 1f36567, `html { font-size: 200% }`, 320 and 375 px) found long unbroken text wider than the viewport in content: the email (as text and as link), the site URL and headings such as "1. Datos identificativos" of the legal pages (`src/pages/aviso-legal.astro:23,73`, `src/pages/privacidad.astro:25,97`, `src/pages/cookies.astro:71`, inside `LegalLayout`), the legal H1 painted by `src/layouts/LegalLayout.astro:30-34` outside `.entry-content`, the email of `src/pages/contacto.astro:68`, and post titles with long words at display size (`.post-title` in `src/layouts/BlogPostLayout.astro`: `diferencia-entre-seo-y-sem` 325 px at 320 px, `pagina-web-para-restaurantes-que-necesita` 378 px at 320 and 375 px).

Series: split from NRD-478 by origin; runs second (NRD-478, NRD-484, NRD-485) and blocks NRD-485 and NRD-480. Edit surfaces: no file of this change is touched by NRD-478 or NRD-485. Overlap in effect only: NRD-478 D1 adds `overflow-wrap: break-word` to `.tpl-display` in `template.css`, which the post title also carries; this change still adds the rule to `.post-title` so the post layout keeps the guarantee on its own (AC6).

## What Changes

- `LegalLayout.astro`: the H1 and the `.entry-content` wrapper break a word that does not fit its line (Tailwind `break-words`). The legal pages themselves (`aviso-legal`, `privacidad`, `cookies`) and their text are not edited.
- `contacto.astro`: the email link alone gets `[overflow-wrap:anywhere]` (pattern of `src/components/Footer.astro:45`); the LinkedIn link of the same sentence keeps `textLink` as it is.
- `BlogPostLayout.astro`: the `.post-title` rule gains `overflow-wrap: break-word` (no hyphenation), so any post title, present or future, breaks a word wider than the column.
- At 100 % text nothing moves: these rules only act on a word that does not fit.

## Capabilities

### New Capabilities

- `legal-pages`: the legal pages render their text inside the viewport at any supported width and text size.

### Modified Capabilities

- `contact-page`: one ADDED requirement (the contact email wraps inside the viewport).
- `blog-post-layout`: one ADDED requirement (the post title breaks a word wider than the column).

## Impact

- Code: `src/layouts/LegalLayout.astro`, `src/pages/contacto.astro`, `src/layouts/BlogPostLayout.astro`, new test `tests/long-text-reflow.test.js`. Layer `app` only.
- Legal pages: presentation only, through the layout; the legal text and the page files do not change, so this is not a legal-page change in the sense of PRD section 9 (radical list).
- No dependency, copy, URL, structured data or CI change.

## Out of scope

- 768 px with text at 200 % (NRD-480).
- Hero, update date, booking button, template typography and the QA sweep tool (NRD-478).
- Proof section, project cards, review bento, listing mock, related links (NRD-485).
- Editing any post's Markdown or title.

## Acceptance criteria

AC1: Dado que abro el aviso legal, la política de privacidad o la de cookies a 375 px o a 320 px con el texto al 200 %, cuando recorro el texto, entonces ningún email, dirección web ni titular es más ancho que la ventana y cada uno se lee entero, en varias líneas si hace falta.
AC2: Dado que abro la página de contacto a 375 px o a 320 px con el texto al 200 %, cuando miro el email de contacto, entonces no es más ancho que la ventana y se lee entero.
AC3: Dado que abro cualquier post del blog a 375 px o a 320 px con el texto al 200 %, cuando miro su título, entonces no es más ancho que la ventana y se lee entero.
AC4: Dado que el texto está al 100 % a 1280 px y a 375 px, cuando comparo estas páginas con las de antes del cambio, entonces conservan el mismo contenido, el mismo orden y la misma maquetación.
AC5: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC6: Dado que se publica un post nuevo cuyo título tiene una palabra más ancha que la ventana a 320 px con el texto al 200 %, cuando lo abro a ese tamaño, entonces el título no es más ancho que la ventana y se lee entero, sin que nadie retoque ese post.
