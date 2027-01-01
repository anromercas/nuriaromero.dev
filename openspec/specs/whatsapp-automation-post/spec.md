# whatsapp-automation-post Specification

## Purpose
Defines what the post `/blog/como-automatizar-mensajes-whatsapp/` guarantees to an owner of a business in Seville: what WhatsApp Business does on its own, what needs a connection with another tool, with what permission and at what cost, from official sources and without promises, with a link to `/automatizaciones/`, and published only with the owner's single approval.

## Requirements

### Requirement: The owner knows the demand before the post is written

`tema.md` of the post SHALL take its origin from the approved calendar, give the saved volume with its source and date, and say that there are no monthly data. The owner SHALL be told those figures before the post is written. She MAY discard the topic; without an answer the post goes on, and the final notice repeats the warning.

#### Scenario: Demand line in the topic

- **WHEN** the intent test reads `tema.md`
- **THEN** its origin is `calendario 2027-02-16`, it gives 70 searches a month measured on 2026-11-16, says that the measurement has not been repeated, and its demand line says that there are no monthly data

#### Scenario: Told before writing

- **WHEN** the post file exists
- **THEN** `tema.md` records the date on which the warning was sent in NRD-456, and that date is not later than the date of the draft in `esquema.md`

### Requirement: The post reaches the owner once, finished

Topic, outline, cover and draft SHALL be approved automatically and dated in their files, never in the owner's name. The post SHALL stay a draft until the publication change, which the owner approves once.

#### Scenario: Each step says who approved it

- **WHEN** the intent test reads `tema.md` and `esquema.md`
- **THEN** topic, outline, cover and draft carry an automatic approval with its date, and a sample that lacks one is reported by name

### Requirement: The first paragraph separates the app from the connection

The first paragraph SHALL say in 1 or 2 plain sentences what the reader can automate alone in WhatsApp Business (saved replies and away messages) and what needs a connection with another tool (appointment reminders tied to the calendar). The split SHALL match WhatsApp's official documentation, cited in the post with its date.

#### Scenario: Opening split

- **WHEN** the intent test reads the first paragraph of the body
- **THEN** it names WhatsApp Business, saved replies, away messages, reminders and another tool, passes the direct-answer rule (1 or 2 sentences, 15 to 45 words) and has no unexplained technical term

#### Scenario: Split backed by the official documentation

- **WHEN** the intent test reads the section on what the app does
- **THEN** it names saved replies and away messages and has a link to an official WhatsApp page with the date on which it was opened

### Requirement: The post says what the official connection asks for

The post SHALL say that the official connection needs the permission of the recipient and message templates approved by WhatsApp to write first, and SHALL say why bulk messages without consent are a bad idea, with the Spanish law and the WhatsApp policy as sources.

#### Scenario: Requirements of the connection

- **WHEN** the intent test reads the section on the official connection
- **THEN** it names the prior permission, the approved templates and the 24-hour reply window, with a link to the WhatsApp policy and its date

#### Scenario: Bulk messages

- **WHEN** the intent test reads the section on bulk messages
- **THEN** it cites article 21 of Ley 34/2002 with a link to the BOE and its date, and says that WhatsApp can limit or remove the account

### Requirement: Legal, platform and cost claims have an official, dated source

Every external link of the post SHALL go to an official source and carry a date next to it. A claim without an official source SHALL NOT be made.

#### Scenario: Unofficial or undated source fails

- **WHEN** a line links to a host that is not on the list of official sources, or has an external link without a date outside the URL
- **THEN** the intent test fails and shows the line

### Requirement: Reminders explain the permission and the data to leave out

The section on appointment reminders SHALL say what permission of the customer is needed and which data not to write in the message, health data among them, with official sources and dates.

#### Scenario: Permission and health data

- **WHEN** the intent test reads the section on reminders
- **THEN** it names the permission of the customer and the health data to leave out, with a dated link to the WhatsApp policy and another to the Spanish data protection agency (AEPD)

### Requirement: The service price is the published one

