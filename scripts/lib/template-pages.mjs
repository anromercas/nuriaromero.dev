// Pages composed from the template section components (NRD-163). Each page
// story appends its entry; scripts/check-seo-17.mjs asserts the contract on
// dist/<route>/index.html for every entry.
//   route:   pathname with trailing slash
//   keySections: optional heading ids of the key sections (what it is, who/which option,
//            price, how I work, FAQ); each must open with a 15-45 word, 1-2 sentence direct
//            answer (NRD-245)
//   service: the page must emit a Service entity in JSON-LD
//   words:   optional [min, max] visible word range of <main>, without elements marked
//            data-word-budget="exclude" (the live Google review quote of RealProof):
//            owner-controlled text only (ADR 0015)
//   listWords: instead of words, for a page that lists a growing collection (ADR 0015):
//            { min, ownMax, cardMax, cardClass }: at least min visible words in total, at most
//            ownMax outside the cards, at most cardMax in each element with class cardClass.
//            An entry declares words or listWords, never both
//   termCaps: optional { [term]: max }: visible <main> words (same exclusions as words)
//            containing the term, case and accent insensitive, must not exceed max
export const templatePages = [
  {
    route: "/seo-local-sevilla/",
    service: true,
    // NRD-520: B = 1704 words measured on the unchanged build (no reviews key), up to B + 180.
    words: [1704, 1884],
    keySections: [
      "revision-title",
      "zonas-title",
      "agencia-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/",
    words: [900, 1100],
    termCaps: { sevilla: 14 },
    service: false,
    keySections: [
      "que-hago-title",
      "consultor-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/diseno-web-sevilla/",
    // Raised from 1000-1200 on 2026-12-09: after the cut to ~1200 words Google dropped
    // the page; the landings ranking for "diseño web sevilla" run 2600-3400 words.
    words: [1850, 2150],
    service: true,
    keySections: [
      "que-incluye-title",
      "freelance-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/diseno-web-seo-la-rinconada/",
    words: [800, 1100],
    service: true,
    keySections: [
      "que-hago-title",
      "precios-title",
      "como-trabajo-title",
      "faq-title",
    ],
  },
  { route: "/contacto/", words: [150, 450], service: false },
  {
    route: "/tienda-online-sevilla/",
    words: [900, 1100],
    service: true,
    keySections: [
      "que-incluye-title",
      "plataforma-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/automatizaciones/",
    words: [700, 900],
    service: true,
    keySections: [
      "ejemplos-title",
      "que-automatizar-primero-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/desarrollo-software-medida/",
    words: [750, 1050],
    service: true,
    keySections: [
      "que-se-puede-hacer-title",
      "medida-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/inteligencia-artificial/",
    words: [750, 850],
    service: true,
    keySections: [
      "que-puede-hacer-title",
      "ia-o-chatgpt-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  {
    route: "/seo-para-ia/",
    words: [750, 850],
    service: true,
    keySections: [
      "que-trabajo-title",
      "planes-title",
      "proceso-title",
      "faq-title",
    ],
  },
  { route: "/sobre-mi/", words: [550, 600], service: false },
  { route: "/portfolio/", words: [100, 250], service: false },
  { route: "/recursos/", words: [100, 250], service: false },
  {
    route: "/blog/",
    // NRD-622: the page lists a growing collection, so it limits its own text and each
    // card, not the total. A card is an element with class post-row (src/pages/blog/index.astro).
    // If that class is renamed no card is found, all text counts as own and, with min above
    // ownMax, the check fails instead of passing silently (keep min > ownMax).
    listWords: { min: 150, ownMax: 130, cardMax: 60, cardClass: "post-row" },
    service: false,
  },
];
