# seo-local-price-post Specification

## Purpose
Defines what the post `/blog/precio-seo-local-sevilla/` guarantees as the informational answer to "how much does local SEO cost in Seville": the owner approves every pipeline stop, the first paragraph and the plans table give the published plan prices from the single price source, no foreign figure or new price appears, nothing is promised, it never competes with `/seo-local-sevilla/`, a price change fails the tests until the post is fixed and dated, and it is published like every other post.

## Requirements

### Requirement: Every owner stop is recorded before publication

The post SHALL go through the five stops of `blog-pipeline` new-post mode (topic, outline, cover, draft, publication), each approval recorded where the skill records it, and `tema.md` SHALL record each measured volume with source and date or "sin dato". No agent SHALL set `draft: false`, remove the `draft` line or add `publish-approved`.

#### Scenario: Demand recorded before the outline

- **WHEN** `esquema.md` is committed
- **THEN** `tema.md` was committed before it with `Estado: aprobado (<date>)`, and every volume in it names DataForSEO and a date or says "sin dato" with a reason

#### Scenario: Five approvals recorded at publication

- **WHEN** the publishing PR is merged
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)`, the `- Portada:` field ends with `| aprobada (<date>)`, the draft PR was merged with `draft: true`, the commit removing `draft: true` is the owner's, and the PR carries `publish-approved`

### Requirement: The opening paragraph answers with the published plan prices

The first paragraph of the post body SHALL answer what local SEO costs in Seville as a direct answer, naming the Plan Local and the Plan Local Pro and giving, verbatim, `tierFrom(seoLocal, "Local")` and `tierFrom(seoLocal, "Local Pro")` from `src/data/services.ts` (today "300 €/mes + IVA" and "500 €/mes + IVA"), the same text each plan card shows on `/seo-local-sevilla/`.

#### Scenario: Opening paragraph gives both plan prices

- **WHEN** `node --test tests/seo-local-price-post-intent.test.js` reads `firstParagraph(body)`
- **THEN** it contains "Plan Local", "Plan Local Pro" and the `from` text of both tiers verbatim, and it passes `isDirectAnswer`

### Requirement: The plans table shows each published plan from the price source

The section "Respuesta corta" SHALL open with a lead paragraph followed by a Markdown table with one data row per tier of `seoLocal.pricing.tiers`, in source order, whose cells are the tier `name`, its `from` and its `includes` joined with "; ". The post SHALL have an H2 section that explains what the price depends on (the scope of each plan: Google Business Profile only, or profile and website) without giving any amount other than the tier prices.

#### Scenario: Table equals the tiers

- **WHEN** the intent test reads the table of "Respuesta corta" with `markdownTable`
- **THEN** it has exactly one row per tier and each row equals `[tier.name, tier.from, tier.includes.join("; ")]`, and the lead paragraph comes before the table

#### Scenario: Price factors explained

- **WHEN** the intent test looks for an H2 whose normalised heading contains "depende" and "precio"
- **THEN** that section exists and its lead passes `isDirectAnswer`

### Requirement: No market ranges, foreign figures or new prices

Every euro amount and every number of three or more digits in the body and description SHALL be a `seoLocal.pricing.tiers` `from` amount (or a year); the body SHALL NOT use currency words or offer words. Any other figure SHALL sit in a sentence that links its source, listed with its date in the approved outline.

#### Scenario: Foreign euro amount fails

- **WHEN** the body or description contains a euro amount that is not a tier amount (for example "150 €" or a range "200-600 €"), a currency word, an offer word, or a number of three or more digits that is neither a tier amount nor a year
- **THEN** the intent test fails listing the offending figures or words

#### Scenario: Unsourced figure fails

- **WHEN** a body line that is not a heading or the plans table still holds a digit after removing list markers, years and the tier `from` texts
- **THEN** that sentence contains a Markdown link, otherwise the intent test fails listing it

### Requirement: The post promises nothing and addresses the reader as tú

No sentence SHALL promise a position, a result, a number of clients or calls, or a recommendation by an AI assistant; every sentence with "garantiz" SHALL be negated. The copy SHALL be Spanish and address the reader as tú (no "usted"/"ustedes").

#### Scenario: Promise fails

- **WHEN** a sentence of the body or description matches "garantiz", "primer(a)? (puesto|posición|resultado)", "top 3", a future form ("conseguirás", "tendrás", "recibirás", "vas a tener/conseguir/recibir/aparecer") with "clientes", "llamadas", "visitas", "posición" or "resultados", or "(ChatGPT|Gemini|Perplexity|la IA|las IA) te (recomendará|recomienda|citará|nombrará)", without "no", "ninguna", "ningún", "nadie", "nada" or "sin"
- **THEN** the intent test fails listing that sentence

#### Scenario: Reader addressed as tú

- **WHEN** the intent test reads the plain text of the body and the description
- **THEN** it finds no "usted" or "ustedes" and at least one second-person form ("tu", "tus", "te", "tienes", "puedes")

### Requirement: The post does not compete with the service page and links it

The title and headings SHALL NOT contain a query owned by another URL or a signal of the `/seo-local-sevilla/` intent row (which keeps "Cuánto cuesta el SEO local en Sevilla"). The body SHALL link `/seo-local-sevilla/` descriptively. At publication the post's main query SHALL have exactly one owner, the post, and `/seo-local-sevilla/` SHALL link back to the post.

#### Scenario: Title and headings clear of service queries

- **WHEN** the intent test normalises the title and every heading
- **THEN** none contains a `keywordOwners` term of another URL nor a signal of the `/seo-local-sevilla/` intent row, and the title holds every token of the approved main query

#### Scenario: Hub link in the body

- **WHEN** the intent test reads the body outside headings
- **THEN** it finds a Markdown link to `/seo-local-sevilla/` whose anchor has at least three words and is not generic ("aquí", "este enlace", "más información", "pincha", "haz clic")

#### Scenario: Main query registered with one owner

- **WHEN** the intent test reads `keywordOwners` and `seo.rankTracking.keywords` after publication
- **THEN** exactly one owner row has the main query and its URL is `/blog/precio-seo-local-sevilla/`, the rank tracking row points to the same URL, and `pnpm check:seo:dist` (`check-seo-07`) reports no ownership violation

#### Scenario: Reciprocal link from the service page

- **WHEN** the intent test reads `reciprocalLinks` and `internalLinksBySource`
- **THEN** a pair post -> `/seo-local-sevilla/` exists, the post row and the `/seo-local-sevilla/` row carry its two anchors, and `check-seo-07` finds both anchors inside `<main>` of the built pages

### Requirement: A price change fails until the post is fixed and dated

The intent test SHALL keep dated price revisions (`PRICE_REVISIONS`: date, prices, body SHA-256, strictly increasing dates) and SHALL fail while the last revision differs from the current tier prices, the body hash or the post's effective date (`updatedDate`, else `pubDate`). Fixing a price change MUST therefore append a later revision and set `updatedDate` to it.

#### Scenario: Price change without post change fails

- **WHEN** a tier `from` of `seoLocal.pricing.tiers` changes (for example "300 €/mes + IVA" becomes "350 €/mes + IVA") and the post is not edited
- **THEN** `node --test tests/seo-local-price-post-intent.test.js` fails naming the tier, and the opening paragraph and table tests fail too

#### Scenario: Post fix moves the update date

- **WHEN** the post body is edited to the new price and a revision is appended
- **THEN** the test passes only if the new revision's date is later than the previous one and equals the post's `updatedDate`

### Requirement: The post is published like the other posts

Once published, the post SHALL render through `BlogPostLayout` with JSON-LD `Article` and `BreadcrumbList` only (no `FAQPage`), appear in the sitemap and the blog listing like the other posts, have a line in `public/llms.txt` that links its URL and gives both tier prices verbatim, and have its entry in `tests/fixtures/blog-posts.baseline.json`.

#### Scenario: Structured data, sitemap and llms.txt

- **WHEN** `pnpm build` and `pnpm check:seo:dist` run after publication
- **THEN** `check-seo-18` finds the post in the baseline with JSON-LD types `Article` and `BreadcrumbList` only, the sitemap lists `https://nuriaromero.dev/blog/precio-seo-local-sevilla/`, and the intent test finds the `llms.txt` line with both tier `from` texts

#### Scenario: No FAQ structured data

- **WHEN** the baseline entry of the post is read by the intent test
- **THEN** none of its JSON-LD nodes has `@type` `FAQPage`

### Requirement: Prices live only where the drift test reads them

The frontmatter `title` and `description` SHALL carry no euro amount and no digit other than a year, so every price copy sits where the drift tests read it. The intent test SHALL compare prices on normalised plain text (`plainText`, non-breaking spaces to spaces, whitespace collapsed) on both sides.

#### Scenario: Price in the frontmatter fails

- **WHEN** the `title` or `description` contains a euro amount (for example "desde 300 €/mes + IVA") or a digit that is not part of a four-digit year
- **THEN** the intent test fails naming the field

#### Scenario: Formatting does not break the price match

- **WHEN** the opening paragraph writes a plan price in bold (`**300 €/mes + IVA**`) or with a non-breaking space (`300&nbsp;€/mes + IVA`)
- **THEN** the opening paragraph test still finds both tier prices, and a price that differs in any other character still fails