A price of the service in the post SHALL be the automation starting price of the site data, followed by "+ IVA" (owner decision of 2026-12-29, NRD-793) and presented as a price per automation. The post SHALL have no other amount of the service, and the title and the description SHALL carry no price.

#### Scenario: Price drift fails

- **WHEN** the starting price of the site data changes and the post does not, or the post gives the amount without "+ IVA"
- **THEN** the intent test fails

### Requirement: The post says who charges for use and that the service price leaves it out

The post SHALL say whether WhatsApp and each tool it names charge for their use, with an official source and date. It SHALL say that the price of the service does not include what WhatsApp and the tools charge for their use and that the customer pays it apart, and SHALL NOT say that the price includes those costs (owner decision of 2026-12-27).

#### Scenario: Cost of each tool

- **WHEN** the intent test reads the section on costs
- **THEN** WhatsApp and each tool named anywhere in the post have a sentence on whether they charge, with a dated official link
- **AND** a sample that names a tool, such as Zapier, without that sentence fails

#### Scenario: Costs left out of the price

- **WHEN** the post lacks the sentence that leaves those costs out of the price, or a sentence says that the price of the service includes the costs of WhatsApp or of a tool
- **THEN** the intent test fails and says which

### Requirement: Fixed rules and an AI are told apart

The post SHALL say in 1 or 2 sentences how an AI that answers differs from automatic messages with fixed rules. It SHALL link to the AI agent post only when that post is published.

#### Scenario: Difference and conditional link

- **WHEN** the intent test reads the answer on AI
- **THEN** it has 1 or 2 sentences that name the fixed rules and the AI
- **AND** while the AI agent post is a draft, neither the body nor the related links of this post contain its URL

### Requirement: The post uses no search of another page

The title and headings SHALL NOT contain a search owned by another page nor repeat a question of the FAQ of `/automatizaciones/`, and the list of owned searches SHALL NOT change.

#### Scenario: Title and headings clear

- **WHEN** the intent test normalises the title and every heading
- **THEN** none contains an owned search or equals an FAQ question of `/automatizaciones/`, and the list of owned searches has no row for the post

### Requirement: The post promises nothing and its cover is credited

The post SHALL address the reader as tú and promise no result, saving or sale. Its cover SHALL have alternative text and a credits entry.

#### Scenario: Promise fails

- **WHEN** the intent test reads the title, the description and the body
- **THEN** it fails on an unnegated promise of a result, a saving or a sale, and on "usted"

#### Scenario: Cover with text and credits

- **WHEN** the cover tests read the post
- **THEN** its cover has alternative text in Spanish and an entry in the credits file

### Requirement: Nobody sees the draft, and the links arrive with the publication

While the post is a draft no page, sitemap or AI summary SHALL show it. Once published, the text of the post SHALL link to `/automatizaciones/` with a descriptive anchor, and `/automatizaciones/` SHALL link back to the post.

#### Scenario: Draft not visible

- **WHEN** the post has `draft: true`
- **THEN** no file under `src/` or `public/` other than the post contains its URL, and the built site has neither its page nor its sitemap entry

#### Scenario: Both links once published

- **WHEN** the post is published
- **THEN** its body links to `/automatizaciones/`, and `/automatizaciones/` links to the post before its contact link

### Requirement: The post is published like the other posts

Once published, the post SHALL carry valid `Article` and `BreadcrumbList` structured data and no `FAQPage`. Its questions SHALL be visible in the text. It SHALL be in the blog index, in the sitemap and in one line of `public/llms.txt`.

#### Scenario: Structured data, sitemap and llms.txt

- **WHEN** the post is published and the site is built
- **THEN** its page has `Article` and `BreadcrumbList` and no `FAQPage`, its questions are headings of the text, the sitemap lists it, and `llms.txt` has one line with its URL, without a price or a promise

### Requirement: A discarded post stays a draft

If the owner discards the written post, it SHALL stay in the repository with `draft: true` and its date SHALL follow the rule of the calendar for a dropped post.

#### Scenario: Draft without a date

- **WHEN** the post has `draft: true` and no calendar entry has its slug
- **THEN** the project tests pass and nothing links to the post
