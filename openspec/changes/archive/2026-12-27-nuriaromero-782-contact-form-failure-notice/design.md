# Design

## Context

`src/scripts/contact-form.js` writes every error as text in `#form-error`, a `role="alert"` paragraph that the validation summary also uses. `clearFieldError()` empties that paragraph on any edit once no field is flagged, so a send error written there disappears at the first key press (against AC6). Text set with `textContent` cannot hold links. The site already has the parts needed: `whatsappUrl` and `SITE.email` in `src/data/site.ts`, `src/components/NewTabNotice.astro`, and the Chrome test helper `tests/helpers/chrome-page.mjs`.

## Goals / Non-Goals

**Goals:** one notice for both failures, built from site data, that survives edits and is announced each time.

**Non-Goals:** a time limit for a service that does not answer (NRD-785, which can reuse the notice); a change of the automatic second send; a message to WhatsApp or email pre-filled with what the visitor wrote.

## Decisions

### D1 The notice is markup of the component, in its own alert region

`ContactForm.astro` renders `<div id="form-failure" role="alert" aria-atomic="true">` with one child, `<p id="form-failure-notice" hidden>`, that holds the text and the two links. The script only toggles `hidden` on the child. The links come from site data at build time, so no fact is copied into the script and no HTML is built in the browser. `#form-error` stays for the validation summary, so edits that clear it do not touch the notice (AC6). The region itself is never hidden: screen readers watch it before the notice enters.

### D2 The region goes after the button, with no space at rest

It sits between the `flex-col-reverse` row and the review invite. Inside that row the DOM order is the reverse of the visual one, so links there would get focus before the button that is above them. The parent uses `space-y-3`, which would add a margin to the empty region: it takes `!mt-0`, so the form measures the same as today until a send fails. The WhatsApp link uses `target="_blank" rel="noopener noreferrer"` and ends with `<NewTabNotice />`; the email link is `mailto:` with no target, like the others on the site. Both use the link classes of the form.

### D3 Show after two frames, hide on every press of send

The submit handler hides the notice before it validates, so an invalid press shows only the validation summary. Both failure branches await `showFailureNotice()`, which waits two animation frames and then shows the notice. A failure with no connection can come back before the browser paints, and hiding and showing in the same frame is no change for a screen reader (AC4). Awaiting it before the button is enabled again means a late notice can never appear over a new send.

### D4 The answer of the service is not read

On an error status the script logs `[ContactForm] Envío fallido: estado <status>` and nothing else: the body can repeat what the person wrote. The network branch keeps its current `console.error` with the error object, which holds no form data. The code that parses the body is removed.

### D5 Format first, in its own commit

CI checks Prettier on every changed file, and `contact-form.js` and `ContactForm.astro` do not follow its style (seen by reading them; Prettier was not run for this design). Task 1.1 formats them alone, so task 1.2 shows only the real change. Three test files read this source with single quotes or a space after the tag name: their patterns accept both forms, and no assertion is removed.

### D6 Bring the notice into view

After showing the notice, `showFailureNotice()` calls `scrollIntoView({ block: "nearest", behavior: "instant" })` on it. On a phone the button can be at the bottom edge, so without this the notice would appear below the screen. `scroll-mb-24` (96 px) clears the floating WhatsApp button, which takes at most 76 px from the bottom, and `nearest` moves nothing when the notice already fits.

### D7 The focus of the button is left as it is

Disabling the button while sending drops its focus to `<body>`; this already happens on `develop`, also when the send succeeds. Measured in headless Chrome on a minimal page with the same sequence, with an immediate and an 800 ms answer: after the failure the next Tab goes to WhatsApp and the following one to the email link, because Chrome keeps the starting point. The way out works from the keyboard, so this story does not move focus. Keeping focus on the button during a send affects every state of the form and belongs in a separate story; Safari and Firefox were not measured.

## Files

All in layer `app`.

| File | Change | Task |
| --- | --- | --- |
| `src/scripts/contact-form.js`, `src/components/ContactForm.astro` | format only (D5) | 1.1 |
| `tests/contact-form-a11y.test.js`, `tests/contact-template.test.js`, `tests/google-review-link.test.js` | format; patterns accept both quote styles and line breaks | 1.1 |
| `tests/fixtures/contact-form.markup.txt` | regenerate: only quotes, semicolons and spaces differ | 1.1 |
| `tests/nrd-782-contact-form-failure.test.js` | create | 1.2 |
| `src/components/ContactForm.astro` | modify: import `SITE`, `whatsappUrl` and `NewTabNotice`; add the region (D1, D2) | 1.2 |
| `src/scripts/contact-form.js` | modify: `hideFailureNotice()`, `showFailureNotice()`, both failure branches, the guard of missing elements (D3, D4, D6) | 1.2 |
| `tests/contact-form-a11y.test.js` | modify: only the two tests that pin the old texts, «network and Formspree errors go to #form-error» and «error messages carry no emoji» | 1.2 |
| `tests/fixtures/contact-form.markup.txt` | modify: add the region and the imports | 1.2 |

