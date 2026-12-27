import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lintOutline } from "../scripts/lib/outline-lint.mjs";
import { requirementText } from "./helpers/spec-requirement.mjs";

const repoRoot = new URL("../", import.meta.url).pathname;
const skillDir = ".claude/skills/blog-pipeline";
const read = (path) => readFileSync(join(repoRoot, path), "utf8");
const skill = () => read(`${skillDir}/SKILL.md`);

test("frontmatter has name blog-pipeline and a description", () => {
  const match = skill().match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, "SKILL.md needs YAML frontmatter");
  assert.match(match[1], /^name: blog-pipeline$/m);
  assert.match(match[1], /^description: \S.+$/m);
});

const STEPS_1_TO_4 = () => {
  const text = skill();
  return text.slice(text.indexOf("## Step 1"), text.indexOf("## Step 5"));
};
const STEP_5 = () => {
  const text = skill();
  return text.slice(
    text.indexOf("## Step 5"),
    text.indexOf("## Revise mode (published post)"),
  );
};

test("AC1 SCblog-pipeline-skill-1 SCblog-pipeline-skill-18 the single approval is in step 5 and steps 1 to 4 have no stop", () => {
  assert.ok(STEP_5().includes("Aprobación única (post terminado)"));
  const early = STEPS_1_TO_4();
  assert.doesNotMatch(early, /Stop:/);
  for (const old of [
    "Aprobación 1 (tema)",
    "Aprobación 2 (esquema)",
    "Aprobación 3 (portada)",
    "Aprobación 4 (borrador)",
    "Aprobación 5 (publicación)",
  ])
    assert.ok(!skill().includes(old), `${old} is gone`);
});

test("AC3 SCblog-pipeline-skill-2 each automatic step says which line records its approval and its date", () => {
  const text = skill();
  const topic = text.slice(
    text.indexOf("## Step 1"),
    text.indexOf("## Step 2"),
  );
  const outline = text.slice(
    text.indexOf("## Step 2"),
    text.indexOf("## Step 3"),
  );
  const cover = text.slice(
    text.indexOf("## Step 3"),
    text.indexOf("## Step 4"),
  );
  const draft = text.slice(
    text.indexOf("## Step 4"),
    text.indexOf("## Step 5"),
  );
  assert.match(
    topic,
    /`- Estado: aprobado automáticamente \(<fecha>\)` in `tema\.md`/,
  );
  assert.match(
    outline,
    /`- Estado: aprobado automáticamente \(<fecha>\)` in `esquema\.md`/,
  );
  assert.match(cover, /`\| aprobada automáticamente \(<fecha>\)`/);
  assert.match(
    draft,
    /`- Borrador: aprobado automáticamente \(<fecha>\)` in `esquema\.md`/,
  );
  assert.match(text, /Never write `aprobado \(<date>\)`/);
});

test("the skill names the scripts, the voice guide and the artifacts", () => {
  const text = skill();
  for (const needle of [
    "scripts/blog-shortlist.mjs",
    "scripts/blog-outline-lint.mjs",
    "scripts/blog-scaffold.mjs",
    "scripts/blog-word-count.mjs",
    "docs/blog-voice.md",
    "seo/contenido/<slug>/tema.md",
    "seo/contenido/<slug>/esquema.md",
  ]) {
    assert.ok(text.includes(needle), `${needle} not named in SKILL.md`);
  }
});

test("AC1 SCblog-pipeline-skill-6 SCblog-pipeline-skill-9 no draft flip, and only step 5 removes the draft line, before the notice", () => {
  const text = skill();
  assert.doesNotMatch(text, /draft:\s*false/);
  const early = text.slice(
    text.indexOf("## Step 1"),
    text.indexOf("## Step 5"),
  );
  assert.doesNotMatch(early, /remove the `draft: true`/);
  const five = STEP_5();
  assert.match(five, /Remove the `draft: true` line/);
  assert.ok(
    five.indexOf("Remove the `draft: true` line") <
      five.indexOf("scripts/blog-approval-notice.mjs"),
    "the line is removed before the notice",
  );
  assert.match(five, /No other step touches the draft line/);
});

