## Why

Story [NRD-587](https://nuriaromerodev.atlassian.net/browse/NRD-587). The header and pill measures of the reflow sweep are only checked by regular expressions over their source, so a fault in the measure itself would stay green. The pill measure reads only the first menu of the header, the header measure also takes controls of a blog post's own header, the opened «Servicios» panel is never judged against the pill, and CI measures neither the pill at 200 % nor the open mobile menu.

## What Changes

- Project tests run the sweep in the installed Chrome on small sample pages, at 125, 150, 175 and 200 %.
- Both measures look only at the site header (`header.site-header`), and the pill check covers every menu in it.
- The opened «Servicios» panel fails the row when it passes the left or right edge of the pill; being below it is fine.
- New option `--drawer`: opens the mobile menu, with the «Servicios» submenu folded and unfolded, and fails when the drawer leaves the window or a control leaves the drawer.
- The 200 % pass of `check:reflow:dist` gains `--pill --drawer`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflow-sweep`: MODIFIED "QA checks header controls against the viewport with `--header`", "QA checks header controls against the header pill with `--pill`" and "The pill check judges only the site header"; ADDED `--drawer` and the real-Chrome tests.
- `ci-verify`: ADDED one requirement: pill and open mobile menu at 200 %.

## Impact

`scripts/reflow-sweep.mjs`, `scripts/lib/reflow-sweep.mjs`, new `scripts/lib/header-measures.mjs`, `package.json` (one script), `CLAUDE.md`, a comment in `src/components/Header.astro` and tests (all layer `app`). No dependency, no workflow change, nothing visible on the site. Not radical.

## Out of scope

- Any change to the header or the drawer: the drawer was fixed in NRD-685.
- The accessible name of the submenu button (NRD-687).
- Header bar measures at 100, 125 and 150 % in CI (NRD-615, which goes first).
- Comparing the pill position between two versions of the site: the JSON row only gives the data.

## Acceptance criteria

- AC1: Dado que hay Chrome disponible, cuando ejecuto las pruebas del proyecto, entonces una prueba mide la cabecera de una página de ejemplo con el texto al 125, 150 y 175 % y el informe trae una fila por cada ancho medido.
- AC2: Dado una página de ejemplo cuyo control de cabecera queda fuera de la píldora a 320 o 375 px, en cualquiera de los menús de la cabecera, cuando el barrido la mide en Chrome, entonces marca el fallo y nombra el ancho y el control, y una prueba falla si no lo hace.
- AC3: Dado una página de ejemplo con el panel de Servicios abierto que se sale por el borde izquierdo o derecho de la píldora, cuando el barrido la mide en Chrome, entonces marca el fallo y nombra el ancho, y una prueba falla si no lo hace; un panel que solo queda por debajo de la píldora no se marca.
- AC4: Dado que no hay Chrome disponible, cuando ejecuto las pruebas del proyecto en mi ordenador, entonces estas pruebas se saltan con un aviso que lo dice y el resto pasa igual que antes; y cuando se ejecutan en CI, entonces fallan.
- AC5: Dado un PR que saca un control de la cabecera fuera de la píldora con el texto al 200 % en una página pública no aparcada, cuando se ejecuta la comprobación de CI, entonces falla y nombra la página y el ancho.
- AC6: Dado el menú móvil abierto con el texto al 200 % a 320 y 375 px, con el submenú de Servicios plegado y desplegado, cuando se ejecuta la comprobación de CI, entonces falla si el cajón se sale de la ventana o si un control se sale del cajón, y nombra la página, el ancho y el control; y pasa si todo cabe.
- AC7: Dado un post del blog cuya cabecera de artículo tiene un control fuera de la píldora o de la ventana, cuando el barrido mide la cabecera y la píldora, entonces ninguna de las dos medidas cuenta ese control; y un control de la cabecera del sitio que se sale sigue saliendo con su nombre.
