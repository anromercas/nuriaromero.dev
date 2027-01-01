# page-template Specification

## Purpose
Defines the reusable section system that every public page of the site is composed from, modelled on `/seo-local-sevilla/`: content-by-props sections, one shared set of ink tokens, swappable illustrations, optional sections, and a build-time contract per template page.

## Requirements

### Requirement: Section content comes from the page

Each template section (hero, proof strip, bento, process, real proof, comparison, plans, FAQ, related links, closing, NAP) SHALL render only the content the page passes to it: headings with their accent phrase, texts, tiles, steps, plans, questions, links and CTA labels. A section MUST NOT read the data of a specific page; site-wide facts (business name, address, phone, booking URL) remain allowed.

#### Scenario: A second page renders a section with its own content

- **WHEN** a page other than `/seo-local-sevilla/` renders the FAQ section with its own keyword heading, title, accent phrase and questions
- **THEN** the built page shows exactly those headings and questions and none of the `/seo-local-sevilla/` copy

#### Scenario: No section imports page data

- **WHEN** the section component sources are inspected
- **THEN** none of them imports `seoLocal` or any other page data object

### Requirement: Every section heading has one keyword heading and one accent phrase

A section SHALL open with a sentence-case keyword heading (the real `h2`, or the `h1` in the hero) followed by a display title paragraph in which at most one phrase, given by the page, is set as the serif accent. A page whose copy gives one heading per section MAY pass only the title: the title is then the real `h2` or `h1`, set in the display style with the same accent rule, and no second paragraph repeats it.

#### Scenario: Accent phrase present in the title

- **WHEN** a page passes a title and an accent phrase contained in it
- **THEN** the display title renders the accent phrase once inside an `em` and the rest as plain text

#### Scenario: Accent phrase absent from the title

- **WHEN** the accent phrase is not part of the title or no accent is given
- **THEN** the display title renders the whole title as plain text with no `em`

#### Scenario: Title without a keyword heading

- **WHEN** a page passes a title and no keyword heading
- **THEN** the section renders one heading element with the title in the display style and its accent, and no separate display paragraph

### Requirement: Ink tokens live in one place

The ink grounds, card surfaces, hairlines, sky signal and accent, recommend yellow, the band, the keyword heading, the display title and the serif accent style SHALL be defined once, with their values recorded in `DESIGN.md`, and every template section SHALL use those definitions instead of its own copy. The `DESIGN.md` font stacks SHALL be the published stacks verbatim, fallback faces included, and `DESIGN.md` SHALL explain the fallback faces.

#### Scenario: Token values match the design system

- **WHEN** the shared token definitions are compared with the `DESIGN.md` colour and typography tokens
- **THEN** every shared token carries the `DESIGN.md` value

#### Scenario: Sections stop copying token values

- **WHEN** the section component styles are inspected
- **THEN** none redefines the band, the display title or the serif accent style

#### Scenario: Font tokens carry the published stacks

- **WHEN** the `typography.*.fontFamily` tokens of `DESIGN.md` are compared with the `html` font-family in `src/layouts/Layout.astro` and the `.tpl-accent` font-family in `src/styles/template.css`
- **THEN** the display, headline, title, stat, body and label tokens equal `"Onest Variable", "Onest Fallback", system-ui, sans-serif` and the accent token equals `"Instrument Serif", "Instrument Serif Fallback", Georgia, serif`, both identical to the CSS

#### Scenario: Typography lines show the published stacks

- **WHEN** a reader opens the "Typography" section of `DESIGN.md`
- **THEN** the "Display / Body Font" line shows the Onest stack and the "Accent Font" line shows the Instrument Serif stack, each with its fallback face

#### Scenario: The fallback faces are explained

- **WHEN** a reader looks for why the fallback faces are in the stacks
- **THEN** one sentence in the "Typography" section says they avoid layout shift (CLS) on the web-font swap (NRD-310), are defined in `src/styles/fonts.css`, and are not removed when the font is used on another page

#### Scenario: Documentation-only change

