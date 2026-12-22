import { defineMiddleware } from "astro:middleware";
import { keepBodyPricesTogether } from "@/lib/price-text";

// Joins every price figure and its euro sign in the body text of rendered HTML
// pages, blog posts included (NRD-579, NRD-592, ADR 0023). Head, attributes, scripts and styles stay as they are.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  const type = response.headers.get("content-type");
  if (type && !type.includes("text/html")) return response;

  const html = await response.text();
  return new Response(keepBodyPricesTogether(html), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
});
