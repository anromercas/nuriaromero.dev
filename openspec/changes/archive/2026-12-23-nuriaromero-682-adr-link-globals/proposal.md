## Why

Story [NRD-682](https://nuriaromerodev.atlassian.net/browse/NRD-682). The guard in `tests/adr-design-links.test.js` lets two faults through. It looks for functions of `scripts/lib/adr-design-links.mjs` that reuse a JavaScript global name, but only sees those declared with `function` (`const escape = (t) => t;` stays green), and the wrong-date case never checks the path the check proposes. Its title also promises a definition order that does not matter, because function declarations are hoisted.

## What Changes

- The global-name test reads every module-level declaration of the file (functions, classes, `const`, `let`, `var`, destructuring and imports) and names the one that collides.
- The definition-order assertion and its promise in the title are removed (that part of NRD-662 AC4 is withdrawn by this story).
- The wrong-date case also checks the proposed path, in the result and in the whole message line.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. `skip_specs: true`: only tests change and no living spec covers the ADR link guard.

## Impact

`tests/adr-design-links.test.js` (layer `app`). It imports `typescript`, already a direct dependency. No product code, dependency or page changes. Not radical.

## Out of scope

- `scripts/lib/adr-design-links.mjs`, whose behaviour is correct.
- Checking global names in other scripts.
- Names declared inside a function, which do not affect the rest of the file.

## Acceptance criteria

- AC1: Dado un cambio en el código que busca las rutas archivadas que declara, para todo el fichero y de cualquier forma, un nombre que JavaScript ya usa como global, cuando se ejecutan las pruebas, entonces fallan y dicen qué nombre es.
- AC2: Dado un cambio que declara una función más abajo del sitio donde se usa por primera vez, sin usar un nombre global de JavaScript, cuando se ejecutan las pruebas, entonces pasan.
- AC3: Dado un ADR que enlaza un diseño archivado con una fecha equivocada, cuando la comprobación propone como arreglo, en su resultado o en el mensaje que lee la persona, una ruta que no es la del archivo existente, entonces la prueba de ese caso falla.
- AC4: Dado el cambio terminado, cuando se ejecutan todas las pruebas del proyecto, entonces pasan las mismas que antes más las nuevas, sin leer el historial del repositorio ni modificar sus ficheros.
