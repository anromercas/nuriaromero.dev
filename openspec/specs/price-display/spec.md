# price-display Specification

## Purpose
Every price shown in the visible text of a public page keeps its figure and its euro sign on one line at any width and text size, while the price text of the head, the structured data and `llms.txt` stays as written in `src/data`.

## Requirements

### Requirement: A plan card price fits its card at any width

The price of a plan card SHALL scale with its card and SHALL never be smaller than the card's normal text: its single minimum, also its size in a browser without container query units, is `1em`. It SHALL be at most `1.75rem` and 16 % of the card's inline size in `SeoLocalPlans`, and at most `1.875rem` (`2.25rem` in the single-price card) and 17 % in `PricingCard`, unless the minimum is larger. The card's side padding SHALL be at most 26 px.

#### Scenario: A plan card price at 320 px with the text at 200 %

- **WHEN** `/seo-local-sevilla/` is viewed at 320 px with the text at 200 % through the browser font size
- **THEN** `300 €/mes` and `500 €/mes` each sit on one line inside their plan card, no character of the price is past the card's content box, and `+ IVA` may move to the next line

#### Scenario: Plan prices at 100 % text keep their size

- **WHEN** a page with plan cards is viewed at 375, 768 or 1280 px with the text at 100 %
- **THEN** each plan price is `1.75rem` (29.75 px) as before the change

#### Scenario: The plan price grows with the text

- **WHEN** an in-focus service page is viewed at 320 or 375 px and the browser text goes from 100 % to 200 %
- **THEN** each plan price is larger at 200 % than at 100 % and not smaller than the card's normal text

#### Scenario: A browser without container query units

- **WHEN** a browser that does not support `cqi` opens a page with plan cards
- **THEN** each price is shown at `1em`, the size of the card's normal text

#### Scenario: Plan list lines fit at 320 px with the text at 200 %

- **WHEN** an in-focus service page is viewed at 320 px with the text at 200 % through the browser font size
- **THEN** every list line and the note of each plan card stay inside the card and the page does not scroll horizontally

### Requirement: Every visible price keeps its figure and euro sign together

In the body text of every rendered HTML page, blog posts included, the ordinary white space between a figure and `€` SHALL become one no-break space (U+00A0), also across inline markup, so the figure, `€` and a `/mes` right after it never break apart. The `<head>`, attributes, `<script>`, `<style>`, `<textarea>`, `<code>`, `<pre>`, non-HTML responses and source strings SHALL NOT change. No price SHALL need markup by hand.

#### Scenario: A price at 320 px with the text at 200 %

- **WHEN** a public page, blog posts included, that shows `Desde 399 €` or `300 €/mes + IVA` is viewed at 320 px with the text at 200 %
- **THEN** `399` and `€` are on the same line, and `300`, `€` and `/mes` are on the same line, because the built HTML holds `399\u00a0€` and `300\u00a0€/mes`

#### Scenario: A new price added in the data

- **WHEN** a new price such as `249 €` is added to a field of `src/data` that a page prints in its body, and the site is built
- **THEN** that page's body text holds `249\u00a0€`, with no change to the component that prints it

#### Scenario: Head, structured data and llms.txt keep their price text

- **WHEN** the built `<title>`, meta description, `og:` and `twitter:` tags, the JSON-LD and `llms.txt` are compared with the data strings
- **THEN** each price there is written exactly as in `src/data`, with an ordinary space and no U+00A0

#### Scenario: Ranges and prices followed by «+ IVA»

- **WHEN** a body text holds `300 € - 500 €` or `300 €/mes + IVA`
- **THEN** each figure is joined to its own `€` by U+00A0, and the spaces around `-` and before `+ IVA` stay ordinary spaces, so `+ IVA` may move to the next line

#### Scenario: Markup other than text is untouched

- **WHEN** a page body holds a price inside a tag attribute (such as `aria-label`), a `<script>`, a `<style>`, a `<code>` or a `<pre>`
- **THEN** those are not changed, and running the pass twice gives the same HTML as running it once

