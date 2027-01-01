# chatgpt-guide-post Specification

## Purpose

Defines what the post `/blog/como-aparecer-en-chatgpt/` guarantees to an owner of a business in Seville: what helps ChatGPT to name a business and how to check it each month, in plain language and without promises, with a link to `/seo-para-ia/` without competing with it, and published only with the owner's single approval.

## Requirements

### Requirement: The owner knows the demand before the post is written

`tema.md` of the post SHALL take its origin from the approved calendar, give the saved volume with its source and date, and say that the demand does not hold. The owner SHALL be told those figures before the post is written. She MAY discard the topic; without an answer the post goes on, and the final notice repeats the warning.

#### Scenario: Demand line in the topic

- **WHEN** the intent test reads `tema.md`
- **THEN** its origin is `calendario 2027-02-02`, it gives 170 searches a month measured on 2026-12-12, and its demand line says that the demand does not hold, with the peak of 1600

#### Scenario: Told before writing

- **WHEN** the post file exists
- **THEN** `tema.md` records the date on which the warning was sent in NRD-517, and that date is not later than the date of the draft in `esquema.md`

### Requirement: The post reaches the owner once, finished

Topic, outline, cover and draft SHALL be approved automatically and dated in their files, never in the owner's name. The post SHALL stay a draft until the publication change, which the owner approves once.

#### Scenario: Each step says who approved it

- **WHEN** the intent test reads `tema.md` and `esquema.md`
- **THEN** topic, outline, cover and draft carry an automatic approval with its date, and a sample that lacks one is reported by name

### Requirement: The post answers first and gives practical steps

The first paragraph SHALL say in 1 or 2 plain sentences what helps a business to appear in ChatGPT answers. OpenAI's search crawler, clear answers with verifiable data, structured data, mentions on other sites and the monthly check SHALL each have their own section, with the technical term explained and at least one step for the reader. Sevilla SHALL be in the title or the description.

#### Scenario: Opening answer

- **WHEN** the intent test reads the first paragraph of the body
- **THEN** it names ChatGPT, has 1 or 2 sentences and 15 to 45 words, and has no technical term
- **AND** the title or the description contains "Sevilla"

#### Scenario: Five sections with a step

- **WHEN** the intent test reads the H2 sections
- **THEN** there is one for each of the four factors and one for the monthly check, each opens with a direct answer, explains its technical terms where they first appear and has a numbered step

#### Scenario: An incomplete section fails

- **WHEN** a sample body lacks one of the five sections, its step or its explanation
- **THEN** the check names the section and what is missing

### Requirement: The post does not compete with other pages

The title, headings and questions SHALL NOT repeat a question of the FAQ of `/seo-para-ia/` nor contain a search owned by another page. The post SHALL link to the GEO guide for the definition instead of defining it.

#### Scenario: Title, headings and questions clear

- **WHEN** the intent test normalises the title and every heading
- **THEN** none equals an FAQ question of `/seo-para-ia/`, none contains an owned search, and the title does not contain "GEO"

#### Scenario: Definition left to the GEO guide

- **WHEN** the intent test reads the body
- **THEN** it links to `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` and no heading asks what GEO is

### Requirement: The post promises nothing and sources its claims

The post SHALL NOT promise that ChatGPT or another assistant recommends the business, nor a position. A figure of a third party SHALL carry its source and date. Only what OpenAI documents SHALL be presented as a rule of ChatGPT; the rest SHALL be presented as good practice.

#### Scenario: Promise fails

- **WHEN** the intent test reads the body and the description
- **THEN** it fails on an unnegated promise of a recommendation, a position or a result, and on "usted"

#### Scenario: Unsourced figure fails

- **WHEN** a line has a percentage, an amount or a time stated as a fact and lacks a link or a date
- **THEN** the intent test fails and shows the line

#### Scenario: Structured data is not sold as a requirement

- **WHEN** the intent test reads the section on structured data
- **THEN** it says that they are not a requirement to appear

### Requirement: Links in both directions only once published

While the post is a draft no page SHALL link to it. Once published, the text of the post SHALL link to `/seo-para-ia/` with a descriptive anchor, and `/seo-para-ia/` SHALL link back to the post.

#### Scenario: Draft not linked

- **WHEN** the post has `draft: true`
- **THEN** no file under `src/` or `public/` other than the post contains its URL, and the sitemap does not list it

#### Scenario: Both links once published

- **WHEN** the post is published
- **THEN** its body links to `/seo-para-ia/`, and `/seo-para-ia/` links to the post before its contact link

### Requirement: The post is published like the other posts

Once published, the post SHALL carry valid `Article` and `BreadcrumbList` structured data and no `FAQPage`. Its questions SHALL be visible in the text. It SHALL be in the sitemap and have one line in `public/llms.txt`.

#### Scenario: Structured data, sitemap and llms.txt

- **WHEN** the post is published and the site is built
- **THEN** its page has `Article` and `BreadcrumbList` and no `FAQPage`, the sitemap lists it, and `llms.txt` has one line with its URL, without a price or a promise

### Requirement: The service page keeps its text budget with the new link

With the link to the post, `/seo-para-ia/` SHALL stay between 750 and 850 visible words, also in production, where the Google rating adds five. Text cut to make room SHALL NOT change the price, the headings, the services or the FAQ, and the owner SHALL see it before and after in the notice.

#### Scenario: Room for the rating

- **WHEN** `/seo-para-ia/` is built without the Google reviews key
- **THEN** it has at most 845 visible words

### Requirement: A discarded post stays a draft

If the owner discards the written post, it SHALL stay in the repository with `draft: true`, its date SHALL follow the rule of the calendar for a dropped post, its `tema.md` SHALL record the discard with the line `- Descartado: <YYYY-MM-DD>` (the date of its `- Origen:`), and the story SHALL be closed as discarded.

#### Scenario: Draft without a date

- **WHEN** the post has `draft: true`, no calendar entry has its slug (the date reads «sin tema» or another post takes it) and its `tema.md` has `- Descartado: 2027-02-02`
- **THEN** the project tests pass and nothing links to the post

### Requirement: The calendar says which measurement the warning uses

The calendar entry of the post SHALL say that its warning uses the saved measurement, with its date and without new spend.

#### Scenario: Saved measurement in the calendar

- **WHEN** the calendar test reads the entry with the slug of the post
- **THEN** its warning names the saved measurement of 2026-12-12 and no new spend, and does not say that the volume is measured again
