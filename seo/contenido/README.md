# Carpeta de trabajo del blog

Aquí viven los ficheros de trabajo del pipeline de contenido del blog (ideas, temas y esquemas). Esta carpeta está versionada para que las aprobaciones viajen con la PR.

## Estructura

- `ideas.json`: la cola única de ideas (la refresca cada semana el SEO programado, NRD-350). Cada entrada lleva `id`, `question` (la pregunta que responde), `keyword`, `intent`, `volume`, `difficulty`, `target` (página o clúster destino), `pillar` (`seo`, `web`, `ia` o `servicios`), `score`, `source` (`name` y `date`), `status` y `added`.
  - Estados de `status`:
    - `propuesta`: la deja el pipeline al añadir la idea.
    - `aprobada`: la pone la dueña cuando da el visto bueno.
    - `rechazada`: la pone la dueña cuando descarta la idea.
    - `en curso`: la pone el pipeline al empezar tema y esquema.
    - `publicada`: la pone el pipeline cuando la dueña fusiona la PR del artículo.
- `calendario.md`: el calendario de publicación del blog: los posts con su fecha (primer y tercer martes, 10:00), el último día de cada aprobación, la difusión, el estado de difusión de los posts ya publicados y la decisión abierta de la dueña. Lo comprueba `tests/blog-calendar.test.js` con las reglas de `scripts/lib/blog-calendar.mjs`.
- `<slug>/tema.md`: tema elegido, pregunta que responde, datos de demanda con fuente y fecha, intención, página destino y `Estado`.
- `<slug>/esquema.md`: H1, lista de H2, palabras clave secundarias, respuesta directa, objetivo de palabras, fuentes y `Estado`. El formato lo valida `scripts/blog-outline-lint.mjs` (NRD-346).

## Cómo se usa

Se trabaja con la skill `.claude/skills/blog-pipeline/`: tema, esquema, portada, borrador y publicación, con una aprobación de la dueña después de cada paso. El estado de cada aprobación queda en `Estado` de `tema.md` y `esquema.md`; `scripts/blog-scaffold.mjs --write` no crea el borrador hasta que el esquema está aprobado.

## Aprobar o rechazar una idea

Cada semana el informe del SEO programado trae la sección «Ideas para el blog» con las 4 mejores propuestas. Responde en una sesión con «aprueba idea <id>» o «rechaza idea <id>». La skill lo registra con `node scripts/blog-idea-status.mjs <id> <aprobada|rechazada>` (paso 0). Las rechazadas no vuelven a proponerse. Para ver las propuestas actuales sin tocar la cola: `node scripts/blog-ideas-refresh.mjs --dry-run --date <hoy>`.

## Entradas aceptadas

`scripts/blog-shortlist.mjs` lee los exports guardados tal como están en `.claude/state/seo/raw/<fecha>-<KEY>/` y `.claude/state/seo/ideas/<fecha>/`, sin conversión manual. Formas aceptadas:

- Export condensado por llamada que escriben las ejecuciones SEO: `endpoint` con `returned[]` (Keyword Overview, Keyword Ideas, Related Keywords, Keyword Suggestions, volumen de Google Ads) o `endpoint` con `paa.questions[]` (SERP con People Also Ask). Una llamada con error, o de un endpoint sin palabras clave (dificultad en bloque, fichas de negocio), no aporta temas y se avisa por stderr.
- Resultado de DataForSEO Labs sin sobre (`items[]`; en Related Keywords la palabra clave va en `keyword_data`) y la misma respuesta dentro del sobre de la API.
- Formato normalizado del proyecto y respuesta de Search Console.

La fecha sale de `--date`; si no, de la propia respuesta; si no, del nombre de la carpeta (`AAAA-MM-DD-...`). Si no hay ninguna, el script falla nombrando el fichero. Una palabra clave sin forma de pregunta es candidata si su intención es informativa (o, sin intención, si empieza por «diferencia», «estrategias», «tipos»...); las navegacionales, comerciales, transaccionales y de marca salen en «Fuera por intención» con su motivo. Las preguntas con el mismo núcleo de intención se agrupan en una candidata con sus variantes.

## Blogs de referencia

