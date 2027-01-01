// CLI: node scripts/municipality-study.mjs plan | serps <data.json> | report <data.json>
// Offline helper of the municipality study (NRD-740). Never opens the network.
// Exit 0 on success, 1 on invalid data, 2 on wrong usage.
import { readFileSync } from "node:fs";
import {
  buildPlan,
  validateData,
  serpPlan,
  evaluate,
  renderReport,
  MAX_CALLS,
} from "./lib/municipality-study.mjs";

const { SERVICE_ZONES } = await import(
  new URL("../src/data/service-zones.ts", import.meta.url)
);
const { keywordOwners } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

const { municipalityPages } = await import(
  new URL("../src/data/municipality-pages.ts", import.meta.url)
);

// A municipality's own page does not make its searches "another page's".
const otherPagesOwners = keywordOwners.filter(
  (owner) => !municipalityPages.some((page) => page.slug === owner.url),
);

const municipalities = SERVICE_ZONES.municipalities.filter(
  (name) => name !== "Sevilla capital",
);

function usage(message) {
  if (message) console.error(`municipality-study: ${message}`);
  console.error(
    "usage: node scripts/municipality-study.mjs plan | serps <data.json> | report <data.json>",
  );
  process.exit(2);
}

function load(file) {
  if (!file) usage("missing data file");
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    return usage(`cannot read ${file}: ${error.message}`);
  }
  const errors = validateData(data, municipalities);
  if (errors.length) {
    for (const error of errors) console.error(`municipality-study: ${error}`);
    process.exit(1);
  }
  return data;
}

const [command, file, ...rest] = process.argv.slice(2);
if (rest.length) usage(`unexpected argument ${rest[0]}`);

if (command === "plan") {
  if (file) usage(`unexpected argument ${file}`);
  const { queries, blocks } = buildPlan(municipalities);
  console.log(
    `${queries.length} búsquedas de ${municipalities.length} municipios en ${blocks.length} bloques`,
  );
  blocks.forEach((block, i) => {
    console.log(`Bloque ${i + 1} (${block.length})`);
    for (const query of block) console.log(`  - ${query}`);
  });
} else if (command === "serps") {
  const data = load(file);
  const plan = serpPlan(data, municipalities, otherPagesOwners);
  console.log(
    `Consultas de resultados por hacer: ${plan.length} (quedan ${Math.max(0, MAX_CALLS - data.calls.length)} de ${MAX_CALLS})`,
  );
  for (const { municipality, query } of plan)
    console.log(`  - ${municipality}: ${query}`);
} else if (command === "report") {
  const data = load(file);
  console.log(
    renderReport(evaluate(data, municipalities, otherPagesOwners), data),
  );
} else {
  usage(command ? `unknown command ${command}` : "missing command");
}
