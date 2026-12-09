import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ROUTES,
  resolveRoutes,
  withUtm,
  firstComment,
} from "../scripts/lib/social-publish.mjs";
import {
  mapChannels,
  providerSettings,
  buildPostizPost,
  buildMetricoolPayload,
} from "../scripts/lib/social-publish.mjs";
import {
  publishPiece,
  briefCommentUrl,
} from "../scripts/lib/social-publish.mjs";
import {
  parseArgs,
  resolveApiKey,
  harnessDirFromConfig,
} from "../scripts/lib/social-publish.mjs";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

test("routes default to postiz for every network except tiktok", () => {
  assert.equal(DEFAULT_ROUTES.tiktok, "metricool");
  for (const n of [
    "instagram",
    "facebook",
    "youtube",
    "x",
    "threads",
    "linkedin",
    "linkedin-page",
  ])
    assert.equal(DEFAULT_ROUTES[n], "postiz", n);
});

test("resolveRoutes lets social.publishing.routes override the defaults", () => {
  const routes = resolveRoutes({ routes: { instagram: "metricool" } });
  assert.equal(routes.instagram, "metricool");
  assert.equal(routes.facebook, "postiz");
  assert.deepEqual(resolveRoutes(undefined), DEFAULT_ROUTES);
  assert.throws(
    () => resolveRoutes({ routes: { x: "buffer" } }),
    /unknown route "buffer" for x/,
  );
});

test("withUtm adds source, medium and campaign and keeps existing params", () => {
  assert.equal(
    withUtm("https://nuriaromero.dev/seo-local-sevilla/", {
      network: "x",
      campaign: "2026-11-24-piece",
    }),
    "https://nuriaromero.dev/seo-local-sevilla/?utm_source=x&utm_medium=social&utm_campaign=2026-11-24-piece",
  );
  assert.equal(
    withUtm("https://nuriaromero.dev/?a=1#top", {
      network: "facebook",
      campaign: "c",
    }),
    "https://nuriaromero.dev/?a=1&utm_source=facebook&utm_medium=social&utm_campaign=c#top",
  );
});

test("firstComment fills {url} with the tagged link, per network", () => {
  const config = { text: "Más en {url}", url: "https://nuriaromero.dev/" };
  assert.equal(
    firstComment("threads", { config, campaign: "p" }),
    "Más en https://nuriaromero.dev/?utm_source=threads&utm_medium=social&utm_campaign=p",
  );
});

test("firstComment can be disabled or overridden per network and from the command line", () => {
  const config = {
    text: "Más en {url}",
    url: "https://nuriaromero.dev/",
    networks: { instagram: { enabled: false }, x: { text: "Web: {url}" } },
  };
  assert.equal(firstComment("instagram", { config, campaign: "p" }), null);
  assert.match(
    firstComment("x", { config, campaign: "p" }),
    /^Web: https:\/\/nuriaromero\.dev\/\?utm_source=x/,
  );
  assert.equal(
    firstComment("facebook", { config, campaign: "p", disabled: ["facebook"] }),
    null,
  );
  assert.match(
    firstComment("facebook", {
      config,
      campaign: "p",
      url: "https://nuriaromero.dev/blog/",
    }),
    /blog\/\?utm_source=facebook/,
  );
  assert.equal(
    firstComment("facebook", { config: { enabled: false }, campaign: "p" }),
    null,
  );
  assert.equal(
    firstComment("facebook", { config: undefined, campaign: "p" }),
    null,
  );
});

const integrations = [
  { id: "ig1", name: "IG", identifier: "instagram", disabled: false },
  { id: "fb1", name: "FB", identifier: "facebook", disabled: false },
  { id: "yt1", name: "YT", identifier: "youtube", disabled: true },
  { id: "th1", name: "T1", identifier: "threads", disabled: false },
  { id: "th2", name: "T2", identifier: "threads", disabled: false },
];

test("mapChannels maps networks to enabled integrations by provider identifier", () => {
  const map = mapChannels(
    ["instagram", "facebook", "youtube", "x", "threads"],
    integrations,
  );
  assert.deepEqual(map.instagram, { id: "ig1", identifier: "instagram" });
  assert.deepEqual(map.facebook, { id: "fb1", identifier: "facebook" });
  assert.match(map.youtube.error, /youtube channel is disabled in Postiz/);
  assert.match(map.x.error, /no x channel connected in Postiz/);
  assert.match(
    map.threads.error,
    /2 threads channels.*social\.publishing\.postiz\.channels/,
  );
});

test("mapChannels honours pinned channel ids and instagram-standalone", () => {
  const map = mapChannels(
    ["threads", "instagram"],
    [
      ...integrations.filter((i) => i.identifier !== "instagram"),
      { id: "igs", identifier: "instagram-standalone", disabled: false },
    ],
    { threads: "th2" },
  );
  assert.deepEqual(map.threads, { id: "th2", identifier: "threads" });
  assert.deepEqual(map.instagram, {
    id: "igs",
    identifier: "instagram-standalone",
  });
  assert.match(
    mapChannels(["threads"], integrations, { threads: "nope" }).threads.error,
    /pinned threads channel nope/,
  );
});

