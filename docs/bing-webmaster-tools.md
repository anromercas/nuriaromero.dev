# Bing Webmaster Tools and IndexNow

Record for NRD-321. ChatGPT search and Copilot rely on the Bing index, so the site is registered in Bing Webmaster Tools and notifies changes through IndexNow.

## Property

- Property: `https://nuriaromero.dev/`, added on 2026-12-09.
- Account: Bing Webmaster Tools signed in with the nuriaromero.dev Google account.
- Verification method: imported from Google Search Console (Bing trusts the Search Console verification; no meta tag, file or DNS record). Bing holds read-only access to Search Console (`webmasters.readonly`), which it uses to keep the verification valid. Revoking that access in the Google account may unverify the property.
- Only nuriaromero.dev was imported; other Search Console properties (client sites) were left out on purpose.
- Sitemap submitted: `https://nuriaromero.dev/sitemap-index.xml` (also declared in `robots.txt`).
- URL inspection on 2026-12-09: `/`, `/seo-local-sevilla/` and `/diseno-web-sevilla/` indexed, no SEO/GEO issues.

## IndexNow

- Key file: `public/1c649affb26ed4bcccf0848d3d976c7d.txt`, served at `https://nuriaromero.dev/1c649affb26ed4bcccf0848d3d976c7d.txt`. The key is public by design: engines verify ownership by reading that file. There must be exactly one key file in `public/` (`tests/indexnow.test.js`).
- Submit after a deploy that adds or changes pages:
  - every URL of the live sitemap: `pnpm seo:indexnow`
  - specific pages: `pnpm seo:indexnow https://nuriaromero.dev/blog/<slug>/`
  - preview without sending: `pnpm seo:indexnow --dry-run`
- The script posts to `https://api.indexnow.org/indexnow`, which shares the submission with Bing and the other IndexNow engines. HTTP 200 or 202 means accepted; 403 means the key file is not live yet.
- Rotating the key: replace the file in `public/` (name and content must match), deploy, then submit again.