- **WHEN** the story's diff is listed
- **THEN** no file under `src/` changes and the built HTML is unchanged

### Requirement: Illustrations are supplied by the page

The hero visual, each bento tile illustration and the closing visual SHALL be provided by the page, so each page draws its own single-stroke illustration, and the bento SHALL keep one "Ejemplo ilustrativo" caption under the whole grid.

#### Scenario: Page draws its own bento tile

- **WHEN** a page renders a bento tile with its own SVG, title and sentence
- **THEN** the tile shows that SVG styled with the shared signal and soft strokes, then the title and the sentence

#### Scenario: Page draws its own hero visual

- **WHEN** a page passes its own drawing as the hero visual
- **THEN** the hero renders that drawing in the visual column with the sky halo behind it

### Requirement: Sections are optional

A page SHALL be able to omit any section (for example plans or NAP) without breaking the band rhythm or the separators, and a template page MUST NOT render legacy fallback blocks for sections it omits.

#### Scenario: Page without plans

- **WHEN** a template page omits the plans section
- **THEN** no plans band, no legacy pricing card and no empty band is rendered, and the remaining sections keep their spacing

### Requirement: FAQ answers can link to the owner page

A FAQ item SHALL accept optional links (label and path each) rendered after its answer, while the FAQPage structured data keeps the answer text only.

#### Scenario: FAQ item with a link

- **WHEN** a page passes a question whose item has links to `/diseno-web-sevilla/` and to a guide
- **THEN** the visible answer ends with both links and the FAQPage answer text is the answer without the link labels

### Requirement: The reference page renders unchanged

`/seo-local-sevilla/` SHALL keep its visible text, heading outline, `<main>` markup except `class` and `data-astro-cid-*` attributes, and JSON-LD (Service with one offer per plan, FAQPage, BreadcrumbList) after the sections become reusable. A story that changes the reference page on purpose SHALL regenerate the baseline in the same commit.

#### Scenario: JSON-LD and headings match the committed baseline

- **WHEN** the site is built and the reference page check runs
- **THEN** the JSON-LD, without the build-derived `WebPage` freshness node, and the h1-h3 outline of `/seo-local-sevilla/` equal the committed baseline

#### Scenario: Main markup comparison

- **WHEN** the `<main>` of the page built before the change is compared with the one built after it, ignoring `class` and `data-astro-cid-*` attributes and the visible update label
- **THEN** no difference is reported

#### Scenario: Screenshots

- **WHEN** QA captures `/seo-local-sevilla/` before and after at 375, 768 and 1280 px
- **THEN** the captures are identical except for justified antialiasing differences and the update label

### Requirement: The reference page comparison ignores build-derived freshness data

The reference page comparison SHALL exclude build-derived freshness data (the `WebPage` node with `dateModified` and the visible update label), because its presence and value depend on the build's version history.

#### Scenario: Freshness node present or absent

- **WHEN** the reference page is built once with full history (freshness node present) and once in a shallow clone (node absent)
- **THEN** the reference page check passes in both builds with the same baseline

### Requirement: Template pages meet their contract at build time

Every page registered as a template page SHALL pass a build-time check of its contract: visible word count in `<main>` inside its declared range when one is declared, visible FAQ questions equal to the FAQPage questions in the same order, and a Service entity present or absent as declared.

#### Scenario: FAQ and structured data diverge

- **WHEN** a registered page shows a question that the FAQPage does not list, or the reverse
- **THEN** the template page check fails naming the page and the question

#### Scenario: Word count over the target

- **WHEN** a registered page has more visible words in `<main>` than its declared maximum
- **THEN** the template page check fails with the measured count and the range

#### Scenario: Unexpected Service entity

- **WHEN** a page declared without Service emits a Service entity
- **THEN** the template page check fails

### Requirement: Word budget excludes live third-party content

The template page word count in `<main>` MUST NOT include the text inside any element marked with the attribute `data-word-budget="exclude"`, so a page measures the same with and without that live third-party content. The live Google review quote of the real proof section SHALL carry that marker on its whole block.

#### Scenario: Same count with and without the review quote

