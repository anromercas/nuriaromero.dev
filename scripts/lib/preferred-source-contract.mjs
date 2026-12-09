// NRD-353: every published post links to the Google preferred sources
// deeplink exactly once, and no page loads the Google button library or any
// script, iframe or image from Google's news or preferences hosts.

const POST_ROUTE = /^\/blog\/[^/]+\/$/;
const SWG = "news.google.com/swg";
const GOOGLE_SRC =
  /<(script|iframe|img)\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\/(?:news\.google\.com(?!\/swg)|www\.google\.com\/preferences)[^"']*["']/gi;
const MARKED_LINK = /<a\b[^>]*\bdata-preferred-source\b[^>]*>/gi;

/** @param {{ pages: { route: string, html: string }[], url: string }} input
 *  @returns {{ failures: string[], posts: number }} */
export function preferredSourceFailures({ pages, url }) {
  const failures = [];
  let posts = 0;
  for (const { route, html } of pages) {
    if (html.includes(SWG)) {
      failures.push(`${route}: page contains ${SWG}`);
    }
    for (const match of html.matchAll(GOOGLE_SRC)) {
      failures.push(`${route}: ${match[1]} loads from Google (${match[0]})`);
    }
    if (!POST_ROUTE.test(route) || html.includes("data-draft-badge")) continue;
    posts += 1;
    const links = html.match(MARKED_LINK) ?? [];
    if (links.length !== 1) {
      failures.push(
        `${route}: expected exactly one preferred source link, found ${links.length}`,
      );
      continue;
    }
    const href = links[0].match(/\bhref\s*=\s*"([^"]*)"/i)?.[1];
    if (href !== url) {
      failures.push(
        `${route}: preferred source link href is ${href ?? "missing"}, expected ${url}`,
      );
    }
  }
  return { failures, posts };
}
