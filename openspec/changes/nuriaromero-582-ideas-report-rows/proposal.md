## Why

Story [NRD-582](https://nuriaromerodev.atlassian.net/browse/NRD-582). The weekly idea report protects only the vertical bar in its cells, so a line break in a title or address splits the row and no text has a length limit. The site check compares only the host name, so an address with a user or a port enters as a seed, and a discarded post prints its address whole, password included. With fewer than four proposals the report says almost the same sentence twice.

## What Changes

- Every row of «Semillas de blogs de referencia» is one line; a title, address or disallowed field name shows at most 200 characters and is marked as cut.
- Only clean addresses enter as seeds: same site, no user, password or written port, no spaces or line breaks. A discarded post never shows the user or password.
- The SEO strategist's brief states the address rule.
- The «fewer than four» sentence is said once, with the texts of the story, singular included.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-idea-queue`: MODIFIED "Each refresh reports at least four proposals or says why not" and "Seed files hold only titles and URLs of listed blogs"; ADDED "Seed addresses are clean and never expose credentials" and "Each reference post takes one bounded row".

## Impact

`scripts/blog-ideas-refresh.mjs`, `scripts/lib/reference-seeds.mjs`, a new `scripts/lib/report-text.mjs`, `.claude/harness/seo.md` (tracked shared file) and tests (all layer `app`). No dependency, no paid call, no change to the queue format. Not radical.

## Out of scope

- The tables of `scripts/blog-shortlist.mjs`.
- The rule that validates the reference list itself (`BLOG_URL`).
- Rewriting an unclean address into a clean one: the post is discarded and named.

## Acceptance criteria

- AC1: Dado un fichero de referencia con un post, aceptado o descartado, cuyo título o dirección lleva un salto de línea, cuando se ejecuta el refresco semanal de ideas, entonces el informe muestra ese post en una sola fila de «Semillas de blogs de referencia» y el resto de la tabla se lee igual.
- AC2: Dado un post, aceptado o descartado, con un título, una dirección o un campo no permitido de más de 200 caracteres, cuando se ejecuta el refresco, entonces el informe muestra como mucho 200 caracteres de ese texto y marca que está recortado.
- AC3: Dado un post cuya dirección lleva usuario, contraseña, un puerto escrito, espacios o saltos de línea, cuando se ejecuta el refresco, entonces no entra como semilla y el informe lo nombra como descartado; y ningún post descartado, sea cual sea el motivo, muestra en su fila el usuario ni la contraseña de su dirección.
- AC4: Dado un post con una dirección limpia del mismo sitio que el blog de referencia, cuando se ejecuta el refresco, entonces sigue entrando como semilla igual que antes del cambio.
- AC5: Dado que el estratega SEO lee sus instrucciones para escribir el fichero de referencia, cuando llega al paso de los blogs de referencia, entonces encuentra la regla de las direcciones: valen las del mismo sitio que el blog de referencia, aunque no empiecen por la dirección del índice, sin usuario, contraseña ni puerto.
- AC6: Dado que quedan menos de cuatro propuestas, con o sin ideas de la cola que salen de pendientes, cuando se ejecuta el refresco, entonces el informe dice una sola vez cuántas propuestas quedan, que no se inventa ninguna y, si las hay, cuántas ideas de la cola salen porque ya las cubre un borrador o un post publicado, con los textos de esta historia, en singular cuando solo hay una y sin «Quedan 0 propuestas».