- **WHEN** the word count of a page `<main>` that holds the marked review quote is compared with the count of the same `<main>` without the quote
- **THEN** both counts are identical

#### Scenario: Text outside the marker is counted

- **WHEN** a page `<main>` holds text before and after a marked element
- **THEN** every word outside the marked element is counted and none inside it

#### Scenario: Review quote carries the marker

- **WHEN** the real proof section renders a live Google review
- **THEN** the review quote block, including its text, stars, author, relative date and link to Google, carries the `data-word-budget="exclude"` marker

#### Scenario: Delivered pages keep their ranges

- **WHEN** the site is built without Google Places variables and the template page check runs
- **THEN** every registered page passes with its range and copy unchanged and the reference page renders unchanged

### Requirement: Project cards can render in the ink world

The real proof section SHALL accept an opt-in ink variant for its project cards that shows the same published projects (title, description, technologies, real screenshot and link) in the ink world: screenshots with 0.9rem corners, no shadows, hairline borders and an asymmetric layout. Without the option, the project cards SHALL keep the legacy look: screenshots with shadow and hover motion, tags with their icon, and links drawn as buttons with an icon.

#### Scenario: Ink cards on request

- **WHEN** a page renders the real proof section with the ink variant
- **THEN** the project cards use the ink surfaces and hairlines, the screenshots have 0.9rem corners and no shadow, and the cards do not form a grid of identical tiles

#### Scenario: Default unchanged

- **WHEN** a page renders the real proof section without the option
- **THEN** its project cards keep the shadowed screenshot, the tags with icon and the links drawn as buttons with an icon, and use none of the ink surfaces

#### Scenario: Same content in both variants

- **WHEN** the same projects render in both variants
- **THEN** both show the same project titles as h3, descriptions, screenshot alternative texts and links

### Requirement: Breadcrumbs render in the ink world with a visible focus

The shared breadcrumbs SHALL style every element only with the shared ink tokens, MUST NOT use gray or blue Tailwind palette classes, SHALL give every link a `:focus-visible` indicator of at least 3:1 contrast and keep link and current-item text at AA contrast (4.5:1) against the ink grounds and the purple radial backdrop, and SHALL keep their accessible name "Miga de pan", the `aria-current="page"` current item, trailing-slash URLs and BreadcrumbList JSON-LD unchanged.

#### Scenario: No legacy palette

- **WHEN** the breadcrumbs component source is inspected
- **THEN** it contains no `gray-` or `blue-` class and imports the shared ink tokens

#### Scenario: Visible focus on the ink ground

- **WHEN** a keyboard user tabs onto a breadcrumb link on `/blog/` or a post
- **THEN** the link shows a sky outline whose colour has at least 3:1 contrast against the ink ground and the site ground

#### Scenario: AA text contrast

- **WHEN** the token values used for link, current item and separator text are compared with the ink ground and the site ground
- **THEN** each pair reaches at least 4.5:1

#### Scenario: AA text contrast on the purple radial

- **WHEN** the muted, secondary and link text tokens are compared with the lightest colour of the purple radial backdrop of `Layout.astro`, composited over the site ground
- **THEN** each pair reaches at least 4.5:1 and the sky focus colour reaches at least 3:1

#### Scenario: Semantics and structured data unchanged

- **WHEN** a built page with breadcrumbs is read
- **THEN** the trail is a `nav` named "Miga de pan" whose last item carries `aria-current="page"`, every link ends in a trailing slash and the BreadcrumbList entity is identical to before

#### Scenario: Usable at 320 px

- **WHEN** a post with a long title is viewed at 320 px
- **THEN** the breadcrumbs wrap and the page has no horizontal overflow

### Requirement: Breadcrumbs keep the current item inert and wrapped rows clear of the focus ring

The shared breadcrumbs SHALL show the default cursor on the `aria-current="page"` item and SHALL keep the vertical gap between wrapped rows at least the focus ring extent (outline width plus outline offset), without changing the spacing of a trail that fits on one line.

#### Scenario: Current item does not look clickable