#### Scenario: A price split by inline markup

- **WHEN** a body holds `<strong>300</strong> €/mes`, `<a href="/x/">300 </a> €` or `300 <strong>€</strong>/mes`
- **THEN** exactly one U+00A0 and no ordinary white space is left between the figure and `€`, and every tag stays the same and in the same order

#### Scenario: A price in a new blog post

- **WHEN** a post is written in markdown with prices such as `0,71 €` in a paragraph, a link or a table cell, with no special markup, and the blog is built
- **THEN** the post's body text holds each price with U+00A0 between the figure and `€`

#### Scenario: A euro sign with no figure of its own

- **WHEN** a body holds `un € solo`, or a figure and a `€` in two different paragraphs or table cells
- **THEN** the pass does not change it

#### Scenario: The head of a blog post with a price keeps its price text

- **WHEN** a post that shows a price is built
- **THEN** the prices of its `<title>`, meta description, `og:` and `twitter:` tags and JSON-LD are written as in the post's frontmatter, the pass returns its `<head>` byte for byte, and the published `llms.txt` is identical to `public/llms.txt`

#### Scenario: A scrollable table with prices

- **WHEN** a post with a table that holds prices is built
- **THEN** the table is still inside its focusable `table-scroll` region with the same label, and only the space before `€` in its cells differs

### Requirement: The build check rejects a blog price that can break

The SEO checks run in CI SHALL include one that reads every HTML page under `dist/blog/` and fails when an ordinary white space is left between a figure and `€` in the body text, also across inline markup. It SHALL ignore the head, attributes, scripts, styles and code. It SHALL also fail when it finds no blog page to read.

#### Scenario: A price with an ordinary space

- **WHEN** a page under `dist/blog/` holds `399 €` or `<strong>300</strong> €` with an ordinary space in its body text
- **THEN** the check exits with code 1 and names the page and the price

#### Scenario: All blog prices are joined

- **WHEN** every body price under `dist/blog/` uses U+00A0, while a meta description, an `aria-label` or a `<code>` holds `399 €` with an ordinary space
- **THEN** the check exits with code 0

#### Scenario: Nothing to check

- **WHEN** `dist/blog/` is missing or holds no HTML page
- **THEN** the check exits with code 1 and says so

### Requirement: Prices are read by the real limits of tags and code

The price pass, the blog price check and the price tests SHALL end a tag at its first `>` outside a quoted attribute value. They SHALL read a `<code>` or `<pre>` as code only when it closes before another of the same name opens; otherwise what follows is visible text. The pass SHALL keep every tag and word once and in order, and a second pass SHALL change nothing. A price in code or in an attribute SHALL NOT make a check or a test fail.

#### Scenario: An attribute with «>» before a price

- **WHEN** a page is built with an image whose alternative text is `x > 300 €`, or a link whose title holds that text, next to a visible `300 €`
- **THEN** the attribute is identical to what was written, with its ordinary spaces, and the visible price holds U+00A0 between `300` and `€`

#### Scenario: The blog check with a price or a code tag inside an attribute

- **WHEN** a page under `dist/blog/` holds an attribute such as `x > 300 €` or `<code> 300 €`
- **THEN** the check does not report that attribute, and it still exits with code 1 and names the price when a visible price of the same page has an ordinary space before `€`, also between that attribute and a real code element

#### Scenario: A post whose only price is in code

- **WHEN** a published post has its only price in inline code, in a code block, in a table cell with code or in an attribute with `>`, and the price checks and tests run on the built site
- **THEN** none of them fails because of that price

#### Scenario: Broken markup

- **WHEN** a body with uppercase, crossed or unclosed tags, an unclosed code block or an unclosed attribute quote goes through the pass
- **THEN** the result differs from the input only in white space next to a price's `€`, and a second pass returns the same text

#### Scenario: Prices after an unclosed code block

- **WHEN** a body holds a `<pre>` or `<code>` that is never closed, then `300 €`, and later another code element that is closed
- **THEN** the pass joins that `300 €`, the check reports it when it has an ordinary space, and the closed code element is not changed