## Interfaces

```js
// src/scripts/contact-form.js, inside initContactForm()
function hideFailureNotice() {} // notice.hidden = true
async function showFailureNotice() {} // waits two frames, notice.hidden = false, then scrollIntoView (D6)
```

```astro
<div id="form-failure" role="alert" aria-atomic="true" class="!mt-0">
  <p id="form-failure-notice" class="scroll-mb-24" hidden>
    Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp<NewTabNotice /></a> o por <a href={`mailto:${SITE.email}`}>correo</a>.
  </p>
</div>
```

The rest of the classes are in the UI spec.

## Data

None. No storage, schema or settings. The data sent and its destination do not change.

## Test plan (TDD order)

Items 1 to 8, 10 and 11 go in `tests/nrd-782-contact-form-failure.test.js`, on the built `/contacto/` with `withChromePage` and the skip rule of `tests/nrd-729-new-tab-links.test.js` (never skipped in CI). Each case replaces `window.fetch` in the page with a stub that records its calls, and blocks `*formspree.io*` with `Network.setBlockedURLs`, so no real message can leave. Test names carry the ids. Observe RED on 1 to 4, 6 to 8, 10 and 11 before touching `src/`.

1. AC1, AC2, SCcontact-page-3. The stub answers 500 with `{"errors":[{"message":"x-service-text"}]}`: the notice is visible with the exact text, the links equal `whatsappUrl` and `mailto:` plus `SITE.email`, and the text of the page contains neither `Error 500` nor `x-service-text`.
2. AC1, SCcontact-page-4. The stub always rejects: same notice, two calls recorded.
3. AC3, SCcontact-page-5. After a failure, name, email, phone, message and consent keep their values and the button is enabled with «Enviar mensaje»; a second press records a call with the same data.
4. AC4, SCcontact-page-6. The region exists with `role="alert"` and is not hidden before any send. Two failures in a row, with a stub that rejects at once: sampling `hidden` of the notice on every animation frame gives shown, hidden, shown. After each one, the alert node of the accessibility tree contains the notice.
5. AC5, SCcontact-page-7, SCcontact-page-2. A failure and then a 200: the notice is hidden, `#form-status` has the exact confirmation, the invite is visible and the fields are empty. Sending an empty form shows the four field errors and «Revisa los campos marcados.» with the notice hidden.
6. AC6, SCcontact-page-8. After a failure, an `input` event on each field leaves the notice and its links visible; the next press of send hides it while the stub is pending.
7. AC7, SCcontact-page-9. The WhatsApp link has `target="_blank"` and `rel="noopener noreferrer"`, and its accessible name is «WhatsApp (se abre en una pestaña nueva)».
8. AC2, SCcontact-page-10. With a 422 whose text repeats the email, the captured `console.error` calls contain `422` and not the email.
9. SCcontact-page-1. `tests/contact-template.test.js` compares the markup with the updated baseline.
10. AC1, SCcontact-page-3 (D6). At 375 x 667 px, with the consent notice rejected first, scroll until the bottom of the button is at the bottom edge of the window and make the send fail: the whole notice is inside the window and its bottom is above the top of `#whatsapp-floating-button`. With the notice already in view, a failure does not change `scrollY`.
11. AC1, AC3, SCcontact-page-5 (D7). Focus the button, press Enter with a CDP key event and let the send fail; without focusing anything again, Tab goes to the WhatsApp link and the next Tab to the email link.

Existing tests that must pass unedited: `tests/nrd-729-new-tab-links.test.js` (it also audits hidden links), `tests/trailing-slash-links.test.js`, `tests/analytics-consent.test.js`.

## Real-browser / e2e checks

Always with the send stubbed; never send a real message.

- Error status and no connection (offline mode) at 375 and 1280 px: the notice reads well, wraps without horizontal scroll and is not covered by the WhatsApp button; also at 320 px with text at 200 %.
- Before any send, the form has the same size as on `develop` at 375 and 1280 px.
- Keyboard: focus the button, send with Enter and, right after the failure and without focusing the button again, Tab goes to WhatsApp and then to the email link, both with a visible focus outline.
- At 375 px with the button at the bottom edge: after a failure the whole notice is visible above the floating WhatsApp button.
- Open the WhatsApp link: new tab, and the form keeps what was written. Editing a field keeps the notice; a new press of send hides it.
- Accessibility tree after one and two failures: the alert holds the notice.
- Success and validation look as on `develop`.

