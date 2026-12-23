# Proposal

## Why

[NRD-611](https://nuriaromerodev.atlassian.net/browse/NRD-611). The price middleware rebuilds every response, even one with no content. A 204 or 304 response makes it throw, which would break the build or the dev server. It also copies the declared size of the original page, although U+00A0 takes one byte more than a space. No page triggers this today, and no test runs the middleware: the current one only reads its source.

## What Changes

- A response with no content goes through the middleware untouched, whatever its status.
- When a transformed page declares its size, the size is that of the transformed content.
- Content that does not declare its type is returned as it came. Today it is treated as HTML.
- Tests run the real `src/middleware.ts` and replace the test that reads its source.

No radical change: no dependency, no price change, static output kept. The built site does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `price-display`: one new requirement on how the price pass treats responses. The existing requirements do not change.

## Impact

- Code: `src/middleware.ts`.
- Tests: `tests/nrd-611-price-middleware.test.js` and `tests/helpers/load-middleware.mjs` (new), `tests/nrd-579-price-no-wrap.test.js` (one test removed).
- Docs: ADR 0023, already updated with this design.

## Out of scope

- The rule that joins prices (`src/lib/price-text.ts`) and `check-seo-29`: NRD-640 changes them.
- Any change to figures, copy, page heads or published HTML.
- Building a fixture site with an empty page.

## Acceptance criteria

AC1: Dada una respuesta sin contenido, sea correcta, vacía a propósito, una redirección o «sin cambios», cuando pasa por el middleware de precios, entonces se devuelve igual que llegó, sin error, sin contenido y sin cabeceras nuevas.

AC2: Dada una página HTML con un precio, cuando pasa por el middleware, entonces el tamaño que declara la respuesta coincide con el del contenido transformado o no se declara.

AC3: Dado que las pruebas ejecutan el middleware real del sitio, cuando recibe una página HTML fuera del blog, una entrada del blog, una respuesta que no es HTML y una con contenido que no declara su tipo, entonces las dos páginas HTML salen con la cifra y «€» unidas, las otras dos salen sin cambios, y las cuatro conservan su estado y sus cabeceras salvo el tamaño declarado.

AC4: Dado que se deshace uno solo de los dos arreglos (la respuesta sin contenido o el tamaño declarado), cuando se ejecutan las pruebas, entonces al menos una falla en cada caso.
