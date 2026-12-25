<picture>
  <source media="(prefers-color-scheme: dark)" srcset="app/public/sscim-logo-dark.svg" />
  <img src="app/public/sscim-logo.svg" alt="SSCIM — Semiconductor Supply Chain Intelligence Map" width="480" />
</picture>

# SSCIM — Semiconductor Supply Chain Intelligence Map

[**December 25, 2026 update**](docs/UPDATE_2026-12-25.md) · Company profiles,
financial statements, earthquake screening, tablet improvements and the
refreshed chain index. [Previous update](docs/RESTORE_2026-10-14.md).

An explainable research tool for tracing how a semiconductor disruption moves
through a modeled supply chain. Pick a plant, an event, a stage or a country,
and see what it touches — with the propagation arithmetic shown rather than
hidden behind a single risk score.

**Live deployment:** <https://railgunbreaker.github.io/sscim/>

**SSCIM is not** a live trading signal, a prediction engine, a measured
trade-flow model, or investment advice. Every propagation coefficient is a
**declared prior**, chosen to be directionally sensible and inspectable, and
fitted to nothing.

---

## Screenshots

| | |
| --- | --- |
| **Layer 3 · Events** — the feed fills its column, with search, four filters and an exact match count | ![Events panel](docs/screenshots/events-layout-1366x936.png) |
| **Facility Playground · starting state** — a search field, not a dump of 275 plants | ![Playground start](docs/screenshots/playground-start-1920x1080.png) |
| **Facility Playground · TSMC Fab 18** — 53 inbound and 7 outbound relationships, with the visible count stated exactly and the table beside it reaching every one | ![TSMC Fab 18](docs/screenshots/playground-tsmc-fab18.png) |
| **Facility Playground · ASML, two hops** — multi-hop traversal, upstream left, downstream right | ![ASML two hops](docs/screenshots/playground-asml-2hop.png) |
| **Mobile** — search, graph, filters and details stack | ![Mobile playground](docs/screenshots/playground-mobile-375x812.png) |

---

## What it does

- **Earthquake screening** — choose Map → Earthquake to search USGS history,
  inspect semiconductor operator reports or screen a custom epicentre.
  Compare site capacity by day and test recovery scenarios. See the
  [research and worked example](docs/EARTHQUAKE_SCREENING.md).
- **Issuer financials** — annual and quarterly statements in company
  profiles, with period-end price-to-book where available. See
  [collection, coverage and limitations](docs/FINANCIALS.md).

- **Facility Playground** — pick one of 275 named plants and trace the modeled
  network around it: suppliers left, customers right, one hop or three or
  everything reachable. Expand a neighbour, collapse a branch, recentre on
  anything, walk back and forward, filter by company / country / stage /
  relationship type / strength, and open any connection to see exactly which
  company edge and which stage reach produced it.
- **Public supplier network** - explore 528 registered firms and 739 cited
  relationships from any of the 109 system companies, inside that company's own
  profile rather than in a workspace of its own. Levels 1-3 measure
  distance from the selected company; each connection points supplier to
  customer and opens its evidence. A persistent legend, level lists and
  shortest citation paths explain the graph. Dragging a node animates its
  neighbours while keeping the node under the pointer, then settles on release.
- **A profile for every chain company** - all 528 use the standard profile
  format, each at its own `#sel=company:<id>` URL, and each carrying its own
  documented network and its own plants. Tracking and modeled scores remain
  limited to the 109 system companies; outside firms provide context and
  explicitly mark unknown control fields. All 109 now have at least one
  documented connection; 9 still lack a second level in either direction and
  12 lack a third. Upstream, 64 reach a third supplier level.
  Modeled relationships and public disclosures stay separate. See the
  [public supplier network guide](docs/PUBLIC_SUPPLIER_NETWORK.md).
- **Geographic view** — every plant on a world map with the modeled links
  between them, and a hazard radius you can drop anywhere.
- **Modeled functional-centre engine** - retained for propagation calculations;
  the visible Network workspace now shows public company relationships.
- **History review** — the chain as it stood on any past date, recomputed by
  engine replay rather than read from a stored series.
- **Hazard screening** — which named plants a footprint touches, what share of
  each chain step they carry, and which modeled links it would sever.
- **Briefing generation** — a written summary of the current reading.
- **Shareable state** — view, pinned entity, reviewed date and the whole
  playground exploration travel in the URL.

Every facility-to-facility connection is a **modeled stage-mediated
relationship** — composed from a company-level supply relationship and stage
reachability — and never a confirmed shipment, customer contract or trade
route. Nothing in this dataset records which plant ships to which plant.

---

## Architecture

```
app/      React 18 + Vite. Six entry points built from one project:
          landing, guide, updates, dashboard, docs reader, admin console.
          The engine (app/src/engine/) is pure JS — no React, no DOM — so
          every propagation rule is unit-testable on its own.

server/   Express + SQLite (better-sqlite3). Holds the vault: companies,
          stages, the customer graph, facilities, events, owners, quotes.
          Serves /api/bundle to the dashboard and an admin API behind a
          bearer token.

docs/     Methodology, guides, and the generated reference library
          (source register, evidence coverage).

dist-app/ Build output. Deployed to GitHub Pages by .github/workflows/.
```

