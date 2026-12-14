## Why

Story [NRD-578](https://nuriaromerodev.atlassian.net/browse/NRD-578). The links of the process block byline (`slot="byline"` of `src/components/seo-local/SeoLocalProcess.astro`) have no focus rule, so Chrome draws its default ring instead of the 2 px `sky-signal` outline DESIGN.md asks for ("Buttons and focus"), and they are told apart from the surrounding text only by colour, with no underline (`SeoLocalProcess.astro:95-102`; WCAG 2.2 1.4.1). Six built pages carry such links today: `/seo-local-sevilla/`, `/sobre-mi/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`.

## What Changes

- `.byline :global(a)` gains the underline of the template text link `.tpl-link` (`src/styles/template.css:107-123`): underline in `sky-signal` at 70 %, offset `0.3em`, radius `0.25rem`. The link stays an inline box, so Chrome draws the outline around the text of each line it wraps onto.
- New `.byline :global(a:focus-visible)` with the `.tpl-link:focus-visible` outline: `2px solid var(--sky-signal)`, offset `4px`. No `:focus` rule, so a mouse click shows no outline.
- The colour at rest (`--sky-accent`) and the hover colour (`--text-strong`) stay; hover keeps the underline.
- One ADDED requirement in `page-template`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-template`: process byline links are underlined and show the template focus ring.

## Impact

`src/components/seo-local/SeoLocalProcess.astro` (layer `app`) and a new test file `tests/nrd-578-process-byline-links.test.js`. Visual change on the six pages above only (byline links). No copy, data, head or JSON-LD change; no dependency. Not radical.

## Out of scope

- Applying the `tpl-link` class to the byline links (it would change their colour at rest).
- Other links of the process block (`aside` slot) or of other components.
- Changing `src/styles/template.css`.

## Acceptance criteria

- AC1: Dado que llego con el tabulador a un enlace de la firma del bloque de proceso, cuando recibe el foco, entonces muestra el mismo contorno que los enlaces de la plantilla: 2 px en el color de señal, separado 4 px del texto y con las mismas esquinas redondeadas.
- AC2: Dado que hago clic con el ratón en un enlace de la firma, cuando recibe el foco, entonces no aparece el contorno, igual que en los enlaces de la plantilla.
- AC3: Dado cualquier página del sitio construido cuyo bloque de proceso lleva enlaces en la firma, cuando recorro esos enlaces con el teclado, entonces todos muestran ese contorno y su color sin foco es el mismo que antes del cambio.
- AC4: Dado cualquier página del sitio construido cuyo bloque de proceso lleva enlaces en la firma, cuando la miro sin pasar el ratón ni dar el foco a nada, entonces cada enlace de la firma va subrayado con el mismo color y la misma separación de subrayado que los enlaces de la plantilla y se distingue del texto que lo rodea sin depender del color.
- AC5: Dado que paso el ratón por un enlace de la firma, cuando cambia de color, entonces sigue subrayado.
- AC6: Dado un enlace de la firma que ocupa más de una línea, cuando recibe el foco con el tabulador, entonces el contorno rodea el texto del enlace en cada una de las líneas que ocupa.
