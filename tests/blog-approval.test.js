import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { topicOriginProblem } from "../scripts/lib/blog-approval.mjs";
import { parseCalendar } from "../scripts/lib/blog-calendar.mjs";

const CALENDAR = parseCalendar(`# Calendario

- Estado: aprobado (2026-12-22)

## Posts

### 2027-02-02, 10:00: Cómo aparecer en ChatGPT

- Historia: NRD-517
- Slug: como-aparecer-en-chatgpt
- Búsqueda principal: como aparecer en chatgpt
`);
const DRAFT_CALENDAR = { ...CALENDAR, status: "pendiente" };
const IDEAS = {
  ideas: [
    { id: "idea-a", status: "aprobada" },
    { id: "idea-b", status: "en curso" },
    { id: "idea-c", status: "publicada" },
    { id: "idea-d", status: "propuesta" },
    { id: "idea-e", status: "rechazada" },
  ],
};
const tema = (lines, slug = "como-aparecer-en-chatgpt") =>
  `# Tema: x\n\n- Slug: ${slug}\n${lines.map((l) => `- ${l}`).join("\n")}\n`;
const check = (lines, options = {}) =>
  topicOriginProblem({
    tema: tema(lines, options.slug),
    calendar: options.calendar ?? CALENDAR,
    ideas: IDEAS,
  });

test("AC1 SCblog-pipeline-skill-12 an entry of the approved calendar with the same slug is a valid origin", () => {
  assert.equal(check(["Origen: calendario 2027-02-02"]), null);
});

test("AC1 SCblog-pipeline-skill-12 an idea the owner approved, started or published is a valid origin", () => {
  for (const id of ["idea-a", "idea-b", "idea-c"])
    assert.equal(check([`Origen: idea ${id}`]), null, id);
});

test("AC11 SCwhatsapp-automation-post-20 a discarded topic is a valid origin when its date has no topic or another post", () => {
  const discarded = ["Origen: calendario 2027-02-02", "Descartado: 2027-02-02"];
  const noTopic = {
    status: "aprobado",
    entries: [{ date: "2027-02-02", slug: null, noTopic: true }],
  };
  const taken = {
    status: "aprobado",
    entries: [{ date: "2027-02-02", slug: "otro-slug" }],
  };
  assert.equal(check(discarded, { calendar: noTopic }), null);
  assert.equal(check(discarded, { calendar: taken }), null);
  // without the line the same calendars are still a problem
  assert.match(
    check(discarded.slice(0, 1), { calendar: noTopic }),
    /2027-02-02/,
  );
  assert.match(check(discarded.slice(0, 1), { calendar: taken }), /2027-02-02/);
  // the line must name the date of the origin, and the calendar must be approved
  assert.match(
    check(["Origen: calendario 2027-02-02", "Descartado: 2027-03-01"], {
      calendar: noTopic,
    }),
    /2027-02-02/,
  );
  assert.match(
    check(discarded, { calendar: { ...noTopic, status: "borrador" } }),
    /calendar/i,
  );
});

test("AC2 SCblog-pipeline-skill-13 no origin is a problem", () => {
  assert.match(check(["Estado: pendiente"]), /Origen/);
});

test("AC2 SCblog-pipeline-skill-13 an idea still proposed or rejected is a problem that names it", () => {
  assert.match(check(["Origen: idea idea-d"]), /idea-d/);
  assert.match(check(["Origen: idea idea-e"]), /idea-e/);
  assert.match(check(["Origen: idea idea-z"]), /idea-z/);
});

test("AC2 SCblog-pipeline-skill-13 a date that is not in the calendar, another slug or a calendar not approved is a problem", () => {
  assert.match(check(["Origen: calendario 2027-03-02"]), /2027-03-02/);
  assert.match(
    check(["Origen: calendario 2027-02-02"], { slug: "otro-slug" }),
    /otro-slug|2027-02-02/,
  );
  assert.match(
    check(["Origen: calendario 2027-02-02"], { calendar: DRAFT_CALENDAR }),
    /calendar/i,
  );
});

test("AC2 SCblog-pipeline-skill-13 a value that is none of the three forms is a problem", () => {
  assert.match(check(["Origen: me lo dijo alguien"]), /Origen/);
});

test("AC11 SCblog-pipeline-skill-14 a story is an origin only in revise mode", () => {
  assert.equal(
    check([
      "Modo: revisión (publicado el 2026-07-07)",
      "Origen: historia NRD-404",
    ]),
    null,
  );
  assert.match(check(["Origen: historia NRD-404"]), /NRD-404/);
});

test("AC1 AC2 every real tema.md that says aprobado automáticamente has a valid origin", () => {
  const calendar = parseCalendar(
    readFileSync(
      new URL("../seo/contenido/calendario.md", import.meta.url),
      "utf8",
    ),
  );
  const ideas = JSON.parse(
    readFileSync(
      new URL("../seo/contenido/ideas.json", import.meta.url),
      "utf8",
    ),
  );
  const root = new URL("../seo/contenido/", import.meta.url);
  for (const name of readdirSync(root)) {
    const file = new URL(`${name}/tema.md`, root);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    if (!/^- Estado: aprobado automáticamente/m.test(text)) continue;
    assert.equal(
      topicOriginProblem({ tema: text, calendar, ideas }),
      null,
      name,
    );
  }
});