**The data path, and why the site works without a server.** The vault lives in
`server/data/sscim.db`, which is committed. `npm run snapshot` exports it to
`app/src/data/vault-snapshot.json`, which the build bundles. At runtime the
dashboard tries the API first and falls back to that snapshot when it is
unreachable — which is the normal case on GitHub Pages. **The static site never
depends on a machine being switched on**; the fallback is the deployment model,
not a failure mode, and the interface says `STATIC SNAPSHOT` rather than `LIVE`
when it is in use.

---

## Local setup

Requires Node 24+ (the snapshot export uses `process.loadEnvFile`).

```bash
git clone https://github.com/RailgunBreaker/sscim.git
cd sscim

cd server && npm ci      # better-sqlite3 builds here
cd ../app  && npm ci

npm run dev              # from app/ — exports the snapshot, builds docs, serves
```

`npm run dev` runs the snapshot export and documentation build first, so a
fresh clone gets a working dashboard with no further steps. The API is
optional; without it the app uses the snapshot.

To run the API as well:

```bash
cd server
cp .env.example .env     # set ADMIN_TOKEN to enable the admin surface
npm run dev              # http://localhost:8787 — also serves a status console at /
```

---

## Commands

### `app/`

| Command | What it does |
| --- | --- |
| `npm run dev` | Snapshot + docs, then the Vite dev server |
| `npm run build` | Snapshot + docs, production build to `dist-app/`, then the doc pages |
| `npm run snapshot` | Export `server/data/sscim.db` → `vault-snapshot.json` + landing stats |
| `npm run docs` | Rebuild the documentation library and runtime manifest |
| `npm run audit:data` | Read-only integrity audit over the exported snapshot |
| `npm test` | The full vitest suite |
| `npm run smoke` | Browser smoke suite over `dist-app/` at five viewports |
| `npm run smoke -- --shots` | The same, writing screenshots to `docs/screenshots/` |

### `server/`

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the vault API |
| `npm run earthquakes` | Refresh worldwide USGS M5+ earthquake history and the operator report index |
| `npm run shakemaps` | Refresh USGS intensity data at current facilities for the documented cases |
| `npm run financials` | Refresh the static company statement dataset from Yahoo Finance |
| `npm run pipeline` | Ingest → draft → triage → queue (add `--dry-run` to preview) |
| `npm run review` | Review the candidate queue from the terminal |
| `npm run sources` | Regenerate the source register and the evidence-coverage report |
| `npm run repair:provenance` | Idempotent repair of event provenance, public notes and incident grouping |

---

## Data refresh

1. `cd server && npm run pipeline` — ingests candidates, drafts classifications, triages the queue.
2. Review what is pending: `npm run review`, or the admin console at `admin.html` with `ADMIN_TOKEN` set.
3. Approve or reject. Approval inserts the event, appends its classification to `app/src/engine/event-assumptions.js`, and rolls the whole thing back if the assumption write fails.
4. `cd ../app && npm run snapshot` — checkpoints the WAL and re-exports.
5. `npm run audit:data && npm test` — the gate.
6. Commit the updated `.db` and push. The Pages workflow rebuilds and redeploys.

**Automatic approval is opt-in and off by default.** With
`SSCIM_TRIAGE_AUTO_APPROVE` unset, every relevant candidate waits for a person.
Set it to `on` for bounded unattended approval (High confidence only, no
duplicate flag, never without a draft). Anything approved that way is recorded
with `provenance='automatic'` and says so in its published source line; no
reviewer identity is ever invented. Automatic *rejection* is configured
separately (`SSCIM_TRIAGE_AUTO_REJECT`, default on) — a wrongly rejected
candidate stays in the queue and costs one glance to recover, while a wrongly
approved one is already published and already moving the index.

---

## Audit and test

```bash
cd app
npm run audit:data   # schema + graph integrity over the exported snapshot
npm test             # unit, engine and component tests
npm run build        # production build (also runs snapshot, docs, doc pages)
npm run smoke        # browser suite: layout at five viewports, playground, a11y
```

The audit fails the build on malformed data — dangling references, non-finite
values, out-of-range shares, an invalid stage graph. It reports warnings
separately and does not fail on them.

**A passing audit is a structural result, not a factual one.** See
[evidence coverage](docs/reference/EVIDENCE-COVERAGE.md), which keeps five
claims apart: schema integrity, graph integrity, citation completeness, source
quality, and factual validation. The last of those is **not established** for
this dataset — no figure has been checked against an independent measurement.

---

## Deployment

`.github/workflows/` builds and deploys to GitHub Pages on every push to `main`,
plus a daily rebuild so bundled stock quotes stay fresh. The workflow installs
both packages, refreshes quotes and daily chart history best-effort, exports the snapshot, runs the data
audit and the unit tests, and only then builds and uploads.

The Express backend does not run on Pages. If you host it elsewhere, set the
`VITE_API_BASE_URL` repository variable and the deployed dashboard will read
live data instead of the bundled snapshot — with no code change, and with the
snapshot still there as the fallback.

