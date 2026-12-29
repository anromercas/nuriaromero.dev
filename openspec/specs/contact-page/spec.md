# contact-page Specification

## Purpose
Defines what the contact page `/contacto/` shows and guarantees: a direct answer on how and when to contact, the booking call as the main action with the form as the alternative, a short sourced FAQ that links to the owner pages and matches FAQPage, the NAP, and an unchanged contact form behaviour.

## Requirements

### Requirement: The page answers how and when to contact first

`/contacto/` SHALL open with a single H1 and, within its first two sentences, state how to get in touch (booking a call, or the form) and when to expect a reply, using only facts already published on the site.

#### Scenario: Direct answer in the hero

- **WHEN** the built page is read from the top of `<main>`
- **THEN** there is exactly one H1 and the first two sentences after it say how to contact and when the reply comes

### Requirement: Booking is the main action and the form the alternative

The hero SHALL present the booking button as the primary action and the existing contact form as the alternative in the same first screen on desktop.

#### Scenario: Hero actions

- **WHEN** the hero renders at 1280 px
- **THEN** the booking button is in the copy column and the contact form is in the visual column of the hero

### Requirement: The contact form behaviour does not change

The contact form SHALL keep its markup, fields, names, ids, required flags, consent text, privacy link, honeypot and Formspree submission; only its styling, the notice of a failed send and the notice of a send with no answer in time MAY change.

#### Scenario: Markup identical except classes

- **WHEN** the form component source is compared with its baseline ignoring class attributes
- **THEN** no difference is reported
- **AND** the baseline differs from the one before this change only in the text of the notice of a send with no answer in time

#### Scenario: Submission states still work

- **WHEN** a visitor submits the form with valid data and with invalid data
- **THEN** the success state (with the review invite) and the validation errors appear exactly as before

### Requirement: The FAQ is short, sourced and links to the owner pages

The page SHALL show 3 or 4 questions taken from the cross-SERP research in NRD-171 (price of SEO, price of a website, lead time, freelance or agency), answered with the direct answer in the first two sentences, using only prices and lead times already published in site data, each answer linking to the page that owns the topic.

#### Scenario: SEO price answer

- **WHEN** the question about what SEO costs per month is shown
- **THEN** the answer states the published Plan Local and Local Pro prices with VAT not included and links to `/seo-local-sevilla/`

#### Scenario: Website price answer

- **WHEN** the question about what a website costs is shown
- **THEN** the answer states the published "desde 149 €" and "desde 399 €" prices and links to `/diseno-web-sevilla/` and `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`

#### Scenario: No new or competitor figures

- **WHEN** the visible text is checked
- **THEN** it contains no price, range or lead time that is not already published in site data and no competitor figure

### Requirement: Structured data matches the visible page

The page SHALL emit a BreadcrumbList for Inicio and Contacto and a FAQPage listing exactly the visible questions in order, and MUST NOT emit a Service entity.

#### Scenario: FAQ equals FAQPage and no Service

- **WHEN** the template page check runs on the built page
- **THEN** the visible questions equal the FAQPage questions and no Service entity is present

### Requirement: The page shows the NAP and stays short

The page SHALL show the published business name, address, phone and a Google Maps link, keep the email and LinkedIn contact routes, use no term owned by another page in its title, H1 or H2, and keep at most 450 visible words in `<main>`.

#### Scenario: Word budget

- **WHEN** the template page check measures the built page
- **THEN** the visible word count of `<main>` is at most 450

#### Scenario: NAP present

- **WHEN** the NAP block renders
- **THEN** it shows the name, address and phone from site data and a link to Google Maps that opens in a new tab

### Requirement: The contact email wraps inside the viewport

The contact email link of `/contacto/` SHALL be able to break inside the address when it does not fit its line, so that at 320 and 375 px with text at 200 % it is no wider than the viewport. The LinkedIn link of the same sentence SHALL keep its current classes, and at 100 % text the layout SHALL NOT change.

#### Scenario: Email at 320 and 375 px with text at 200 %

- **WHEN** QA opens `/contacto/` at 320 or 375 px with text at 200 % and looks at the contact email
- **THEN** the email is no wider than the viewport and reads in full

#### Scenario: Only the email link gets the break rule

- **WHEN** the long-text reflow test reads `src/pages/contacto.astro`
- **THEN** the `mailto:` link class list contains `[overflow-wrap:anywhere]` and the `textLink` classes, and the LinkedIn link class is `textLink` without `[overflow-wrap:anywhere]`
- **AND** the test fails on the page before this change

#### Scenario: Contact page at 100 % unchanged

- **WHEN** QA compares `/contacto/` before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

### Requirement: A failed send says so and offers another way to write

