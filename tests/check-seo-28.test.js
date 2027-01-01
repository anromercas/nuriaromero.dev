import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seoLocalQueryFailures } from "../scripts/lib/seo-local-queries-contract.mjs";

const SITE = {
  name: "Nuria Romero",
  phone: "611 812 431",
  whatsapp: "34611812431",
  address: { full: "Camino Andalucía, 426, 41309 La Rinconada, Sevilla" },
};
const TIERS = [
  {
    name: "Local",
    from: "300 €/mes + IVA",
    includes: ["Ficha de Google completa", "Vídeo-informe mensual"],
    note: "Para negocios que necesitan poner en orden su ficha.",
  },
  {
    name: "Local Pro",
    from: "500 €/mes + IVA",
    includes: ["Todo lo incluido en Local", "Páginas por servicio y zona"],
    note: "Para trabajar ficha y web como un mismo sistema.",
  },
];
const EXPERT_Q = "¿Qué hace un experto SEO en Sevilla por mi negocio?";
const EXPERT_A =
  "Revisa y mantiene tu ficha de Google, tus reseñas y, si hace falta, tu web. En mi caso lo hago yo misma cada mes, sin prometerte posiciones.";
const NAP_ANSWER =
  "Soy Nuria Romero, consultora SEO en La Rinconada: desde aquí llevo el SEO local de negocios de Sevilla.";

function page({
  h2 = "Cuánto cuesta un plan SEO local en Sevilla",
  tiers = TIERS,
  napAnswer = NAP_ANSWER,
  napName = SITE.name,
  napAddress = SITE.address.full,
  napPhone = SITE.phone,
  napTel = `tel:+${SITE.whatsapp}`,
  questions = [[EXPERT_Q, EXPERT_A]],
  jsonLdQuestions = questions,
} = {}) {
  const plans = tiers
    .map(
      (t) =>
        `<article><h3>${t.name}</h3><p class="price">${t.from}</p><ul>${t.includes.map((i) => `<li><span>${i}</span></li>`).join("")}</ul>${t.note ? `<p>${t.note}</p>` : ""}</article>`,
    )
    .join("");
  const details = questions
    .map(
      ([q, a]) =>
        `<details><summary><span class="question">${q}</span></summary><div class="answer"><p><strong>${a}</strong></p></div></details>`,
    )
    .join("");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: jsonLdQuestions.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };
  return `<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body><main>
<section id="precios" aria-labelledby="planes-title"><h2 id="planes-title">${h2}</h2><p data-direct-answer>El SEO local tiene dos planes.</p>${plans}</section>
<section>${details}</section>
<section class="nap" aria-labelledby="nap-title"><h2 id="nap-title">Consultora SEO en La Rinconada: dirección y teléfono</h2>${napAnswer ? `<p class="tpl-answer nap-answer" data-direct-answer>${napAnswer}</p>` : ""}<address><div><p class="name">${napName}</p><p>${napAddress}</p><p><a href="${napTel}">${napPhone}</a></p></div></address></section>
</main></body></html>`;
}
const run = (html) => seoLocalQueryFailures({ html, tiers: TIERS, site: SITE });
const only = (list, prefix) => list.filter((m) => m.startsWith(prefix));

test("valid page returns no failures (AC1, AC2, AC3, AC6, SCseo-local-page-1, SCseo-local-page-5, SCseo-local-page-8, SCseo-local-page-9)", () => {
  assert.deepEqual(run(page()), []);
});

test("pricing H2 without plan SEO fails AC1 (AC1, AC6, SCseo-local-page-2)", () => {
  const f = run(page({ h2: "Cuánto cuesta el SEO local en Sevilla" }));
  assert.equal(only(f, "AC1").length, 1);
  assert.match(f[0], /plan SEO/);
});

test("pricing section missing a tier price or item fails AC1 (AC1, AC6, SCseo-local-page-2, SCseo-local-page-12)", () => {
  const changed = TIERS.map((t, i) =>
    i === 0 ? { ...t, from: "250 €/mes + IVA" } : t,
  );
  const f = run(page({ tiers: changed }));
  assert.ok(only(f, "AC1").some((m) => m.includes("300 €/mes + IVA")));
  const noItem = TIERS.map((t, i) =>
    i === 1 ? { ...t, includes: t.includes.slice(0, 1) } : t,
  );
  assert.ok(
    only(run(page({ tiers: noItem })), "AC1").some((m) =>
      m.includes("Páginas por servicio y zona"),
    ),
  );
});

