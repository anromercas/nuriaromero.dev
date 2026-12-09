## ADDED Requirements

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
