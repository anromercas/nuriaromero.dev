# nuriaromero.dev

Portfolio y web de servicios SEO local de Nuria Romero (nuriaromero.dev). Sitio estático con Astro 4, Tailwind 3 y TypeScript. El contenido y el copy del sitio están en español.

## Comandos (pnpm)

- Arrancar: `pnpm dev`
- Build (incluye typecheck): `pnpm build` (`astro check && astro build`)
- Typecheck solo: `pnpm astro check`
- Tests: `node --test tests/*.test.js`
- Checks SEO: `pnpm check:seo` (build y todos los `check-seo-NN` en orden) o `pnpm check:seo:dist` si ya existe `dist/`; es lo que ejecuta CI. Un check suelto: `pnpm check:seo-NN` (construye antes con `pnpm build`) o `pnpm check:seo-NN:dist`
- Reflow con texto al 200 %: `pnpm check:reflow:dist` (necesita `dist/` ya construido y Chrome instalado; salta las páginas aparcadas; mide también con los desplegables abiertos; mide la cabecera con 100 %: 768 y 1024 px; 125 %: 927 y 1024 px; 150 %: 1212 px; 200 %: 320, 375, 768, 1024 y 1280 px, donde también mide la píldora y el menú móvil abierto; CI lo ejecuta tras los checks SEO)
- Formateo: `pnpm format <ficheros>` (Prettier + prettier-plugin-astro). No formatear el repo entero de golpe: solo los ficheros que se editan.
- Lint: no hay configurado; el typecheck lo cubre `astro check`.

## Arquitectura

- `src/components`, `src/layouts`, `src/pages`, `src/content`, `src/data`, `src/lib`.
- `odd/tasks/<feature>.md`: documentos de tareas por feature. Son la fuente de verdad del trabajo en curso.
- `DESIGN.md` y `PRODUCT.md`: dirección de diseño y de producto.
- `scripts/check-seo-*.mjs`: validaciones SEO sobre el build en `dist/`.
- `.claude/skills/blog-pipeline/`: pipeline del blog con una sola aprobación de la dueña por post, ya terminado (ADR 0024, provisional hasta NRD-621).

## Proceso

- Ramas: `feat/*` desde `develop`. `develop` se fusiona en `main` para publicar.
- Commits: conventional commits. Sin `Co-Authored-By` ni atribución de IA.
- Los cambios de comportamiento van con su test en `tests/`.
- Scripts antes que pasos del modelo: todo lo determinista (leer y calcular datos, dar formato, comprobaciones con reglas fijas, generar ficheros como HTML o PDF) va en un script con tests, no lo hace el modelo, para ahorrar tokens del plan. El modelo solo decide y redacta. Al diseñar o cambiar una skill, un agente o un flujo de team-harness, ese trabajo pasa a un script.

## Posts del blog pendientes de la dueña

- La historia de un post con aviso de aprobación lleva la etiqueta `needs-human` desde el aviso. Quita `needs-human` y fusiona la PR de publicación solo cuando la PR lleva `publish-approved`, `verify` está en verde y faltan 2 días o menos para la fecha de publicación del post. Una revisión de un post ya publicado no espera a una fecha. Nunca añadas `publish-approved`: solo la dueña (ADR 0021, ADR 0024).

## Prohibiciones

- Sin restricciones de ficheros por ahora.