## ADRs relied on

- ADR 0003: site facts come from `src/data`.
- ADR 0006: node:test and TDD.
- ADR 0008: Spanish copy, English code.

No new ADR: the pattern belongs to one component.

## Risks / Trade-offs

- [The hidden text counts in the word budget of `/contacto/`] -> measured on a local build of 2026-12-22: 353 words, 369 with the notice, limit 450. `pnpm check:seo:dist` confirms it on the final build.
- [Formatting can change the spaces next to inline links] -> task 1.1 compares the rendered page before and after.
- [Analytics counts clicks on both links as it does for every WhatsApp and email link] -> only after consent and with no personal data; no change needed.
- [With a webmail set as mail app, the browser may open it in the same tab] -> same as the other email links of the site; the page also shows the address.
- [Focus falls to `<body>` while sending, as today] -> accepted here (D7); proposed to the PO as a separate story.

## UI spec

One surface changes: the contact form card on `/contacto/` (`src/components/ContactForm.astro`). No new component, token or colour.

### Failed-send notice

**Layout.** Visual order at the end of the form: consent, «Enviar mensaje», notice, end of the card. The notice sits 24 px below the button: that space already exists today (the two `gap-3` of the row around the empty `#form-error` and `#form-status`), so the notice adds no margin or padding of its own. It is plain text on `--card-surface`, with the full width of the form, left-aligned. No box, border, icon, emoji, close button or separate retry button.

**Hierarchy.** First, the message has not been sent. Then the way out: the button just above (retry), WhatsApp, email. The button keeps its look and its text «Enviar mensaje».

**Copy.** Exact, fixed by the spec delta: «Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.» Only «WhatsApp» and «correo» are links; the final full stop is outside the link. The same text serves both failures.

**Styles.** Reuse only:

| Element | Classes | Source |
| --- | --- | --- |
| `#form-failure` | `!mt-0` | D2 |
| `#form-failure-notice` | `text-sm font-medium leading-relaxed text-[var(--status-error)] scroll-mb-24` | `#form-error` in the same file; `--status-error` in `src/styles/template.css` |
| both links | `rounded-sm text-sky-300 underline decoration-sky-400/70 underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400` | privacy link in the same file |

- Assumption: `leading-relaxed`, which `#form-error` does not have, because this text wraps and holds links that need room between lines.
- Do not add a display utility (`block`, `flex`) to `#form-failure-notice`: it would override `hidden`.

**States.**

| State | Button | Notice | Other messages |
| --- | --- | --- | --- |
| At rest | «Enviar mensaje» | hidden, takes no space | none |
| Invalid press | «Enviar mensaje» | hidden | field errors and «Revisa los campos marcados.», as today |
| Sending | «Enviando…», disabled | hidden from the press on | none |
| Failed (error status or no connection) | «Enviar mensaje», enabled | visible | none; fields and consent keep their values |
| Editing after a failure | enabled | visible, unchanged | none |
| Failed again | as in Failed | goes away while sending, then returns | none |
| Sent | «Enviar mensaje» | hidden | confirmation and review invite, as today |

Empty and partial states: n/a.

**Interactions.**

- The notice appears and goes away with no transition (DESIGN.md, Motion).
- Assumption: right after showing the notice, `showFailureNotice()` calls `notice.scrollIntoView({ block: "nearest", behavior: "instant" })`. On a phone the button can be at the bottom edge of the screen, and the notice would appear out of view. `nearest` does not move the page when the notice already fits. `scroll-mb-24` keeps it above the floating WhatsApp button (`src/components/WhatsAppButton.astro`); the `scroll-padding-bottom` of `src/components/AnalyticsConsent.astro` already covers the consent banner. Same call as in `src/scripts/analytics-consent.js`.
- Assumption: the script does not move focus on failure. The alert already announces the notice, and a focus change could cut that announcement (AC4).
- Hover, focus and pressed states of the links are those of the privacy link.

**Responsive.** The same at every width from 320 px: the text wraps inside the card and the links wrap with it, with no `whitespace-nowrap` and no truncation. The card gets taller only while the notice is visible.

**Accessibility.** Tab order after the button: WhatsApp, then email. Accessible names: «WhatsApp (se abre en una pestaña nueva)» and «correo». The words carry the error, not only the colour, and the links are told apart from the text by the underline.

**GEO-ready content.** n/a: the notice is feedback, not page content.
