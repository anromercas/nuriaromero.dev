# blog-post-layout Specification

## Purpose
Defines what every blog post page `/blog/<slug>/` must show and guarantee on the `/seo-local-sevilla/` template: the post text unchanged, a header with the title as H1, author and dates, readable ink prose, the related links, the booking call and unchanged search signals.

## Requirements

### Requirement: The post text is unchanged by the layout

The visible text and the links of the body of every post SHALL be identical to those in the post baseline, measured on the element that wraps the rendered Markdown and excluding header, related links and closing. The layout SHALL never change them; a story that edits a post's Markdown on purpose SHALL regenerate the baseline in the same commit, and only the edited post's entry may change.

#### Scenario: Body text and links match the baseline

- **WHEN** the post contract check compares each built post with the baseline
- **THEN** the visible body text and the list of body link destinations and texts are identical for every post

#### Scenario: Markdown sources untouched

- **WHEN** a change modifies only the layout or its components
- **THEN** no file under `src/content/blog/` is modified by that change

#### Scenario: Intentional post edit regenerates the baseline

- **WHEN** a story changes the Markdown of a post
- **THEN** the same commit regenerates the baseline, and the baseline diff touches only that post's entry

### Requirement: The post header keeps title, author and dates

Each post SHALL open, inside its `article`, with the post title as the only H1, the post description, the author linked to `/sobre-mi/`, the publication date and, when present, the update date, each date in a `time` element with its ISO `datetime`.

#### Scenario: Header content

- **WHEN** a built post is read
- **THEN** its `article` holds exactly one H1 equal to the frontmatter title, the description, a link to `/sobre-mi/` reading "Nuria Romero Castillo" and "Publicado el" followed by a `time` element with the publication datetime

#### Scenario: Update date shown only when set

- **WHEN** a post has `updatedDate` in its frontmatter
- **THEN** the header also shows "Actualizado el" with a `time` element for that date, and a post without it shows no update line

### Requirement: The post renders in the ink world

The post page SHALL use the template ground, SHALL style every body element (headings, paragraphs, lists, tables, links, emphasis, rules, block quotes, inline code, code blocks and images) with the template tokens only, and MUST NOT use the old gray styles or `CTASection`.

#### Scenario: Legacy styles removed

- **WHEN** the layout source is inspected
- **THEN** it uses no `CTASection`, `InternalLinks`, `EntryContentStyles` or gray Tailwind class

#### Scenario: Prose readable on mobile

- **WHEN** a post with a table is viewed at 375 px
- **THEN** the page has no horizontal overflow and body text and links meet WCAG 2.2 AA contrast

#### Scenario: Post text untouched

- **WHEN** the change is applied
- **THEN** no file under `src/content/blog/` is modified and the post contract baseline still matches

### Requirement: Related links keep their destinations

Each post SHALL show, after the article, the links mapped for its URL in `internalLinksBySource`, with the same destinations and anchors, through the template related links section.

#### Scenario: Mapped links inside main

- **WHEN** the internal link check runs on a built post
- **THEN** every mapped link of that post is an `a` with the same `href` and anchor text inside `<main>`

### Requirement: The post ends with the booking call

Each post SHALL end with the template closing band holding the booking button, without invented figures or promises of results.

#### Scenario: Closing band with booking

- **WHEN** the end of a built post `<main>` is read
- **THEN** the last section is the closing band with a link to the booking schedule

### Requirement: Search signals and structured data are unchanged

Each post SHALL keep its title, meta description, canonical, Article and BreadcrumbList JSON-LD identical to the post baseline unless a story edits that post on purpose and regenerates its baseline entry in the same commit, SHALL have exactly one H1 and SHALL use trailing-slash internal links.

#### Scenario: Metadata and JSON-LD match the baseline

- **WHEN** the post contract check compares each built post with the baseline
- **THEN** title, meta description, canonical and the Article and BreadcrumbList entities are identical

#### Scenario: Ownership and link checks pass

- **WHEN** the SEO build checks run
- **THEN** each post has one H1, no internal href without trailing slash and no title, H1 or H2 targeting a term owned by another page

### Requirement: Post table borders are visible

Table cell borders of the post body SHALL reach at least 3:1 contrast against the ground and the header cell surface, through a shared token.

#### Scenario: Table borders visible

- **WHEN** the table cell border token is compared with the ink ground and the card surface
- **THEN** both pairs reach at least 3:1, and the table stays readable at 320 px

### Requirement: Post code and images stay inside the column

Code blocks SHALL scroll horizontally inside the column, images SHALL never be wider than the column, and quote and code text SHALL meet AA contrast, so the page never overflows horizontally.