test("the publish label is named, owner-only, and never added by the skill", () => {
  const text = skill();
  assert.match(
    text,
    /Only the owner applies `publish-approved`; the skill never adds it\./,
  );
  assert.doesNotMatch(text, /gh pr edit/);
  assert.doesNotMatch(text, /draft:\s*false/);
  assert.match(
    read("docs/designs/NRD-327-blog-content-pipeline.md"),
    /publish-approved/,
  );
});

test("templates/esquema.md passes the outline lint", () => {
  const template = read(`${skillDir}/templates/esquema.md`);
  assert.deepEqual(lintOutline(template.replaceAll("<slug>", "mi-tema")), {
    ok: true,
    errors: [],
  });
  assert.match(template, /^- Estado: pendiente$/m);
  assert.match(template, /^- Portada:\s*$/m);
});

test("templates/tema.md has the topic fields", () => {
  const template = read(`${skillDir}/templates/tema.md`);
  for (const field of [
    "Slug",
    "Pregunta",
    "Palabra clave",
    "Intención",
    "Volumen",
    "Pilar",
    "Página destino",
    "Fuentes",
  ]) {
    assert.match(template, new RegExp(`^- ${field}:`, "m"), field);
  }
  assert.match(template, /^- Estado: pendiente$/m);
});

// Scaffold command exactly as written in the marked block of SKILL.md.
const SAMPLE = {
  slug: "mi-tema",
  title: "Mi tema de prueba",
  description: "Descripción de prueba.",
  date: "2026-11-24",
  cover: "mi-tema.jpg",
  alt: "Imagen de prueba",
  tags: "seo local,google",
};

function scaffoldArgv(root) {
  const block = skill().match(
    /<!-- blog-pipeline:scaffold -->\s*```bash\n([\s\S]*?)\n```/,
  );
  assert.ok(block, "marked scaffold block not found");
  const filled = block[1].replace(/<(\w+)>/g, (_, key) => {
    assert.ok(key in SAMPLE, `unknown placeholder <${key}>`);
    return SAMPLE[key];
  });
  const argv = [...filled.matchAll(/"([^"]*)"|(\S+)/g)].map(
    (m) => m[1] ?? m[2],
  );
  assert.equal(argv[0], "node");
  return [...argv.slice(1), "--root", root];
}

async function sandbox(status) {
  const root = await mkdtemp(join(tmpdir(), "nrd-skill-"));
  await mkdir(join(root, "src/assets/blog"), { recursive: true });
  await mkdir(join(root, "src/content/blog"), { recursive: true });
  await mkdir(join(root, "seo/contenido", SAMPLE.slug), { recursive: true });
  await writeFile(join(root, "src/assets/blog", SAMPLE.cover), "x");
  const outline = read(`${skillDir}/templates/esquema.md`)
    .replaceAll("<slug>", SAMPLE.slug)
    .replace("Estado: pendiente", `Estado: ${status}`);
  await writeFile(
    join(root, "seo/contenido", SAMPLE.slug, "esquema.md"),
    outline,
  );
  return root;
}