test("providerSettings adds the fields each provider requires", () => {
  assert.deepEqual(providerSettings("instagram", { identifier: "instagram" }), {
    __type: "instagram",
    post_type: "post",
  });
  assert.deepEqual(providerSettings("facebook", { identifier: "facebook" }), {
    __type: "facebook",
  });
  assert.deepEqual(providerSettings("x", { identifier: "x" }), {
    __type: "x",
    who_can_reply_post: "everyone",
  });
  assert.deepEqual(providerSettings("threads", { identifier: "threads" }), {
    __type: "threads",
  });
  assert.deepEqual(
    providerSettings("youtube", {
      identifier: "youtube",
      title: "Horario de festivos",
    }),
    {
      __type: "youtube",
      title: "Horario de festivos",
      type: "public",
    },
  );
  assert.throws(
    () => providerSettings("youtube", { identifier: "youtube" }),
    /youtube needs a title of 2 to 100 characters/,
  );
  assert.deepEqual(
    providerSettings("linkedin-page", {
      identifier: "linkedin-page",
      imageCount: 3,
    }),
    {
      __type: "linkedin-page",
      post_as_images_carousel: true,
    },
  );
  assert.deepEqual(
    providerSettings("linkedin", { identifier: "linkedin", imageCount: 1 }),
    { __type: "linkedin" },
  );
});

test("buildPostizPost builds one scheduled post with media and the first comment as the second value item", () => {
  const body = buildPostizPost({
    integrationId: "ig1",
    date: "2026-11-24T10:00:00+01:00",
    text: "Caption",
    media: [{ id: "m1", path: "https://postiz.nuriaromero.dev/uploads/a.jpg" }],
    comment: "Más en https://nuriaromero.dev/",
    settings: { __type: "instagram", post_type: "post" },
  });
  assert.deepEqual(body, {
    type: "schedule",
    date: "2026-11-24T09:00:00.000Z",
    shortLink: false,
    tags: [],
    posts: [
      {
        integration: { id: "ig1" },
        value: [
          {
            content: "Caption",
            image: [
              {
                id: "m1",
                path: "https://postiz.nuriaromero.dev/uploads/a.jpg",
              },
            ],
          },
          { content: "Más en https://nuriaromero.dev/", image: [] },
        ],
        settings: { __type: "instagram", post_type: "post" },
      },
    ],
  });
  const noComment = buildPostizPost({
    integrationId: "fb1",
    date: "2026-11-24T09:00:00Z",
    text: "T",
    media: [],
    comment: null,
    settings: { __type: "facebook" },
  });
  assert.equal(noComment.posts[0].value.length, 1);
});

test("buildMetricoolPayload hands the orchestrator a ready TikTok post with the Postiz media URLs", () => {
  assert.deepEqual(
    buildMetricoolPayload({
      network: "tiktok",
      text: "Caption",
      date: "2026-11-24T10:00:00+01:00",
      timezone: "Europe/Madrid",
      mediaUrls: ["https://postiz.nuriaromero.dev/uploads/a.jpg"],
      audio: { autoAddMusic: true },
    }),
    {
      tool: "createScheduledPost",
      network: "tiktok",
      text: "Caption",
      date: "2026-11-24T10:00:00+01:00",
      timezone: "Europe/Madrid",
      media: ["https://postiz.nuriaromero.dev/uploads/a.jpg"],
      autoAddMusic: true,
    },
  );
});

const allow = {
  allow: true,
  reasons: [],
  files: {
    instagram: ["export/01.jpg", "export/02.jpg"],
    facebook: ["export/01.jpg", "export/02.jpg"],
    x: ["export/01.jpg"],
    tiktok: ["export/01.jpg", "export/02.jpg"],
  },
  audio: { tiktok: { autoAddMusic: true } },
};
const baseInput = () => ({
  piece: "2026-11-24-carrusel-x",
  networks: ["instagram", "facebook", "x", "tiktok"],
  at: "2026-11-24T10:00:00+01:00",
  timezone: "Europe/Madrid",
  gate: allow,
  captions: { instagram: "Cap", facebook: "Cap", x: "Short", tiktok: "Cap" },
  titles: { tiktok: "Título TikTok" },
  routes: resolveRoutes({}),
  postiz: {
    firstComment: { text: "Más en {url}", url: "https://nuriaromero.dev/" },
  },
  readFile: async (rel) => new TextEncoder().encode(rel),
});

function fakeClient({
  integrations = [
    { id: "ig1", identifier: "instagram", disabled: false },
    { id: "fb1", identifier: "facebook", disabled: false },
  ],
  failPostFor = [],
} = {}) {
  const calls = { upload: [], posts: [], list: 0 };
  return {
    calls,
    listIntegrations: async () => {
      calls.list++;
      return integrations;
    },
    upload: async ({ name }) => {
      calls.upload.push(name);
      return {
        id: `id-${name}`,
        path: `https://postiz.nuriaromero.dev/uploads/${name}`,
        status: "ready",
      };
    },
    createPost: async (body) => {
      calls.posts.push(body);
      const id = body.posts[0].integration.id;
      if (failPostFor.includes(id))
        throw Object.assign(new Error(`POST /posts failed with HTTP 500`), {
          status: 500,
        });
      return [{ postId: `post-${id}`, integration: id }];
    },
  };
}

