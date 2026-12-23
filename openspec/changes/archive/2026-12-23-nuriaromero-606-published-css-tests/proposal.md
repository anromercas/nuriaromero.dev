# Proposal

## Why

NRD-606: https://nuriaromerodev.atlassian.net/browse/NRD-606

The tests of the zoomed header (NRD-555), of the hover state of the process byline links (NRD-578) and of the table scroll hint (NRD-623) read the source CSS as text. A build that loses or overrides those rules passes green, and QA has had to check the published CSS by hand.

## What Changes

- The unit suite measures the three rules in Chrome on the built site, on every page that shows them, with the CSS each page loads.
- It also serves altered copies of the build, in memory, and proves that each check fails and names its rule.
- The Chrome test helper of NRD-631 can rewrite what it serves. Its present callers see no difference.
- ADR 0006 records when the unit suite uses Chrome.
- No change to the site, `package.json` or `ci.yml`. No radical change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-verify`: one added requirement, the published CSS checks of the unit suite. No existing requirement changes.

## Impact

Test files of the `app` layer and one ADR amendment. The suite takes about 13 s more where there is a build and Chrome. Nothing reaches the built site.

## Out of scope

- Removing or editing the source-text tests of NRD-555, NRD-578 and NRD-623.
- The header rule from 1024 px beyond its join with the band below it.
- Published CSS checks for any other rule.
- Changing `story-trace.mjs`, which belongs to the team-harness plugin.

## Acceptance criteria

AC1: Dado el sitio construido, cuando se ejecutan las comprobaciones sobre el build, entonces confirman que el CSS publicado muestra el menú, muestra «Reservar» y oculta el botón de menú desde 768 px y por debajo de 1024 px, con la condición de ancho de la cabecera, sin hueco con la regla que empieza en 1024 px.
AC2: Dado un build en el que falta uno de esos tres efectos o la regla cubre otros anchos, por ejemplo si se corta en 1023 px, cuando se ejecutan las comprobaciones, entonces fallan y nombran la regla de la cabecera.
AC3: Dado el sitio construido, cuando se ejecutan las comprobaciones, entonces confirman que al pasar el ratón por un enlace de la firma del bloque de proceso el CSS publicado solo cambia el color y el subrayado se mantiene.
AC4: Dado un build en el que pasar el ratón quita el subrayado de esos enlaces, cuando se ejecutan las comprobaciones, entonces fallan y nombran los enlaces de la firma.
AC5: Dado que ejecuto en la rama de esta historia el informe de trazabilidad, cuando lo leo, entonces sus criterios solo salen reclamados por pruebas escritas para esta historia.
AC6: Dado el sitio construido, cuando se ejecutan las comprobaciones, entonces confirman que el CSS publicado de las entradas del blog conserva la pista de las tablas con su animación, ligada al desplazamiento horizontal de la propia tabla y no anulada por otra regla, y su variante de alto contraste.
AC7: Dado un build en el que falta la pista de las tablas, deja de estar ligada a su desplazamiento o pierde su variante de alto contraste, cuando se ejecutan las comprobaciones, entonces fallan y nombran la pista de las tablas.
AC8: Dado que AC1, AC3 y AC6 miran páginas concretas, cuando se ejecutan las comprobaciones, entonces cada página afectada se comprueba con el CSS que ella carga, y fallan si no encuentran ninguna página que comprobar.
