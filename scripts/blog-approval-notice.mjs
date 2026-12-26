// Builds the approval notice of a finished post (ADR 0024):
//   node scripts/blog-approval-notice.mjs --slug <slug> --pr <n> \
//        --notes <file.md> --out <file in the temp folder> [--base origin/develop] [--root <repo>]
// It only writes the comment to a file: it never posts it and never touches a
// label (the harness script post-pr-comment.sh posts it). Exit: 0 written,
// 1 something is missing (nothing is written), 2 usage or tool error.
// Provisional: removed by NRD-621.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path, { posix } from "node:path";
import {
  addedLinks,
  buildNotice,
  demandFor,
  diffProblem,
  isPostAsset,
  missingSources,
  parseNotes,
  parseSources,
} from "./lib/approval-notice.mjs";
import { wasDraft } from "./lib/blog-posts.mjs";
import { latestNotice, parseJsonStream } from "./lib/publish-approval.mjs";
import { REPO_ROOT } from "./lib/repo-root.mjs";

class Usage extends Error {}

function parse(argv) {
  const names = {
    "--slug": "slug",
    "--pr": "pr",
    "--notes": "notes",
    "--out": "out",
    "--base": "base",
    "--root": "root",
  };
  const opts = { base: "origin/develop", root: REPO_ROOT };
  for (let i = 0; i < argv.length; i += 2) {
    const key = names[argv[i]];
    if (!key || argv[i + 1] === undefined)
      throw new Usage(`unknown or incomplete option ${argv[i]}`);
    opts[key] = argv[i + 1];
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(opts.slug ?? ""))
    throw new Usage("--slug <kebab-case slug> is required");
  if (!/^\d+$/.test(opts.pr ?? ""))
    throw new Usage("--pr <number> is required");
  if (!opts.out) throw new Usage("--out <file in the temp folder> is required");
  let inside = false;
  let dir = path.dirname(path.resolve(opts.out));
  try {
    const temp = realpathSync(tmpdir());
    dir = realpathSync(dir);
    inside = dir === temp || dir.startsWith(temp + path.sep);
  } catch {
    // a folder that does not exist is not in the temp folder
  }
  if (!inside) throw new Usage("--out must be a file in the temp folder");
  opts.out = path.join(dir, path.basename(opts.out));
  return opts;
}

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });

const frontValue = (front, key) => {
  const m = new RegExp(`^${key}:[ \\t]*(.*)$`, "m").exec(front);
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : null;
};

