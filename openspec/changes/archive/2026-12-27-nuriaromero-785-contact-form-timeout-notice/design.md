# Design

## Context

In `src/scripts/contact-form.js` the submit handler awaits `postFormData()` and, if it rejects, `postJSON()`; neither has a time limit (lines 178-184). NRD-782 left `showFailureNotice()` and `hideFailureNotice()` (lines 107-120), which toggle `#form-failure-notice` inside the alert region `#form-failure` of `src/components/ContactForm.astro`. The catch that starts the second request does not know why the first one ended, so a limit added without care would send the message again after the notice.

## Goals / Non-Goals

**Goals:** one deadline for the whole send, one notice area with two texts, and a late answer that cannot act.

**Non-Goals:** cancelling the request, detecting duplicates, a progress indicator, or a different limit for slow connections.

## Decisions

### D1 One notice, two texts, one pair of links

The start of the notice moves to `<span id="form-failed-lead">`, and `<span id="form-timeout-lead" hidden>` with the new text goes next to it. Both sentences end the same way («por WhatsApp o por correo.»), so the links stay once in the markup and still come from `src/data/site.ts`. A second paragraph would duplicate both links. Each span includes its final «por», because `tests/contact-form-a11y.test.js` reads that sentence as one piece.

### D2 The text is chosen while the notice is hidden

`showFailureNotice(reason)` sets `hidden` on the two spans first, then does what it does today: waits two frames, shows the notice and brings it into view. `hidden` keeps the other text out of the accessibility tree, so the alert announces only the right one (AC3). The two current calls pass `"failed"`.

### D3 One timer raced against the whole send

`sendWithDeadline()` starts one timer of `SEND_DEADLINE_MS` (20 000) and races it against the first request plus its automatic second one. It resolves with the answer, or with `null` when the time runs out, and always clears the timer. The handler treats `null` as a third result before `res.ok`, so the confirmation, `form.reset()` and the `site:analytics` event stay reachable only from an answer in time (AC4, AC7).

### D4 The request is not cancelled; its result is ignored

`AbortController` is not used: cancelling could stop a message that is still on its way over a slow connection, and the story prefers a duplicate to a lost contact. After the race is settled nobody reads the late result, and the rejection is already handled by the race. A flag local to each send, set by the timer, stops the first request from starting the second one when it fails late (AC5). As the state is local, an old answer cannot touch a newer send.

### D5 The console says only that time ran out

The new branch logs `[ContactForm] Sin respuesta en 20 s` with `console.error` and nothing else. Late results are not logged.

## Files

All in layer `app`, task 1.1.

| File | Change |
| --- | --- |
| `tests/nrd-785-contact-form-timeout.test.js` | create |
| `src/scripts/contact-form.js` | modify: `SEND_DEADLINE_MS`, `sendWithDeadline()`, `showFailureNotice(reason)`, the submit handler, the guard of missing elements (add both spans) |
| `src/components/ContactForm.astro` | modify: the two spans inside `#form-failure-notice` (D1) and `scroll-mt-16` on it |
| `tests/fixtures/contact-form.markup.txt` | modify: only the two spans |

`tests/nrd-782-contact-form-failure.test.js`, `tests/contact-form-a11y.test.js`, `tests/google-review-link.test.js` and `tests/analytics-consent.test.js` must pass unedited.

## Interfaces

```js
// src/scripts/contact-form.js
const SEND_DEADLINE_MS = 20_000;

// inside initContactForm()
async function showFailureNotice(reason) {} // reason: "failed" | "timeout"

// The answer, or null when the deadline passes first. Rejects if both requests fail in time.
function sendWithDeadline() {
  let expired = false;
  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => {
      expired = true;
      resolve(null);
    }, SEND_DEADLINE_MS);
  });
  const answer = postFormData().catch((err) => {
    if (expired) throw err;
    return postJSON();
  });
  return Promise.race([answer, deadline]).finally(() => clearTimeout(timer));
}
```

The handler keeps its `try`/`catch`/`finally` and its order: `if (!res)` shows the notice with `"timeout"`, `else if (res.ok)` and `else` stay as they are. `tests/google-review-link.test.js` reads that order in the source.

```astro
<p id="form-failure-notice" hidden>
  <span id="form-failed-lead">Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por</span><span id="form-timeout-lead" hidden>No he podido confirmar que tu mensaje haya llegado. Puedes enviarlo otra vez o escribirme por</span> <a>WhatsApp</a> o por <a>correo</a>.
</p>
```