test("publishPiece refuses when the approval gate denies and calls nothing", async () => {
  const client = fakeClient();
  const out = await publishPiece({
    ...baseInput(),
    gate: {
      allow: false,
      reasons: [
        {
          code: "approval-stale",
          message: "final approval: export/01.jpg changed",
        },
      ],
    },
    client,
    dryRun: false,
  });
  assert.equal(out.ok, false);
  assert.equal(out.refused, true);
  assert.deepEqual(out.reasons, [
    {
      code: "approval-stale",
      message: "final approval: export/01.jpg changed",
    },
  ]);
  assert.deepEqual(client.calls, { upload: [], posts: [], list: 0 });
});

test("publishPiece dry run builds every payload without any call", async () => {
  const out = await publishPiece({
    ...baseInput(),
    client: null,
    dryRun: true,
  });
  assert.equal(out.ok, true);
  assert.equal(out.dryRun, true);
  assert.equal(out.networks.instagram.route, "postiz");
  assert.equal(out.networks.instagram.status, "dry-run");
  const ig = out.networks.instagram.payload;
  assert.equal(ig.date, "2026-11-24T09:00:00.000Z");
  assert.equal(ig.posts[0].integration.id, "<postiz instagram channel>");
  assert.deepEqual(
    ig.posts[0].value[0].image.map((m) => m.path),
    ["<upload export/01.jpg>", "<upload export/02.jpg>"],
  );
  assert.match(
    ig.posts[0].value[1].content,
    /utm_source=instagram&utm_medium=social&utm_campaign=2026-11-24-carrusel-x/,
  );
  assert.equal(
    out.networks.x.payload.posts[0].settings.who_can_reply_post,
    "everyone",
  );
  assert.equal(out.networks.tiktok.route, "metricool");
  assert.equal(out.networks.tiktok.status, "dry-run");
  assert.deepEqual(out.networks.tiktok.metricool.media, [
    "<upload export/01.jpg>",
    "<upload export/02.jpg>",
  ]);
  assert.equal(out.networks.tiktok.metricool.autoAddMusic, true);
  assert.deepEqual(out.requests, {
    integrations: 1,
    uploads: 2,
    posts: 3,
    total: 6,
  });
});

test("publishPiece uploads each file once, schedules per network and reports partial failures", async () => {
  const client = fakeClient({ failPostFor: ["fb1"] });
  const out = await publishPiece({ ...baseInput(), client, dryRun: false });
  assert.deepEqual(client.calls.upload, ["01.jpg", "02.jpg"]);
  assert.equal(client.calls.list, 1);
  assert.equal(client.calls.posts.length, 2);
  assert.equal(out.networks.instagram.status, "scheduled");
  assert.equal(out.networks.instagram.postId, "post-ig1");
  assert.equal(out.networks.facebook.status, "error");
  assert.match(out.networks.facebook.error, /HTTP 500/);
  assert.equal(out.networks.facebook.httpStatus, 500);
  assert.equal(out.networks.x.status, "error");
  assert.match(out.networks.x.error, /no x channel connected/);
  assert.equal(out.networks.tiktok.status, "ready-for-metricool");
  assert.deepEqual(out.networks.tiktok.metricool.media, [
    "https://postiz.nuriaromero.dev/uploads/01.jpg",
    "https://postiz.nuriaromero.dev/uploads/02.jpg",
  ]);
  assert.equal(out.ok, false);
});

/** A limiter double: counts every request that goes through run() and returns a fixed plan. */
function fakeLimiter({ plan = null } = {}) {
  const seen = { runs: 0 };
  return {
    seen,
    plan: (count) => plan ?? { count },
    run: async (fn) => {
      seen.runs++;
      return fn();
    },
  };
}

test("publishPiece sends every Postiz request through the limiter and never refuses for the hourly budget", async () => {
  const client = fakeClient({
    integrations: [
      { id: "ig1", identifier: "instagram", disabled: false },
      { id: "fb1", identifier: "facebook", disabled: false },
      { id: "x1", identifier: "x", disabled: false },
    ],
  });
  const limiter = fakeLimiter();
  const out = await publishPiece({
    ...baseInput(),
    postiz: { ...baseInput().postiz, rateLimitPerHour: 5 },
    client,
    limiter,
    dryRun: false,
  });
  assert.equal(out.refused, undefined);
  assert.equal(limiter.seen.runs, 1 + 2 + 3, "list + 2 uploads + 3 posts");
  assert.deepEqual(client.calls.upload, ["01.jpg", "02.jpg"]);
  assert.equal(client.calls.posts.length, 3);
});

test("a 429 retried by the limiter repeats only that request: uploads already done are not redone", async () => {
  const client = fakeClient({
    integrations: [
      { id: "ig1", identifier: "instagram", disabled: false },
      { id: "fb1", identifier: "facebook", disabled: false },
      { id: "x1", identifier: "x", disabled: false },
    ],
  });
  let failed = false;
  const realUpload = client.upload;
  client.upload = async (file) => {
    if (file.name === "02.jpg" && !failed) {
      failed = true;
      throw Object.assign(new Error("POST /upload failed with HTTP 429"), {
        status: 429,
      });
    }
    return realUpload(file);
  };
  const limiter = {
    plan: () => null,
    run: async (fn) => {
      try {
        return await fn();
      } catch (error) {
        if (error.status === 429) return fn();
        throw error;
      }
    },
  };
  const out = await publishPiece({
    ...baseInput(),
    client,
    limiter,
    dryRun: false,
  });
  assert.equal(out.ok, true, JSON.stringify(out));
  assert.deepEqual(client.calls.upload, ["01.jpg", "02.jpg"]);
  assert.equal(client.calls.posts.length, 3);
});