- **WHEN** the pointer hovers the item with `aria-current="page"`
- **THEN** the cursor is the default arrow, not a text or pointer cursor

#### Scenario: Focus ring clears the other row at 375 px

- **WHEN** the trail wraps onto two rows at 375 px and a keyboard user focuses a link
- **THEN** the row gap is at least the outline width plus the outline offset, so the ring does not overlap the text of the other row

#### Scenario: Single-line trail unchanged

- **WHEN** a trail fits on one line
- **THEN** its spacing and look are the same as before

### Requirement: Sections can open with a direct answer

A template section SHALL accept an optional direct answer supplied by the page. When supplied, it SHALL render as the first paragraph after the section's keyword heading and display title, before any list, card, plan, step or FAQ item of that section, marked as the section's direct answer. A section without an answer SHALL render as before.

#### Scenario: Section with an answer

- **WHEN** a page passes a direct answer to its process section
- **THEN** the built section shows, in order, the keyword heading, the display title, the answer paragraph and then the steps

#### Scenario: Section without an answer

- **WHEN** a page passes no direct answer to a section
- **THEN** the section renders no empty answer paragraph and its markup is otherwise unchanged

#### Scenario: FAQ section answer replaces the lede

- **WHEN** a page passes a direct answer and no lede to the FAQ section
- **THEN** the FAQ intro shows the answer paragraph and the booking button, with no empty lede

### Requirement: Key sections open with a self-contained direct answer

Each template page SHALL register its key sections (what it is, who it is for or which option, price if any, how I work, FAQ). Each SHALL open with a self-contained answer of one or two sentences and 15 to 45 words, in Spanish with `tú`, with no promises, no invented figures and prices read from the site data. Word ranges SHALL still hold, shortening other text rather than the answer.

#### Scenario: Registered key section without an answer

- **WHEN** a page registers `proceso-title` as a key section and that section has no direct answer first
- **THEN** the template contract check fails naming the page and the section

#### Scenario: Answer too short or too long

- **WHEN** a registered key section's answer has fewer than 15 or more than 45 words, or more than two sentences
- **THEN** the template contract check fails naming the page, the section and the measured length

#### Scenario: Answer preceded by a list

- **WHEN** a list, card or FAQ item appears in a registered key section before its answer paragraph
- **THEN** the template contract check fails naming the page and the section

#### Scenario: Price answer reads the site data

- **WHEN** a price section's answer cites a price
- **THEN** the figure comes from the same `src/data` value the plans render, and the page source holds no price literal in the answer

#### Scenario: Pages covered

- **WHEN** the site is built
- **THEN** `/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/automatizaciones/`, `/desarrollo-software-medida/`, `/inteligencia-artificial/` and `/seo-para-ia/` each register their key sections and pass the check

#### Scenario: Word range kept

- **WHEN** answers are added to a page with a word range
- **THEN** the page's visible owner text still falls inside its registered range

### Requirement: Template hero, closing and display text stay inside the viewport with text at 200 %

Below 768 px the template hero and closing SHALL use one explicit `minmax(0, 1fr)` column, and `.tpl-kw`, `.tpl-display` and `.tpl-answer` SHALL break a word that does not fit its line, so that at 320 and 375 px with text at 200 % neither block is wider than the viewport and its text reads in full. At 100 % text the layout SHALL NOT change.

#### Scenario: Hero at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page with the template hero at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** the hero, its keyword heading, its display title and its actions are no wider than the viewport, and every word of the title is visible, on several lines if needed

#### Scenario: Closing at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page with the template closing at 320 or 375 px with text at 200 %
- **THEN** the closing, its display title and its booking button are no wider than the viewport and their text reads in full

#### Scenario: Source rules pin the reflow

- **WHEN** the template reflow test reads `SeoLocalHero.astro`, `SeoLocalClosing.astro` and `src/styles/template.css`
- **THEN** the base `.hero` and `.closing-inner` rules (outside any media query) set `grid-template-columns: minmax(0, 1fr)`, the 768 px rules keep their two-column tracks, and one `template.css` rule covering `.tpl-kw`, `.tpl-display` and `.tpl-answer` sets `overflow-wrap: break-word`
- **AND** the test fails on the sources before this change

