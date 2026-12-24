# NRD-740 - Demand and competition study by municipality

Path: light. A one-off study plus an offline helper script, in one layer, touching no living spec. There is no OpenSpec change; this file is the design and Jira holds the status.

## Why

[NRD-740](https://nuriaromerodev.atlassian.net/browse/NRD-740), epic NRD-2 (M1). It blocks [NRD-329](https://nuriaromerodev.atlassian.net/browse/NRD-329), the first batch of municipality pages. The earlier study (`seo/estudios/2026-11-21-municipios-sevilla-demanda.md`) covered the whole province, left Camas and Carmona without results data, and did not keep each result's title and address. The owner wants measured demand and competition inside the published service area before any page is made.

## What changes

- A new dated study in Spanish, `seo/estudios/<date>-municipios-zona-servicio.md`, next to the earlier one, with its data in a JSON file of the same name.
- A tested script that plans the paid queries and applies the fixed rules of AC3, AC4 and AC7 to AC12 to the saved data.

`<date>` is the day the measurement runs (`YYYY-MM-DD`).

## Out of scope

- Municipality pages, the zones block and the footer (NRD-329).
- Any change under `src/` or `public/`, including `keywordOwners` in `src/data/seo-intents.ts` and the rank tracking list.
- Re-measuring municipalities outside `SERVICE_ZONES`, or any query outside the four of AC7.

## Acceptance criteria

- AC1: Dados los 16 municipios de la zona de servicio publicada distintos de Sevilla capital, cuando leo el estudio, entonces cada uno tiene la búsqueda con más demanda de «diseño web» o «SEO» con su nombre, con su volumen mensual, su fuente y su fecha, o dice «sin dato» (se consultó y no hay volumen) o «sin medir» (no se consultó), y nunca «cero».
- AC2: Dado un municipio con una búsqueda de 10 o más al mes, cuando leo su ficha en el estudio, entonces dice cuántos de los 10 primeros resultados orgánicos de Google son páginas dedicadas a ese municipio y en qué fecha se miró.
- AC3: Dados los datos de AC1 y AC2, cuando leo la recomendación, entonces propone 2 o 3 municipios que tengan 10 o más búsquedas al mes y como máximo 3 páginas dedicadas entre los 10 primeros resultados, o dice que no hay tanda si no llegan a 2 y muestra qué condición falla en cada uno.
- AC4: Dado que cada búsqueda tiene una sola página propietaria en el sitio, cuando leo la propuesta, entonces cada municipio elegido tiene una búsqueda principal que no es de otra página, y «consultor seo en la rinconada» sigue siendo de /seo-local-sevilla/.
- AC5: Dado que solo se publica contenido local real, cuando leo la propuesta de cada municipio elegido, entonces encuentro la lista de datos locales que tiene que confirmar la dueña y ningún dato, cliente o caso inventado.
- AC6: Dado que las consultas son de pago, cuando termina el estudio, entonces enumera las consultas hechas y son 15 como máximo.
- AC7: Dado el máximo de 15 consultas, cuando leo el método del estudio, entonces por cada municipio se han medido solo estas cuatro búsquedas («diseño web X», «seo X», «consultor seo X» y «agencia seo X»), el volumen ha gastado 7 consultas como máximo para reservar el resto a los resultados de Google, y lo que quede fuera del límite figura como «sin medir» y no se puede elegir.
- AC8: Dado el recuento de AC2, cuando leo la ficha de un municipio, entonces solo cuentan como páginas dedicadas las de un proveedor con el municipio en el título o en la dirección de la página, y aparte, sin sumar, figuran los directorios, las fichas del mapa y las páginas citadas en la respuesta de IA de Google.
- AC9: Dado un municipio con una búsqueda de 10 o más al mes, cuando leo su ficha, entonces dice si Google la entiende como local, es decir, si al menos 1 de los 10 primeros resultados o una ficha del mapa se refiere al municipio, y si no es así el municipio no cumple la condición de demanda.
- AC10: Dado que San José de la Rinconada es un núcleo de La Rinconada, cuando leo el estudio, entonces los dos nombres están medidos por separado y la propuesta incluye como máximo una página para ambos, que cuenta como un solo municipio.
- AC11: Dado que más de 3 municipios cumplen las condiciones, cuando leo la recomendación, entonces van primero los que tienen menos páginas dedicadas y después los de más volumen, y si el empate sigue decide el orden de la zona de servicio publicada y los demás empatados figuran como suplentes.
- AC12: Dada una búsqueda con un mes que triplica o supera el triple de la mediana de los demás meses, cuando leo su volumen, entonces el pico está anotado y la condición de 10 al mes y el orden de AC11 usan la mediana de los demás meses.

## Paid measurement (DataForSEO access and the 15-query cap)

- **Access.** The queries need the `dataforseo` MCP server (`mcp__dataforseo__*`). An entry with that name exists in the owner's user-level Claude configuration; whether it answers was not tested while designing. The `team-harness:developer` agent does not list these tools, so **the orchestrating session makes the calls** in task 1.2 and hands the saved responses to the developer.
- **No access, no study.** If the tools are missing, or the first call returns an access or balance error, stop: comment it on NRD-740 and leave 1.2 and 1.3 open. No figure is estimated or taken from another source.
- **Hard cap: 15 calls in total, at most 7 of them for volume.** One tool call is one query. Failed and empty calls count. This is stricter than `seo.dataforseo.maxCallsPerRun` (30) and is never raised in the run.

| Step           | Tool                               | Calls                            | Settings                                           |
| -------------- | ---------------------------------- | -------------------------------- | -------------------------------------------------- |
| Volume         | `kw_data_google_ads_search_volume` | up to 7, one per block of `plan` | Spain (2724), `es`, 10 queries per call            |
| Google results | `serp_organic_live_advanced`       | the rest, up to 15 in total      | `Seville,Andalusia,Spain`, `es`, desktop, depth 20 |

- 16 municipalities x 4 queries = 64 queries, so 6 blocks of 10 and one of 4. The block size comes from the limit measured in the earlier study (the tool returned only the first 10).
- With 7 volume calls there is no room to repeat a failed block: its queries stay "sin medir", except where D3 allows the dated earlier figure. A failed results call may be repeated only while the total stays within 15.
- Depth 20 leaves room for 10 organic results after other result types; only the first 10 organic ones are kept. If fewer come back, the study states how many.
- Raw responses are saved in `.claude/state/seo/nrd-740/` (untracked). The committed JSON is the evidence.

## Decisions

### D1 Measure all 64 volumes again in one run

The seven calls fit the cap, give every municipality the same date and source, and return the monthly series that AC12 needs and the earlier study did not keep. Google Ads is used rather than Labs because Labs omits some queries that Ads does measure.

### D2 Fixed rules run in a script, judgement stays with the model

Query list, caps, spikes, counting, eligibility, order and tables come from `scripts/municipality-study.mjs`, tested and offline. The model only classifies each result (`kind`, `refersToMunicipality`, with a short `evidence` quote) and writes the prose.

### D3 Reuse of the earlier study is limited to volumes

If a volume block fails, a figure from the 2026-11-21 study may be used for a query it lists, with that source and date and the note "pico sin comprobar" when there is no monthly series. Its results counts are not reused: it kept no title and address per result, so they cannot be recounted under AC8.

### D4 One results query per municipality, on its main query

The main query is the one with the highest effective volume (D5) among the four that no other page owns; ties follow the order of AC7. A municipality needs its results looked at when that volume is 10 or more. If only an owned query reaches 10, that one is looked at, and the municipality fails the ownership condition. When more municipalities qualify than calls remain, the order is effective volume, then `SERVICE_ZONES` order; the rest show "sin medir" and cannot be chosen.

### D5 Effective volume handles spikes

Take the highest month. If it is above 0 and at least three times the median of the other months, the spike is noted and the effective volume is that median; otherwise it is the reported volume. The 10-a-month condition and the order use the effective volume, and the study shows both figures.

### D6 Matching a municipality name

Names and text are compared with `normaliseTerm` (`scripts/lib/keyword-ownership.mjs`), so accents and hyphens do not matter. A dedicated page is an organic result among the first 10 with `kind: "provider"`, `refersToMunicipality: true` and the name in the title or address. The address is also compared without spaces, for `doshermanas`-style domains. When the results show a masked URL, the address is the visible breadcrumb. For La Rinconada, "san jose de la rinconada" is removed before matching. The other sense of "camas" or "carmona" is excluded by `refersToMunicipality: false`, always with its evidence.

### D7 La Rinconada and query ownership

A query is owned when it equals a `keywordOwners` entry or "consultor seo en la rinconada" (owner `/seo-local-sevilla/`), compared after `normaliseTerm` and without the words "en" and "de". So "consultor seo la rinconada" can never be the main query of a new page. The Rinconada exception lives in the script, because the registry is site data and out of scope. La Rinconada and San José de la Rinconada are measured and shown separately, and only the better placed of the two stays in the ranking.

## Requirements and scenarios

### Requirement: Query plan within the cap

The script SHALL build exactly four queries for each published municipality except "Sevilla capital", and SHALL reject data with more than 15 calls or more than 7 volume calls.

#### Scenario: SC1 Plan (AC1, AC7)

- WHEN `plan` runs
- THEN it prints 64 queries for 16 municipalities in 7 blocks of 10 at most

#### Scenario: SC2 Cap exceeded (AC6, AC7)

- WHEN the data lists 16 calls, or 8 volume calls, counting failed ones
- THEN `serps` and `report` exit 1 naming the limit

#### Scenario: SC3 More candidates than calls left (AC7)

- WHEN 9 municipalities reach 10 a month and 8 calls remain
- THEN `serps` lists 8 in the order of D4 and `report` shows the ninth as "sin medir", not eligible

### Requirement: Honest volumes

The study MUST distinguish a measured volume, "sin dato" and "sin medir", and MUST NOT print "cero" or 0 as a volume.

#### Scenario: SC4 Missing volumes (AC1)

- WHEN a query was asked and has no volume, and another was never asked
- THEN they read "sin dato" and "sin medir", and a measured one shows its volume, source and date

#### Scenario: SC5 Spike (AC12)

- WHEN the months are eleven of 10 and one of 320
- THEN the spike is noted and the effective volume is 10

#### Scenario: SC6 Below the threshold without the spike (AC12)

- WHEN one month is 90 and the median of the others is 0
- THEN the municipality fails the demand condition

### Requirement: Competition count

The script SHALL count dedicated pages as in D6 and SHALL list directories, map listings and pages cited in the AI answer separately, without adding them.

#### Scenario: SC7 What counts (AC2, AC8)

- WHEN the first 10 results hold two provider pages naming the municipality, one directory naming it and one generic provider page, with a map listing and an AI citation
- THEN the count is 2, with the date, and the rest appear apart

#### Scenario: SC8 Not understood as local (AC9)

- WHEN no result among the first 10 and no map listing refers to the municipality
- THEN the sheet says Google does not read it as local and the municipality fails the demand condition

### Requirement: Recommendation

The script SHALL propose the best 2 or 3 municipalities that meet every condition, ordered by fewer dedicated pages, then effective volume, then `SERVICE_ZONES` order.

#### Scenario: SC9 More than three qualify (AC3, AC11)

- WHEN five municipalities qualify
- THEN the first three are proposed and the others are listed as substitutes

#### Scenario: SC10 No batch (AC3)

- WHEN fewer than two qualify
- THEN it says there is no batch and shows the failing condition of each municipality

#### Scenario: SC11 One page for both Rinconada names (AC10)

- WHEN La Rinconada and San José de la Rinconada both qualify
- THEN both sheets appear and only one enters the ranking

#### Scenario: SC12 Owned query (AC4)

- WHEN "consultor seo la rinconada" has the highest volume of La Rinconada
- THEN the main query is another of its four, or the municipality fails the ownership condition

### Requirement: Local facts are asked, never written

For each proposed municipality the study MUST list the local facts the owner has to confirm as open questions, with no invented fact, client or case.

#### Scenario: SC13 Owner questions (AC5)

- WHEN the study proposes a municipality
- THEN its section has an unanswered list under "Datos que tiene que confirmar la dueña"

## Files

All in layer `app`. `seo/estudios/` belongs to no layer and is a shared path, edited by the subtasks below.

| File                                                | Action                 | Task     |
| --------------------------------------------------- | ---------------------- | -------- |
| `scripts/lib/municipality-study.mjs`                | create: pure functions | 1.1      |
| `scripts/municipality-study.mjs`                    | create: CLI            | 1.1      |
| `tests/municipality-study.test.js`                  | create, then extend    | 1.1, 1.3 |
| `seo/estudios/<date>-municipios-zona-servicio.json` | create: data           | 1.2      |
| `seo/estudios/<date>-municipios-zona-servicio.md`   | create: study          | 1.3      |

Read, not changed: `src/data/service-zones.ts` (`SERVICE_ZONES`), `src/data/seo-intents.ts` (`keywordOwners`), `scripts/lib/keyword-ownership.mjs` (`normaliseTerm`).

## Interfaces

```js
// scripts/lib/municipality-study.mjs
buildPlan(municipalities); // -> { queries: [{ municipality, query }], blocks: string[][] }
effectiveVolume({ volume, monthly }); // -> { value, spike: { month, volume } | null, unchecked }
isOwned(query, owners); // -> boolean
mentions(municipality, text, { address }); // -> boolean
validateData(data, municipalities); // -> string[] of errors
serpPlan(data, municipalities, owners); // -> [{ municipality, query }], fits the calls left
evaluate(data, municipalities, owners); // -> { sheets, proposed, substitutes, batch }
renderReport(result, data); // -> Markdown in Spanish
```

CLI: `node scripts/municipality-study.mjs plan | serps <data.json> | report <data.json>`. Exit 0 on success, 1 on invalid data, 2 on wrong usage, as in `scripts/blog-word-count.mjs`. It never opens the network. The TypeScript data files are imported directly, as `scripts/check-seo-15.mjs` does.

## Data

No site data, storage or migration. The data file:

```json
{
  "version": 1,
  "calls": [
    {
      "n": 1,
      "tool": "",
      "date": "YYYY-MM-DD",
      "params": {},
      "status": "ok|error"
    }
  ],
  "volumes": [
    {
      "municipality": "",
      "query": "",
      "status": "measured|no-data|not-measured",
      "volume": 10,
      "monthly": [{ "month": "YYYY-MM", "volume": 10 }],
      "source": "",
      "date": "YYYY-MM-DD",
      "call": 1
    }
  ],
  "serps": [
    {
      "municipality": "",
      "query": "",
      "date": "YYYY-MM-DD",
      "call": 8,
      "organic": [
        {
          "rank": 1,
          "title": "",
          "address": "",
          "kind": "provider|directory|other",
          "refersToMunicipality": true,
          "evidence": ""
        }
      ],
      "mapPack": [
        { "title": "", "refersToMunicipality": true, "evidence": "" }
      ],
      "aiAnswer": [{ "title": "", "url": "" }]
    }
  ]
}
```

`volumes` has all 64 rows. `volume` is null unless the status is `measured`. `call` is null for a figure reused under D3. Map listings keep only the business name: no phone, address or reviewer data.

**Study outline (Spanish).** Resumen; Recomendación; Ficha de cada municipio; Propuesta por municipio elegido (búsqueda principal and "Datos que tiene que confirmar la dueña"); Método y límites; Consultas hechas; Anexo with the 64 queries. Tables and sheets come from `report`, pasted between `<!-- study:generated:start -->` and `<!-- study:generated:end -->`. The owner questions cover: business types she has worked with there, a real client or job she may name, whether she meets clients in person there and how long it takes, and local areas or places worth naming.

## Test plan

TDD order, all in `tests/municipality-study.test.js`, with synthetic data built in the test.

1. Task 1.1, failing first:
   - plan: SC1 (AC1, AC7)
   - caps and planning of results queries: SC2, SC3 (AC6, AC7)
   - volume states and spikes, including months without a series: SC4, SC5, SC6 (AC1, AC12)
   - counting, name matching (accents, hyphens, joined domain, La Rinconada inside San José de la Rinconada) and local sense: SC7, SC8 (AC2, AC8, AC9)
   - selection, substitutes, no batch, Rinconada pair, owned query: SC9 to SC12 (AC3, AC4, AC10, AC11)
2. Task 1.3, failing first: the committed study and its JSON exist, the data passes `validateData`, the generated block equals `report` once runs of spaces and dashes are collapsed (Prettier realigns tables), and each proposed municipality has a non-empty "Datos que tiene que confirmar la dueña" list: SC13 (AC1 to AC12).

Then `node --test tests/*.test.js` and `pnpm build`.

## Real-browser / e2e checks

None: the published site does not change and there is no UI. QA reads the study against AC1 to AC12, compares a sample of rows with the JSON, counts the calls, and confirms the branch diff touches nothing under `src/` or `public/`.

## Risks

- **DataForSEO unavailable.** The story cannot finish; see "Paid measurement".
- **More than 8 candidates.** Some stay "sin medir". That is the accepted cost of the cap, and the study says so.
- **Thin demand.** The earlier study found 10 a month for most candidates, the lowest figure Google Ads reports. "No hay tanda" is a valid result.
- **Classification is a judgement.** Each result keeps its evidence in the JSON so QA can check it.
- **Results change over time.** Every count carries its date.

## ADRs

Relies on 0003 (single `app` layer, facts in `src/data`), 0006 (node:test and TDD), 0008 (Spanish copy, English code) and 0012 (keyword ownership registry). No new ADR.

## Tasks

- [x] 1.1 [NRD-741 app] Script that plans the queries and applies the study rules; tests: SC1 to SC12 in `tests/municipality-study.test.js`
- [ ] 1.2 [NRD-742 app] Paid measurement within the 15-query cap (calls by the orchestrating session) and data file; tests: `report` accepts the data file
- [ ] 1.3 [NRD-743 app] Study with the recommendation and the owner questions; tests: study matches its data, SC13