#### Scenario: Quote, code and image in the ink world

- **WHEN** a post body holds a block quote, inline code, a code block and an image
- **THEN** each is styled with template tokens only, its text (including every syntax-highlight colour of the code block) meets AA contrast, the code block scrolls horizontally inside the column and the image is at most the column width with its aspect ratio kept, with no horizontal page overflow at 320 px

### Requirement: The post contract checks the post structure

The post contract check SHALL fail for any built post that does not have exactly one H1, that lacks the related links block with at least one link, or whose closing section does not link to the booking schedule, naming the failed rule.

#### Scenario: Valid post passes

- **WHEN** the contract is computed for a post with one H1, a related links block with links and a closing section linking to the booking schedule
- **THEN** it returns the same contract fields as before (title, description, canonical, Article and BreadcrumbList, body text and links)

#### Scenario: H1 count is wrong

- **WHEN** a post has no H1 or more than one
- **THEN** the check fails reporting that exactly one H1 is required

#### Scenario: Related links block missing

- **WHEN** a post has no related links block, or the block has no link
- **THEN** the check fails reporting the related links block is not found

#### Scenario: Closing without booking link

- **WHEN** a post has no closing section, or its closing section has no link to the booking schedule
- **THEN** the check fails reporting the closing booking link is not found

### Requirement: A post may set a cover image with required alt text

The blog collection schema SHALL accept an optional `cover` object with exactly two keys: `src`, an image processed by the Astro image pipeline (a file under `src/assets/blog/`), and `alt`, a non-empty string after trimming. A post that sets `cover` without `alt`, with an empty `alt`, or with an unknown key inside `cover` SHALL fail the build. The former `image` string field SHALL no longer exist. Posts without `cover` SHALL validate as today.

#### Scenario: Cover without alt

- **WHEN** a post frontmatter sets `cover.src` and no `cover.alt`
- **THEN** schema validation fails and `pnpm build` stops

#### Scenario: Blank alt

- **WHEN** `cover.alt` is an empty string or only spaces
- **THEN** schema validation fails

#### Scenario: No cover

- **WHEN** a post sets no `cover`
- **THEN** validation passes with the same fields as before (title, description, pubDate, updatedDate, tags, draft)

### Requirement: The post renders its cover without layout shift

When a post sets `cover`, `BlogPostLayout` SHALL render one `figure.post-cover` between the post header and `data-post-body`, holding a `<picture>` with AVIF and WebP sources and an `img[data-post-cover]` with `alt` from `cover.alt`, explicit `width` and `height`, `loading="eager"` and `fetchpriority="high"`, styled with the ink template tokens. The generated cover files and the share JPEG SHALL be encoded at quality 60. Without `cover`, the post markup SHALL stay identical to today.

#### Scenario: Post with a cover

- **WHEN** a fixture post with a 1600x900 cover and alt "Mostrador de una tienda en Sevilla" is built
- **THEN** its page has one `figure.post-cover` between the header and `[data-post-body]`, with `source[type="image/avif"]`, `source[type="image/webp"]` and an `img[data-post-cover]` with that alt, numeric `width` and `height`, `loading="eager"` and `fetchpriority="high"`

#### Scenario: Post without a cover

- **WHEN** a post without `cover` is built
- **THEN** its page has no `figure.post-cover`, no `picture` and no `data-post-cover`

#### Scenario: Cover encoding quality

- **WHEN** the layout renders a cover
- **THEN** the `<Picture>` and the share image generated with `getImage()` both use quality 60

### Requirement: The cover build guard checks alt, dimensions and weight

`scripts/check-seo-25.mjs`, run by `pnpm check:seo:dist`, SHALL fail for a built post when its cover image has a missing or blank `alt`, lacks `width` or `height`, its `figure.post-cover` holds no cover image, a cover file (sources, image, or og:image under `/_astro/`) is missing from `dist/`, or the largest cover file exceeds 102400 bytes. It SHALL pass when no post has a cover.

#### Scenario: Oversized cover file

- **WHEN** one generated cover file of a post is 150 KB
- **THEN** `check-seo-25` exits 1 naming the post and the file

#### Scenario: Missing alt in built HTML

- **WHEN** a built cover image has `alt=""`
- **THEN** `check-seo-25` exits 1 naming the post

#### Scenario: No covers yet

- **WHEN** no built post has a cover
- **THEN** `check-seo-25` exits 0 and reports 0 covers checked

### Requirement: The cover drives the post share image