#### Scenario: Layout unchanged at 100 % text

- **WHEN** QA compares each page before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

### Requirement: The update date and the booking button wrap inside the viewport

The update date (`PageUpdated`) SHALL NOT force its label onto one line, and the booking button (`BookingButton`) SHALL be able to wrap its label onto several lines inside a width no larger than its container, keeping its markup and visible label. Its accessible name SHALL always contain its visible text. Below 768 px the default label SHALL be one box that wraps between its words, so the icon and every word stay inside the button. At 100 % text, where both fit, they SHALL render as before.

#### Scenario: Update date at 320 and 375 px with text at 200 %

- **WHEN** QA opens a page with the update date at 320 or 375 px with text at 200 %
- **THEN** the "Actualizado:" label and its date are no wider than the viewport and read in full, on two lines if needed

#### Scenario: Booking button at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page at 320 or 375 px with text at 200 % and looks at every "Reserva una primera sesión" button
- **THEN** each button is no wider than the viewport and its whole label is visible, on several lines if needed

#### Scenario: Source rules pin the wrapping

- **WHEN** the template reflow test reads `PageUpdated.astro` and `BookingButton.astro`
- **THEN** `PageUpdated.astro` has no `white-space: nowrap`, the booking button base class contains `inline-flex` and `max-w-full` and contains neither `flex-wrap` nor `text-center`, so at 100 % text the icon and the label share one flex line as before; the default label is wrapped in `<span class="booking-label inline-flex flex-wrap justify-center gap-x-2 md:contents">`, without `min-w-0` or `text-center`, and the default label markup `Reserva una <span class="booking-first-word">primera </span>sesión` is unchanged and the default button has no `aria-label`
- **AND** the test fails on the sources before this change

#### Scenario: Booking label stays inside the button with text at 200 %

- **WHEN** QA opens any public page at 375 px with text at 200 % and measures the content rectangles of every "Reserva una primera sesión" button
- **THEN** the icon and every word of the label lie inside the button and the viewport, on several centred lines if needed, and no word is cut
- **AND** at 1280 and 375 px with text at 100 % each button keeps its position, width and height from before the change

#### Scenario: The booking button name follows its visible text

- **WHEN** Chrome computes the accessible name of every visible booking button at 320, 374, 375 and 1280 px
- **THEN** each name contains the button's visible text as it reads: «Reserva una sesión» below 375 px and «Reserva una primera sesión» from 375 px for the default button

### Requirement: Real proof and project cards stay inside the viewport with text at 200 %

Below 768 px the real-proof section, its review quote and the project cards (both `legacy` and `ink` variants) SHALL lay out in a width no larger than their container, wrap their tag lists, and break a word or address that does not fit its line, so that at 320 and 375 px with text at 200 % none is wider than the viewport. At 100 % text the layout SHALL NOT change.

#### Scenario: Proof headline and project cards

- **WHEN** QA opens `/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/portfolio/` or `/sobre-mi/` at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** neither the proof headline nor any project card (title, description, tags, links) is wider than the viewport, and their text reads in full

#### Scenario: Google review quote with a sample review

- **WHEN** QA builds the site in an isolated production build with the Places fetch stub (ADR 0019) and opens a page with the proof section at 320 or 375 px with text at 200 %
- **THEN** the quote, its author and the "Ver todas las reseñas en Google" link are no wider than the viewport and read in full

#### Scenario: Source rules pin the proof and project reflow

- **WHEN** the section reflow test reads `RealProof.astro` and `Projects.astro`
- **THEN** the base `.proof`, `.quote`, `.ink-projects` and `.ink-project` rules set `grid-template-columns: minmax(0, 1fr)` while the 768 px rules keep their tracks; `blockquote p` and `.ink-body` set `overflow-wrap: break-word`; `.author`, `figcaption a` and `.ink-links a` set `overflow-wrap: anywhere`; the legacy tag list has `flex-wrap` and the legacy title has `break-words`
- **AND** the test fails on the sources before this change

