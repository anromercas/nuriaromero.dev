import { defineMiddleware } from "astro:middleware";
import { keepBodyPricesTogether } from "@/lib/price-text";

// Joins every price figure and its euro sign in the body text of rendered HTML
// pages, blog posts included (NRD-579, NRD-592, ADR 0023). Head, attributes,
// scripts and styles stay as they are. Only responses with content that declare
// text/html change; any other comes out as it came (NRD-611). A changed page
// keeps its status and headers, and a declared size is corrected to the new bytes.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.body) return response;
  if (!response.headers.get("content-type")?.includes("text/html")) {
    return response;
  }

  const body = new TextEncoder().encode(
    keepBodyPricesTogether(await response.text()),
  );
  const headers = new Headers(response.headers);
  if (headers.has("content-length")) {
    headers.set("content-length", String(body.byteLength));
  }
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