function readPost(source) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(
    source.replace(/^\uFEFF/, ""),
  );
  if (!m) return { problem: "the post has no frontmatter" };
  const [, front, body] = m;
  const cover =
    /^cover:[ \t]*\r?\n[ \t]+src:[ \t]*"([^"\r\n]+)"[ \t]*\r?\n[ \t]+alt:[ \t]*"((?:[^"\\\r\n]|\\.)*)"/m.exec(
      front,
    );
  return {
    frontmatter: front,
    title: frontValue(front, "title"),
    pubDate: frontValue(front, "pubDate"),
    body,
    cover: cover
      ? { src: cover[1], alt: cover[2].replace(/\\(.)/g, "$1") }
      : null,
  };
}

function main() {
  const opts = parse(process.argv.slice(2));
  const { root, slug } = opts;
  const git = (...args) => run("git", ["--literal-pathspecs", ...args], root);
  const problems = [];
  // Files are read from the commit the notice attests, never the working tree.
  const read = (file) => {
    try {
      return git("show", `${head}:${file}`);
    } catch {
      return null;
    }
  };

  // The commit must be the head of the PR.
  const head = git("rev-parse", "HEAD").trim();
  const pr = JSON.parse(
    run("gh", ["pr", "view", opts.pr, "--json", "headRefOid,url"], root),
  );
  const repo = /github\.com\/([^/]+\/[^/]+)\/pull\//.exec(pr.url ?? "")?.[1];
  if (!repo) throw new Error(`cannot read the repository from ${pr.url}`);
  if (pr.headRefOid !== head) {
    console.error(
      `blog-approval-notice: the local commit ${head} is not the head of the PR (${pr.headRefOid}); push or pull first`,
    );
    process.exit(1);
  }

  const postPath = `src/content/blog/${slug}.md`;
  const source = read(postPath);
  if (source === null) throw new Usage(`${postPath} does not exist`);
  const post = readPost(source);
  if (post.problem) problems.push(post.problem);
  if (!post.cover)
    problems.push(
      `${postPath} has no cover with src and alt in its frontmatter`,
    );
  const coverPath = post.cover
    ? posix.normalize(posix.join(posix.dirname(postPath), post.cover.src))
    : null;

  const folder = `seo/contenido/${slug}`;
  const tema = read(`${folder}/tema.md`) ?? "";
  const revision = /^- Modo: revisión/m.test(tema);
  const { demand, problem: demandProblem } = demandFor(tema);
  if (demandProblem) problems.push(demandProblem);

  // Added external links need a row in fuentes.md.
  const mergeBase = git("merge-base", opts.base, "HEAD").trim();
  const diff = git(
    "diff",
    "--text",
    "--no-ext-diff",
    "--no-textconv",
    "--unified=0",
    mergeBase,
    head,
    "--",
    postPath,
  );
  const hunk = diffProblem(diff);
  if (hunk) problems.push(hunk);
  if (source.includes("\0")) problems.push("the post contains a NUL byte");
  // A post that was new or a draft at the merge base (the first PR merged it as
  // a draft) is checked whole: the publication PR only removes `draft: true`.
  let before = null;
  try {
    before = git("show", `${mergeBase}:${postPath}`);
  } catch {
    // new post
  }
  const wholePost = before === null || wasDraft(before);
  const links = wholePost
    ? addedLinks(
        `@@\n${source
          .split("\n")
          .map((l) => `+${l}`)
          .join("\n")}`,
      )
    : addedLinks(diff);
  const sources = parseSources(read(`${folder}/fuentes.md`) ?? "");
  sources.problems.push(
    ...missingSources(links, sources.rows).map(
      (link) => `the external link ${link} has no row in ${folder}/fuentes.md`,
    ),
  );
  sources.required = wholePost || links.length > 0 || sources.rows.length > 0;

  if (coverPath) {
    if (!isPostAsset(coverPath))
      problems.push(
        `the cover ${coverPath} is not an image under src/assets/blog/`,
      );
    else {
      try {
        git("cat-file", "-e", `${head}:${coverPath}`);
      } catch {
        problems.push(`the cover ${coverPath} does not exist at the head`);
      }
    }
  }

  // Other pages of the site changed by the PR.
  const changed = git(
    "diff",
    "--name-only",
    "--no-renames",
    "-z",
    mergeBase,
    head,
  )
    .split("\0")
    .filter(Boolean);
  // Assets the post itself uses belong to the post; any other file is a page.
  const own = new Set(
    [...source.matchAll(/\.\.\/\.\.\/assets\/blog\/[^)\s"']+/g)]
      .map((m) => posix.normalize(posix.join(posix.dirname(postPath), m[0])))
      .filter(isPostAsset),
  );
  const otherPages = changed.filter(
    (f) =>
      !f.startsWith(`${folder}/`) &&
      f !== postPath &&
      f !== coverPath &&
      !own.has(f) &&
      f !== "seo/contenido/calendario.md" &&
      !f.startsWith("tests/"),
  );

  // Screenshots committed at the head.
  const shots = {};
  for (const file of ["movil.jpg", "escritorio.jpg"]) {
    try {
      git("cat-file", "-e", `${head}:${folder}/capturas/${file}`);
      shots[file] = true;
    } catch {
      shots[file] = false;
    }
  }

  // A notice already posted: what changed since then.
  let previous = null;
  const comments = parseJsonStream(
    run(
      "gh",
      ["api", `repos/${repo}/issues/${opts.pr}/comments`, "--paginate"],
      root,
    ),
  );
  const last = latestNotice(comments);
  if (last) {
    let changedFiles = [];
    try {
      changedFiles = git(
        "diff",
        "--name-only",
        "--no-renames",
        "-z",
        last.head,
        head,
      )
        .split("\0")
        .filter(Boolean);
    } catch {
      problems.push(
        `the commit ${last.head} of the previous notice is not in the repository`,
      );
    }
    previous = { ...last, changedFiles };
  }

  let notes = { others: "", changes: "" };
  if (opts.notes) {
    try {
      notes = parseNotes(readFileSync(opts.notes, "utf8"));
    } catch {
      throw new Usage(`cannot read the notes file ${opts.notes}`);
    }
  }

  const notice = buildNotice({
    head,
    repo,
    post: {
      frontmatter: post.frontmatter,
      slug,
      title: post.title,
      pubDate: post.pubDate,
      body: post.body ?? "",
    },
    cover: { path: coverPath, alt: post.cover?.alt ?? "" },
    sources,
    otherPages,
    notes,
    shots,
    demand,
    revision,
    previous,
  });
  problems.push(...notice.problems);
  if (problems.length) {
    for (const p of problems) console.error(`blog-approval-notice: ${p}`);
    process.exit(1);
  }
  mkdirSync(path.dirname(opts.out), { recursive: true });
  writeFileSync(opts.out, notice.body);
  console.log(
    `blog-approval-notice: wrote ${opts.out} (${notice.body.length} characters)`,
  );
}

try {
  main();
} catch (e) {
  console.error(`blog-approval-notice: ${e.message}`);
  process.exit(e instanceof Usage ? 2 : 2);
}