When a send fails, the form SHALL show «Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.», linking WhatsApp and the email address from site data, until the visitor presses send again. It SHALL announce the notice to screen readers on every failure and keep what the visitor wrote. The notice MUST NOT show codes or texts of the service, and the console MUST NOT receive personal data.

#### Scenario: The service answers with an error

- **WHEN** a visitor sends valid data and the service answers with an error status and an error text
- **THEN** the notice is visible with a WhatsApp link and an email link that match the site data
- **AND** neither the status code nor the text of the service is visible on the page

#### Scenario: There is no connection

- **WHEN** a visitor sends valid data and both the first and the automatic second request fail to connect
- **THEN** the same notice with the same two links is visible

#### Scenario: What was written stays and can be sent again

- **WHEN** a send has failed
- **THEN** every field and the consent box keep their values and the send button is enabled with its usual text
- **AND** pressing it again sends the same data

#### Scenario: Repeated failures are announced each time

- **WHEN** a send fails twice in a row
- **THEN** each time the notice enters, as new content, an alert region that was already on the page
- **AND** the notice is out of that region for at least one painted frame between the two failures

#### Scenario: A send after a failure succeeds

- **WHEN** a send fails and the next one succeeds
- **THEN** the notice is gone and the confirmation «✅ ¡Mensaje enviado correctamente! Te responderé en breve.» and the review invite appear, with the form emptied

#### Scenario: The notice stays while the visitor edits

- **WHEN** a send has failed and the visitor changes any field
- **THEN** the notice and its two links stay visible
- **AND** they go away when the visitor presses send again

#### Scenario: The WhatsApp link keeps the form

- **WHEN** a send has failed and the visitor opens the WhatsApp link of the notice
- **THEN** it opens in a new tab, its accessible name ends with «(se abre en una pestaña nueva)» and the form keeps what was written

#### Scenario: The console holds no personal data

- **WHEN** the service answers with an error whose text repeats the email of the visitor
- **THEN** the console shows the status code and not that text

### Requirement: A send with no answer in 20 seconds says so

When 20 seconds pass from the press of send with no answer, counting the automatic second request, the form SHALL stop showing «Enviando…» and show «No he podido confirmar que tu mensaje haya llegado. Puedes enviarlo otra vez o escribirme por WhatsApp o por correo.», linking WhatsApp and the email address from site data, until the visitor presses send again. It SHALL announce it to screen readers every time and keep what the visitor wrote.

#### Scenario: The service does not answer

- **WHEN** a visitor sends valid data and 20 seconds pass with no answer
- **THEN** the button shows its usual text and the notice is visible with a WhatsApp link and an email link that match the site data
- **AND** the text of the failed-send notice is not visible

#### Scenario: One deadline for both requests

- **WHEN** the first request fails to connect after 12 seconds and the automatic second request gets no answer
- **THEN** the notice appears 20 seconds after the press, not 20 seconds after the second request

#### Scenario: What was written stays after the deadline

- **WHEN** the deadline has passed
- **THEN** every field and the consent box keep their values and the send button is enabled
- **AND** pressing it again sends the same data, with a new deadline of 20 seconds

#### Scenario: Repeated deadlines are announced each time

- **WHEN** the deadline passes in two sends in a row
- **THEN** each time the notice enters, as new content, an alert region that was already on the page, with this text and not the one of a failed send
- **AND** the notice is out of that region for at least one painted frame between the two

#### Scenario: An answer in time shows the usual result

- **WHEN** the service answers just before 20 seconds, with a success or with an error status
- **THEN** the usual confirmation or the failed-send notice appears
- **AND** the text of this notice is not visible then nor after the 20 seconds pass

#### Scenario: The notice stays while the visitor edits or opens WhatsApp

- **WHEN** the deadline has passed and the visitor changes any field or opens the WhatsApp link
- **THEN** the notice and its two links stay visible, WhatsApp opens in a new tab and the form keeps what was written
- **AND** the notice goes away when the visitor presses send again

### Requirement: An answer after the deadline changes nothing

Once the notice of a send with no answer in time is due, any later result of that send SHALL be ignored: it MUST NOT change the notice, the form or a newer send, MUST NOT start another request and MUST NOT count as a correct send in analytics.

#### Scenario: A late success

- **WHEN** the deadline has passed and the service then answers with a success
- **THEN** the notice stays, the form keeps what was written, no confirmation or review invite appears and no correct send is reported to analytics

#### Scenario: A late connection failure

- **WHEN** the deadline has passed while the first request was pending and that request then fails to connect
- **THEN** no automatic second request is made and the notice stays

#### Scenario: A late answer during a new send

- **WHEN** the visitor has sent again after the notice and the answer of the earlier send arrives while the new one is pending
- **THEN** the form keeps showing «Enviando…» and only the result of the new send is shown and counted
