## Why

[NRD-329](https://nuriaromerodev.atlassian.net/browse/NRD-329). The owner decided on 2026-12-25 to test with a single page whether a municipality page brings clients. La Rinconada is the municipality of the business address. She approved the copy (`docs/page-copy/la-rinconada.md`) and the address `/diseno-web-seo-la-rinconada/` on 2026-12-26, and on 2026-12-29 that one-time prices are plus VAT.

## What Changes

- New page `/diseno-web-seo-la-rinconada/` with the approved copy, «+ IVA» next to 149 € and 399 €, in the current template, with Service (area served), FAQPage and BreadcrumbList structured data.
- The page is listed in the sitemap, `/ai/summary.json`, `/ai/faq.json` and `llms.txt`.
- The address sections of `/seo-local-sevilla/` and `/diseno-web-sevilla/` get the approved headings and a link to the new page.
- Template sections accept a display heading without a separate keyword line, because the approved copy gives one heading per section.
- The two tracked searches are registered to the new page; the tracking table records the starting position.
- The copy document and its test change on purpose (VAT).

## Capabilities

### New Capabilities

- `la-rinconada-page`: the municipality page, its structured data, discovery listing, search ownership and delivery conditions.

### Modified Capabilities

- `seo-local-page`: the address section heading changes and gains a link.
- `diseno-web-page`: the address section heading changes and gains a link.
- `page-template`: a section may open with the display heading alone.

## Impact

`src/pages`, `src/data`, `src/components/seo-local`, `src/layouts/ServiceLayout.astro`, `src/lib/schema.ts`, `src/lib/ai-discovery.ts`, `public/llms.txt`, `scripts/`, `tests/`, `docs/page-copy/la-rinconada.md`, `docs/seo-audit/measurement-seo.md`. No new dependency, service, CSP origin or legal page change. No radical change: the public page and the VAT wording are owner decisions already taken.

## Out of scope

Other municipalities, a zones index page, a footer zones block, «+ IVA» on the other pages (NRD-793), header or footer navigation to the new page, and the results review (NRD-748).

## Acceptance criteria

AC1: Dado que la dueña aún no ha aprobado el texto y los datos locales, cuando se prepara la entrega, entonces la página no se puede publicar ni integrar en la rama que se publica cada día.

AC2: Dado que la dueña ha aprobado el texto, cuando un negocio de La Rinconada abre la página, entonces lee ese texto sin las líneas marcadas como «Opcional», con «+ IVA» junto a 149 € y 399 € en el título, la descripción, el párrafo de precios y los dos planes, con un único encabezado principal que nombra La Rinconada y un botón para reservar la primera llamada.

AC3: Dado que la página muestra precios, dirección o teléfono, cuando se comparan con el resto de la web, entonces las cifras, la dirección y el teléfono coinciden porque salen de los mismos datos del sitio, aunque las demás páginas aún no digan «+ IVA».

AC4: Dado que la página está publicada, cuando un buscador la lee, entonces puede indexarla, se declara a sí misma como versión principal, figura en el mapa del sitio y en el resumen para asistentes de IA, y sus datos estructurados son válidos, solo recogen lo que se ve, declaran La Rinconada y San José de la Rinconada como zona de servicio y dan cada precio con su cobro (pago único en la web, mensual en el SEO local); los datos estructurados de las demás páginas no cambian.

AC5: Dado que alguien lee /seo-local-sevilla/ o /diseno-web-sevilla/, cuando llega a la sección de la dirección, entonces su encabezado es «Consultora SEO en La Rinconada: dirección y teléfono» en la primera y «Dónde trabajo: dirección y teléfono» en la segunda, encuentra un enlace descriptivo a la página nueva, la primera conserva su respuesta directa sobre la consultora SEO en La Rinconada, y las dos siguen apuntando a Sevilla en su título y encabezado principal.

AC6: Dado que alguien abre la página en un móvil de 320 o 375 px, también con el texto al 200 %, cuando la recorre, entonces no hay desplazamiento horizontal de la página y todo se puede usar con teclado.

AC7: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones SEO del proyecto, entonces todas pasan.

AC8: Dado que NRD-796 compara la semana del 2027-01-07 al 2027-01-13, cuando la entrega está lista antes del 2027-01-14, entonces no se integra en la rama que se publica cada día hasta ese día.

AC9: Dado que cada búsqueda seguida cuesta una consulta de pago por semana, cuando se asignan búsquedas a la página nueva, entonces solo son «diseño web la rinconada» y «seo la rinconada», que ya se siguen; las de San José de la Rinconada las cubre el texto y no añaden consultas.

AC10: Dado que la página ha llegado a producción, cuando la dueña consulta el seguimiento, entonces la tabla de La Rinconada ya no dice «pendiente de publicar» y recoge la posición de partida con su fecha, el día de publicación está anotado en NRD-329 y NRD-796, y NRD-748 tiene su «Not before» 42 días después; hasta entonces esta historia no se cierra.
