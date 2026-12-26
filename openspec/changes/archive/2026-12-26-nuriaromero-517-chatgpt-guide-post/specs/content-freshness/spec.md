## MODIFIED Requirements

### Requirement: Indexable pages publish dateModified in JSON-LD

Every indexable page that is not a blog post SHALL publish a `WebPage` JSON-LD node with its URL, its title and, when known, `dateModified` in ISO 8601 with a time zone offset. Blog posts SHALL keep publishing `datePublished` and `dateModified` in their Article node. `noindex` pages SHALL publish no `WebPage` freshness node.

#### Scenario: Service page with a known date

- **WHEN** the build renders `/seo-local-sevilla/` with a known modification date
- **THEN** its JSON-LD contains a `WebPage` node whose `url` is "https://nuriaromero.dev/seo-local-sevilla/" and whose `dateModified` is that date in ISO 8601

#### Scenario: Date not later than the build

- **WHEN** the build check reads any `dateModified` or `datePublished` in `dist/` that is not a date of the approved calendar
- **THEN** it is a valid ISO 8601 date-time not later than the time the page was built, or the check fails naming the page

#### Scenario: Unregistered page

- **WHEN** a new indexable page is added under `src/pages/` without declaring its sources
- **THEN** a unit test fails naming the route

## ADDED Requirements

### Requirement: A future date is valid only when the approved calendar sets it

A published date later than the build SHALL fail the build check, except the date of a post merged before its day in the approved publishing calendar (`seo/contenido/calendario.md`). That post SHALL carry exactly the date of its entry, and the blog index MAY inherit it.

#### Scenario: Post merged before its calendar date

- **WHEN** the calendar is approved, its entry of 2027-02-02 has the slug of a post, and the post is built on 2027-02-01 with that date as `datePublished` and `dateModified`
- **THEN** the build check accepts both dates

#### Scenario: Future date that is not the calendar date of the post

- **WHEN** a page is built with a future date and it is a post without a calendar entry, a post with another date in its entry, a post while the calendar is not approved, or a page that is not a post
- **THEN** the build check fails naming the page

#### Scenario: Blog index with a scheduled post

- **WHEN** `/blog/` is built with a future `dateModified`
- **THEN** the build check accepts it only if it equals the `dateModified` of a post accepted by its calendar date in the same build
