## ADDED Requirements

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

With this change, NRD-478 and NRD-484 merged, every public page that is not parked SHALL have a total width no larger than the viewport at 320 and 375 px with text at 200 %, and at 100 % text every page SHALL keep its content, order and layout.

#### Scenario: Whole-page sweep

- **WHEN** QA runs the reflow sweep on the build at the PR head
- **THEN** every swept page except the parked ones (the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/`) reports a page width no larger than the viewport at 320 and 375 px

#### Scenario: Layout unchanged at 100 % text

- **WHEN** QA compares each page before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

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