test("NAP without the direct answer fails AC2 (AC2, AC6, SCseo-local-page-6)", () => {
  assert.equal(only(run(page({ napAnswer: "" })), "AC2").length, 1);
  assert.equal(
    only(run(page({ napAnswer: "Soy Nuria Romero, de Sevilla." })), "AC2")
      .length,
    1,
  );
});

test("NAP with another phone or address fails AC2 (AC2, AC6, SCseo-local-page-13)", () => {
  assert.ok(only(run(page({ napPhone: "600 000 000" })), "AC2").length >= 1);
  assert.ok(only(run(page({ napTel: "tel:+34600000000" })), "AC2").length >= 1);
  assert.ok(only(run(page({ napAddress: "Otra calle 1" })), "AC2").length >= 1);
  assert.ok(only(run(page({ napName: "Otra Persona" })), "AC2").length >= 1);
});

test("NAP accepts the masculine consultor SEO en La Rinconada (AC2, SCseo-local-page-5)", () => {
  assert.deepEqual(
    run(
      page({ napAnswer: "Soy consultor SEO en La Rinconada, Nuria Romero." }),
    ),
    [],
  );
});

test("zero or two experto questions fail AC3 (AC3, AC6, SCseo-local-page-9, SCseo-local-page-14)", () => {
  assert.equal(
    only(
      run(page({ questions: [["¿Qué es el SEO local?", "Es trabajo."]] })),
      "AC3",
    ).length >= 1,
    true,
  );
  const two = [
    [EXPERT_Q, EXPERT_A],
    ["¿Y un experto SEO en Sevilla cobra más?", "Depende."],
  ];
  assert.ok(only(run(page({ questions: two })), "AC3").length >= 1);
});

test("answer over 60 words or with consultor SEO en Sevilla fails AC3 (AC3, AC6, SCseo-local-page-9, SCseo-local-page-14)", () => {
  const long = Array.from({ length: 61 }, () => "palabra").join(" ");
  assert.ok(
    only(run(page({ questions: [[EXPERT_Q, long]] })), "AC3").length >= 1,
  );
  const home = "Soy consultor SEO en Sevilla y lo hago yo.";
  assert.ok(
    only(run(page({ questions: [[EXPERT_Q, home]] })), "AC3").length >= 1,
  );
  const sixty = Array.from({ length: 60 }, () => "palabra").join(" ");
  assert.deepEqual(
    only(run(page({ questions: [[EXPERT_Q, sixty]] })), "AC3"),
    [],
  );
});

test("question missing from FAQPage JSON-LD fails AC3 (AC3, AC6, SCseo-local-page-9, SCseo-local-page-14)", () => {
  const f = run(
    page({ jsonLdQuestions: [["¿Qué es el SEO local?", "Es trabajo."]] }),
  );
  assert.ok(only(f, "AC3").some((m) => /JSON-LD/.test(m)));
});

test("the experto question must be the last visible one (AC3, SCseo-local-page-8)", () => {
  const qs = [
    [EXPERT_Q, EXPERT_A],
    ["¿Qué es el SEO local?", "Es trabajo."],
  ];
  assert.ok(
    only(run(page({ questions: qs })), "AC3").some((m) => /last/.test(m)),
  );
});

test("NAP answer that promises a position fails AC2 (AC2, SCseo-local-page-5)", () => {
  const promise =
    "Soy Nuria Romero, consultora SEO en La Rinconada: te garantizo la primera posición.";
  assert.ok(only(run(page({ napAnswer: promise })), "AC2").length >= 1);
});

test("NAP answer with consultor SEO en Sevilla fails AC2 naming the NAP section (AC1, AC3, SCseo-local-page-1)", () => {
  const f = run(
    page({
      napAnswer:
        "Soy Nuria Romero, consultora SEO en La Rinconada y consultor SEO en Sevilla.",
    }),
  );
  assert.equal(f.length, 1);
  assert.match(f[0], /^AC2/);
  assert.match(f[0], /NAP section \(nap-title\)/);
  assert.match(f[0], /must not contain/);
});

test("NAP answer with consultora SEO en Sevilla fails AC2 naming the NAP section (AC4, AC3, SCseo-local-page-2)", () => {
  const f = run(
    page({
      napAnswer:
        "Soy Nuria Romero, consultora SEO en La Rinconada y consultora SEO en Sevilla.",
    }),
  );
  assert.equal(f.length, 1);
  assert.match(f[0], /^AC2/);
  assert.match(f[0], /NAP section \(nap-title\)/);
  assert.match(f[0], /must not contain/);
});