### Requirement: The review bento grid stays inside the viewport with text at 200 %

The review bento grid (`ReviewBento`) SHALL use a `minmax(0, 1fr)` track below 768 px, so that at 320 and 375 px with text at 200 % no tile is wider than the viewport. At 100 % text the layout SHALL NOT change.

#### Scenario: Bento tiles at 320 and 375 px

- **WHEN** QA opens `/`, `/automatizaciones/`, `/desarrollo-software-medida/`, `/inteligencia-artificial/`, `/seo-para-ia/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/` or `/tienda-online-sevilla/` at 320 or 375 px with text at 200 %
- **THEN** no tile of the grid is wider than the viewport and its text reads in full

#### Scenario: Source rule pins the bento track

- **WHEN** the section reflow test reads `ReviewBento.astro`
- **THEN** the base `.bento` rule sets `grid-template-columns: minmax(0, 1fr)` and the 768 and 1024 px rules keep their tracks
- **AND** the test fails on the source before this change

### Requirement: Listing mock, related links and accent headlines stay inside the viewport with text at 200 %

The listing mock (`ListingMock`) SHALL lay out its body in one `minmax(0, 1fr)` column with a wrapping rating row and breaking name and category, and each related-links pill (`SeoLocalRelated`) SHALL be at most the row width and break inside when it does not fit, so that at 320 and 375 px with text at 200 % neither, nor any accent headline, is wider than the viewport.

#### Scenario: Listing mock on the local SEO page

- **WHEN** QA opens `/seo-local-sevilla/` at 320 or 375 px with text at 200 %
- **THEN** the listing mock, its business name, category, rating row, chips and checks are no wider than the viewport and their text reads in full

#### Scenario: Related links on the error page

- **WHEN** QA opens `/404.html` at 320 or 375 px with text at 200 %
- **THEN** the related-links navigation and each of its links are no wider than the viewport and read in full

#### Scenario: Accent headlines on the blog, the error page and the AI page

- **WHEN** QA opens `/blog/`, `/404.html` and `/inteligencia-artificial/` at 320 or 375 px with text at 200 %
- **THEN** every headline with an accent phrase, in the hero and in the closing, is no wider than the viewport and reads in full

#### Scenario: Source rules pin the listing, related links and accent

- **WHEN** the section reflow test reads `ListingMock.astro`, `SeoLocalRelated.astro` and `SectionHeading.astro`
- **THEN** the `.body` rule sets `grid-template-columns: minmax(0, 1fr)`, `.rating-row` sets `flex-wrap: wrap`, `.name` and `.category` set `overflow-wrap: break-word`, the related link rule sets `overflow-wrap: anywhere` and `max-width: 100%`, and the accent `<em class="tpl-accent">` is rendered inside the `.tpl-display` element
- **AND** the listing and related-links assertions fail on the sources before this change

### Requirement: Non-parked public pages fit the viewport with text at 200 %

With this change, NRD-478, NRD-484, NRD-485 and NRD-542 merged, every public page that is not parked, and the 404 page, SHALL have a total width no larger than the viewport at 320, 375 and 768 px with text at 200 %, whether the text is doubled through the page (`html { font-size: 200% }`) or through the browser's default font size set to 32 px, and at 100 % text every page SHALL keep its content, order and layout.

#### Scenario: Whole-page sweep

