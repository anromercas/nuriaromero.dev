## Why

Story [NRD-568](https://nuriaromerodev.atlassian.net/browse/NRD-568). The blog idea refresh and the topic shortlist resolve their default paths and the draft's file name from the folder they are launched from. From another folder the refresh fails because it does not find the posts, the queue is read as empty without a word, and «Ya tiene un borrador en ...» can start with `../`. On Windows it would use `\`.

## What Changes

- Without path options, the posts, the queue and the reference list come from the repository root, whatever the launch folder. A path typed by hand is still relative to that folder.
- The draft's file is named relative to the repository root, with `/`; a file outside the repository is named with its full path.
- The dedup and shortlist tests pass from any folder.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-topic-dedup`: MODIFIED "Topics that already have a draft are dropped" (the reason references the draft's file); ADDED "The draft reason names the file the same way from any folder" (which path the reason names).
- `blog-idea-queue`: ADDED one requirement: the commands use the repository's files from any folder.

## Impact

`scripts/blog-ideas-refresh.mjs`, `scripts/blog-shortlist.mjs`, `scripts/lib/blog-posts.mjs`, `scripts/lib/idea-queue.mjs`, `scripts/lib/reference-seeds.mjs`, a new `scripts/lib/repo-root.mjs` and tests (all layer `app`). `scripts/blog-idea-status.mjs` shares the default queue path, so it also gains the fix; its code does not change. No dependency, no data migration. Not radical.

## Out of scope

- A Windows machine in CI (PO decision): Windows paths are tested with `path.win32`.
- `scripts/blog-scaffold.mjs` and `scripts/blog-revise.mjs`, which have their own root option.
- Warning when a queue path typed by hand does not exist.

## Acceptance criteria

- AC1: Dado que el refresco semanal de ideas o la selección de temas se lanza sin indicar rutas desde una carpeta distinta de la raíz del repositorio, cuando una idea queda descartada por un borrador, entonces el comando termina sin error y el motivo nombra el fichero relativo a la raíz del repositorio.
- AC2: Dado una carpeta de posts fuera del repositorio, cuando el refresco o la selección de temas descarta una idea por uno de sus borradores, entonces el motivo nombra el fichero con su ruta completa y no con una ruta que empiece por «../».
- AC3: Dado cualquier sistema operativo, cuando el motivo nombra un fichero, entonces separa las carpetas con «/».
- AC4: Dado que las pruebas del filtro de ideas y las de la selección de temas se lanzan desde una carpeta distinta de la raíz, cuando se ejecutan, entonces pasan igual que desde la raíz.
- AC5: Dado que el refresco se lanza sin indicar rutas desde una carpeta distinta de la raíz, cuando termina, entonces ha leído la misma cola de ideas que desde la raíz, muestra las mismas propuestas y guarda los cambios en esa misma cola, salvo en el modo de prueba, que no guarda nada.