test("published NAP answer passes unchanged (AC2, SCseo-local-page-3)", () => {
  const html = page({
    napAnswer:
      "Soy Nuria Romero, consultora SEO en La Rinconada: desde aquí llevo el SEO local de negocios de Sevilla y de los municipios cercanos.",
  });
  assert.deepEqual(run(html), []);
});

test("home term outside the NAP answer does not fail (AC5, SCseo-local-page-4)", () => {
  const html = page().replace(
    '<section class="nap"',
    '<section><p>Soy Nuria Romero, <a href="/">consultor SEO en Sevilla</a>, y llevo tu SEO local mes a mes.</p></section><section class="nap"',
  );
  assert.deepEqual(run(html), []);
});

test("visible answer differing from the FAQPage JSON-LD answer fails AC3 (AC3, SCseo-local-page-9, SCseo-local-page-14)", () => {
  const f = run(
    page({
      questions: [[EXPERT_Q, EXPERT_A]],
      jsonLdQuestions: [[EXPERT_Q, "Otra respuesta distinta."]],
    }),
  );
  assert.ok(only(f, "AC3").some((m) => /differs from the visible/.test(m)));
});

test("nested section inside the pricing section is read whole (AC3, SCseo-local-page-1)", () => {
  const html = page().replace(
    "<p data-direct-answer>El SEO local tiene dos planes.</p>",
    "<p data-direct-answer>El SEO local tiene dos planes.</p><section><p>Detalle</p></section>",
  );
  assert.notEqual(html, page());
  assert.deepEqual(run(html), []);
});

test("nested section inside the NAP section is read whole (AC3, SCseo-local-page-1)", () => {
  const html = page().replace(
    "<address>",
    "<section><p>Nota</p></section><address>",
  );
  assert.notEqual(html, page());
  assert.deepEqual(run(html), []);
});

test("unclosed pricing section fails naming it (AC5, SCseo-local-page-2)", () => {
  const html = page().replace(
    "</section>\n<section><details>",
    "\n<section><details>",
  );
  assert.notEqual(html, page());
  const f = only(run(html), "AC1");
  assert.equal(f.length, 1);
  assert.match(f[0], /#precios has no closing <\/section>/);
});

test("unclosed NAP section fails naming it (AC5, SCseo-local-page-2)", () => {
  const html = page().replace("</address></section>", "</address>");
  assert.notEqual(html, page());
  const f = only(run(html), "AC2");
  assert.equal(f.length, 1);
  assert.match(f[0], /nap-title\) has no closing <\/section>/);
});

test("pricing section inside a container section reads only the pricing section (AC6, SCseo-local-page-3)", () => {
  const tiers = TIERS.map((t, i) =>
    i === 1 ? { ...t, includes: t.includes.slice(0, 1) } : t,
  );
  const html = page({ tiers })
    .replace(
      '<section id="precios"',
      '<section class="band"><section id="precios"',
    )
    .replace(
      "</section>\n<section><details>",
      "</section><p>Páginas por servicio y zona</p></section>\n<section><details>",
    );
  assert.notEqual(html, page({ tiers }));
  assert.ok(
    only(run(html), "AC1").some((m) =>
      m.includes("Páginas por servicio y zona"),
    ),
  );
});

test("NAP section inside a container section reads only the NAP section (AC6, SCseo-local-page-3)", () => {
  const base = page();
  const address = base.match(/<address>[\s\S]*?<\/address>/)[0];
  const html = base
    .replace(address, "")
    .replace(
      '<section class="nap"',
      '<section class="section"><section class="nap"',
    )
    .replace("</section>\n</main>", `</section>${address}</section>\n</main>`);
  assert.notEqual(html, base);
  assert.ok(only(run(html), "AC2").some((m) => /address block misses/.test(m)));
});

// Inside a container the inner close and the container close are the same
// text: one </section> for two opens. Only the unbalanced count tells.
const UNCLOSED_PRICING =
  "AC1 pricing section #precios has no closing </section>";
const UNCLOSED_NAP = "AC2 NAP section (nap-title) has no closing </section>";

test("unclosed section inside a container fails both sections (AC5, SCseo-local-page-2, SCseo-local-page-7)", () => {
  const base = page();
  const pricingInContainer = base.replace(
    '<section id="precios"',
    '<section class="band"><section id="precios"',
  );
  const napInContainer = base.replace(
    '<section class="nap"',
    '<section class="section"><section class="nap"',
  );
  for (const html of [pricingInContainer, napInContainer]) {
    assert.notEqual(html, base);
    const f = run(html);
    assert.ok(f.includes(UNCLOSED_PRICING), f.join("\n"));
    assert.ok(f.includes(UNCLOSED_NAP), f.join("\n"));
  }
});

