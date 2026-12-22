## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Prices in the page body keep the figure and the euro sign together

**Reason**: it left blog posts out (scenario "Blog posts are left as they are"), which NRD-592 reverses.

**Migration**: "Every visible price keeps its figure and euro sign together" replaces it and keeps its other five scenarios; only the one that lists untouched markup changes, to add code.