When a post sets `cover`, its `og:image`, `twitter:image` and Article `image` SHALL be the same absolute URL of a 1200 px wide JPEG generated from the cover under `/_astro/`. When it sets no `cover`, they SHALL stay the absolute URL of `SITE.defaultOgImage`.

#### Scenario: Cover drives the share image

- **WHEN** a fixture post with a cover is built
- **THEN** `og:image`, `twitter:image` and the Article `image` are the same absolute `https://nuriaromero.dev/_astro/...jpg` URL

#### Scenario: Fallback share image

- **WHEN** a post without a cover is built
- **THEN** `og:image`, `twitter:image` and the Article `image` equal the absolute URL of `SITE.defaultOgImage`, as before

### Requirement: Every published post carries a sourced cover

Each published post SHALL set a cover file under `src/assets/blog/` named after its slug, cropped to 16:9 and at least 1280 px wide, with a Spanish alt that describes the image in one phrase rather than listing keywords. `src/assets/blog/credits.json` SHALL record for each cover its origin, generation date and crop. Covers MUST NOT show recognisable faces, brands, logos or readable signs.

#### Scenario: The four existing posts

- **WHEN** the site is built
- **THEN** the Google Maps, price, restaurant and GEO posts each render a `figure.post-cover` with their own image and alt, and their og:image and `Article.image` point to that cover

#### Scenario: Cover sources are recorded

- **WHEN** `credits.json` is read
- **THEN** it has exactly one entry per cover file, each with `origin`, `libraryId`, `source`, `generatedAt` and `crop`, and no entry without a file

#### Scenario: Alt describes the image

- **WHEN** a post's cover alt is read
- **THEN** it has between 5 and 20 words, differs from the post title and contains at most one comma

#### Scenario: Covers pass the weight guard

- **WHEN** `pnpm check:seo:dist` runs after the build
- **THEN** `check-seo-25` reports 4 covers checked and no failure

#### Scenario: Dates unchanged

- **WHEN** the covers are added
- **THEN** no post's `pubDate` or `updatedDate` changes, so its `dateModified` stays the same

### Requirement: Each published post links to Google preferred sources

Every blog post SHALL render, inside its `article` right after `[data-post-body]` and with or without related links, one link marked `data-preferred-source` reading "Añádenos como fuente preferida en Google" to `preferredSourceUrl` from `src/data/site.ts`. It SHALL open in a new tab as the other external links of the site do. It MUST NOT load anything from Google, change the CSP or emit an analytics event.

#### Scenario: Link right after the body, inside the article

- **WHEN** a built published post is read
- **THEN** its `article` holds one `a[data-preferred-source]` reading "Añádenos como fuente preferida en Google" with `href="https://www.google.com/preferences/source?q=nuriaromero.dev"`, placed after the closing of `[data-post-body]` and before the related links section

#### Scenario: Post without related links

- **WHEN** a post whose URL has no entry in `internalLinksBySource` is rendered
- **THEN** the preferred source link is still rendered inside its `article`, because the link is outside the `relatedLinks.length > 0` condition

#### Scenario: Keyboard and screen reader

- **WHEN** a keyboard user tabs through the end of the post and presses Enter on the link
- **THEN** the link receives focus with a visible outline, opens Google in a new tab (`target="_blank"`), and its accessible name ends with "(se abre en una pestaña nueva)" from an `sr-only` span, as the review link of the contact form

#### Scenario: Google gets no opener or referrer

- **WHEN** the link markup is read
- **THEN** it has `rel="noopener noreferrer"`, as the other external links of the site

#### Scenario: Nothing is loaded from Google and nothing is tracked

- **WHEN** the change is built
- **THEN** the marked link holds only text (no `img`), no page has a `script`, `iframe` or `img` whose `src` points to `news.google.com` or `www.google.com/preferences`, `public/_headers` is unchanged, and `analyticsEventForLink` returns `null` for `preferredSourceUrl`

#### Scenario: Post body baseline unchanged

- **WHEN** the post contract check compares each built post with the baseline
- **THEN** the body text and body links are identical, because the link sits outside `[data-post-body]`, and no file under `src/content/blog/` is modified

### Requirement: A build guard checks the preferred source link

The template test SHALL fail when the marked link disappears or its URL changes. `scripts/check-seo-27.mjs`, run by `pnpm check:seo:dist`, SHALL fail, naming the page, when a published post does not have exactly one `[data-preferred-source]` link to `preferredSourceUrl` or any built page contains `news.google.com/swg`. Draft preview pages SHALL be skipped.

#### Scenario: Template test catches a missing or changed link

- **WHEN** the `data-preferred-source` link is removed from `BlogPostLayout.astro`, or `preferredSourceUrl` is changed to another URL
- **THEN** `node --test tests/blog-post-template.test.js` fails

