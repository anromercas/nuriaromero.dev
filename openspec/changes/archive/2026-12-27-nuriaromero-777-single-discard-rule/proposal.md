# Proposal: one rule to discard a post

## Why

[NRD-777](https://nuriaromerodev.atlassian.net/browse/NRD-777). PR 370 added the line `- Descartado:` to the topic of a post the owner discards, and left three gaps: the origin check accepts it more widely than intended, the skill and its specification do not mention it, and the test of the ChatGPT post checks nothing while the post keeps its calendar entry. The rule is needed before 2027-01-28, the last day for the owner to decide on that post.

## What Changes

- A topic that says it was discarded passes the origin check only when its post is a draft or was never written.
- For a topic of the calendar, the discarded date must also be in the approved calendar and no longer belong to that post.
- The skill and its specification say how a discard is recorded, with the same words.
- The ChatGPT post gets the sample-calendar test that the WhatsApp post already has.
- Topics without the line are checked as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-pipeline-skill`: three new requirements for discarded posts, and "A topic needs an approved origin" points to it.

## Impact

`scripts/lib/blog-approval.mjs`, four test files, the `blog-pipeline` skill, `seo/contenido/README.md` and ADR 0024. No page, dependency or stored data changes. No radical change.

## Out of scope

- Changing the origin date of the post that fills the slot automatically.
- The branch of PR 368 and the active change of NRD-517. The scenario "Draft without a date" and D11 of that design are corrected in PR 368, after this story is merged.
- Any change to `publish-approved` or its guard.

Provisional: NRD-621 removes this rule with the rest of the blog flow.

## Acceptance criteria

- AC1: Dado que un tema que viene del calendario dice que se descartó en una fecha, cuando esa fecha no está en el calendario aprobado, entonces la comprobación del origen del tema falla y nombra la fecha.
- AC2: Dado que un tema que viene del calendario dice que se descartó en una fecha del calendario aprobado, cuando esa fecha quedó «sin tema» o la ocupa otro post y el post descartado sigue en borrador o no llegó a escribirse, entonces la comprobación del origen lo acepta.
- AC3: Dado que un tema dice que se descartó, sean cuales sean su estado y su origen, cuando su post ya no está en borrador, entonces la comprobación falla y el post no puede publicarse como si estuviera aprobado.
- AC4: Dado que la dueña descarta un post, cuando el equipo consulta la skill del blog o su especificación, entonces encuentra cómo se anota el descarte, qué fecha lleva, qué pasa con la fecha en el calendario y que el post que ocupa el hueco, si viene del calendario, cambia la fecha de su origen por la nueva, y las dos dicen lo mismo.
- AC5: Dado que el post «Cómo aparecer en ChatGPT» se descarta y su fecha queda «sin tema» o la ocupa otro post, cuando se ejecutan las pruebas con calendarios de ejemplo de los dos casos y con el post en borrador en el ejemplo, entonces pasan solo si el descarte está anotado, fallan si falta esa anotación y el resultado no depende de si el post real está en borrador o publicado.
- AC6: Dado que un tema no dice que se descartó, cuando se comprueba su origen, entonces el resultado es el mismo que antes de este cambio.
- AC7: Dado que un tema que viene del calendario dice que se descartó en una fecha, cuando esa fecha la sigue ocupando ese mismo post en el calendario, entonces la comprobación del origen falla y nombra la fecha.
