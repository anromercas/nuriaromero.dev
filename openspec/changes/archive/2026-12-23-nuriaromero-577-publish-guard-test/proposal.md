## Why

Story [NRD-577](https://nuriaromerodev.atlassian.net/browse/NRD-577). The publish approval guard (ADR 0021) reads the base side of a published post with a quoted `draft` key as a draft, so a content change is listed as `draft-removed` or `flipped` instead of `revised`; a byte order mark (BOM) alone keeps `revised`. Every case asks for the owner's label, but no test pins the reason, so a later change in how drafts are read could change it, or stop asking, unnoticed.

## What Changes

- New unit tests pin the reason, the block and the message for six cases: quoted key kept, quoted key removed, quoted key turned into plain `draft: false`, and a BOM with `draft: false`, with no key and with a quoted key.
- The living spec states those reasons, which today it does not mention.
- No product code changes: the tests describe the behaviour of `develop`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `publish-approval-guard`: ADDED one requirement with the reasons for an already published post whose frontmatter has a quoted `draft` key or a BOM.

## Impact

`tests/publish-approval.test.js` (layer `app`) and the delta spec. No dependency, script, workflow or page changes. Not radical.

## Out of scope

- A post with a quoted key that is only renamed, with the same content, is also listed as `draft-removed`, although the spec says a pure rename is not listed. It fails closed and no post has a quoted key today (PO decision).
- The head side (`isDraft`, `scripts/lib/blog-posts.mjs:20`), strict on purpose, and the regex of `scripts/lib/post-revise.mjs:7`.

## Acceptance criteria

- AC1: Dado un post publicado en la base cuya clave draft va entre comillas, dobles o simples, cuando una rama cambia su contenido y sigue sin ser borrador, entonces la guarda de publicación pide mi etiqueta de aprobación y nombra ese post con el motivo «draft-removed» si la clave sigue entre comillas, «draft-removed» si la clave desaparece y «flipped» si pasa a ser draft: false sin comillas, y una prueba fija los tres casos.
- AC2: Dado un post publicado en la base que empieza con un BOM, cuando una rama cambia su contenido y sigue sin ser borrador, entonces la guarda de publicación pide mi etiqueta de aprobación y nombra ese post con el motivo «revised» si tiene draft: false o no tiene la clave, y «draft-removed» si además la clave va entre comillas, y una prueba fija los tres casos.
- AC3: Dado que ejecuto todas las pruebas del proyecto, cuando terminan, entonces pasan las mismas que antes del cambio más las nuevas.
