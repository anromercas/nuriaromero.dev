# Proposal

## Why

NRD-781: https://nuriaromerodev.atlassian.net/browse/NRD-781

On the project cards, the button that opens the client's site says «Preview», in English. Both projects use the same word, so a screen reader reads two equal links that go to different sites. It happens in 10 links of 5 pages, already in production.

## What Changes

- In the old card, «Preview» becomes «Visitar <site>», as the new card already says.
- The button that would open the code says «Ver el código de <site>» in both cards. Today it would say «Code» in the old one and «Ver el código en GitHub» in the new one. No project has that link, so no visitor sees it yet.
- In the old card, a long address breaks into several lines instead of widening the page.

No radical change: no new dependency, no URL change, no new link.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `new-tab-links`: the scenario that names the «Preview» links names the project buttons instead.
- `page-template`: two new requirements, for the text and for the wrapping of the project buttons; the scenario that kept the default card markup frozen now describes what it keeps.

## Impact

- Code: `src/components/Projects.astro`.
- Tests: one new file and one case of the NRD-729 test.
- Visible text: two more words on each of the 5 pages. The home reaches its limit of 14 «sevilla»; no limit moves.

## Out of scope

- Adding links to the code of a project.
- Raising any word or term limit, or cutting page text.
- The project titles, descriptions, tags and images.
- Translating the project tags, which are product names.

## Acceptance criteria

AC1: Dado que miro la tarjeta de un proyecto, cuando leo el botón que abre su web, entonces está en español y nombra la web que abre, como «Visitar arkadycelebraciones.es».

AC2: Dado que recorro los proyectos con un lector de pantalla, cuando llego a cada botón, entonces oigo un nombre distinto por proyecto y el aviso «(se abre en una pestaña nueva)».

AC3: Dado que un proyecto enseña algún día su código, cuando leo ese botón en cualquiera de los dos diseños de tarjeta, entonces está en español y nombra el proyecto por la dirección de su web, como «Ver el código de arkadycelebraciones.es».

AC4: Dado que uso el texto al 200 % en una pantalla de 320 px, cuando miro la tarjeta, entonces el botón se lee entero, aunque la dirección ocupe varias líneas, y la página no se desplaza en horizontal.
