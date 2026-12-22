# price-display Specification

## Purpose
Every price shown in the visible text of a public page keeps its figure and its euro sign on one line at any width and text size, while the price text of the head, the structured data and `llms.txt` stays as written in `src/data`.

## Requirements

### Requirement: Prices in the page body keep the figure and the euro sign together

At render time every HTML page outside the blog posts (`/blog/<slug>/`) SHALL have, in each text node after `<body`, every ordinary white space between a figure and `€` replaced by a no-break space (U+00A0), so the figure, `€` and a `/mes` written right after `€` never break apart. The `<head>`, tag attributes, the contents of `<script>`, `<style>` and `<textarea>`, non-HTML responses and the data strings SHALL NOT change. The rule SHALL apply to any price without per-field markup.

#### Scenario: A price at 320 px with the text at 200 %

- **WHEN** a public page outside the blog posts that shows `Desde 399 €` or `300 €/mes + IVA` is viewed at 320 px with the text at 200 %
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

#### Scenario: Blog posts are left as they are

- **WHEN** a blog post page (`/blog/<slug>/`) whose content holds a price is built
- **THEN** its HTML is not changed by the pass (its prices are NRD-592's scope)

#### Scenario: Markup other than text is untouched

- **WHEN** a page body holds a price inside a tag attribute (such as `aria-label`), a `<script>` or a `<style>`
- **THEN** those are not changed, and running the pass twice gives the same HTML as running it once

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