test("publishPiece dry run reports the limiter plan for the planned request count", async () => {
  const plan = {
    limit: 30,
    used: 28,
    remaining: 2,
    count: 6,
    batches: 2,
    finishAt: 1,
  };
  const out = await publishPiece({
    ...baseInput(),
    client: null,
    limiter: fakeLimiter({ plan }),
    dryRun: true,
  });
  assert.deepEqual(out.rateLimit, plan);
  assert.equal(out.requests.total, 6);
});

test("the first comment defaults to the bare tagged link; a piece without a link publishes without one and warns", async () => {
  const withLink = await publishPiece({
    ...baseInput(),
    postiz: { firstComment: { url: "https://nuriaromero.dev/blog/" } },
    client: null,
    dryRun: true,
  });
  assert.equal(
    withLink.networks.facebook.payload.posts[0].value[1].content,
    "https://nuriaromero.dev/blog/?utm_source=facebook&utm_medium=social&utm_campaign=2026-11-24-carrusel-x",
  );
  const noLink = await publishPiece({
    ...baseInput(),
    postiz: {},
    client: null,
    dryRun: true,
  });
  assert.equal(noLink.ok, true);
  assert.equal(noLink.networks.facebook.payload.posts[0].value.length, 1);
  assert.match(noLink.networks.facebook.warnings[0], /no link/);
  const optedOut = await publishPiece({
    ...baseInput(),
    postiz: {},
    noComment: ["facebook"],
    client: null,
    dryRun: true,
  });
  assert.equal(optedOut.networks.facebook.warnings, undefined);
});

test("publishPiece reports a network without caption or youtube title as an error and keeps the rest", async () => {
  const input = baseInput();
  input.networks = ["instagram", "youtube"];
  input.gate = {
    ...allow,
    files: { instagram: ["export/01.jpg"], youtube: ["export/v.mp4"] },
  };
  input.captions = { youtube: "Cap" };
  const out = await publishPiece({ ...input, client: null, dryRun: true });
  assert.match(out.networks.instagram.error, /no caption for instagram/);
  assert.match(out.networks.youtube.error, /youtube needs a title/);
  const ok = await publishPiece({
    ...input,
    captions: { instagram: "a", youtube: "b" },
    titles: { youtube: "Título" },
    client: null,
    dryRun: true,
  });
  assert.equal(ok.networks.youtube.payload.posts[0].settings.title, "Título");
});

test("an upload failure stops the run before any post is created", async () => {
  const client = fakeClient();
  client.upload = async () => {
    throw Object.assign(new Error("POST /upload failed with HTTP 413"), {
      status: 413,
    });
  };
  const out = await publishPiece({ ...baseInput(), client, dryRun: false });
  assert.equal(out.ok, false);
  assert.match(out.error, /HTTP 413/);
  assert.equal(client.calls.posts.length, 0);
});

test("a Postiz post created without a post id is an error, never scheduled with a null id", async () => {
  const client = fakeClient();
  client.createPost = async (body) => {
    client.calls.posts.push(body);
    return body.posts[0].integration.id === "ig1"
      ? [{ integration: "ig1" }]
      : [{ postId: "post-fb1", integration: "fb1" }];
  };
  const out = await publishPiece({
    ...baseInput(),
    networks: ["instagram", "facebook"],
    client,
    dryRun: false,
  });
  assert.equal(out.networks.instagram.status, "error");
  assert.equal(out.networks.instagram.postId, undefined);
  assert.match(out.networks.instagram.error, /no post id/);
  assert.match(out.networks.instagram.error, /check Postiz/);
  assert.equal(out.networks.facebook.status, "scheduled");
  assert.equal(out.networks.facebook.postId, "post-fb1");
  assert.equal(out.ok, false);
});

test("each network shows its first comment at the top level, null when there is none", async () => {
  const dry = await publishPiece({
    ...baseInput(),
    postiz: { firstComment: { url: "https://nuriaromero.dev/blog/" } },
    noComment: ["x"],
    client: null,
    dryRun: true,
  });
  assert.equal(
    dry.networks.instagram.comment,
    "https://nuriaromero.dev/blog/?utm_source=instagram&utm_medium=social&utm_campaign=2026-11-24-carrusel-x",
  );
  assert.equal(dry.networks.x.comment, null);
  assert.equal(dry.networks.tiktok.comment, null);
  const noLink = await publishPiece({
    ...baseInput(),
    postiz: {},
    client: null,
    dryRun: true,
  });
  assert.equal(noLink.networks.facebook.comment, null);
  assert.match(noLink.networks.facebook.warnings[0], /no link/);
});

