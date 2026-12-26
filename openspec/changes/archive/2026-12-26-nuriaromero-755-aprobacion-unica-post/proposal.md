# Proposal: one owner approval per blog post

## Why

[NRD-755](https://nuriaromerodev.atlassian.net/browse/NRD-755). `blog-pipeline` stops five times per post, and NRD-438 and NRD-455 spent several sprints waiting for approvals in the middle. The owner decided on 2026-12-26 that each post reaches her finished, for one approval. It is provisional: TH-226 brings the final version and NRD-621 removes this one.

## What Changes

- Topic, outline, cover and draft go ahead without the owner when they meet their conditions, and each file says that the approval was automatic, with its date.
- A topic needs an approved origin: the approved calendar, an approved idea, or, for a revision, its story.
- The owner is told, before the post is written, when a topic's demand comes from one peak month.
- One comment on the publication PR gives her the whole post, the cover, the checked sources, the changes on other pages and two screenshots.
- **Merge guardrail, tightened:** `publish-approved` stops being valid when the content changes after the notice. Only the owner adds it, as today.
- **Who removes `draft: true`:** the team, in the publication PR and before asking. Until now it was the owner. `verify` still fails without her label.
- The calendar has one last day per post, 5 days before its date; the two posts under way keep theirs.
- ADR 0024 records all this as provisional.

No radical change: no dependency, service, database or workflow change.

## Capabilities

### New Capabilities

- `blog-approval-notice`: the comment that asks for the approval, its sources and its screenshots.

### Modified Capabilities

- `blog-pipeline-skill`: one approval at the end, automatic state of the other steps, origin of the topic, wait for the date.
- `blog-pipeline-scripts`: check of a one-month peak.
- `blog-calendar`: one last day per post.
- `publish-approval-guard`: the label only covers what the owner was shown.

## Impact

`.claude/skills/blog-pipeline/`, `scripts/`, `tests/`, `seo/contenido/`, `CLAUDE.md` and `docs/adr/`. Nothing on the site changes. Every PR that publishes or edits a post now needs a notice before the label. Blocks NRD-517.

## Out of scope

- Publishing without any approval, configurable modes and new topic sources (TH-226).
- New paid measurements.
- Changes to the CI workflow or to the site.

## Acceptance criteria

AC1: Dado un tema de una fila del calendario aprobado o de una idea ya aprobada en la cola, cuando el equipo prepara el post, entonces recorre tema, esquema, portada y borrador sin pararse a esperar a la dueña.

AC2: Dado que un tema no está en el calendario aprobado ni es una idea ya aprobada en la cola, cuando se va a empezar, entonces no se escribe el post y se le pregunta a la dueña.

AC3: Dado que un paso termina sin parada, cuando se mira su fichero, entonces consta que se aprobó de forma automática y la fecha, sin atribuírselo a la dueña.

AC4: Dado que el post está terminado, cuando se pide la aprobación, entonces la dueña recibe en un solo aviso el texto completo, la portada, las fuentes comprobadas y los cambios en otras páginas, y puede aprobarlo o pedir cambios desde el móvil.

AC5: Dado que el post contiene una cifra o una afirmación de terceros, cuando llega a la dueña, entonces una revisión ha abierto cada fuente y confirma que la respalda; lo que no se ha podido comprobar se le dice.

AC6: Dado que falta la aprobación de la dueña, cuando se intenta fusionar la PR que publica el post, entonces el CI falla como hoy. Ningún agente, script o skill pone `publish-approved`.

AC7: Dado que la dueña pide cambios, cuando se aplican, entonces el post vuelve a ella con los cambios señalados y no se publica con la aprobación anterior.

AC8: Dado que se revisa un post ya publicado, cuando se recorre el modo revisión, entonces también tiene una sola aprobación, la final.

AC9: Dado el calendario, cuando se comprueba, entonces cada post pendiente tiene un único último día de aprobación, y el post del 2027-01-19 (NRD-455) conserva las cuatro aprobaciones ya dadas y la quinta pendiente.

AC10: Dado que este cambio se retirará, cuando se termina, entonces un ADR nuevo lo declara provisional, enlaza TH-226 y NRD-621, y lista los ficheros y reglas que cambia.

AC11: Dado que un post ya publicado tiene en el tablero una historia para revisarlo, cuando el equipo prepara la revisión, entonces da su tema por aprobado con esa historia y no le aplica AC2, que solo vale para posts nuevos.

AC12: Dado un tema aprobado cuya última medición guardada no se sostiene (sin contar su mes más alto, la media de los demás meses medidos no llega a la mitad del volumen del calendario o de la idea), cuando se prepara el tema, entonces la dueña recibe un aviso con las cifras y su fecha antes de que se escriba el post. El aviso no es una aprobación: si ella no contesta, el post sigue; si lo descarta, no se escribe. El aviso final lo repite. Si no hay datos por meses, el aviso final lo dice.

AC13: Dado que la dueña ya ha aprobado un post, cuando después cambian su texto, su portada o sus cambios en otras páginas, por el motivo que sea, entonces esa aprobación deja de valer y los agentes no pueden fusionar el post hasta que ella lo apruebe de nuevo. Poner la rama al día con cambios que no tocan nada de eso no la anula.

AC14: Dado un post del calendario que empieza con este cambio, cuando se mira su entrada, entonces el último día de su aprobación única es 5 días antes de publicar y la fusión sigue siendo como muy tarde la víspera a las 10:00. Si la dueña aprueba después de ese día y la fusión llega a tiempo, el post conserva su fecha. Los posts del 2027-01-19 y del 2027-04-06 conservan los días que ya tienen.

AC15: Dado que el post está terminado, cuando la dueña abre el aviso de AC4, entonces lo encuentra en un único comentario de la PR del post, que incluye además capturas de la página en tamaño móvil y de escritorio, sin necesitar una vista previa publicada.