The links do not change. The paragraph gains one class, `scroll-mt-16`, and keeps the rest: when the notice is taller than the screen, `scrollIntoView` puts its start at the top edge, under the fixed header (`src/components/Header.astro`). The class leaves 4rem free there, in rem like the header, so it grows with the text size. The markup baseline ignores classes. Do not give the spans a display utility: it would override `hidden`.

## Data

None. No storage, schema or settings. The data sent and its destination do not change.

## Test plan (TDD order)

Items 1 to 9 go in `tests/nrd-785-contact-form-timeout.test.js`, on the built `/contacto/` with `withChromePage` and the skip rule of `tests/nrd-782-contact-form-failure.test.js` (never skipped in CI). `*formspree.io*` is blocked with `Network.setBlockedURLs`. After the page loads, the test replaces in the page:

- `window.fetch`: records each call and returns a promise the test settles by index (answer 200, answer 500, reject).
- `window.setTimeout` and `window.clearTimeout`: delays of 1 000 ms or more go to a fake clock moved with `advance(ms)`; shorter ones use the real timer, which the test helpers need.

It also counts the `site:analytics` events with name `form_submit`. No test waits 20 real seconds. Observe RED on 1 to 4 and 6 to 9 before touching `src/`; 5 protects what works today, so it may already pass.

1. AC1, SCcontact-page-3. No answer: at 19 999 ms the button says «Enviando…» and the notice is hidden; 1 ms later the button says «Enviar mensaje» and the visible text of the notice is exactly the new one, with links equal to `whatsappUrl` and `mailto:` plus `SITE.email`.
2. AC1, SCcontact-page-4. The first request rejects at 12 000 ms and the second stays pending: two calls, no notice at 19 999 ms, notice at 20 000 ms.
3. AC2, SCcontact-page-5. After the notice, the four fields and the consent keep their values and the button is enabled; a second press records a call with the same data, and its own notice needs another 20 000 ms.
4. AC3, SCcontact-page-6. Two deadlines in a row: sampling `hidden` of the notice on every animation frame gives hidden, shown, hidden, shown. After each one, the alert node of the accessibility tree contains the new text and not «Tu mensaje no se ha enviado». A failed send after them shows the failed-send text and not the new one.
5. AC4, SCcontact-page-7. At 19 999 ms, a 200 shows the confirmation with the form emptied and one `form_submit`; in another send, a 500 shows the failed-send text. In both, moving the clock past 20 000 ms changes nothing.
6. AC6, SCcontact-page-8. After the notice, an `input` event on each field leaves the notice and its two links visible; the WhatsApp link has `target="_blank"`; a new press hides the notice while the request is pending.
7. AC5, AC7, SCcontact-page-9. After the notice, the pending request answers 200: the notice stays, the fields keep their values, `#form-status` is empty, the review invite is hidden and `form_submit` was reported zero times.
8. AC5, SCcontact-page-10. After the notice, the first request rejects: still one call recorded, and the notice stays.
9. AC5, AC7, SCcontact-page-11. After the notice, press send again and answer 200 to the first request: the button still says «Enviando…», with no confirmation. Answer 200 to the second one: confirmation and exactly one `form_submit`.
10. SCcontact-page-1. `tests/contact-template.test.js` compares the markup with the updated baseline.
11. SCcontact-page-2. Covered by item 5 and by the validation case of `tests/nrd-782-contact-form-failure.test.js`, unedited. Name the id in item 5.

After settling a late request, wait two animation frames before asserting that nothing changed.

## Real-browser / e2e checks

Always with the send stubbed; never send a real message.

- With a service that does not answer, at 375 and 1280 px: «Enviando…» for 20 real seconds, then the notice, above the floating WhatsApp button and with no horizontal scroll.
- The same at 320 px with text at 200 % and the floating WhatsApp button visible: the notice can be read in full and both links can be pressed. Right after the notice appears, before scrolling, its first line is below the fixed header.
- Accessibility tree after one and two deadlines: the alert holds only the new text.
- Keyboard: after the notice, Tab goes to WhatsApp and then to the email link, with a visible focus outline.
- Open the WhatsApp link: new tab, and the form keeps what was written.
- With analytics accepted, a send with no answer and a late success produce no `form_submit` request.
- Success, failed send and validation look as on `develop`.

## ADRs relied on