test("Metricool networks state that their media are public Postiz upload URLs", async () => {
  const dry = await publishPiece({
    ...baseInput(),
    client: null,
    dryRun: true,
  });
  assert.equal(dry.networks.tiktok.mediaPublic, true);
  assert.deepEqual(dry.networks.tiktok.mediaUrls, [
    "<upload export/01.jpg>",
    "<upload export/02.jpg>",
  ]);
  assert.match(dry.networks.tiktok.mediaNote, /will be public URLs/);
  assert.equal(dry.networks.instagram.mediaPublic, undefined);
  const real = await publishPiece({
    ...baseInput(),
    client: fakeClient(),
    dryRun: false,
  });
  assert.equal(real.networks.tiktok.mediaPublic, true);
  assert.deepEqual(real.networks.tiktok.mediaUrls, [
    "https://postiz.nuriaromero.dev/uploads/01.jpg",
    "https://postiz.nuriaromero.dev/uploads/02.jpg",
  ]);
  assert.match(real.networks.tiktok.mediaNote, /are public URLs/);
});

test("parseArgs defaults to a dry run and needs --confirm for real calls", () => {
  const a = parseArgs([
    "--piece",
    "social/piezas/p",
    "--at",
    "2026-11-24T10:00:00+01:00",
  ]);
  assert.equal(a.dryRun, true);
  assert.equal(a.piece, "social/piezas/p");
  assert.deepEqual(a.noComment, []);
  const b = parseArgs([
    "--piece",
    "p",
    "--at",
    "2026-11-24T10:00:00Z",
    "--confirm",
    "--no-comment",
    "x,instagram",
    "--networks",
    "facebook",
  ]);
  assert.equal(b.dryRun, false);
  assert.deepEqual(b.noComment, ["x", "instagram"]);
  assert.deepEqual(b.networks, ["facebook"]);
  assert.throws(
    () => parseArgs(["--at", "2026-11-24T10:00:00Z"]),
    /--piece is required/,
  );
  assert.throws(() => parseArgs(["--piece", "p"]), /--at is required/);
  assert.throws(
    () => parseArgs(["--piece", "p", "--at", "2026-11-24 10:00"]),
    /--at must be an ISO datetime with Z or an offset/,
  );
  assert.throws(
    () =>
      parseArgs([
        "--piece",
        "p",
        "--at",
        "2026-11-24T10:00:00Z",
        "--bogus",
        "1",
      ]),
    /unknown option --bogus/,
  );
});

test("resolveApiKey prefers POSTIZ_API_KEY, then the Keychain item postiz-api-key", () => {
  assert.equal(
    resolveApiKey({ env: { POSTIZ_API_KEY: "env-key" }, keychain: () => "kc" }),
    "env-key",
  );
  let asked;
  assert.equal(
    resolveApiKey({
      env: {},
      keychain: (service) => {
        asked = service;
        return "kc-key\n";
      },
    }),
    "kc-key",
  );
  assert.equal(asked, "postiz-api-key");
  assert.throws(
    () =>
      resolveApiKey({
        env: {},
        keychain: () => {
          throw new Error("not found");
        },
      }),
    /Postiz API key not found/,
  );
});

test("harnessDirFromConfig finds team-harness from the config $schema, overridable", () => {
  const config = { $schema: "/opt/team-harness/templates/harness.schema.json" };
  assert.equal(harnessDirFromConfig({ config }), "/opt/team-harness");
  assert.equal(
    harnessDirFromConfig({ config, env: { TEAM_HARNESS_DIR: "/env/th" } }),
    "/env/th",
  );
  assert.equal(
    harnessDirFromConfig({
      config,
      flag: "/flag/th",
      env: { TEAM_HARNESS_DIR: "/env/th" },
    }),
    "/flag/th",
  );
  assert.throws(
    () => harnessDirFromConfig({ config: {} }),
    /team-harness folder unknown/,
  );
});

const CLI = resolve("scripts/social-publish.mjs");

/** A temp project with a fake team-harness gate (no real approval rules: those are tested in team-harness). */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "social-publish-"));
  const th = join(root, "team-harness");
  mkdirSync(join(th, "scripts/lib"), { recursive: true });
  writeFileSync(
    join(th, "scripts/social-gate.mjs"),
    `
export function checkGate({ pieceDir, scheduledFor, posts }) {
  if (process.env.FAKE_GATE_DENY) return { piece: "p", allow: false, reasons: [{ code: "approval-required", message: "the final approval is missing" }], warnings: [] };
  return { piece: "p", allow: true, reasons: [], warnings: [], files: { instagram: ["export/01.jpg"], tiktok: ["export/01.jpg"] }, audio: { tiktok: { autoAddMusic: false } }, seen: { scheduledFor, posts } };
}
export function postGroups() {
  return { piece: "p", groups: [{ networks: ["instagram", "tiktok"], text: "Caption", files: ["export/01.jpg"] }], problems: [] };
}
`,
  );
  writeFileSync(
    join(th, "scripts/lib/social-layout.mjs"),
    `
export const socialLayout = () => ({ files: { copy: "textos.md", credits: "creditos.json" }, headings: {} });
export const sectionOf = (copy, network) => network;
export const titleIn = (section) => (section === "tiktok" && !process.env.FAKE_NO_TIKTOK_TITLE ? "Copy TikTok title" : "");
`,
  );
  const piece = join(root, "social/piezas/2026-11-24-carrusel-x");
  mkdirSync(join(piece, "export"), { recursive: true });
  writeFileSync(join(piece, "export/01.jpg"), "x");
  writeFileSync(
    join(piece, "textos.md"),
    "## All networks\n\n```\nCaption\n```\n",
  );
  writeFileSync(
    join(piece, "state.json"),
    JSON.stringify({
      piece: "2026-11-24-carrusel-x",
      networks: ["instagram", "tiktok"],
      state: "approved",
    }),
  );
  mkdirSync(join(root, ".claude"));
  writeFileSync(
    join(root, ".claude/harness.json"),
    JSON.stringify({
      $schema: join(th, "templates/harness.schema.json"),
      social: {
        piecesDir: "social/piezas",
        publishing: { timezone: "Europe/Madrid" },
      },
    }),
  );
  return { root, piece };
}

