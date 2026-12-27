// CLI: node scripts/blog-topic-demand.mjs --volume 170 --date 2026-12-12 \
//        --months "2026-11=1600,2026-10=50,2026-09=50,2026-08=70"
// Prints one Spanish line; exits 0 for holds, weak and no-data (it is a notice,
// not a gate). Exit 2 on a usage error. No external service (ADR 0024).
import { checkDemand, demandLine } from "./lib/topic-demand.mjs";

const usage = (message) => {
  console.error(`blog-topic-demand: ${message}`);
  console.error(
    'usage: node scripts/blog-topic-demand.mjs [--volume <n>] --date <YYYY-MM-DD> --months "<YYYY-MM>=<n>,..."',
  );
  process.exit(2);
};

const opts = {};
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) {
  const key = args[i];
  if (
    !["--volume", "--date", "--months"].includes(key) ||
    args[i + 1] === undefined
  )
    usage(`unknown or incomplete option ${key}`);
  opts[key.slice(2)] = args[i + 1];
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(opts.date ?? ""))
  usage("--date <YYYY-MM-DD> is required");

let volume = null;
if (opts.volume !== undefined) {
  if (!/^\d+$/.test(opts.volume)) usage("--volume must be a whole number");
  volume = Number(opts.volume);
}

const months = [];
for (const part of (opts.months ?? "").split(",").filter(Boolean)) {
  const match = /^(\d{4}-\d{2})=(\d+)$/.exec(part.trim());
  if (!match) usage(`malformed month '${part}', expected YYYY-MM=<n>`);
  months.push({ month: match[1], volume: Number(match[2]) });
}

const check = checkDemand({ volume, months });
console.log(demandLine({ volume, date: opts.date, ...check }));