- **WHEN** QA runs the reflow sweep on the build at the PR head with its default widths
- **THEN** every swept page except the parked ones (the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/`) reports a page width no larger than the viewport at 320, 375 and 768 px

#### Scenario: Layout unchanged at 100 % text

- **WHEN** QA compares each page before and after the change at 1280, 768 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

#### Scenario: The 404 page fits at 768 px

- **WHEN** QA runs the reflow sweep with `--widths 768 --only /404.html` on the build at the PR head
- **THEN** the `/404.html` row reports a page width no larger than 768 and the sweep exits 0

#### Scenario: Browser font size doubled at 768 px

- **WHEN** QA runs the reflow sweep with `--widths 768 --font browser` on the build at the PR head
- **THEN** every swept page except the parked ones, and `/404.html`, reports a page width no larger than 768 with Chrome's default font size at 32 px and the `html` font size untouched

### Requirement: Pricing plans, store scope lists and FAQ questions stay inside the viewport with text at 200 %

The pricing plans (`SeoLocalPlans`), store scope (`StoreScope`) and FAQ questions (`SeoLocalFaq`) SHALL shrink to their container and break a word that does not fit, so that at 320 and 375 px with text at 200 % none of them, nor the FAQ indicator, is wider than the viewport. At 100 % text the layout SHALL NOT change.

#### Scenario: Plans, scope and FAQ on the service pages

- **WHEN** QA opens `/`, `/automatizaciones/`, `/diseno-web-sevilla/`, `/inteligencia-artificial/`, `/seo-local-sevilla/` or `/tienda-online-sevilla/` at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** no plan heading, plan item, scope column or item, FAQ question or FAQ indicator is wider than the viewport, and their text reads in full

#### Scenario: Source rules pin the plans, scope and FAQ reflow

- **WHEN** the section reflow test reads `SeoLocalPlans.astro`, `StoreScope.astro` and `SeoLocalFaq.astro`
- **THEN** `.plan-head` sets `max-width: 100%`, the plan `h3` sets `min-width: 0`, the plan `ul` sets `grid-template-columns: minmax(0, 1fr)` and the plan `li > span` sets `min-width: 0`; the base `.scope-grid` sets `grid-template-columns: minmax(0, 1fr)` and `overflow-wrap: break-word` while the 768 px rule keeps `repeat(2, minmax(0, 1fr))`, the scope `ul` sets `minmax(0, 1fr)` and the scope `li > span` sets `min-width: 0`; `.question` sets `min-width: 0` and `overflow-wrap: break-word`
- **AND** the test fails on the sources before this change

### Requirement: Comparison, process, bento tile link and career list stay inside the viewport with text at 200 %

The comparison (`SeoLocalAgencia`), process (`SeoLocalProcess`), bento tile link (`BentoTile`) and about career list SHALL shrink to their container and break a word that does not fit; the career role SHALL move below its year when both do not fit. At 320 and 375 px with text at 200 % none SHALL be wider than the viewport; at 100 % the layout SHALL NOT change.

#### Scenario: Comparison, process, tile link and career list

- **WHEN** QA opens `/`, `/automatizaciones/`, `/seo-para-ia/` and `/sobre-mi/` at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** the page width is no larger than the viewport, and the comparison, the portrait and timeline, the tile link "Automatizaciones" and every career year and role read in full

#### Scenario: Source rules pin the comparison, process, tile link and career list

- **WHEN** the section reflow test reads `SeoLocalAgencia.astro`, `SeoLocalProcess.astro`, `BentoTile.astro` and `src/pages/sobre-mi.astro`
- **THEN** the base `.agencia` sets `grid-template-columns: minmax(0, 1fr)` and `overflow-wrap: break-word` while the 1024 px rule keeps its two tracks; the base `.process-grid` sets `grid-template-columns: minmax(0, 1fr)` and `overflow-wrap: break-word` and `.steps` sets `grid-template-columns: minmax(0, 1fr)` while the 1024 px rules keep their tracks; `.tile .tile-link` sets `overflow-wrap: break-word`; `.career-list li` sets `flex-wrap: wrap` and `.career-role` sets `min-width: 0` and `overflow-wrap: break-word`
- **AND** the test fails on the sources before this change

### Requirement: The template hero subtitle stays inside the viewport with text at 200 %

The template hero subtitle (`SeoLocalHero`) SHALL break a word that does not fit its line, so that at 320 and 375 px with text at 200 % it is no wider than the viewport and every word reads in full. At 100 % text the hero SHALL NOT change.

#### Scenario: About page hero subtitle at 320 px

- **WHEN** QA opens `/sobre-mi/` at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** the page width is no larger than the viewport and the hero subtitle, including the word "automatizaciones", reads in full

#### Scenario: Source rule pins the hero subtitle break

- **WHEN** the section reflow test reads `SeoLocalHero.astro`
- **THEN** the base `.hero-subtitle` rule sets `overflow-wrap: break-word` (not `anywhere`) and the base `.hero` keeps `grid-template-columns: minmax(0, 1fr)`
- **AND** the subtitle assertion fails on the sources before this change

### Requirement: Process byline links are underlined and show the template focus ring

Every link in the byline of the process block (`SeoLocalProcess`, slot `byline`) SHALL be underlined at rest and on hover with the underline colour and offset of the template text link (`.tpl-link`), SHALL show on keyboard focus the template link outline (2 px `sky-signal`, 4 px offset, `0.25rem` corners) around every line it occupies, SHALL show no outline after a mouse click, and SHALL keep its colour at rest.

#### Scenario: Keyboard focus on a byline link

- **WHEN** a keyboard user tabs to a byline link of the process block
- **THEN** the link shows a 2 px solid `sky-signal` outline 4 px away from the text with `0.25rem` corners, the same values as `.tpl-link:focus-visible`

#### Scenario: Mouse click on a byline link

- **WHEN** a mouse user clicks a byline link and it takes focus
- **THEN** no outline is drawn, as for `.tpl-link`, because the outline is set only on `:focus-visible`

#### Scenario: Every byline link of the built site

- **WHEN** the built site is read and every page whose process block has links in its byline is checked
- **THEN** each of those links is styled by the byline focus rule, and its colour without focus is `var(--sky-accent)`, as before the change

#### Scenario: Byline links at rest are underlined

- **WHEN** a page with byline links is shown with no hover and no focus
- **THEN** each byline link is underlined with `rgb(var(--sky-signal-rgb) / 0.7)` and an underline offset of `0.3em`, the values of `.tpl-link`

#### Scenario: Hover keeps the underline

- **WHEN** the pointer is over a byline link and its colour changes to `var(--text-strong)`
- **THEN** the link is still underlined

#### Scenario: A byline link that wraps

- **WHEN** a byline link occupies two lines at 320 px and takes keyboard focus
- **THEN** the outline follows the link text on each of its lines, not one box spanning both lines, because the link stays an inline box (no `display` change)

### Requirement: Project buttons say in Spanish which site they open

In both card designs, the button that opens the site of a project SHALL read «Visitar <site>», and the button that opens its code, when the project has one, SHALL read «Ver el código de <site>». `<site>` is the host of the project's own site without `www.`. The accessible name of each button SHALL be its visible text followed by «(se abre en una pestaña nueva)», so two projects never share a name.

#### Scenario: The button names the site it opens

- **WHEN** a visitor looks at the project cards of `/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/portfolio/` or `/sobre-mi/`
- **THEN** the buttons read «Visitar arkadycelebraciones.es» and «Visitar adfsevilla.com», and each one opens the site it names
- **AND** no project button reads «Preview» or «Code»

#### Scenario: Each project has its own accessible name

- **WHEN** Chrome computes the names of the project buttons on those pages
- **THEN** they are «Visitar arkadycelebraciones.es (se abre en una pestaña nueva)» and «Visitar adfsevilla.com (se abre en una pestaña nueva)»

#### Scenario: A project that shows its code

- **WHEN** the site is built with a code link in both projects and Chrome reads the legacy cards of `/` and the ink cards of `/portfolio/`
- **THEN** the code buttons are named «Ver el código de arkadycelebraciones.es (se abre en una pestaña nueva)» and «Ver el código de adfsevilla.com (se abre en una pestaña nueva)»

### Requirement: Project buttons read whole with text at 200 %

In both card designs, the text of a project button that does not fit its line SHALL break into several lines, inside the address if needed, and the page MUST NOT scroll sideways because of it.

#### Scenario: Long addresses with text at 200 %

- **WHEN** those pages open at 320 and 375 px with text at 200 %, with and without code links
- **THEN** the whole visible text of every project button is inside the button, the button is inside the viewport, and the page does not scroll sideways