#### Scenario: One fix is undone

- **WHEN** only one of these is undone: the attribute reading in the pass, the attribute reading in the blog check, the text reader of the NRD-579 test or that of the NRD-592 test
- **THEN** at least one test fails

### Requirement: The price pass keeps every response valid

The price pass SHALL change only responses that have content and declare the HTML type. Any other response SHALL be returned as it came, with the same status, headers and content. A changed page SHALL keep its status and headers, except its declared size, which MUST equal the size in bytes of the content sent. The pass SHALL NOT add a declared size to a page that had none.

#### Scenario: A response with no content

- **WHEN** a response with no content and status 200, 204, 301 or 304 goes through the pass, whether or not it declares the HTML type
- **THEN** it comes out as it went in, with no error, no content and no new header

#### Scenario: A page that declares its size

- **WHEN** an HTML page that holds `399 €` and declares its size goes through the pass
- **THEN** the declared size equals the number of bytes of the page with the joined price

#### Scenario: A page that does not declare its size

- **WHEN** an HTML page that holds `399 €` and declares no size goes through the pass
- **THEN** the price is joined and the response still declares no size

#### Scenario: HTML pages inside and outside the blog

- **WHEN** a service page and a blog post that hold `399 €` go through the pass
- **THEN** both come out with `399\u00a0€`, and keep their status and every header except the declared size

#### Scenario: Content that is not HTML or does not declare its type

- **WHEN** a JSON response, or a response with content and no declared type, holds `399 €` and goes through the pass
- **THEN** it comes out unchanged, with an ordinary space and the same status and headers

### Requirement: A plan card says when its price is a minimum

The plan card of a service page SHALL show «Desde» before a one-time price, in the form `Desde 149 €`. A monthly price (`€/mes`) SHALL be shown as written in `src/data`, with no «Desde». The prices in `src/data`, the structured data, `llms.txt` and the page update dates SHALL NOT change because of this text.

#### Scenario: One-time prices

- **WHEN** a visitor looks at the plan cards of `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/automatizaciones/` and `/inteligencia-artificial/`
- **THEN** they read `Desde 149 €` and `Desde 399 €`, three times `Desde 499 €`, `Desde 999 €`, `Desde 149 €` and `Desde 399 €`, in that page order

#### Scenario: Monthly plans

- **WHEN** a visitor looks at the plan cards of `/seo-local-sevilla/` and `/seo-para-ia/`
- **THEN** they read `300 €/mes + IVA` and `500 €/mes + IVA`, and `500 €/mes + IVA`, with no «Desde»

#### Scenario: The longest price at 320 px

- **WHEN** a plan card with its current price, or with `Desde 499 € + IVA`, is viewed at 320 px with the text at 100 % and at 200 %
- **THEN** the price is read whole in one or two lines, the figure and `€` are on the same line, and the page does not scroll horizontally

#### Scenario: The update date of the local SEO page

- **WHEN** this change is merged before 2027-01-14
- **THEN** the update date of `/seo-local-sevilla/` is the one it had before, because none of the files that date it has changed

### Requirement: The build check rejects a one-time price card without «Desde»

The SEO checks run in CI SHALL read the plan cards of every built page and fail, naming the page and the price, when a one-time price does not start with «Desde». Monthly prices SHALL be ignored. The check SHALL also fail, naming the page, when one of the five pages with one-time prices has no one-time price card to read.

#### Scenario: A card without «Desde»

- **WHEN** a built page has a plan card with `149 €`
- **THEN** the check exits with code 1 and names the page and `149 €`

#### Scenario: Correct and monthly cards

- **WHEN** the plan cards of the built pages hold `Desde 149 €`, with an ordinary or a no-break space, or `300 €/mes + IVA`
- **THEN** the check reports nothing about them

#### Scenario: No card to read

- **WHEN** `/automatizaciones/` is built with no one-time plan card
- **THEN** the check exits with code 1 and names `/automatizaciones/`