`seo/contenido/referencias.json` lista los blogs de SEO de referencia de los que se toman temas (el primero es `danillamazares`, https://danillamazares.com/blog/). Para añadir uno, añade una entrada con `id` (kebab-case), `name`, `url` (https, acabada en `/`) y `added` (AAAA-MM-DD).

- Solo se toma el tema: de cada entrada del blog se guarda el título y la URL, nunca su texto. La ejecución SEO programada los guarda, con una palabra clave adaptada a Sevilla, en `.claude/state/seo/exports/<fecha>/ref-<id>.json` (no se versiona), y el paso posterior de esa ejecución (`scripts/blog-ideas-weekly.mjs`) los pasa a `scripts/blog-ideas-refresh.mjs --seeds <fichero>`.
- La URL de cada post puede tener cualquier ruta del mismo sitio que el índice del blog (mismo dominio, con o sin `www.`; no hace falta que cuelgue de `/blog/`). Un post de otro sitio o sin dirección válida se descarta, y el informe lo lista con su dirección y el motivo sin tumbar el refresco; los errores del fichero (versión, blog no listado, fecha, `posts`) siguen fallando.
- Una semilla solo se convierte en propuesta si su palabra clave tiene volumen medido en un export de la misma ejecución y pasa las mismas reglas que cualquier idea (páginas propietarias, posts publicados, ideas ya en la cola). Si no tiene volumen, el informe la lista como «pendiente de medir»; nunca se propone sin dato.
- La idea guarda `reference` (`url` y `date`) justo después de `source`.

## Mantener el calendario

`calendario.md` es una propuesta hasta que la dueña lo aprueba (`- Estado:` pasa a `aprobado (<fecha>)` y la decisión abierta se cierra). Cuando un post avanza, se actualiza su entrada en la misma PR que el paso:

- `Slug`: se fija en el paso del tema y debe coincidir con el `Slug` de su `tema.md` (así su búsqueda no cuenta como repetida).
- `Historia`: la historia que lo publica.
- `Paso del pipeline` y las aprobaciones pendientes: cada post nuevo lleva una sola línea `- Aprobación única (post terminado): <fecha>`, cinco días antes de su fecha. Solo los posts del 2027-01-19 y del 2027-04-06 conservan las aprobaciones numeradas que les quedan, con sus últimos días; se quitan las que ya están dadas. Un post aprobado después de su último día conserva su fecha si se fusiona a tiempo.
- Estado de difusión de los posts ya publicados: la fila cambia a `difundido` con la pieza que enlaza y la fecha de comprobación cuando el módulo social lo difunde.

El volumen solo se escribe con una medición guardada (fuente y fecha); sin ella, la fecha queda «sin tema».

## Revisar un post publicado

Para mejorar un post que ya está publicado se usa el modo revisión de la skill (`## Revise mode (published post)`), con la misma aprobación única al final (`Aprobación única (post terminado)`). `tema.md` y `esquema.md` llevan la línea `- Modo: revisión` (en `tema.md`, `- Modo: revisión (publicado el <pubDate>)`) y el mismo `Slug` que el post. El slug, el nombre del fichero y la URL no cambian, `pubDate` se mantiene y el post nunca vuelve a borrador. El frontmatter lo actualiza `scripts/blog-revise.mjs` (`updatedDate` y, si cambian, título, descripción y portada); el cuerpo se reescribe después. La PR necesita la etiqueta `publish-approved` de la dueña, como un post nuevo.

## Aprobación única del post

Cada post pasa por una sola aprobación de la dueña, ya terminado (ADR 0024, provisional hasta NRD-621). Tema, esquema, portada y borrador se aprueban solos al cumplir sus condiciones y lo dejan escrito: `- Estado: aprobado automáticamente (<fecha>)` en `tema.md` y `esquema.md`, `| aprobada automáticamente (<fecha>)` en `- Portada:` y `- Borrador: aprobado automáticamente (<fecha>)` en `esquema.md`. `tema.md` lleva `- Origen:` (`calendario <fecha>`, `idea <id>` o `historia NRD-<n>`) y, si la demanda no se sostiene o no hay datos mensuales, `- Aviso de demanda:`.

Para publicar, la PR de publicación lleva un aviso con el post entero, la portada, las fuentes que abrió otro revisor (`fuentes.md`), los cambios en otras páginas y dos capturas (`capturas/movil.jpg` y `capturas/escritorio.jpg`). Todo se escribe antes del aviso: cualquier cambio posterior anula su etiqueta `publish-approved`.

Si la dueña descarta un post, `tema.md` lleva `- Descartado: <AAAA-MM-DD>` (la fecha de su `- Origen:` si viene del calendario, o el día del descarte si no), el post sigue en `draft: true` o no se escribe, y su fecha se cede según «Si un post se cae» de `calendario.md`. `tests/blog-approval.test.js` falla si el post descartado no es un borrador. Un descarte de revisión no lleva la línea, porque su post sigue publicado. El detalle está en la sección «If the owner discards a post» de la skill `blog-pipeline`.

## Qué no va aquí

- Los borradores van a `src/content/blog/<slug>.md` con `draft: true`.
- Las portadas van a `src/assets/blog/`.
- Los exports crudos de DataForSEO y Search Console van a `.claude/state/seo/` (no se versionan).
- El resto de `seo/` (`seo/estudios/`, `seo/ranks/`) no se versiona.

## Reglas

- Nada se publica sin que la dueña fusione la PR.
- Cada afirmación de un borrador cita una fuente listada en `esquema.md`.
- Una sola keyword propietaria por intención (ADR 0012).
- Se hace commit solo de rutas exactas (`git add seo/contenido/<ruta>`), nunca `git add seo/`.
