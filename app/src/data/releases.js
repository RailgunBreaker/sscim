/* ====================================================================
   releases.js — what changed, and when.

   The single source for the public updates page (updates.html) and the
   release history in docs/MODEL_ROADMAP.md. Dates are the real dates the
   work landed in the repository, not marketing dates: every `date` here
   corresponds to commits you can go and read.

   TWO RULES FOR ENTRIES, because a changelog is the easiest place in a
   project to start overclaiming:

     1. Say what was BUILT, not what it means. "244 named sites with
        coordinates and stage mapping" — not "comprehensive global
        coverage". The second sentence is the one a reader would later
        find to be false.

     2. Carry the limitation with the feature. Every entry that adds a
        capability also states what that capability still does not know.
        A reader who only ever reads this page should come away with an
        accurate sense of what the tool can and cannot do.

   `kind` drives the badge colour on the page:
     added / changed / removed / data / fixed
   ==================================================================== */

export const RELEASES = [
  {
    id: 'company-earthquake-2026-12-25',
    date: '2026-12-25',
    version: 'Progress report',
    title: 'Company profiles, earthquake screening and the December index',
    lede: 'Since October 14, you can trace a supplier to its plants, read the listed group’s accounts and check which sites experienced shaking during a past earthquake.',
    report: 'docs/UPDATE_2026-12-25.md.html',
    changes: [
      { kind: 'added', text: 'Explore 739 documented relationships across 528 company profiles. All 109 modeled companies have a connection. Follow suppliers or customers up to three levels and open the source behind a link.' },
      { kind: 'added', text: 'Compare annual and quarterly statements, EBITDA, revenue and price to book alongside price charts. The December 24 snapshot links 343 profiles to 340 listed issuers.' },
      { kind: 'added', text: 'Search 107,589 USGS earthquakes of magnitude 5 or greater. Nine cases pair ShakeMap estimates with operator reports. Custom scenarios let you vary the assumed capacity remaining by shaking intensity or by site.' },
      { kind: 'changed', text: 'The redesigned desktop dashboard keeps details beside the charts. Touch controls are larger, and rotating a tablet preserves the earthquake screen.' },
      { kind: 'fixed', text: 'Narrow screens skip the unused desktop map at startup. The dashboard can fall back to its dated snapshot when the API stalls.' },
      { kind: 'added', text: 'Open S. 6088 in Events to test revenue and EBITDA changes for ten issuers. The model uses disclosed sales and lets you vary the share affected and the share replaced.' },
      { kind: 'data', text: 'Ten announcements bring the feed to 202 events. The chain index eased from 5.415 on December 4 to 5.363 on December 25 as existing effects decayed. The new announcements carry no score.' },
    ],
    limits: 'Company accounts describe the reporting group. The earthquake screen uses today’s facilities, and the historical catalogue is uneven. Assumed capacity percentages are for testing scenarios. Only dated operator reports describe observed recovery.',
  },
  {
    id: 'research-restore-2026-10-14',
    date: '2026-10-14',
    version: 'v0.7.1',
    title: 'Research dashboard restored; news catch-up',
    lede: 'Restored the September 4 research dashboard, facility network and model from 79289b1, retaining its historical assumptions and data limitations.',
    changes: [
      { kind: 'changed', text: 'Returned to the original map, supply-chain propagation, history and facility playground. The later operational-evidence collection workflow is retired for this checkout.' },
      { kind: 'data', text: 'Added seven primary-source news announcements from September 7 to October 8, checked through October 14, 2026. This is a selected catch-up, not exhaustive news coverage. New announcements are display-only and carry no invented disruption score.' },
    ],
  },
  {
    id: 'model-v7',
    date: '2026-09-04',
    version: 'v0.7',
    title: 'Model v7: exposure robustness',
    lede: 'A breaking redesign of how an event becomes a number. Five things the previous model did were not defensible on inspection — this release fixes them, and publishes the arithmetic, the assumptions and the sensitivity analysis so the next reader can check the work rather than take it.',
    changes: [
      { kind: 'changed', text: 'Tagging an event to more stages no longer makes it hit harder. v6 injected an event\'s FULL severity independently at every stage it was tagged to, so the same earthquake scored four times if it was described thoroughly. Each incident now carries one signed source vector with an explicit per-stage exposure between 0 and 1, curated with a written basis.' },
      { kind: 'changed', text: 'Several reports of one disruption are now one disruption. Records are grouped into incidents before anything is scored, and only the primary record of an incident carries weight — the M7.1 Kumamoto earthquake arrived as eight separate records.' },
      { kind: 'changed', text: 'Persistence is a property of the event, not of the model. Five explicit temporal profiles replace a single 12-day half-life that decayed a standing export-control rule at the same rate as a same-week fab inspection. This is the largest single cause of the change in the headline number.' },
      { kind: 'fixed', text: 'The 5% hazard threshold is gone from the model. A footprint of 4.99% used to score nothing and 5.01% used to score a full-severity shock — so 5.01% and 100% were the only two answers available. A hazard now scales continuously with the modeled facility footprint inside the radius. The 5% line survives only as a display preference.' },
      { kind: 'fixed', text: 'An event tagged to a country that also hosts its stages counted twice. That double count is removed: an event reaches a country through its stage source and propagation, exactly once.' },
      { kind: 'fixed', text: 'Within one incident, two propagation paths that reconverge on a stage are the same disruption arriving twice, and are now summed rather than combined as though they were independent causes.' },
      { kind: 'fixed', text: 'Filing the same policy twice, or logging a revision of it, used to raise a stage\'s structural score with nothing having changed in the world. Policy records are now collapsed into families before scoring, so duplicates and revisions are idempotent by construction.' },
      { kind: 'changed', text: 'Scores that are normalized against the largest value in the current snapshot — network influence and company criticality — are now labelled snapshot-relative and published alongside the raw measure, because only the raw one is comparable between snapshots. Company criticality also stopped applying the graph twice, which re-ranks companies whose stages differ in connectivity.' },
      { kind: 'changed', text: 'Geographic concentration is published as an interval rather than a single number, because the concentration of the undisclosed share of a stage is not determined by the data. The conservative end remains the headline figure.' },
      { kind: 'changed', text: 'Countries now carry two separate numbers instead of one that mixed them: local pressure (how hard the part of the chain sitting there is being squeezed) and chain contribution (how much of the headline number that country is).' },
      { kind: 'added', text: 'Every coefficient now lives in one registry with a definition, a valid range, units, a rationale and a status. All of them read "assumption": none has been fitted to observed disruption outcomes, and the file says so per parameter.' },
      { kind: 'added', text: 'A global sensitivity analysis replaces three presets that moved every coefficient together in the same direction — a design that cannot tell you which assumption an answer rests on. A fixed-seed Sobol design over twelve dimensions now reports exactly that, with the categorical modelling choices reported separately.' },
      { kind: 'added', text: 'A canonical specification (docs/MODEL_V7_SPEC.md) with complete notation, every executable formula, the order of operations, the fallback rules, and a worked example small enough to reproduce with a calculator. Its parameter tables and worked example are generated from the code, and CI fails if a published number drifts from what the engine computes.' },
      { kind: 'data', text: 'Dataset advanced to 4 September 2026 and every event re-aged against it. No new events were ingested in this release: the newest record is still 21 August 2026, and the freshness readout reports that gap rather than hiding it.' },
    ],
    limits: 'None of this makes the model calibrated. Every coefficient is still a declared assumption, no parameter has been fitted to a real disruption outcome, and no out-of-sample validation exists — the specification states which validation activities have been done and which have not, and the two that would justify the word "validated" are among the ones that have not. This snapshot also supplies no evidence-based dependency shares at all, so every propagation coefficient rests on an equal split, which the audit now counts out loud rather than leaving implicit. The v6 results are preserved unchanged with their original model version; the v7 history is a retrospective and is labelled as one, because those numbers were never published on those dates.',
  },
  {
    id: 'live-first',
    date: '2026-08-22',
    version: 'v0.6',
    title: 'Live-first: history review, watchlists, and plant icons',
    lede: 'The dashboard stopped offering ways to invent events and started offering the two things the record can actually support: what the chain looked like in the past, and what you personally need to watch.',
    changes: [
      { kind: 'removed', text: 'Scenario authoring is gone — the four preset crises, the draft composer, the scenario builder and the propagation playback controls. A tool whose claim is that its events are dated, sourced and human-reviewed should not spend its main interface on made-up ones.' },
      { kind: 'added', text: 'History review: drag a slider to any past date and the whole model re-derives — map, stage fields, country readings, index — through the engine\'s own back-dating rule. A reviewed date is a real past state of the record, not a relabelled version of today.' },
      { kind: 'added', text: 'An event timeline under the slider. Each marker is sized by that event\'s MARGINAL contribution to the index on its own day — the index with it, minus the same day without it — because propagation saturates and standalone magnitudes do not add up.' },
      { kind: 'added', text: 'Watchlist (追蹤清單): follow specific companies, products (chain stages), plants, or a route through the chain, so your daily view is your own supply base rather than the whole world. Stored in your browser only, and deliberately never placed in a shared link.' },
      { kind: 'changed', text: 'Plant markers now carry function in their SHAPE (fab, assembly, materials, equipment, R&D, datacentre) and live effect in their COLOUR — and only when something is actually happening. At rest the map reads as geography instead of a wall of red bubbles, and the layer stays legible without colour vision.' },
      { kind: 'changed', text: 'The one hypothesis left is the hazard tool: place an epicentre on the map, set a radius and a severity, and it runs one bounded shock through the identical propagation engine every recorded event uses. It is shown in amber, labelled, and clears in one click.' },
    ],
    limits: 'History review is bounded by the event record, which is a curated sample and thins out badly before 2020 — a quiet year on the slider may be a quiet year or a thinly covered one, and the history panel reports which. The hazard tool is a screening circle: it models no shaking intensity, no building standards and no fab hardening.',
  },
  {
    id: 'site-layer',
    date: '2026-08-22',
    version: 'v0.5',
    title: 'The site layer: 244 plants and a network between them',
    lede: 'A country marker cannot answer the question an earthquake asks, because a hazard happens at a point. This release put the plants on the map.',
    changes: [
      { kind: 'added', text: '244 named production and R&D sites covering all 109 modeled companies across 16 countries — operator, coordinates, what the plant makes, the stages it feeds, and whether it is operating, ramping or still under construction.' },
      { kind: 'added', text: 'A hazard footprint tool: drop an epicentre, set a radius, and the readout names the plants inside it and the share of each stage\'s modeled sites they carry. A 150 km circle over Pyeongtaek/Icheon holds 94% of the modeled HBM sites; that contrast is the point.' },
      { kind: 'added', text: 'A standardized profile for every site, generated from the same fields by the same code rather than written 244 times — so two profiles differ only where the sites differ, not where the authors did.' },
      { kind: 'added', text: 'A derived site-to-site network, composed from the company customer table and the stage flow graph. Toggle it on the map, or pin a plant to see only its own connections.' },
      { kind: 'added', text: 'Selecting an event now lists the modeled plants in its footprint — which works for an export rule as well as for a quake, since neither carries coordinates in the event table.' },
    ],
    limits: 'The site layer knows where plants are and what they make. It does not know how much they make: significance is a 1–5 analyst ordinal, not wafer starts, so every share it reports is a share of the modeled sample and never of world capacity. Coordinates are approximate to a few kilometres. The network is a modeled link set, not a shipment route — no dataset here records which plant ships to which plant.',
  },
  {
    id: 'reviewed-vault',
    date: '2026-07-30',
    version: 'v0.4',
    title: 'The reviewed vault and the publication gate',
    lede: 'The snapshot became a publication workflow: evidence arrives automatically, a human decides, and nothing reaches the public site until the audit and the tests pass.',
    changes: [
      { kind: 'added', text: 'A SQLite evidence vault and an API for events, companies, relationships, policies, ownership, computed history and briefings.' },
      { kind: 'added', text: 'A scheduled candidate pipeline that fetches source material, drafts structured proposals, checks for duplicates, and sends candidates to human review. A candidate is never an event until someone approves it.' },
      { kind: 'added', text: 'An audit-and-test publication gate: approved changes regenerate the snapshot and are committed only when validation succeeds. If the machine that owns the vault goes down, the site keeps serving the last good commit.' },
      { kind: 'added', text: 'An operations dashboard for reviewing, approving, rejecting and publishing candidates.' },
      { kind: 'added', text: 'Ten years of computed index history, seven chart windows, and a briefing archive backed by the vault rather than hard-coded page copy.' },
      { kind: 'added', text: 'A documentation reader with a document tree, in-document heading navigation, automatic Markdown discovery and rendered equations.' },
    ],
    limits: 'Automation ends at discovery. Severity, direction and whether an event counts toward the score are human decisions recorded by hand, and the AI step only ever drafts a proposal.',
  },
  {
    id: 'topology',
    date: '2026-07-29',
    version: 'v0.3',
    title: 'Topology workspace and multi-layer network analysis',
    lede: 'The chain became something you can interrogate rather than only look at.',
    changes: [
      { kind: 'added', text: 'A functional-centre network view — country × stage nodes with stage-mediated connections — alongside the world map, or side by side with it.' },
      { kind: 'added', text: 'Route explanation between two points in the chain, connection inspection, side-by-side comparison of pinned centres, and network-analysis metrics.' },
      { kind: 'added', text: 'A reversible playground: temporarily remove nodes or edges to see what the rest of the chain does without them, with undo, redo and reset over an immutable base graph.' },
      { kind: 'changed', text: 'Lens control unified across every panel, so the map and the flow graph always answer the same question at the same time.' },
    ],
    limits: 'Every edge weight is a declared prior derived from graph structure and one analyst judgement, not a measured input–output coefficient. There is no bill of materials behind any of it.',
  },
  {
    id: 'foundation',
    date: '2026-07-08',
    version: 'v0.1',
    title: 'Foundation: the model and the public interface',
    lede: 'The first release established the research model and made the method reproducible.',
    changes: [
      { kind: 'added', text: 'A versioned supply-chain snapshot: 24 production stages and 34 directed dependencies, validated acyclic.' },
      { kind: 'added', text: 'A deterministic propagation engine shared by historical events and company-disruption analysis — the same code path for every question the tool answers.' },
      { kind: 'added', text: 'Structural vulnerability and operational impact kept as two separate, separately-labelled numbers, because blending them hides which one moved.' },
      { kind: 'added', text: 'Declared and inspectable priors, including the single 12-day half-life this release then used for every event class, plus methodology, worked calculations and data audits. (Superseded in v0.7: persistence is now per-incident.)' },
      { kind: 'added', text: 'A static publication that stays readable when the author\'s machine and the live API are offline.' },
    ],
    limits: 'At this stage updating the evidence meant editing data by hand, and the interface did not clearly separate reviewed source material from generated proposals. Both are what the next two releases addressed.',
  },
];

/* Sentence case. Shouting a five-letter taxonomy label beside every one
   of a hundred changelog lines is a lot of shouting for no information. */
export const KIND_LABEL = Object.freeze({
  added: 'Added',
  changed: 'Changed',
  removed: 'Removed',
  data: 'Data',
  fixed: 'Fixed',
});

/* Colour per kind, used as a small marker beside the label — never as the
   only thing carrying the meaning, because the label is right there.
   `removed` deliberately reads as neutral rather than as an error: taking
   a feature out because it encouraged a misreading is good news, and
   colouring it red would say the opposite. */
export const KIND_COLOR = Object.freeze({
  added: '#4FAE86',
  changed: '#7FA3D8',
  removed: '#99A1AA',
  data: '#DFA83D',
  fixed: '#4E6A96',
});

export const LATEST_RELEASE = RELEASES[0];