test("scaffold block as written yields draft: true with an approved outline", async () => {
  const root = await sandbox("aprobado (2026-11-24)");
  try {
    const r = spawnSync(process.execPath, scaffoldArgv(root), {
      cwd: repoRoot,
    });
    assert.equal(r.status, 0, r.stderr.toString());
    const post = readFileSync(
      join(root, "src/content/blog", `${SAMPLE.slug}.md`),
      "utf8",
    );
    assert.match(post, /^draft: true$/m);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("scaffold block writes nothing with a pending outline", async () => {
  const root = await sandbox("pendiente");
  try {
    const r = spawnSync(process.execPath, scaffoldArgv(root), {
      cwd: repoRoot,
    });
    assert.equal(r.status, 1);
    assert.equal(
      existsSync(join(root, "src/content/blog", `${SAMPLE.slug}.md`)),
      false,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("step 0 records the owner's decisions and the topic step starts from the queue", () => {
  const text = skill();
  const step0 = text.indexOf("## Step 0");
  const step1 = text.indexOf("## Step 1");
  assert.ok(step0 >= 0 && step0 < step1, "## Step 0 must come before step 1");
  const zero = text.slice(step0, step1);
  const topic = text.slice(step1, text.indexOf("## Step 2"));
  assert.ok(zero.includes("scripts/blog-idea-status.mjs"));
  assert.ok(zero.includes("seo/contenido/ideas.json"));
  assert.ok(topic.includes("aprobada"));
  assert.ok(topic.includes("en curso"));
  assert.ok(text.includes("publicada"));
});

test("step 4 explains that --cover takes only the file name", () => {
  const text = skill();
  const step4 = text.slice(
    text.indexOf("## Step 4"),
    text.indexOf("## Step 5"),
  );
  assert.ok(step4.includes("only the file name"));
  assert.ok(step4.includes("src/assets/blog/"));
  assert.ok(step4.includes("diferencia-entre-seo-y-sem.jpg"));
});

test("step 4 runs the body image check before the build", () => {
  const text = skill();
  const step4 = text.slice(
    text.indexOf("## Step 4"),
    text.indexOf("## Step 5"),
  );
  const check = step4.indexOf(
    "node scripts/check-seo-26.mjs src/content/blog/<slug>.md",
  );
  assert.ok(check >= 0, "step 4 must run check-seo-26 on the post");
  assert.ok(check < step4.indexOf("pnpm build"), "before the build");
});

test("step 1 documents the saved exports and the grouped variants", () => {
  const text = skill();
  const step1 = text.indexOf("## Step 1");
  const topic = text.slice(step1, text.indexOf("## Step 2"));
  assert.ok(topic.includes(".claude/state/seo/raw/"));
  assert.ok(topic.includes(".claude/state/seo/ideas/"));
  assert.ok(topic.includes("variantes"));
  assert.ok(topic.includes("Fuera por intención"));
});

test("the content README lists the accepted shortlist inputs", () => {
  const text = read("seo/contenido/README.md");
  const start = text.indexOf("## Entradas aceptadas");
  assert.ok(start >= 0, "README needs an Entradas aceptadas section");
  const next = text.indexOf("\n## ", start + 1);
  const section = text.slice(start, next < 0 ? undefined : next);
  assert.ok(section.includes("Keyword Ideas"));
  assert.ok(section.includes("Related Keywords"));
  assert.ok(section.includes("People Also Ask"));
});

test("step 4 tells the owner to open the local draft preview", () => {
  const text = skill();
  const step4 = text.slice(
    text.indexOf("## Step 4"),
    text.indexOf("## Step 5"),
  );
  assert.ok(step4.includes("pnpm dev:borradores"));
  assert.ok(step4.includes("/blog/<slug>/"));
});

test("step 0, the README and the SEO brief name the reference blogs list", () => {
  const text = skill();
  const step0 = text.indexOf("## Step 0");
  const section = text.slice(step0, text.indexOf("## Step 1"));
  assert.ok(section.includes("seo/contenido/referencias.json"));
  assert.ok(section.includes("volumen"));
  assert.ok(
    read("seo/contenido/README.md").includes("seo/contenido/referencias.json"),
  );
  const brief = read(".claude/harness/seo.md");
  const refresh = brief.slice(brief.indexOf("## Weekly blog idea refresh"));
  assert.ok(refresh.includes("seo/contenido/referencias.json"));
  assert.ok(refresh.includes("--seeds"));
});

// Revise mode (NRD-403, ADR 0022)
const REVISE_HEADING = "## Revise mode (published post)";
const reviseSection = () => {
  const text = skill();
  const start = text.indexOf(REVISE_HEADING);
  assert.ok(start >= 0, `${REVISE_HEADING} missing`);
  assert.ok(
    start > text.indexOf("## Step 5"),
    "revise mode comes after step 5",
  );
  const next = text.indexOf("\n## ", start + 1);
  return text.slice(start, next < 0 ? undefined : next);
};

test("AC1 SCblog-pipeline-skill-16 revise mode has the single approval as its only stop, and the Modo field", () => {
  const section = reviseSection();
  const name = "Aprobación única (post terminado)";
  assert.equal(section.split(name).length - 1, 1, "named exactly once");
  assert.doesNotMatch(section, /Stop:/);
  assert.ok(section.includes("Modo: revisión"));
});

test("revise section keeps the URL and pubDate, skips step 0 and never touches draft", () => {
  const section = reviseSection();
  for (const needle of ["pubDate", "updatedDate", "ADR 0012", "step 0"]) {
    assert.ok(section.includes(needle), `${needle} missing`);
  }
  assert.doesNotMatch(section, /draft:\s*(true|false)/);
});

test("revise section names the five step 4 checks, the baseline, llms.txt and the intent test", () => {
  const section = reviseSection();
  for (const needle of [
    "scripts/blog-word-count.mjs",
    "scripts/check-seo-26.mjs",
    "node --test tests/*.test.js",
    "pnpm build",
    "pnpm check:seo:dist",
    "node scripts/check-seo-18.mjs --write",
    "public/llms.txt",
    "scripts/blog-revise.mjs",
    "post-intent.test.js",
  ]) {
    assert.ok(section.includes(needle), `${needle} missing`);
  }
});

test("revise section ends with the owner-only publish-approved label", () => {
  const section = reviseSection();
  assert.match(section, /`publish-approved`/);
  assert.match(
    section,
    /Only the owner applies `publish-approved`; the skill never adds it\./,
  );
  assert.doesNotMatch(section, /gh pr edit/);
});

test("the write rule allows blog-revise.mjs only in revise mode and resume covers it", () => {
  const text = skill();
  const before = text.slice(
    text.indexOf("## Before you start"),
    text.indexOf("## Resume"),
  );
  assert.ok(before.includes("scripts/blog-scaffold.mjs"));
  assert.ok(before.includes("scripts/blog-revise.mjs"));
  assert.match(before, /No step ever sets `draft` to false/);
  const resume = text.slice(
    text.indexOf("## Resume"),
    text.indexOf("## Step 0"),
  );
  assert.match(resume, /revise mode/i);
});

function reviseArgv(root) {
  const block = skill().match(
    /<!-- blog-pipeline:revise -->\s*```bash\n([\s\S]*?)\n```/,
  );
  assert.ok(block, "marked revise block not found");
  const filled = block[1].replace(/<(\w+)>/g, (_, key) => {
    assert.ok(key in SAMPLE, `unknown placeholder <${key}>`);
    return SAMPLE[key];
  });
  const argv = [...filled.matchAll(/"([^"]*)"|(\S+)/g)].map(
    (m) => m[1] ?? m[2],
  );
  assert.equal(argv[0], "node");
  return [...argv.slice(1), "--root", root];
}

test("revise block as written updates a published post and keeps pubDate, path and body", async () => {
  const root = await sandbox("aprobado (2026-12-01)");
  const postPath = join(root, "src/content/blog", `${SAMPLE.slug}.md`);
  const body = "\nCuerpo intacto del post.\n";
  const original = [
    "---",
    'title: "Título viejo"',
    'description: "Descripción vieja."',
    "pubDate: 2026-07-07",
    "updatedDate: 2026-11-19",
    'tags: ["seo"]',
    "cover:",
    '  src: "../../assets/blog/viejo.jpg"',
    '  alt: "Alt viejo"',
    "---",
  ].join("\n");
  try {
    await writeFile(postPath, original + "\n" + body);
    const r = spawnSync(process.execPath, reviseArgv(root), { cwd: repoRoot });
    assert.equal(r.status, 0, r.stderr.toString());
    const post = readFileSync(postPath, "utf8");
    assert.match(post, /^pubDate: 2026-07-07$/m);
    assert.match(post, new RegExp(`^updatedDate: ${SAMPLE.date}$`, "m"));
    assert.ok(post.endsWith("---\n" + body));
    assert.doesNotMatch(post, /^draft/m);
    assert.deepEqual(readdirSync(join(root, "src/content/blog")), [
      `${SAMPLE.slug}.md`,
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the content README documents the revise mode field", () => {
  const text = read("seo/contenido/README.md");
  const start = text.indexOf("## Revisar un post publicado");
  assert.ok(start >= 0, "README needs a Revisar un post publicado section");
  const next = text.indexOf("\n## ", start + 1);
  const section = text.slice(start, next < 0 ? undefined : next);
  assert.ok(section.includes("Modo: revisión"));
  assert.ok(section.includes("scripts/blog-revise.mjs"));
});

const stepText = (text, from, to) =>
  text.slice(text.indexOf(from), text.indexOf(to));

test("NRD-455 AC1 SCblog-pipeline-skill-1: step 1 names the calendar row as a valid topic input", () => {
  const text = skill();
  const zero = stepText(text, "## Step 0", "## Step 1");
  const topic = stepText(text, "## Step 1", "## Step 2");
  assert.ok(zero.includes("seo/contenido/calendario.md"));
  assert.ok(topic.includes("seo/contenido/calendario.md"));
  assert.match(topic, /`- Estado:` is `aprobado`/);
  assert.match(
    topic,
    /never add or change an idea of `seo\/contenido\/ideas\.json`/,
  );
  assert.match(topic, /set the entry's `Slug`/);
});

test("NRD-455 AC1 SCblog-pipeline-skill-2: step 0 does not stop for a calendar entry", () => {
  const zero = stepText(skill(), "## Step 0", "## Step 1");
  assert.match(zero, /unless the topic comes from an approved calendar entry/);
});

test("NRD-455 AC1 SCblog-pipeline-skill-3: a valid origin records the automatic approval and goes on to step 2", () => {
  const topic = stepText(skill(), "## Step 1", "## Step 2");
  assert.ok(topic.includes("aprobado automáticamente"));
  assert.match(topic, /go on to step 2\. Do not wait for the owner/);
});

test("NRD-455 AC2 SCblog-pipeline-skill-4: a measurement that is not repeated is said", () => {
  const topic = stepText(skill(), "## Step 1", "## Step 2");
  assert.match(topic, /last saved volume with its source and date/);
  assert.match(topic, /has not been measured again/);
  assert.match(topic, /approved spend/);
});

// NRD-755 (ADR 0024)

test("AC1 SCblog-pipeline-skill-6 the topic step checks the origin and does not write a post with another one", () => {
  const topic = stepText(skill(), "## Step 1", "## Step 2");
  assert.ok(topic.includes("- Origen:"));
  assert.ok(topic.includes("topicOriginProblem"));
  assert.ok(topic.includes("scripts/lib/blog-approval.mjs"));
  assert.match(topic, /do not write the post: tell the owner and ask her/);
});

test("AC12 SCblog-pipeline-skill-15 weak demand is told before the draft and is not an approval", () => {
  const topic = stepText(skill(), "## Step 1", "## Step 2");
  assert.ok(topic.includes("scripts/blog-topic-demand.mjs"));
  assert.match(
    topic,
    /comment the figures and their date on the post's story before the draft step/,
  );
  assert.match(topic, /the notice is not an approval/);
  assert.match(topic, /discards the topic, do not write the post/);
  assert.ok(topic.includes("- Aviso de demanda:"));
});

test("AC8 SCblog-pipeline-skill-10 SCblog-pipeline-skill-11 step 5 builds the whole notice from scripts and posts it with the harness", () => {
  const five = STEP_5();
  for (const needle of [
    "scripts/blog-approval-shots.mjs",
    "scripts/blog-approval-notice.mjs",
    "fuentes.md",
    "post-pr-comment.sh",
    "gh api",
    "seo/contenido/calendario.md",
    "node --test tests/*.test.js",
    "pnpm build",
    "pnpm check:seo:dist",
    "fresh reviewer agent",
  ])
    assert.ok(five.includes(needle), `${needle} missing in step 5`);
  assert.ok(
    five.indexOf("seo/contenido/calendario.md") <
      five.indexOf("scripts/blog-approval-notice.mjs"),
    "the calendar is updated before the notice",
  );
  assert.match(five, /withdraw the label/);
  assert.match(five, /adding is forbidden/);
});

test("AC6 SCblog-pipeline-skill-7 SCblog-pipeline-skill-8 the publish label is named in step 5 and the revise section, owner-only", () => {
  for (const section of [STEP_5(), reviseSection()]) {
    assert.match(section, /`publish-approved`/);
    assert.match(
      section,
      /Only the owner applies `publish-approved`; the skill never adds it\./,
    );
    assert.doesNotMatch(section, /gh pr edit/);
  }
  assert.ok(reviseSection().includes("scripts/blog-approval-notice.mjs"));
});

test("AC14 SCblog-pipeline-skill-17 the needs-human rule is in step 5 and in CLAUDE.md", () => {
  for (const text of [STEP_5(), read("CLAUDE.md")]) {
    assert.ok(text.includes("needs-human"));
    assert.ok(text.includes("publish-approved"));
    assert.match(text, /2 días|2 days/);
    assert.match(text, /no espera|does not wait for a date/);
  }
});

test("AC10 SCblog-pipeline-skill-17 the ADR is provisional, links TH-226 and NRD-621 and lists files that exist", () => {
  const adr = read("docs/adr/0024-single-owner-approval-per-post.md");
  assert.match(adr, /provisional/i);
  assert.ok(adr.includes("TH-226"));
  assert.ok(adr.includes("NRD-621"));
  const listed = [
    ...adr.matchAll(
      /`((?:scripts|tests|seo|\.claude|CLAUDE)[^`\s]*\.[a-z]+)`/g,
    ),
  ].map((m) => m[1]);
  for (const file of [
    "scripts/lib/blog-approval.mjs",
    "scripts/lib/topic-demand.mjs",
    "scripts/blog-topic-demand.mjs",
    "scripts/lib/approval-notice.mjs",
    "scripts/blog-approval-notice.mjs",
    "scripts/blog-approval-shots.mjs",
  ])
    assert.ok(adr.includes(file), `${file} listed`);
  for (const file of listed)
    if (!file.includes("<"))
      assert.ok(existsSync(join(repoRoot, file)), `${file} exists`);
});

test("AC1 nothing in the repository adds the publish label", () => {
  for (const file of [
    skillDir + "/SKILL.md",
    "scripts/blog-approval-notice.mjs",
    "scripts/blog-approval-shots.mjs",
    "scripts/check-publish-approval.mjs",
  ])
    assert.doesNotMatch(
      read(file),
      /--add-label|gh pr edit|issues\/\d+\/labels"[^)]*POST/,
    );
});

test("AC4 SCblog-pipeline-skill-1 SCblog-pipeline-skill-2 the skill and its specification say the same about a discarded post", () => {
  const text = skill();
  const heading = "## If the owner discards a post";
  const start = text.indexOf(heading);
  assert.ok(
    start > text.indexOf("## Revise mode"),
    "last section of the skill",
  );
  const section = text.slice(start);
  const requirements = [
    "A discarded post is recorded in its topic",
    "The calendar date of a discarded post is given up",
  ].map((name) => {
    const body = requirementText(repoRoot, "blog-pipeline-skill", name);
    assert.ok(body, `requirement ${name} exists`);
    return body;
  });
  const fragments = [
    "`- Descartado: <YYYY-MM-DD>`",
    "the date of its `- Origen:`",
    "the day the owner discards it",
    "the next post that already has its approvals takes that calendar date, or the date reads «sin tema», and the other dates do not move",
    "changes the date of its own `- Origen:` to the new one",
    "stays `draft: true` or is never written",
    "A discarded revision does not carry the line",
  ];
  const specification = requirements.join("\n");
  for (const fragment of fragments) {
    assert.ok(section.includes(fragment), `skill section: ${fragment}`);
    assert.ok(specification.includes(fragment), `specification: ${fragment}`);
  }
  assert.ok(
    STEPS_1_TO_4().includes("If the owner discards a post"),
    "step 1 points to the section",
  );
});
