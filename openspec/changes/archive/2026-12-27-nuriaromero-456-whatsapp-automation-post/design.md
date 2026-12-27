## Context

See proposal.md - Why. State read on `origin/develop` (2995fe0) on 2026-12-26:

- Calendar entry 2027-02-16: step 1, no slug, single approval 2027-02-11, merge by 2027-02-15 10:00.
- `node scripts/blog-topic-demand.mjs --volume 70 --date 2026-11-16` prints «no hay datos mensuales para comprobar la demanda (medición del 2026-11-16).»
- `AUTOMATION_FROM` (`src/data/services.ts:22`) is `149 €`; `/automatizaciones/` says «Cada automatización cuesta desde 149 €» and «Precio por automatización».
- `/automatizaciones/` has three link rows and 865 visible words. The enforced range is 700 to 900 (`scripts/lib/template-pages.mjs`, `tests/automatizaciones-template.test.js`); its living spec still says 700 to 800.
- Two publications come before this one and touch the same files: NRD-455 (merge by 2027-01-18; branch `feat/NRD-455-publish-ai-agent-post`) and NRD-517 (by 2027-02-01; PR #368).
- The guard compares the publication PR with the notice commit merged with `develop`: a conflict in that merge, or any later change, voids the label.

## Goals / Non-Goals

**Goals:** a guide an owner can apply alone, with the limits of the platform and the law from official sources; the finished post in front of the owner once.

**Non-Goals:** new layout, component, structured data or skill rule; legal advice; a tutorial of n8n.

## Decisions

### D1 Two deliveries, two PRs

Tasks 1.1 to 1.4 are the draft delivery, on `feat/NRD-456-whatsapp-automation-post`. Tasks 2.1 and 2.2 are the publication delivery, on `feat/NRD-456-publish-whatsapp-automation-post`, cut from `develop` after the first PR is merged. Merging the first one does not finish the story. The change is archived in 2.2, before the notice.

### D2 Slug `como-automatizar-mensajes-whatsapp`

It is a real secondary search («como automatizar mensajes en whatsapp», 40 a month) and follows the slug of NRD-517. It also sorts after the Google Maps post in `tests/fixtures/blog-posts.baseline.json`, so its entry does not land where NRD-517 inserts its own (D9). It goes into the calendar entry in the same commit as `tema.md`.

### D3 Saved measurement, and a warning that leaves a trace

`tema.md` carries 70 a month, DataForSEO Labs, 2026-11-16, «No se ha repetido la medición: sin gasto aprobado», and the demand line above. The warning is a comment in NRD-456 and an item of the run report, and does not wait for an answer. `tema.md` records `- Aviso enviado: <date> (NRD-456)`. Read the answers in the story again before 1.4 and before 2.2.

### D4 Outline

Title: «Cómo automatizar los mensajes de WhatsApp de tu negocio». Description without price, at most 160 characters: «Qué puedes automatizar en WhatsApp Business por tu cuenta, qué necesita conectarse con tu agenda y qué permiso hace falta. Guía para negocios de Sevilla.» `Objetivo de palabras: 1200`.

The body opens with `## Respuesta corta`, and its paragraph is the first of the post. Proposal (2 sentences, 34 words): «En la aplicación WhatsApp Business puedes preparar por tu cuenta respuestas guardadas y mensajes de ausencia. Los recordatorios de cita que salen solos desde tu agenda necesitan conectar WhatsApp con otra herramienta, como n8n.»

| H2                                                               | Content                                                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| «Respuesta corta»                                                | The paragraph above                                                                                                |
| «Qué puedes automatizar tú en WhatsApp Business»                 | Welcome message, away message and saved replies («respuestas rápidas» in the app); numbered steps; official source |
| «Qué necesita conectarse con otra herramienta»                   | Reminders and confirmations tied to the calendar; what n8n does, in plain words                                    |
| «Qué exige la conexión oficial de WhatsApp»                      | Permission, approved templates, 24-hour window, published privacy policy                                           |
| «Por qué no conviene enviar mensajes masivos sin permiso»        | Law and policy, with the exception for customers (D5)                                                              |
| «Recordatorios de cita: qué permiso necesitas y qué no escribir» | D6                                                                                                                 |
| «Cuánto cobran WhatsApp y las herramientas»                      | D7                                                                                                                 |
| «Por dónde empezar»                                              | Numbered order of the work, the price sentence and the link to the service                                         |
| «Preguntas frecuentes»                                           | Three `###` questions                                                                                              |

Questions: «¿Es lo mismo que poner una IA a contestar?» (AC13), «¿Puedo escribir primero a un cliente?», «¿Qué pasa si el cliente contesta al recordatorio?». Each H2 opens with an answer that passes `isDirectAnswer`. Examples are hypothetical («Pongamos que tienes…»). The outline may improve wording, but keeps one section per row.

### D5 Official sources, and what each one supports

Opened on 2026-12-26 except where noted. 1.2 opens them again and drops any claim its source does not support.

| Source                                                                                     | Supports                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://whatsappbusiness.com/products/business-app-features/                               | The app sends a welcome message and away messages outside business hours, and keeps quick replies for frequent questions                                                                                                                                                                |
| https://business.whatsapp.com/policy                                                       | Contact only people who gave their number and their permission; respect opt-outs; published privacy policy; start with an approved template; free reply within 24 hours of the customer's message; WhatsApp may limit or remove access; health information not where the law forbids it |
| https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758 (art. 21, in force since 2014-05-11) | Advertising messages need prior request or authorisation; exception for own products similar to those the customer already bought, with an easy way to refuse in every message                                                                                                          |
| https://www.aepd.es/guias/guia-profesionales-sector-sanitario.pdf (reviewed October 2024)  | A health centre may remind an appointment by message to the patient's phone; only the minimum information, only to that patient, and with another way of contact                                                                                                                        |
| https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807 (art. 9)                            | Health data are a special category                                                                                                                                                                                                                                                      |
| https://whatsappbusiness.com/products/platform-pricing/                                    | WhatsApp charges the business per delivered message, by category and country; replies to customers are not charged                                                                                                                                                                      |
| https://n8n.io/pricing/                                                                    | n8n charges its cloud by executions; it also has a Community Edition to host yourself                                                                                                                                                                                                   |
| https://www.make.com/en/pricing                                                            | **Not opened**: it answers 403 to requests without a browser, and that block is not worked around. It supports nothing yet, so the post does not name Make                                                                                                                              |

**Make (NRD-772, 2026-12-26).** AC14 asks for the cost of the tools the post names, and no criterion asks for Make, so the post names only n8n and AC14 is met in full. This prevails over the copy of the UI spec that names Make. If an attended session opens the Make page before the approval notice (2.2), Make may be added, always with its own dated cost sentence. No task waits for it.

The WhatsApp policy opens with a plain `curl -L` (200, redirects to https://whatsappbusiness.com/es-la/policy/); the 400 came from the browser headers. Its text supports the whole row and shows «Última actualización: 23 de septiembre de 2026».

The other pages have no visible publication date except the BOE and the AEPD guide, so the post writes «consultado el <date>» next to the link. The app also has «Business Broadcasts» and Meta an AI agent: the post does not say that the app cannot send to many people or cannot use AI. If 1.2 finds that the app sends reminders tied to a calendar, the source wins: stop and tell the PO (note of the story on AC2).

### D6 Reminders: permission and data

The post says two things and no more: WhatsApp asks for the customer's permission to receive the messages, and the message carries only the minimum (day, time, place). Reason for the visit, treatment, results and any health data stay out, with the AEPD guide as source. It is said that the AEPD text is written for health professionals. The post does not state a legal basis for other sectors nor call any practice «legal»: no opened source covers it.

### D7 Costs without amounts, and the open owner decision

The cost section says who charges and for what, without amounts: rates change and depend on the country. The price of the service is only in «Por dónde empezar», in the sentence «Cada automatización cuesta desde 149 €.», away from the costs. No sentence joins the two, not even «aparte» or «además». The approval notice tells the owner that the post leaves this open. If she decides before the notice, the PO changes AC14 and the design is updated.

### D8 The link to the AI agent post is decided once

2.1 checks whether `que-es-un-agente-de-ia` is published on `develop`. If it is, the answer on AI links to it; if not, it has no link. The test only forbids the link while that post is a draft and never requires it, so a later publication of NRD-455 neither breaks the suite nor voids the approval. 2.1 does not wait for NRD-455. The draft (1.4) has no link.

### D9 The approval survives the two earlier publications

2.1 inserts its lines away from theirs: the block of the post in `src/data/internal-links.ts` right before the block of `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`, and its `public/llms.txt` line right after «Guía sobre GEO para negocios en Sevilla». Bring `develop` into the branch before the notice. If a later merge conflicts anyway, or QA or review change something, a new notice and a new label are needed.

### D10 Link rows

- `/automatizaciones/` gets `{ path: "/blog/como-automatizar-mensajes-whatsapp/", anchor: "guía para automatizar los mensajes de WhatsApp", kind: "contextual" }` as its first row: 7 words, about 872 in total, within 900. No cut is needed.
- The post gets `/automatizaciones/` («automatizaciones para tu negocio») and the conversion row to `/contacto/` («cuéntame qué mensajes repites cada día»).
- No row in `keywordOwners`, `intentMatrix` or `reciprocalLinks`: AC6 asks that the list does not change, `calendarProblems` reports a row that covers the search of an entry, and check-seo-06 already proves both rows. The PR body says so.

### D11 One intent test with two states, and shared helpers in a new file

`tests/whatsapp-automation-post-intent.test.js` follows `tests/chatgpt-guide-post-intent.test.js`: rules on text and files always run; with `draft: true` nothing links to the post; without it, links, `llms.txt`, sitemap and structured data. This is the third post with the same checks, so the generic ones go to `tests/helpers/post-intent.js` instead of a third copy. The two existing tests are not edited, because their publication is pending.

### D12 If the owner discards the post

Before 1.4: no post is written; a small PR keeps `tema.md` (with the `Descartado` line) and applies the calendar rule. After the first PR: close the publication PR without merging, and a small PR applies the calendar rule («Si un post se cae»: the slug leaves the entry of 2027-02-16) and adds one line to `tema.md`, `- Descartado: 2027-02-16`, which is how the drop is recorded. `topicOriginProblem` accepts an origin `calendario <date>` without an entry of that slug (the date is «sin tema» or taken by another post) only when `Descartado` names that same date; `Origen` and `Estado` do not change. Tested with sample calendars without the slug (AC11). The post stays `draft: true`. In both cases the story is closed as discarded, with a comment.

### D13 Files, interfaces, data and tests

**Files** (all layer `app`; `seo/contenido/**` and `openspec/**` are shared paths routed to it):

| Task | Action | Path                                                                                                                                      |
| ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1  | create | `seo/contenido/como-automatizar-mensajes-whatsapp/tema.md`                                                                                |
| 1.1  | modify | `seo/contenido/calendario.md` (entry 2027-02-16: `Slug`)                                                                                  |
| 1.2  | create | `seo/contenido/como-automatizar-mensajes-whatsapp/esquema.md`                                                                             |
| 1.3  | create | `src/assets/blog/como-automatizar-mensajes-whatsapp.jpg`                                                                                  |
| 1.3  | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`)                                                                               |
| 1.4  | create | `tests/helpers/post-intent.js`, `tests/whatsapp-automation-post-intent.test.js`, `src/content/blog/como-automatizar-mensajes-whatsapp.md` |
| 1.4  | modify | `calendario.md` (step 5), `esquema.md` (`- Borrador:`)                                                                                    |
| 2.1  | modify | the post (draft line, AI link if D8 applies), `src/data/internal-links.ts`, `public/llms.txt`, `tests/fixtures/blog-posts.baseline.json`  |
| 2.2  | create | `seo/contenido/como-automatizar-mensajes-whatsapp/fuentes.md` and `capturas/`                                                             |
| 1.4  | modify | `scripts/lib/blog-approval.mjs`, `tests/blog-approval.test.js` (changed in the first delivery, PR 370: the `Descartado` line of D12)      |
| 2.2  | move   | this change to the archive, with its living spec                                                                                          |

**Interfaces** (`tests/helpers/post-intent.js`, pure functions that return the failures found, `[]` when clean):

- `externalLinkFailures(markdown, { hosts })`: external links to a host outside the list, or in a line without a year outside the URL.
- `servicePriceFailures(markdown, price)`: the sentence of D7 with `price` is missing, or there is another amount in a line without a dated link.
- `costInclusionSentences(markdown)`: sentences that join the service price (`mi precio`, `precio del servicio`, `cada automatización`, `mi servicio`, `presupuesto`) with `inclu`, `aparte`, `además` or `cubre` and with WhatsApp, a tool or its cost.
- `promiseSentences(text)`: unnegated `garantiz`, `ahorr`, `más ventas`, `más clientes`, `vender más`.
- `filesContaining(url, { roots, except })`, `llmsLineFailures(llms, path)` and `structuredDataFailures(html)`.

The test imports `AUTOMATION_FROM`, `automatizaciones`, `keywordOwners`, `internalLinksBySource`, `normaliseTerm`, `parseCalendar`, `parseOutline` and `tests/helpers/post-sections.js`.

**Data:** none. `pubDate` is 2027-02-16 from the scaffold on.

**Test plan (TDD order):**

1. 1.1: `node --test tests/blog-calendar.test.js tests/blog-approval.test.js`; the second reads the new `tema.md` and fails while the calendar has no slug.
2. 1.2: `node scripts/blog-outline-lint.mjs seo/contenido/como-automatizar-mensajes-whatsapp/esquema.md`.
3. 1.3: `node --test tests/blog-covers-content.test.js`; it covers `AC9 SCwhatsapp-automation-post-16` for published posts, and the intent test repeats it for the draft.
4. 1.4, `tests/whatsapp-automation-post-intent.test.js`, RED because the post does not exist: `AC10 SCwhatsapp-automation-post-1 SCwhatsapp-automation-post-2`; `AC1 SCwhatsapp-automation-post-3`; `AC2 SCwhatsapp-automation-post-4 SCwhatsapp-automation-post-5`; `AC3 SCwhatsapp-automation-post-6 SCwhatsapp-automation-post-7 SCwhatsapp-automation-post-8`; `AC12 SCwhatsapp-automation-post-9`; `AC5 SCwhatsapp-automation-post-10`; `AC14 SCwhatsapp-automation-post-11 SCwhatsapp-automation-post-12`; `AC13 SCwhatsapp-automation-post-13`; `AC6 SCwhatsapp-automation-post-14`; `AC9 SCwhatsapp-automation-post-15 SCwhatsapp-automation-post-16`; `AC8 SCwhatsapp-automation-post-17` (draft); `AC4 SCwhatsapp-automation-post-18` and `AC7 AC8 SCwhatsapp-automation-post-19` (published); `AC11 SCwhatsapp-automation-post-20`. Scenarios 3, 8, 10, 11, 12, 13 and 15 also run on bad samples, and the published checks on samples while the post is a draft.
5. 2.1, RED when the draft line is removed: scenarios 18 and 19. GREEN with the rows and the `llms.txt` line; then `pnpm build`, `node scripts/check-seo-18.mjs --write` once and `pnpm check:seo:dist`.
6. 2.2: `node scripts/blog-approval-notice.mjs` writes the notice without problems. `tests/publish-approval.test.js` covers the guard.

**GEO page quality:** the opening and each H2 answer first; dates come from the frontmatter; brand, `Organization` and `sameAs` come from the layout; the `llms.txt` line is factual; the search appears where it reads naturally.

**Real-browser / e2e checks:** 1.4, `pnpm dev:borradores` and `/blog/como-automatizar-mensajes-whatsapp/`: cover, headings, lists and links at 375 px, and at 320 px with text at 200 %. 2.1: both links work in both directions, and the related links of `/automatizaciones/` with four rows at 375 px.

**ADRs relied on:** 0012, 0013, 0017, 0020, 0021, 0024.

## Owner-account actions (executed by the orchestrator)

- Label `publish-approved` on the publication PR, last day 2027-02-11 - **hard limit**: the owner's approval (ADR 0021, ADR 0024).
- Decision on whether the price includes the costs of WhatsApp and the tools - **hard limit**: product decision about a price.
- A new measurement of the search - **hard limit**: paid; only if she approves the spend.
- Cover with `team-harness:flow-media` if `social/mediateca` has no fitting image - **executable owner action**: attended session, else queued in `.claude/state/attended-actions.json`.
- Request indexing in Search Console after the promotion that publishes the post - **executable owner action**: configured API first, else her signed-in browser, else queued.

The team merges the publication PR between 2027-02-14 and 2027-02-15 at 10:00, with the label and `verify` green.

## Risks / Trade-offs

- [70 searches a month, without monthly data] → the owner is told first and again in the notice; the value is the first post that leads to `/automatizaciones/`.
- [Meta changes its rules or prices before 2027-02-16] → no amounts; the fresh reviewer of 2.2 opens every source again.
- [The post reads as legal advice] → it only repeats what the opened sources say, with their scope.
- [The post is ready before NRD-455 and has no link to it] → accepted by AC13; a later revision can add it.
- [The living spec of `/automatizaciones/` says at most 800 words and the enforced limit is 900] → older drift, not caused here; reported to the PO.
- [The merge cannot come before 2027-02-14] → expected by the PO; the story moves to the next sprint after the notice.

## UI spec

A guide to read, with one quiet next step. No new component, token, style or layout change: the post is Markdown rendered by `src/layouts/BlogPostLayout.astro`, and the link rows are data rendered by `src/components/seo-local/SeoLocalRelated.astro`. Proposed copy below was written from D5; if a source opened in 1.2 says otherwise, the source wins and the sentence changes.

### S1 Post page `/blog/como-automatizar-mensajes-whatsapp/` (1.3, 1.4, published in 2.1)

**1. Layout.** Fixed order of the layout: breadcrumbs > header (H1, `description` as lede, byline and date) > cover > `.post-prose` body > preferred-source link > "Sigue leyendo" > closing band. The body has the nine H2 of D4 in that order, and nothing after "Preguntas frecuentes".

**2. Hierarchy.** Main information: the split between what the reader does alone and what needs a connection, in the first paragraph. Primary action of the body: the link to `/automatizaciones/`, once, at the end of "Por dónde empezar". No button, price card, banner or booking link in the body: the closing band already has it.

- Each H2: direct answer, then a numbered list (steps) or a bulleted list (loose items), then sources. Paragraphs of at most 3 sentences.
- Bold only for the lead-in of a list item. No table, no emoji, no images inside the body. Assumption: the content is steps and conditions, which read better as lists at 320 px than as columns.
- The price sentence is plain text, not bold. Assumption: the post is a guide, not an offer.

**3. States.** Loading, empty, error and success: n/a (static). Existing states:

- Draft preview: badge "Borrador · vista previa local, no publicado"; no "Sigue leyendo" block, because its rows arrive in 2.1. This is expected, not a defect.
- Published: no badge, "Publicado el 16 de febrero de 2027", and "Sigue leyendo" with its two links. No "Actualizado el" until a real revision sets `updatedDate`.

**4. Copy.** Title, description, H2 texts, questions and "Respuesta corta" are those of D4.

Direct answer that opens each H2 (all pass `isDirectAnswer`). Assumption: wording, since D4 fixes only the content; the outline may improve it.

| H2                                                             | First paragraph                                                                                                                                                                                                 |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Qué puedes automatizar tú en WhatsApp Business                 | «En la aplicación preparas tú tres cosas: un mensaje de bienvenida, un mensaje de ausencia para cuando estás cerrado y respuestas guardadas, que la aplicación llama «respuestas rápidas».»                     |
| Qué necesita conectarse con otra herramienta                   | «Necesita otra herramienta lo que depende de un dato que está fuera de WhatsApp, como la hora de una cita. n8n es un programa que conecta tu agenda con WhatsApp.»                                              |
| Qué exige la conexión oficial de WhatsApp                      | «Para escribir tú primero, la conexión oficial pide el permiso del cliente y una plantilla, un mensaje modelo que WhatsApp aprueba antes. Si te escribe él, puedes contestarle sin plantilla durante 24 horas.» |
| Por qué no conviene enviar mensajes masivos sin permiso        | «No conviene porque la ley española pide permiso previo para enviar publicidad por mensaje, con una excepción para quien ya es cliente, y porque WhatsApp puede limitar o retirar tu acceso.»                   |
| Recordatorios de cita: qué permiso necesitas y qué no escribir | «WhatsApp pide que el cliente haya aceptado recibir tus mensajes. En el recordatorio escribe solo el día, la hora y el lugar, y deja fuera cualquier dato de salud.»                                            |
| Cuánto cobran WhatsApp y las herramientas                      | «WhatsApp cobra a la empresa por mensaje entregado desde la conexión oficial, según el tipo de mensaje y el país. n8n cobra su versión en la nube por ejecuciones, las veces que se pone en marcha un proceso.» |
| Por dónde empezar                                              | «Empieza por los mensajes que puedes preparar tú en la aplicación y deja la conexión con otra herramienta para lo que depende de tu agenda.»                                                                    |
| Preguntas frecuentes                                           | «Estas son tres dudas habituales antes de automatizar los mensajes de WhatsApp, con la respuesta corta de cada una.»                                                                                            |

- The post names no tool besides WhatsApp and n8n (D5). In the cost section, the sentence on WhatsApp and the sentence on n8n each carry their own official source link with its date.
- Reminder example, as two bullets, the pattern of `src/content/blog/como-aparecer-en-chatgpt.md` ("Poco claro" / "Claro"). Assumption: an example shows what to leave out faster than a rule.
  - «**Con datos de más:** «Te recordamos tu revisión de la infección de muela, el martes a las 10:30.»»
  - «**Con lo justo:** «Te recordamos tu cita del martes a las 10:30 en [dirección]. Si no puedes venir, llámanos al [teléfono].»»
- Answer on AI: «No. Un mensaje automático sigue reglas fijas y envía siempre el texto que tú escribiste; una IA interpreta la pregunta y redacta la respuesta en cada caso.» If D8 allows the link, «una IA» becomes «una IA, como un [agente de IA](/blog/que-es-un-agente-de-ia/),» in the same sentence, so the answer stays within 2 sentences. Assumption: wording and place of the link.
- End of "Por dónde empezar", one paragraph: «Cada automatización cuesta desde 149 €. Si prefieres que la monte yo, así son mis [automatizaciones para tu negocio](/automatizaciones/).» Assumption: second sentence. The paragraph names neither WhatsApp nor a tool, so it cannot read as a statement on costs (D7).
- Source links: `([name of the page and its owner](url), consultada el 26 de diciembre de 2026)`, in the same line as the claim, with the date on which it was really opened. Same tab, as in the other posts. Assumption: form taken from `como-aparecer-en-chatgpt.md`.
- Technical words are explained where they first appear: "plantilla", "ejecuciones", "n8n". "API", "webhook" and "opt-in" are not used. Assumption: the reader is an owner, not a developer.
- Cover: a scene of a small business with appointments (counter, diary, phone face down or with the screen out of view), 16:9. No WhatsApp logo, no invented chat on a screen, no readable text. Alt text in Spanish, 5 to 20 words, describing the scene, without "imagen de". Assumption: scene, so the cover does not suggest a WhatsApp endorsement.

**5. Reuse.** `.post-prose` styles for paragraphs, H2, H3, lists, links and bold; `.post-cover`; tokens `--text-strong`, `--text-secondary`, `--text-body`, `--sky-signal`, `--sky-accent`, `--hairline`. No yellow (Reserved Yellow Rule in `DESIGN.md`). No HTML, class or inline style in the Markdown.

**6. Responsive.** One column at every width, text up to 68ch. From 320 px, also with text at 200 %, headings, source links and the bracketed placeholders wrap inside the column and the page has no horizontal scroll. No raw URL as visible text.

**7. Interactions.** Links only: existing hover and 2px focus outline. The questions are always visible, not an accordion. No JavaScript.

**8. Accessibility.** One H1, then H2, with `###` only in "Preguntas frecuentes". Focus order is the source order. Each link makes sense alone: no "aquí" or "este enlace", and two links to different pages of WhatsApp have different texts.

**9. GEO.** Each H2 opens with the answer of the table. The visible date is `pubDate`; the dates next to the sources are the real opening dates. The body speaks in first person, so it does not type the brand. The search phrase appears where it reads naturally, never as a list of variants.

### S2 Related link on `/automatizaciones/` (2.1)

- **Layout.** The "Sigue leyendo" row goes from three to four pills: the post first, then the two services, and «cuéntame qué tarea quieres automatizar» last. Nothing else changes on the page.
- **Copy.** «guía para automatizar los mensajes de WhatsApp», to `/blog/como-automatizar-mensajes-whatsapp/` (D10).
- **States.** Default, hover and focus are the existing ones. No "Nuevo" badge or icon. Assumption: the four links have the same weight.
- **Responsive.** The pills wrap to new lines. At 320 px with text at 200 % the long text breaks inside its pill, without being cut and without horizontal scroll.
- **Accessibility.** It stays in the existing `nav` "Contenido relacionado"; focus follows the visual order.
- **Loading, empty, error, GEO.** n/a.

### S3 Related links of the post and blog index (2.1)

- "Sigue leyendo" of the post: «automatizaciones para tu negocio», then «cuéntame qué mensajes repites cada día» (D10). Same component and behaviour as S2.
- `/blog/` adds its row by itself (date, title, description), first while it is the newest post. No change in `src/pages/blog/index.astro`.
