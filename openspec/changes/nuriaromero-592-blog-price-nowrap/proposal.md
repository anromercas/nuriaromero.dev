# Proposal

## Why

[NRD-592](https://nuriaromerodev.atlassian.net/browse/NRD-592). NRD-579 keeps every price of the site on one line, but its pass skips blog posts (`/blog/<slug>/`), whose prices are typed by hand in markdown. On a phone with enlarged text, a post about what a website or local SEO costs can still leave `€` alone on the next line.

## What Changes

- The build-time price pass of NRD-579 also runs on blog posts, so every price in their visible text keeps its figure and `€` together, including posts written later.
- The pass also joins a price whose figure or `€` sits in bold, a link or another inline element (`**300** €/mes`).
- The pass leaves the contents of `<code>` and `<pre>` as written.
- A new build check, `check-seo-29`, fails when a page under `dist/blog/` still has an ordinary space between a figure and `€`. It runs in CI with the other checks.

No radical change: no dependency, no price change, no new page, static output kept.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `price-display`: the body price requirement is replaced by one that also covers blog posts, prices split by inline markup and code. It is removed and added under a new name because OpenSpec does not let a modified requirement drop a scenario, and "Blog posts are left as they are" no longer holds. A new requirement adds the build check.

## Impact

- Code: `src/lib/price-text.ts`, `src/middleware.ts`, new `scripts/check-seo-29.mjs` and `scripts/lib/blog-price-contract.mjs`, `package.json` scripts, tests.
- Output: only the HTML of posts that show a price changes (three posts today), and only the space before `€`.
- ADR 0023 is updated: blog posts are no longer excluded.

## Out of scope

- Any change to figures, offers or copy, and any edit of `src/content/**`.
- Keeping `+ IVA` on the same line as the price.
- Head tags, structured data, `public/llms.txt`, `rss.xml` and `/ai/*.json`, which keep their ordinary space.
- `rehype-table-scroll` and its registration in `astro.config.mjs`.

## Acceptance criteria

AC1: Dado cualquier precio del cuerpo de una entrada del blog, cuando la veo a 320 px de ancho con el texto al 200 %, entonces la cifra y «€» quedan en la misma línea, y también «/mes» cuando va pegado al «€». Esto incluye precios con la cifra en negrita u otro nodo en línea (**300** €/mes), en enlaces, en celdas de tabla y en `<code>`/`<pre>` (en código no se toca).

AC2: Dado que escribo una entrada nueva con un precio, cuando se construye el blog, entonces tampoco se parte entre la cifra y «€» sin que nadie lo tenga que marcar a mano; un «€» sin cifra no se modifica y aplicar el paso dos veces da el mismo resultado.

AC3: Dado que reviso el título, la meta description, las etiquetas para compartir en redes sociales, los datos estructurados y llms.txt de cada entrada con precio, cuando comparo sus precios con los de antes del cambio, entonces el texto de cada precio es el mismo (una prueba compara estos campos antes y después en las entradas con precio).

AC4: Dado que una entrada tiene una tabla que se desplaza, cuando se construye el blog, entonces el contenedor de rehype-table-scroll sigue funcionando igual (sus pruebas pasan sin cambios).

AC5: Dado que se construye el sitio, cuando se ejecuta la comprobación determinista (script con prueba en `tests/`, por ejemplo un check-seo-NN) sobre `dist/blog/**`, entonces falla si queda un espacio normal entre la cifra y «€» de un precio.
