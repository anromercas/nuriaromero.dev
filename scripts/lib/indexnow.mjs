// IndexNow helpers (NRD-321). The key is public by design: search engines verify it by
// reading https://<host>/<key>.txt, which lives in public/. Submitting to the shared
// endpoint notifies Bing and the other IndexNow engines at once.

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

// IndexNow spec: 8 to 128 characters, letters, digits and dashes.
export function isValidKey(key) {
  return typeof key === "string" && /^[A-Za-z0-9-]{8,128}$/.test(key);
}

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

export function sitemapLocs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, loc]) =>
    loc.replace(/&(amp|lt|gt|quot|apos);/g, (entity) => ENTITIES[entity]),
  );
}

export function buildPayload({ site, key, urls }) {
  if (!isValidKey(key))
    throw new Error(`invalid IndexNow key: ${JSON.stringify(key)}`);
  const origin = new URL(site).origin;
  const urlList = [...new Set(urls)].filter((url) => {
    try {
      return new URL(url).origin === origin;
    } catch {
      return false;
    }
  });
  if (urlList.length === 0) throw new Error(`no URL of ${origin} to submit`);
  return {
    host: new URL(site).host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList,
  };
}

// Follows a sitemap index one level down; a plain url set is returned as is.
export async function collectUrls(sitemapUrl, fetchText) {
  const xml = await fetchText(sitemapUrl);
  const locs = sitemapLocs(xml);
  if (!/<sitemapindex[\s>]/.test(xml)) return locs;
  const urls = [];
  for (const child of locs) urls.push(...sitemapLocs(await fetchText(child)));
  return urls;
}
