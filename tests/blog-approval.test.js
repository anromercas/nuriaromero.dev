import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import {
  discardProblem,
  topicOriginProblem,
} from "../scripts/lib/blog-approval.mjs";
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
    ...("post" in options ? { post: options.post } : {}),
  });
const DRAFT_POST = "---\ndraft: true\n---\nBody\n";
const PUBLISHED_POST = "---\ntitle: x\n---\nBody\n";
const NO_TOPIC = {
  status: "aprobado",
  entries: [{ date: "2027-02-02", slug: null, noTopic: true }],
};
const TAKEN = {
  status: "aprobado",
  entries: [{ date: "2027-02-02", slug: "otro-slug" }],
};
const DISCARDED = ["Origen: calendario 2027-02-02", "Descartado: 2027-02-02"];

test("AC1 SCblog-pipeline-skill-12 an entry of the approved calendar with the same slug is a valid origin", () => {
  assert.equal(check(["Origen: calendario 2027-02-02"]), null);
});

test("AC1 SCblog-pipeline-skill-12 an idea the owner approved, started or published is a valid origin", () => {
  for (const id of ["idea-a", "idea-b", "idea-c"])
    assert.equal(check([`Origen: idea ${id}`]), null, id);
});

test("AC2 SCblog-pipeline-skill-4 a discarded topic is a valid origin when its date has no topic or another post and its post is a draft or missing", () => {
  for (const calendar of [NO_TOPIC, TAKEN])
    for (const post of [DRAFT_POST, null])
      assert.equal(check(DISCARDED, { calendar, post }), null);
  // without the line the same calendars are still a problem
  for (const calendar of [NO_TOPIC, TAKEN])
    assert.match(
      check(DISCARDED.slice(0, 1), { calendar, post: DRAFT_POST }),
      /2027-02-02/,
    );
  // the line must name the date of the origin, and the calendar must be approved
  assert.match(
    check(["Origen: calendario 2027-02-02", "Descartado: 2027-03-01"], {
      calendar: NO_TOPIC,
      post: DRAFT_POST,
    }),
    /2027-02-02/,
  );
  assert.match(
    check(DISCARDED, {
      calendar: { ...NO_TOPIC, status: "borrador" },
      post: DRAFT_POST,
    }),
    /calendar/i,
  );
  // an entry that is not "sin tema" and has no slug is the post with its slug deleted
  const noSlug = {
    status: "aprobado",
    entries: [{ date: "2027-02-02", slug: null }],
  };
  assert.match(
    check(DISCARDED, { calendar: noSlug, post: null }),
    /2027-02-02/,
  );
});

test("AC1 SCblog-pipeline-skill-3 a discarded date that is not in the calendar, or is another one, names the date", () => {
  const other = {
    status: "aprobado",
    entries: [{ date: "2027-03-09", slug: "otro-slug" }],
  };
  assert.match(
    check(DISCARDED, { calendar: other, post: DRAFT_POST }),
    /2027-02-02/,
  );
  assert.match(
    check(["Origen: calendario 2027-02-02", "Descartado: 2027-03-09"], {
      calendar: other,
      post: DRAFT_POST,
    }),
    /2027-02-02.*2027-03-09|2027-03-09.*2027-02-02/,
  );
  assert.match(
    check(["Origen: calendario 2027-02-02", "Descartado:"], {
      calendar: NO_TOPIC,
      post: DRAFT_POST,
    }),
    /2027-02-02/,
  );
});

test("AC3 SCblog-pipeline-skill-5 a discarded topic fails when its post is published, whatever its origin and state", () => {
  const origins = [
    ["Origen: calendario 2027-02-02"],
    ["Origen: idea idea-a"],
    ["Origen: historia NRD-404", "Modo: revisión"],
    [],
  ];
  const states = [
    "Estado: pendiente",
    "Estado: aprobado (2026-12-22)",
    "Estado: aprobado automáticamente (2026-12-22)",
  ];
  for (const origin of origins)
    for (const state of states) {
      const lines = [...origin, state, "Descartado: 2027-02-02"];
      for (const calendar of [CALENDAR, NO_TOPIC, TAKEN]) {
        assert.match(
          check(lines, { calendar, post: PUBLISHED_POST }),
          /como-aparecer-en-chatgpt/,
          lines.join(" | "),
        );
        // a caller that forgets the post cannot get a pass
        assert.ok(check(lines, { calendar }), lines.join(" | "));
      }
    }
  // no slug: nothing links the topic to its post
  assert.match(
    topicOriginProblem({
      tema: "# Tema: x\n\n- Origen: calendario 2027-02-02\n- Descartado: 2027-02-02\n",
      calendar: NO_TOPIC,
      ideas: IDEAS,
      post: DRAFT_POST,
    }),
    /Slug/,
  );
  assert.match(
    discardProblem({
      tema: "# Tema: x\n\n- Descartado: 2027-02-02\n",
      post: DRAFT_POST,
    }),
    /Slug/,
  );
});

test("AC7 SCblog-pipeline-skill-6 a discarded date that still has the slug of the post fails and names the date", () => {
  assert.match(check(DISCARDED, { post: DRAFT_POST }), /2027-02-02/);
  assert.match(check(DISCARDED, { post: null }), /2027-02-02/);
});

test("AC6 SCblog-pipeline-skill-11 a topic without the line gets the same result whatever its post", () => {
  const cases = [
    { lines: ["Origen: calendario 2027-02-02"], options: {} },
    {
      lines: ["Origen: calendario 2027-02-02"],
      options: { calendar: NO_TOPIC },
    },
    { lines: ["Origen: idea idea-a"], options: {} },
    { lines: ["Origen: idea idea-d"], options: {} },
    { lines: ["Estado: pendiente"], options: {} },
    { lines: ["Origen: historia NRD-404"], options: {} },
  ];
  for (const { lines, options } of cases) {
    const base = check(lines, options);
    for (const post of [DRAFT_POST, PUBLISHED_POST, null])
      assert.equal(check(lines, { ...options, post }), base, lines.join());
  }
  assert.equal(discardProblem({ tema: tema(["Origen: idea idea-a"]) }), null);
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
    const slug = /^- Slug:[ \t]*(\S+)/m.exec(text)?.[1];
    const postFile = new URL(`../src/content/blog/${slug}.md`, import.meta.url);
    const post = existsSync(postFile) ? readFileSync(postFile, "utf8") : null;
    assert.equal(
      topicOriginProblem({ tema: text, calendar, ideas, post }),
      null,
      name,
    );
  }
});

test("AC3 SCblog-pipeline-skill-5 every real tema.md that says it was discarded has a post that is a draft or missing", () => {
  const root = new URL("../seo/contenido/", import.meta.url);
  for (const name of readdirSync(root)) {
    const file = new URL(`${name}/tema.md`, root);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    if (!/^- Descartado:/m.test(text)) continue;
    const slug = /^- Slug:[ \t]*(\S+)/m.exec(text)?.[1];
    assert.equal(slug, name, `${name}: the slug is the name of the folder`);
    const postFile = new URL(`../src/content/blog/${slug}.md`, import.meta.url);
    const post = existsSync(postFile) ? readFileSync(postFile, "utf8") : null;
    assert.equal(discardProblem({ tema: text, post }), null, name);
  }
});