function run(root, args, env = {}) {
  const clean = { ...process.env, ...env };
  delete clean.POSTIZ_API_KEY;
  delete clean.TEAM_HARNESS_DIR;
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: root,
    encoding: "utf8",
    env: clean,
  });
}

test("CLI dry run prints one JSON result with Postiz and Metricool payloads and needs no API key", () => {
  const { root, piece } = fixture();
  try {
    const r = run(root, [
      "--piece",
      piece,
      "--at",
      "2026-11-24T10:00:00+01:00",
    ]);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.dryRun, true);
    assert.equal(out.networks.instagram.status, "dry-run");
    assert.equal(
      out.networks.instagram.payload.posts[0].value[0].content,
      "Caption",
    );
    assert.equal(out.networks.tiktok.route, "metricool");
    assert.equal(out.networks.tiktok.metricool.timezone, "Europe/Madrid");
    assert.match(r.stderr, /dry run/i);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CLI refuses with exit 1 when the gate denies, even with --confirm, before touching the API key", () => {
  const { root, piece } = fixture();
  try {
    const r = run(
      root,
      ["--piece", piece, "--at", "2026-11-24T10:00:00+01:00", "--confirm"],
      { FAKE_GATE_DENY: "1" },
    );
    assert.equal(r.status, 1);
    const out = JSON.parse(r.stdout);
    assert.equal(out.refused, true);
    assert.equal(out.reasons[0].code, "approval-required");
    assert.match(r.stderr, /DENY/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CLI exits 2 on a usage error", () => {
  const r = run(process.cwd(), ["--piece", "x"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--at is required/);
});

test("firstComment with only --comment-url and no configured text comments the bare tagged link", () => {
  assert.equal(
    firstComment("facebook", {
      config: undefined,
      campaign: "p",
      url: "https://nuriaromero.dev/",
    }),
    "https://nuriaromero.dev/?utm_source=facebook&utm_medium=social&utm_campaign=p",
  );
});

test("firstComment uses the configured link alone when no text is set, and skips a {url} text without a link", () => {
  assert.equal(
    firstComment("x", {
      config: { url: "https://nuriaromero.dev/" },
      campaign: "p",
    }),
    "https://nuriaromero.dev/?utm_source=x&utm_medium=social&utm_campaign=p",
  );
  assert.equal(
    firstComment("x", { config: { text: "Más en {url}" }, campaign: "p" }),
    null,
  );
  assert.equal(
    firstComment("x", { config: { text: "Sin enlace" }, campaign: "p" }),
    "Sin enlace",
  );
});

test("CLI dry run prints the request plan and a warning for a piece without a link, and writes no request log", () => {
  const { root, piece } = fixture();
  try {
    const r = run(root, [
      "--piece",
      piece,
      "--at",
      "2026-11-24T10:00:00+01:00",
    ]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /Postiz requests planned: 3 \(0\/30 used/);
    assert.match(r.stderr, /WARN instagram: no link/);
    const out = JSON.parse(r.stdout);
    assert.equal(out.rateLimit.remaining, 30);
    assert.equal(
      existsSync(join(root, ".claude/state/social/postiz-requests.json")),
      false,
    );
    const linked = run(root, [
      "--piece",
      piece,
      "--at",
      "2026-11-24T10:00:00+01:00",
      "--comment-url",
      "https://nuriaromero.dev/",
    ]);
    assert.match(
      JSON.parse(linked.stdout).networks.instagram.payload.posts[0].value[1]
        .content,
      /^https:\/\/nuriaromero\.dev\/\?utm_source=instagram/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("buildMetricoolPayload carries the TikTok title (Metricool tiktokData.title) when given", () => {
  const payload = buildMetricoolPayload({
    network: "tiktok",
    text: "Caption",
    date: "2026-11-24T10:00:00+01:00",
    timezone: "Europe/Madrid",
    mediaUrls: [],
    title: "La foto de 2014",
  });
  assert.equal(payload.title, "La foto de 2014");
  assert.equal(
    "title" in
      buildMetricoolPayload({
        network: "instagram",
        text: "C",
        date: "2026-11-24T10:00:00Z",
        mediaUrls: [],
      }),
    false,
  );
});

test("publishPiece puts the copy TikTok title in the Metricool payload", async () => {
  const out = await publishPiece({
    ...baseInput(),
    client: null,
    dryRun: true,
  });
  assert.equal(out.networks.tiktok.metricool.title, "Título TikTok");
  assert.equal(out.networks.tiktok.status, "dry-run");
});

test("a Metricool TikTok without a title is an error already in the dry run, and nothing is uploaded for it", async () => {
  const input = {
    ...baseInput(),
    titles: {},
    gate: {
      ...allow,
      files: { ...allow.files, tiktok: ["export/tiktok-only.jpg"] },
    },
  };
  const dry = await publishPiece({ ...input, client: null, dryRun: true });
  assert.equal(dry.networks.tiktok.status, "error");
  assert.match(dry.networks.tiktok.error, /tiktok needs a title/);
  assert.match(dry.networks.tiktok.error, /--tiktok-title/);
  assert.equal(dry.networks.tiktok.metricool, undefined);
  assert.equal(dry.networks.instagram.status, "dry-run");
  assert.equal(dry.ok, false);
  assert.equal(dry.requests.uploads, 2);
  const client = fakeClient();
  const real = await publishPiece({ ...input, client, dryRun: false });
  assert.deepEqual(client.calls.upload, ["01.jpg", "02.jpg"]);
  assert.equal(real.networks.tiktok.status, "error");
  assert.equal(real.networks.tiktok.metricool, undefined);
  assert.equal(real.networks.instagram.status, "scheduled");
  assert.equal(real.ok, false);
});

test("a TikTok photo post title over 90 characters is an error; a video title is not held to 90", async () => {
  const long = "a".repeat(91);
  const photo = await publishPiece({
    ...baseInput(),
    titles: { tiktok: long },
    client: null,
    dryRun: true,
  });
  assert.equal(photo.networks.tiktok.status, "error");
  assert.match(photo.networks.tiktok.error, /90 characters/);
  const ninety = await publishPiece({
    ...baseInput(),
    titles: { tiktok: "ñ".repeat(90) },
    client: null,
    dryRun: true,
  });
  assert.equal(ninety.networks.tiktok.status, "dry-run");
  const video = await publishPiece({
    ...baseInput(),
    titles: { tiktok: long },
    gate: { ...allow, files: { ...allow.files, tiktok: ["export/v.mp4"] } },
    client: null,
    dryRun: true,
  });
  assert.equal(video.networks.tiktok.status, "dry-run");
  assert.equal(video.networks.tiktok.metricool.title, long);
});

test("parseArgs takes --tiktok-title like --youtube-title", () => {
  const a = parseArgs([
    "--piece",
    "p",
    "--at",
    "2026-11-24T10:00:00Z",
    "--tiktok-title",
    "Mi título",
  ]);
  assert.equal(a.tiktokTitle, "Mi título");
});

test("CLI sends the copy TikTok title, --tiktok-title overrides it, and a missing one fails the dry run", () => {
  const { root, piece } = fixture();
  try {
    const at = "2026-11-24T10:00:00+01:00";
    const fromCopy = run(root, ["--piece", piece, "--at", at]);
    assert.equal(fromCopy.status, 0, fromCopy.stderr);
    assert.equal(
      JSON.parse(fromCopy.stdout).networks.tiktok.metricool.title,
      "Copy TikTok title",
    );
    const flag = run(root, [
      "--piece",
      piece,
      "--at",
      at,
      "--tiktok-title",
      "Flag title",
    ]);
    assert.equal(
      JSON.parse(flag.stdout).networks.tiktok.metricool.title,
      "Flag title",
    );
    const missing = run(root, ["--piece", piece, "--at", at], {
      FAKE_NO_TIKTOK_TITLE: "1",
    });
    assert.equal(missing.status, 1);
    const out = JSON.parse(missing.stdout);
    assert.equal(out.networks.tiktok.status, "error");
    assert.equal(out.networks.instagram.status, "dry-run");
    assert.match(missing.stderr, /FAIL tiktok: tiktok needs a title/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("buildPostizPost turns a thread into one value item per post, media on the first, the comment last", () => {
  const body = buildPostizPost({
    integrationId: "x1",
    date: "2026-12-05T09:00:00Z",
    text: ["Post 1", "Post 2", "Post 3"],
    media: [{ id: "m1", path: "https://p/u/a.jpg" }],
    comment: "https://nuriaromero.dev/",
    settings: { __type: "x", who_can_reply_post: "everyone" },
  });
  const value = body.posts[0].value;
  assert.deepEqual(
    value.map((v) => v.content),
    ["Post 1", "Post 2", "Post 3", "https://nuriaromero.dev/"],
  );
  assert.deepEqual(value[0].image, [{ id: "m1", path: "https://p/u/a.jpg" }]);
  assert.deepEqual(
    value.slice(1).map((v) => v.image),
    [[], [], []],
  );
});

test("buildPostizPost with a single text keeps the post plus comment shape", () => {
  const body = buildPostizPost({
    integrationId: "t1",
    date: "2026-12-05T09:00:00Z",
    text: "Solo",
    media: [],
    comment: null,
    settings: { __type: "threads" },
  });
  assert.deepEqual(body.posts[0].value, [{ content: "Solo", image: [] }]);
});

test("publishPiece publishes a text-only thread on x and threads with no upload", async () => {
  const client = fakeClient({
    integrations: [
      { id: "x1", identifier: "x", disabled: false },
      { id: "th1", identifier: "threads", disabled: false },
    ],
  });
  const out = await publishPiece({
    piece: "2026-12-05-texto-categoria",
    networks: ["x", "threads"],
    at: "2026-12-05T10:00:00+01:00",
    timezone: "Europe/Madrid",
    gate: { allow: true, files: { x: [], threads: [] } },
    captions: { x: ["Uno", "Dos"], threads: ["Uno largo"] },
    routes: DEFAULT_ROUTES,
    postiz: { firstComment: { url: "https://nuriaromero.dev/" } },
    client,
    readFile: async () => new Uint8Array(),
    dryRun: false,
  });
  assert.equal(out.ok, true);
  assert.deepEqual(client.calls.upload, []);
  assert.deepEqual(out.requests, {
    integrations: 1,
    uploads: 0,
    posts: 2,
    total: 3,
  });
  const x = out.networks.x.payload.posts[0].value;
  assert.deepEqual(
    x.slice(0, 2).map((v) => v.content),
    ["Uno", "Dos"],
  );
  assert.match(x[2].content, /utm_source=x/);
  assert.equal(
    out.networks.threads.payload.posts[0].value[0].content,
    "Uno largo",
  );
  assert.equal(out.networks.x.status, "scheduled");
});

test("resolveRoutes accepts browser as a route", () => {
  assert.equal(
    resolveRoutes({ routes: { linkedin: "browser" } }).linkedin,
    "browser",
  );
});

test("a network routed to browser calls no API and hands its posts and files to the orchestrator", async () => {
  const client = fakeClient();
  const input = {
    piece: "2026-12-05-texto-categoria",
    networks: ["linkedin"],
    at: "2026-12-05T10:00:00+01:00",
    timezone: "Europe/Madrid",
    gate: { allow: true, files: { linkedin: ["export/01.jpg"] } },
    captions: { linkedin: ["Post de LinkedIn"] },
    routes: { ...DEFAULT_ROUTES, linkedin: "browser" },
    postiz: {},
    client,
    readFile: async () => new Uint8Array(),
  };
  const dry = await publishPiece({ ...input, dryRun: true });
  assert.equal(dry.networks.linkedin.status, "dry-run");
  const out = await publishPiece({ ...input, dryRun: false });
  assert.equal(out.ok, true);
  assert.equal(out.networks.linkedin.route, "browser");
  assert.equal(out.networks.linkedin.status, "ready-for-browser");
  assert.deepEqual(out.networks.linkedin.browser, {
    network: "linkedin",
    posts: ["Post de LinkedIn"],
    files: ["export/01.jpg"],
    date: "2026-12-05T10:00:00+01:00",
    timezone: "Europe/Madrid",
  });
  assert.deepEqual(out.requests, {
    integrations: 0,
    uploads: 0,
    posts: 0,
    total: 0,
  });
  assert.deepEqual(client.calls, { upload: [], posts: [], list: 0 });
});

test("briefCommentUrl reads the Enlace or Link line of a brief and ignores everything else", () => {
  assert.equal(
    briefCommentUrl(
      "# Brief\n\n- Formato: texto\n- Enlace: https://nuriaromero.dev/seo-local-sevilla/\n",
    ),
    "https://nuriaromero.dev/seo-local-sevilla/",
  );
  assert.equal(
    briefCommentUrl("- Link: <https://nuriaromero.dev/diseno-web-sevilla/>"),
    "https://nuriaromero.dev/diseno-web-sevilla/",
  );
  assert.equal(
    briefCommentUrl("- Fuente: https://support.google.com/x\n"),
    null,
  );
  assert.equal(briefCommentUrl("- Enlace: pendiente\n"), null);
  assert.equal(briefCommentUrl(""), null);
});

test("CLI dry run takes the comment link from the brief Enlace line, with UTM tags", () => {
  const { root, piece } = fixture();
  try {
    writeFileSync(
      join(piece, "brief.md"),
      "# Brief\n\n- Enlace: https://nuriaromero.dev/seo-local-sevilla/\n",
    );
    const r = run(root, [
      "--piece",
      piece,
      "--at",
      "2026-11-24T10:00:00+01:00",
    ]);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(
      out.networks.instagram.comment,
      "https://nuriaromero.dev/seo-local-sevilla/?utm_source=instagram&utm_medium=social&utm_campaign=2026-11-24-carrusel-x",
    );
    const value = out.networks.instagram.payload.posts[0].value;
    assert.equal(value.at(-1).content, out.networks.instagram.comment);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CLI --comment-url wins over the brief Enlace line", () => {
  const { root, piece } = fixture();
  try {
    writeFileSync(
      join(piece, "brief.md"),
      "- Enlace: https://nuriaromero.dev/seo-local-sevilla/\n",
    );
    const r = run(root, [
      "--piece",
      piece,
      "--at",
      "2026-11-24T10:00:00+01:00",
      "--comment-url",
      "https://nuriaromero.dev/contacto/",
    ]);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.match(
      out.networks.instagram.comment,
      /^https:\/\/nuriaromero\.dev\/contacto\/\?utm_source=instagram/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("titleText drops the bold label the copy writes before a network title", async () => {
  const { titleText } = await import("../scripts/lib/social-publish.mjs");
  assert.equal(
    titleText("**Título:** Qué poner en la descripción de tu ficha de Google"),
    "Qué poner en la descripción de tu ficha de Google",
  );
  assert.equal(titleText("**Title:** A plain title"), "A plain title");
  assert.equal(titleText("Título: Sin negrita"), "Sin negrita");
  assert.equal(titleText("A title with no label"), "A title with no label");
  assert.equal(titleText("Chatbot: que conteste con tu información"), "Chatbot: que conteste con tu información");
  assert.equal(titleText(""), "");
  assert.equal(titleText(undefined), "");
});