#### Scenario: Published post without the link

- **WHEN** `preferredSourceFailures` receives a published post page with no `[data-preferred-source]` link
- **THEN** it returns one failure naming the post route and "exactly one preferred source link"

#### Scenario: Post with two marked links

- **WHEN** a published post page has two `[data-preferred-source]` links
- **THEN** the contract returns one failure naming the route and the count 2

#### Scenario: Marked link with another URL

- **WHEN** the marked link of a post has an `href` other than `preferredSourceUrl`
- **THEN** the contract returns one failure naming the route and the wrong `href`

#### Scenario: Google button library on any page

- **WHEN** any built page, blog or not, contains `news.google.com/swg`
- **THEN** the contract returns one failure naming that page

#### Scenario: Draft preview page skipped

- **WHEN** a post page carries `data-draft-badge` and has no marked link
- **THEN** the contract returns no failure for it and does not count it as a checked post

#### Scenario: Build and checks green

- **WHEN** `pnpm build` and `pnpm check:seo:dist` run after the change
- **THEN** both exit 0 and `check-seo-27` reports every published post checked

### Requirement: The post title breaks a word wider than the column

The post layout SHALL style the post title (`.post-title`) with `overflow-wrap: break-word` and without hyphenation, so that at 320 and 375 px with text at 200 % the title of any post, including one published later with a word wider than the viewport, is no wider than the viewport and reads in full without editing that post. At 100 % text a title that fits SHALL render as before.

#### Scenario: Current posts at 320 and 375 px

- **WHEN** QA opens every post at 320 and 375 px with text at 200 % and runs the reflow sweep
- **THEN** no post title is wider than the viewport and every word of it is visible, on several lines if needed

#### Scenario: The rule lives in the post layout, not in the posts

- **WHEN** the long-text reflow test reads the `.post-title` rule of `src/layouts/BlogPostLayout.astro`
- **THEN** it contains `overflow-wrap: break-word` and no `hyphens` declaration, and no post Markdown file is read or changed by the test
- **AND** the test fails on the layout before this change

#### Scenario: A future post with a very long word

- **WHEN** a post is published whose title has a word wider than 320 px with text at 200 %, and QA opens it at that size
- **THEN** the title is no wider than the viewport and reads in full, with no change to that post

#### Scenario: Post titles at 100 % unchanged

- **WHEN** QA compares posts before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

### Requirement: A post table that does not fit shows where it continues

A post table wider than its column SHALL show a visual hint on each side where content is still hidden, and SHALL NOT show one on a side with nothing left to see. The hint SHALL reach at least 3:1 contrast against the ground and the card surface, MUST NOT cover table text at any scroll position, and MUST NOT add scripts, elements, focus stops or announcements. A table that fits SHALL render without any hint.

#### Scenario: Content hidden to the right

- **WHEN** a reader reaches a table that does not fit at 320 px, with text at 100 % or 200 %, and has not scrolled it
- **THEN** a hint is visible on its right side only, with at least 3:1 contrast against the ground and the card surface

#### Scenario: The hint follows the scroll position

- **WHEN** the reader scrolls that table to the middle and then to the end
- **THEN** both sides show the hint in the middle, and at the end the right hint is gone and only the left one remains

#### Scenario: A table that fits is unchanged

- **WHEN** a table fits its column, on a phone or at 1280 px
- **THEN** no hint appears and the table has the same size, position and appearance as before

#### Scenario: Text stays readable at every position

- **WHEN** a table with the hint is at the start, the middle or the end of its scroll
- **THEN** the hint lies outside the area where the cells are drawn, and the visible table text keeps at least 4.5:1 contrast

#### Scenario: Keyboard and screen reader unchanged

- **WHEN** a reader reaches the table with the keyboard or a screen reader
- **THEN** the region takes one focus stop with its visible focus ring and the same role and name as before, and the hint adds no stop and no announcement

#### Scenario: The page still does not scroll sideways

- **WHEN** any post with a table is opened at 320 px with text at 200 %
- **THEN** the page has no horizontal scroll

#### Scenario: Forced colors

- **WHEN** the system forced-colors mode is active and a table does not fit
- **THEN** the hint is visible in a system colour on the same sides, and the table and its focus ring use system colours

#### Scenario: Reduced motion

- **WHEN** the reader prefers reduced motion and a table does not fit
- **THEN** the hint is shown on the same sides, with no element moving

#### Scenario: Browser without scroll-driven animations

- **WHEN** the browser does not support scroll-driven animations
- **THEN** no hint appears and the table scrolls and reads as before
