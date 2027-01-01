// NRD-791: a plan card with a one-time price must say «Desde».

/** Routes whose plan cards must hold at least one one-time price. */
export const ONE_TIME_PRICE_ROUTES = [
  "/diseno-web-sevilla/",
  "/tienda-online-sevilla/",
  "/desarrollo-software-medida/",
  "/automatizaciones/",
  "/inteligencia-artificial/",
];

/** Price text of every `article.plan` card of the page. */
const planPrices = (html) =>
  [
    ...html.matchAll(
      /<article\b[^>]*\bclass="([^"]*)"[^>]*>([\s\S]*?)<\/article>/g,
    ),
  ]
    .filter(([, classes]) => classes.split(/\s+/).includes("plan"))
    .flatMap(([, , body]) => [
      ...body.matchAll(
        /<p\b[^>]*\bclass="(?:[^"]*\s)?price(?:\s[^"]*)?"[^>]*>([\s\S]*?)<\/p>/g,
      ),
    ])
    .map(([, price]) =>
      price
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;|&#160;/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );

/** Failures of one built page; each names the route and, if any, the price. */
export function priceCardFailures({ route, html }) {
  const oneTime = planPrices(html).filter((price) => !price.includes("€/mes"));
  const failures = oneTime
    .filter((price) => !price.startsWith("Desde "))
    .map(
      (price) =>
        `${route}: one-time price card "${price}" does not start with "Desde"`,
    );
  if (oneTime.length === 0 && ONE_TIME_PRICE_ROUTES.includes(route)) {
    failures.push(`${route}: no one-time price card found`);
  }
  return failures;
}