- ADR 0003: site facts come from `src/data`.
- ADR 0006: node:test and TDD.
- ADR 0008: Spanish copy, English code.

No new ADR: the pattern belongs to one component.

## Risks / Trade-offs

- [A slow send that takes more than 20 seconds shows the notice although it arrives] -> the text says «no he podido confirmar», not «no se ha enviado»; the story accepts a duplicate.
- [Browsers slow down timers and pause frames in a background tab or a sleeping computer] -> the notice can appear when the visitor comes back; the story accepts it. If the answer arrives before the delayed timer runs, the visitor sees the real result.
- [The hidden text counts in the word budget of `/contacto/`] -> the NRD-782 design measured 369 words with its notice; this adds about 16, limit 450. `pnpm check:seo:dist` confirms it.
- [Prettier could move the spaces around the spans] -> the paragraph already has `prettier-ignore`; keep it.

## UI spec

One surface changes: the contact form card on `/contacto/` (`src/components/ContactForm.astro`). The notice of NRD-782 gets a second text; its place, look and links stay. No new component, token or colour.

### Notice of a send with no answer in time

**Layout.** As in NRD-782: under «Enviar mensaje», full width of the form, left-aligned, plain text on `--card-surface` (`src/styles/template.css`). No box, icon, close button or separate retry button. Only one of the two texts is ever visible.

**Hierarchy.** First, that the arrival is not confirmed. Then the ways out: the button just above (send again), WhatsApp, email.

**Copy.** Exact, fixed by the spec delta. Only «WhatsApp» and «correo» are links; the final full stop is outside the link.

| Case | Text |
| --- | --- |
| No answer in 20 s | «No he podido confirmar que tu mensaje haya llegado. Puedes enviarlo otra vez o escribirme por WhatsApp o por correo.» |
| Failed send (unchanged) | «Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.» |

The button keeps «Enviar mensaje» and «Enviando…». Do not add a countdown, a «tarda más de lo normal» message or a warning about duplicates.

**Styles.** The two spans take no classes: they inherit those of `#form-failure-notice`, which gains `scroll-mt-16` so that its start stays below the fixed header when it is brought into view. It keeps `scroll-mb-24`.

- Assumption: the new text uses `--status-error`, like the failed send. It also asks the visitor to act, and DESIGN.md has no warning colour; the words carry the difference.

**States.**

| State | Button | Notice | Rest of the form |
| --- | --- | --- | --- |
| At rest | «Enviar mensaje» | hidden, takes no space | as today |
| Sending, up to 20 s | «Enviando…», disabled | hidden from the press on | as today |
| No answer in 20 s | «Enviar mensaje», enabled | visible, new text | keeps every value and the consent; no confirmation or review invite |
| Late answer, success or failure | no change | no change | no change |
| Editing, or back from WhatsApp | enabled | visible, no change | keeps what was written |
| Sent again | «Enviando…», disabled | goes away, then shows the text of the new result | keeps every value while sending |
| Invalid press after the notice | «Enviar mensaje» | hidden | field errors, as today |
| Success or failed send in time | as today | hidden, or the failed-send text | as today |

Empty and partial states: n/a.

**Interactions.**

- The notice appears and goes away with no transition and is brought into view as in NRD-782. The text never changes while it is visible.
- Assumption: the script does not move focus when time runs out, as in a failed send. The alert already announces the notice, and the visitor may be somewhere else on the page after 20 seconds.
- The links keep their hover, focus and pressed states.

**Responsive.** The text wraps inside the card at every width from 320 px, with no `whitespace-nowrap`, truncation, inner scroll or horizontal scroll. Measured in headless Chrome by placing the new text in an earlier build of the page:

- 375 x 667 and 1280 x 800 px, text at 100 %: 3 lines, 72 px high, whole and above the floating WhatsApp button (`src/components/WhatsAppButton.astro`).
- 320 px, text at 200 %: about 726 px high, taller than a phone screen, so it is read by scrolling. The floating button covers part of the text at any one moment. Accepted when every line and both links can be scrolled clear of the floating button and of the fixed header (`src/components/Header.astro`), and pressed there. Do not shrink the text or hide the floating button.

**Accessibility.** Tab order after the button: WhatsApp, then email. Accessible names: «WhatsApp (se abre en una pestaña nueva)» and «correo». The alert reads one whole sentence, with only the visible text.

**GEO-ready content.** n/a: the notice is feedback, not page content.