---

## Security model

- **Admin routes are behind a bearer token** (`ADMIN_TOKEN`). Without it the
  admin API answers 503 rather than running unauthenticated.
- **No token reaches a build artifact.** `ADMIN_TOKEN` is read from
  `server/.env` by the server process only; nothing in `app/` references it.
- **CORS is an allowlist.** localhost is always permitted so development needs
  no configuration; anything else comes from `SSCIM_ALLOWED_ORIGINS`. Requests
  with no `Origin` header (curl, the pipeline, health checks) pass, because
  those are not browser cross-origin requests at all.
- **Authenticated writes are rate-limited** — 60 per minute per credential by
  default (`SSCIM_ADMIN_RATE_MAX`, `SSCIM_ADMIN_RATE_LIMIT=off`). Reads are not
  limited, because the admin dashboard polls them. This does not replace the
  token; it bounds what a leaked one can do per minute on paths that insert
  events and can trigger a publish.
- **Internal review notes never reach public output.** Candidate identifiers,
  approve/reject commands and the publication log stay in `event_candidates`
  behind the admin token. Two independent guards enforce it — one on write, one
  on render — and a test over the generated snapshot fails the build if either
  is bypassed.
- **The public site has no server dependency.** It reads a committed snapshot.

---

## Limitations

- **No facility-level capacity, inventory, bill-of-materials, qualification or
  recovery-time data.** A capacity-constrained shock — a fab physically
  destroyed — would propagate differently than this model shows.
- **Facility significance is an analyst ordinal (1–5), not measured capacity.**
  Every share derived from it is a share of the modeled sample, never of world
  output.
- **Facility-to-facility links are composed, never observed.** They are the
  most that can honestly be built from company-level revenue share and stage
  adjacency.
- **Coverage is a curated sample.** An empty hazard radius means "no site in
  this sample", never "no site".
- **Country coverage has two tiers.** 16 countries carry a production share and
  contribute to scores; 8 more host facilities and contribute to none. The
  interface distinguishes them.
- **Propagation coefficients are declared priors, fitted to nothing.** See
  [MODEL_ROADMAP.md](docs/MODEL_ROADMAP.md) for what calibration would require.
- **Nothing here is a causal or probabilistic forecast.**

---

## Documentation

| | |
| --- | --- |
| [Project overview](docs/README.md) | What SSCIM is, in one page ([日本語](docs/README.ja.md) · [简体中文](docs/README.zh.md)) |
| [Public supplier network](docs/PUBLIC_SUPPLIER_NETWORK.md) | Company profiles, levels, coverage, interaction and authoring |
| [Public guide](docs/PUBLIC_GUIDE.md) | Plain-language walkthrough |
| [Methodology](docs/METHODOLOGY.md) | Every formula and declared prior |
| [**Model v7 specification**](docs/MODEL_V7_SPEC.md) | The canonical definition: notation, every formula, the parameter register, fallbacks, a reproducible worked example, validation status |
| [Calculation walkthrough](docs/calculation.md) | The arithmetic, step by step |
| [Release blockers](docs/RELEASE_BLOCKERS.md) | What must be decided before this is a public release |
| [Academic guide](docs/ACADEMIC_GUIDE.md) | How to cite it, and what not to claim |
| [Developer guide](docs/DEVELOPER_GUIDE.md) | Set up, build, change |
| [System architecture](docs/SYSTEM_ARCHITECTURE.md) | How the pieces fit |
| [**Source register**](docs/reference/SOURCE-REGISTER.md) | Every source cited, in Chicago style, with each citation's completeness graded |
| [**Evidence coverage**](docs/reference/EVIDENCE-COVERAGE.md) | How much of the dataset is sourced at all, and what a passing audit does not establish |
| [Model roadmap](docs/MODEL_ROADMAP.md) | Delivered, planned, and the gates between |

---

## License

> **⚠ PROPRIETARY — ALL RIGHTS RESERVED. Release blocked pending an owner decision.**

**This project is being prepared as a proprietary commercial product.** No
open-source licence applies, and none should be added. See
[`PROPRIETARY_NOTICE.md`](PROPRIETARY_NOTICE.md) for the all-rights-reserved
terms and what is explicitly *not* claimed, and
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for dependency and
third-party data attribution.

Dependency licences have been audited: 251 installed packages, all
permissive, **zero copyleft**.

**No license has been chosen for this repository.** Without one, default
copyright applies: the source is readable here, but no reuse, modification or
redistribution rights are granted — including the right to clone and run it.

Selecting a license assigns rights the repository owner holds, and it is
irreversible in practice, so it has deliberately **not** been made on their
behalf and no license has been invented. Until one is added, treat everything
here as all-rights-reserved.

[**`docs/RELEASE_BLOCKERS.md`**](docs/RELEASE_BLOCKERS.md) sets out exactly what
this blocks, why it was not resolved, the options, the two decisions that travel
with it (the curated dataset's terms, and inbound contribution terms), and the
five steps that close it.
