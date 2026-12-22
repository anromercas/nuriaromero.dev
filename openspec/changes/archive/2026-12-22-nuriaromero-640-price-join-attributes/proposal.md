# Proposal

## Why

[NRD-640](https://nuriaromerodev.atlassian.net/browse/NRD-640). The build-time pass that joins a price figure and `€` must change visible text only (ADR 0023), but it ends a tag at the first `>`, even inside a quoted attribute, so it would rewrite an image's alternative text such as `x > 300 €`. The blog price check and two price tests make the same mistake, and the tests also reject a price written in code, so a correct new post could fail CI. No published post triggers this today.

## What Changes

- The price pass reads each tag up to its real end, so an attribute with `>` in its value stays as written.
- A `<code>` or `<pre>` that is never closed no longer hides the prices after it, even when another code block follows.
- `check-seo-29` reads tags the same way, with its own code.
- The price tests of NRD-579 and NRD-592 accept a price in code or in an attribute, also when it is the only price of the post.

No radical change: no dependency, no price change, no new page, static output kept. The built site is the same byte for byte.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `price-display`: a new requirement says where a tag and a code block end for the pass and the check, and what happens with broken markup. The existing requirements stay as they are.

## Impact

- Code: `src/lib/price-text.ts`, `scripts/lib/blog-price-contract.mjs`, tests.
- ADR 0023 is updated with the tag limits and the text reader that the check and the tests share.

## Out of scope

- `src/middleware.ts` and responses without content (NRD-611).
- One shared list of inline tags for the pass and the check: they stay separate on purpose (ADR 0023).
- Any change to prices, copy or `src/content/**`.
- Repairing broken markup: the pass only has to keep it as it is.

## Acceptance criteria

AC1: Dada una imagen o un enlace con un atributo que contiene «>» seguido de un precio (por ejemplo, el texto alternativo «x > 300 €»), cuando se construye la página, entonces ese atributo queda idéntico a como se escribió y los precios del texto visible de la misma página salen unidos.

AC2: Dado ese mismo atributo, u otro que contiene una etiqueta de código escrita como texto, en una entrada del blog, cuando se ejecuta la comprobación de precios del blog, entonces no lo señala, y sigue fallando si un precio del texto visible de esa entrada se puede partir.

AC3: Dada una entrada con un precio escrito dentro de código, en línea o en bloque, o dentro de un atributo que contiene «>», cuando se ejecutan todas las pruebas y comprobaciones de precios sobre el sitio construido, entonces ninguna falla por ese precio, tampoco si es el único de la entrada.

AC4: Dado un texto con etiquetas en mayúsculas, cruzadas o sin cerrar, incluidos un bloque de código sin cerrar y un atributo con las comillas sin cerrar, cuando pasa por la pasada de precios, entonces ninguna etiqueta ni palabra se pierde, se repite o cambia de orden, una segunda pasada no cambia nada, y los precios que siguen a un bloque de código sin cerrar se tratan como texto visible tanto en la pasada como en la comprobación del blog.

AC5: Dado que se deshace uno solo de los arreglos (los atributos en la pasada, los atributos en la comprobación del blog, la prueba de NRD-579 o la prueba de NRD-592), cuando se ejecutan las pruebas, entonces al menos una falla en cada caso.
