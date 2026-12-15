import { defineMiddleware } from "astro:middleware";
import { keepBodyPricesTogether, keepsPricesOn } from "@/lib/price-text";

// Joins every price figure and its euro sign in the body text of rendered HTML
// pages (NRD-579, ADR 0023). Head, attributes, scripts and styles stay as they are.
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!keepsPricesOn(context.url.pathname)) return response;
  const type = response.headers.get("content-type");
  if (type && !type.includes("text/html")) return response;

  const html = await response.text();
  return new Response(keepBodyPricesTogether(html), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
});