test("surplus section close fails both sections (AC5, SCseo-local-page-8)", () => {
  const base = page();
  const html = base.replace("\n</main>", "</section>\n</main>");
  assert.notEqual(html, base);
  const f = run(html);
  assert.ok(f.includes(UNCLOSED_PRICING), f.join("\n"));
  assert.ok(f.includes(UNCLOSED_NAP), f.join("\n"));
});

const HOME_FORMS = [
  "consultora SEO en Sevilla",
  "consultores SEO en Sevilla",
  "consultoras SEO en Sevilla",
  "Consultor de SEO en Sevilla",
];

test("every form of the home term in the experto answer fails AC3 showing the phrase (NRD-557 AC1 AC4 SCseo-local-page-4)", () => {
  for (const phrase of HOME_FORMS) {
    const answer = `Soy ${phrase} y lo hago yo.`;
    const f = run(page({ questions: [[EXPERT_Q, answer]] }));
    assert.equal(f.length, 1, phrase);
    assert.match(f[0], /^AC3/, phrase);
    assert.ok(f[0].includes(phrase), `${phrase}: ${f[0]}`);
  }
});

test("every form of the home term anywhere in the NAP block fails AC2 showing the phrase (NRD-557 AC2 AC4 SCseo-local-page-9)", () => {
  const spots = {
    heading: (html, p) =>
      html.replace(
        "dirección y teléfono</h2>",
        `dirección y teléfono, ${p}</h2>`,
      ),
    address: (html, p) =>
      html.replace(SITE.address.full, `${SITE.address.full} ${p}`),
    maps: (html, p) =>
      html.replace(
        "</div></address>",
        `<p><a href="https://maps.example/x">${p}</a></p></div></address>`,
      ),
    paragraph: (html, p) =>
      html.replace("</address></section>", `</address><p>${p}</p></section>`),
  };
  for (const phrase of [...HOME_FORMS, "consultor SEO en Sevilla"]) {
    for (const [spot, inject] of Object.entries(spots)) {
      const f = run(inject(page(), phrase));
      assert.equal(f.length, 1, `${spot} ${phrase}: ${f.join(" | ")}`);
      assert.match(f[0], /^AC2/);
      assert.match(f[0], /NAP section \(nap-title\)/);
      assert.ok(f[0].includes(phrase), `${spot} ${phrase}: ${f[0]}`);
    }
  }
});

test("home term in the NAP direct answer fails showing the phrase (NRD-557 AC2 SCseo-local-page-5 SCseo-local-page-6)", () => {
  for (const phrase of [
    "consultor SEO en Sevilla",
    "consultora SEO en Sevilla",
  ]) {
    const f = run(
      page({
        napAnswer: `Soy Nuria Romero, consultora SEO en La Rinconada y ${phrase}.`,
      }),
    );
    assert.equal(f.length, 1, phrase);
    assert.match(f[0], /NAP section \(nap-title\)/);
    assert.ok(f[0].includes(phrase), f[0]);
  }
});

test("home term only in an aria-label of the NAP block gives no failure (NRD-557 AC2 SCseo-local-page-10)", () => {
  const html = page().replace(
    "<address>",
    '<address aria-label="consultora SEO en Sevilla">',
  );
  assert.deepEqual(run(html), []);
});

test("home link outside the NAP block and the experto answer gives no failure (NRD-557 AC5 SCseo-local-page-8)", () => {
  const html = page().replace(
    '<section class="nap"',
    '<section><p><a href="/">consultor SEO en Sevilla</a></p></section><section class="nap"',
  );
  assert.deepEqual(run(html), []);
});

test("published NAP answer and the real experto entry give no failure (NRD-557 AC3 SCseo-local-page-7)", () => {
  const services = readFileSync("src/data/services.ts", "utf8");
  const at = services.indexOf(EXPERT_Q);
  assert.ok(at > 0, "real experto entry not found");
  const real = /a:\s*\n?\s*"([^"]+)"/.exec(services.slice(at, at + 1500));
  assert.ok(real, "real experto answer not found");
  const html = page({
    napAnswer:
      "Soy Nuria Romero, consultora SEO en La Rinconada: desde aquí llevo el SEO local de negocios de Sevilla y de los municipios cercanos.",
    questions: [[EXPERT_Q, real[1]]],
  });
  assert.deepEqual(run(html), []);
});
