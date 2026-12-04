<!-- tags: reference, engineering -->

# SSCIM design system

The one description of how this site looks and why. It covers the palette,
the typographic scale, the components, and the two reading themes.

**No model output changed when this was written.** The design lives entirely
in `app/src/ui/`, the page components and the documentation generator; no
engine, registry or data file was touched. Model version
`sscim-model-v7.1-exposure-robustness`.

Related: [`DESIGN_PASS.md`](DESIGN_PASS.md) records an earlier interface pass
against the dashboard. This document describes the system as it now stands,
across all six pages, including the December 2026 redesign described in
[the last section](#december-2026-redesign).

## Where it lives

| File | What it holds |
| --- | --- |
| `app/src/theme.js` | The raw palette. Every colour in the product, named once. |
| `app/src/ui/css.js` | The stylesheet every page loads: custom properties for both themes, the reset, the type scale, the controls, the prose rules, the site header and footer. |
| `app/src/ui/tokens.js` | The same values as a JavaScript vocabulary, for components that compose inline styles. |
| `app/src/ui/primitives.jsx` | The small set of React controls the dashboard repeats. |
| `app/src/ui/icons.js`, `app/src/ui/Icon.jsx` | One set of 24×24 stroke icons, drawn once and used both by the React pages (`<Icon name>`) and by the static documentation pages (`iconSvg(name)`). |
| `app/src/ui/brand.js`, `app/src/ui/BrandLogo.jsx` | The logo as geometry, drawn by the React pages (`<BrandLogo>`), the documentation generator (`brandSvg()`) and `npm run brand`, which writes the files in `app/public/`. |
| `app/src/components/SiteHeader.jsx`, `siteNav.js` | The reading pages' shared header and its four destinations. The documentation generator imports the same list. |
| `app/src/components/ReadingAids.jsx` | Scroll-spy, the reading-progress bar, *On this page* and *Back to top*, shared by the guide and the changelog. |
| `app/scripts/build-doc-pages.mjs` | The documentation reader, which imports `ui/css.js` so the static pages and the application cannot drift. |

Before this, each of the five pages carried its own `const STYLE` block with
its own copy of the palette, and they disagreed: the documentation library set
`--dim` to `#A5AEC0`, the landing page set it to `#8C96A8`, and the guide set
`--faint` to a value that had already been found to fail contrast. There is now
one source and five consumers.

## Palette

Near-neutral graphite surfaces, neutral off-white text, and a single
low-chroma steel-blue accent.

| Role | Dark | Paper |
| --- | --- | --- |
| Page | `#101214` | `#FBFAF8` |
| Sunken | `#15181B` | `#F3F1EC` |
| Panel | `#1A1E22` | `#FFFFFF` |
| Rule | `#2A3036` | `#DFDBD3` |
| Primary text | `#E8EAEC` | `#1C1F23` |
| Secondary text | `#99A1AA` | `#4C535B` |
| Muted text | `#838C96` | `#6E767F` |
| Accent | `#7FA3D8` | `#2C5B96` |

State colours, which are the same in both themes and are **reserved** —
never used for a series, a tier, a changelog label or decoration:

| State | Hex |
| --- | --- |
| Adverse | `#E05A52` |
| Warning | `#DFA83D` |
| Mitigating | `#4FAE86` |

### Why the accent moved

The previous accent was copper, `#C98A3F`. The `warning` state is `#DFA83D`.
Those are the same hue eleven degrees apart — so the colour marking links,
selection, focus and every primary control was the colour that elsewhere means
"this is deteriorating". On a tool whose entire job is reporting degrees of
exposure, that is a misreading waiting to happen, not a question of taste.

The replacement is deliberately low in chroma, and the governing rule is:
**the only saturated colours on screen are risk.** Structure, chrome and
selection recede; red, amber and green do not.

### Contrast

Every pairing is asserted by `app/src/ui/designSystem.test.jsx` rather than
eyeballed. Primary, secondary and muted text each clear WCAG AA (4.5:1) on all
three dark surfaces; the accent clears AA on all three; text on the accent fill
clears AA; each state colour clears 3:1 on a panel. The suite also refuses the
specific muted value that once failed, so it cannot return unnoticed.

## The logo

The master artwork is `app/brand/sscim-logo-artwork.png`. It shows a chip
at the centre of a ring of six company nodes. Each node links to its two
neighbours on the ring and to one pin of the chip. The two lower nodes
and the chip's core are blue. The name "SSCIM" sits to the right, with
"SEMICONDUCTOR SUPPLY CHAIN INTELLIGENCE MAP" under it.

The interface never shows the bitmap. A bitmap cannot take the text
colour of the page, and it blurs when scaled. Instead:

- `app/src/ui/brand.js` redraws the mark from coordinates measured on the
  artwork, in a 100-unit square.
- `npm run brand:trace` traces the lettering from the artwork into
  `app/src/ui/brandArtwork.js`, so the letterforms are the artwork's own.

The redraw tidies three things the artwork leaves uneven:

- The chip is centred in the ring. In the artwork it sits about 1% low.
- Every link stops the same short distance from its node. In the artwork
  some links touch their node and some stop short.
- Each link runs exactly between node centres.

Where either the trace or the artwork has lettering, the two agree on
98.9% of those pixels.

| Rule | Detail |
| --- | --- |
| Colour | The nodes, the chip and the lettering are `currentColor`, so they take the text colour around them in either theme. The blue nodes and the core are `var(--accent)`, or `C.accent` in the dashboard. The links keep the artwork's slate, `#5C6980`, which reads on light and dark surfaces. The standalone files use the artwork's own colours: ink `#1A2023`, slate `#5C6980`, blue `#345883`. |
| Variants | `lockup` is the mark and the name, centred on each other, for the interface. `full` adds the line under the name, placed as in the artwork, for the README and `sscim-logo.png`. `mark` is the mark alone. `icon` is a bolder mark for anything under 24px. |
| Sizes | 32px tall in the site headers, 26px below 640px. 30px in the dashboard header, 26px below 640px. 36px in the footer. |
| Favicon | `favicon.svg`, with `favicon.ico` as a fallback, shows the `icon` mark on a white rounded tile. At 16px the full mark's pins, window and gaps would be a sixth of a pixel and blur into grey. So the icon keeps the nodes, the ring, the spokes and the blue core, with thicker links and a solid chip. The home-screen icon, `apple-touch-icon.png`, is shown at 60px and up, so it uses the full mark. |
| Accessibility | Inside a link that has its own name, the logo is hidden from assistive technology. Where it stands alone, it is an image labelled "SSCIM". |

Every copy comes from `brand.js`. `npm run brand` rewrites the files in
`app/public/` from it. It needs a local Edge or Chrome to draw the PNG and
ICO files, so it is run by hand when the logo changes. Change the artwork
and run `npm run brand:trace`, then `npm run brand`.

`app/src/ui/brand.test.js` fails in these cases:

- a committed SVG differs from what `brand.js` would write;
- `brandArtwork.js` differs from a fresh trace of the artwork;
- the inline copy in `404.html` differs from `brand.js`;
- a page is missing its icon links;
- a node leaves the mark's square or comes near the chip;
- a link to the chip misses the tip of its pin.

## Typography

Two faces, each doing one job. Nothing is downloaded.

- **Interface** — the platform UI face (`Segoe UI Variable Text` on Windows,
  the system face on macOS). The old stack led with Inter, which this project
  never loads, so the code named a typeface nobody ever saw.
- **Documents** — since the December 2026 redesign, the same interface face
  at 16px with a 1.75 line height and a 72-character measure. The earlier
  serif text face made the reading pages feel like a different product from
  the dashboard they document; generous leading and the narrow measure do the
  work the serif was doing. KaTeX still sets mathematics in its own serif,
  which marks an equation as an equation.
- **Numbers** are the interface face with tabular figures, so columns of
  figures do not jitter. The class that does this is still called `.mono` for
  historical reasons; it has never set a monospace family.

The scale, in pixels: 12 · 13 · 14 · 15 · 16 · 18 · 24 · 30 · 40 (the last
three are the section, page and display headings). The previous interface used
8, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5 and 14.5 as well, which is not a scale but
an accumulation.

Floors, enforced by test: nothing a reader must read is below 12px, and no
graph annotation is below 11px. Seventeen SVG labels were below that — as small
as 8px, several with 1.2 to 2px of letter-spacing — and are now at 11.

Letter-spacing has one legitimate use: a short eyebrow label, at `.07em`. There
is one such style in the system.

## Spacing, shape, motion

A 4px spacing scale (4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96), with off-scale
values asserted against. Radii are 6 / 8 / 12 / 16 plus a full pill: 6 for small
controls, 8 for buttons and fields, 12 to 16 for cards and panes, the pill for
chips, badges and status. Controls are 30 / 34 / 40px high and 44px below
640px, which is the floor for a finger.

Depth comes from two soft shadows (`--shadow-sm`, `--shadow-md`) and a
one-pixel top highlight on cards, never from a heavier border.

**Nothing moves on hover.** A control changes shade; it does not lift, glow or
slide. The guide page previously opened with a 340px ring rotating on a
twelve-second loop and a row of six bars pulsing like an audio equaliser,
neither of which encoded anything. Both are gone. Everything that still
animates — the live pulse, the tour highlight — honours
`prefers-reduced-motion`, which a test checks file by file.

## Components

`app/src/ui/css.js` defines `.btn` (with `-primary`, `-quiet`, `-sm`, `-lg`,
`-icon`), `.field`, `.chip`, `.seg`, `.kbd`, `.badge`, `.panel`, `.card`,
`.tile`, `.callout` (and `-warn`), `.note`, `.sunken`, `.site-head`, `.crumbs`,
`.prose`, `.progress`, `.to-top` and `.site-foot`. `primitives.jsx` adds the
dashboard's React controls: `Button`, `IconButton`, `SegmentedControl`, `Tabs`,
`Panel`, `SectionHeader`, `StatusBadge`, `Metric`, `Disclosure`, `EmptyState`.
`SegmentedControl` and `Tabs` take an optional `icon` per option.

Three rules run through all of them:

1. A row that is not interactive does not look interactive. A border means a
   boundary, a selection, a warning or a real control — never decoration, and
   nothing is a box drawn inside another box.
2. Every interactive element has a visible focus ring, defined once and applied
   broadly, and every icon-only control has an accessible name. `IconButton`
   throws without one.
3. Meaning is never carried by colour alone. Where a state is shown in colour, a
   word or a shape carries it too.

## The two themes

The **dashboard is dark, always**. It is an instrument: the map, the flow graph
and the network graph are drawn for a dark field, and their colour ramps were
checked against the dark surfaces. They do not become correct by inverting a
stylesheet.

The **documentation reader offers paper**, because forty-one documents of prose
and mathematics is long-form reading. Dark remains the default everywhere, so
moving between the dashboard and a document never flips the lights. The choice
is stored in `localStorage` under `sscim-theme` and applied by an inline script
in each page's `<head>` before first paint, so a reader who chose paper never
sees a dark flash.

## Charts and graphs

Colour is assigned by the job it does, not by preference.

The functional-centre network's **tier ramp** was seven unrelated hues: blue,
teal, copper, orange, red, violet, green. Two things were wrong with that.
Tiers are *ordered* — Inputs & IP through to End markets — and seven arbitrary
hues say they are not; a rainbow encodes identity, which is the wrong job.
Worse, three of those hues were the reserved state colours, so a tier was
painted the same red that means "deteriorating" on the same screen.

It is now a single-hue ordinal ramp, dark upstream to light downstream, which
is also the direction the model propagates in:

`#154a8c` · `#2063b4` · `#3480da` · `#679fe9` · `#97c1f3` · `#c7defa` · `#eef5fe`

Checked as an ordinal ramp against the pane's own background (`#101214`):
lightness is monotone, every adjacent step clears 0.06 in OKLab lightness, and
the darkest step holds 2.14:1 against the surface. Tier is additionally carried
by the column position, the column label and each node's accessible name, so it
is never colour alone.

### Drawn at the size they are read (December 2026)

Most charts used to be a fixed drawing (a 560-, 620- or 1220-unit `viewBox`)
stretched to whatever width the panel had, so their type was scaled with
them: the industry flow's 11px labels reached the screen at about 8.7px, the
company network's 12px names at about 5px, and on a wide screen the history
chart's axis labels at 22px. The rules now:

- **Lay out to the real width.** `ui/useElementWidth.js` measures the box a
  chart is given; the industry flow, both index-history charts and the price
  chart are drawn in CSS pixels to that width, so a 12px label is 12px. The
  company network keeps its force layout but divides every size meant in
  pixels (text, strokes, offsets) by the whole layout-to-screen scale, not
  only by the zoom.
- **Text wears text colours.** A value is written in `text`; its colour is a
  mark beside it (a stripe on a flow-stage card, a dot by a contribution, a
  tinted pill behind a price change). Nothing is read off a coloured number.
- **Lines: 2px, round caps, a soft fill under them, one ringed marker** at
  the latest value. Gridlines are solid hairlines; the neutral 5.0 line is
  one step brighter and labelled rather than dashed. Events are a rug of
  ticks under the plot, coloured by direction, never a dot on every point.
- **One hover layer per chart.** A crosshair and a single tooltip for line
  charts; a tooltip on the stage for the flow graph (also on keyboard
  focus). Thin marks get wider invisible hit areas (flow links, the
  timeline's event marks).
- **Labels are placed, not stamped.** World-map country labels try eight
  places around their dot and take the first clear of other labels, group
  markers and the map's edge, falling back to the name without its value;
  the company network offers a name four sides of its dot and keeps it
  inside the visible area. A name with nowhere to go is left off and stays
  in the tooltip and the accessible name.
- **The map opens fitted** to the industry's extent (US west coast to Japan)
  and refits when its box changes until the reader moves it. Country links
  are solid arcs, and group markers write their count in `text` inside a
  state-coloured ring with a ring in the page colour around it.

## The documentation reader

The library (`docs.html`) and the generated document pages are the site's
document-management surface, and are built around four things that a listing of
forty-one filenames does not give a reader:

- **Search that looks inside.** The index carries each document's own level-2
  headings and an opening summary, so a query matches a section as well as a
  title; where it matched a heading, the heading is shown. `/` or `⌘K` focuses
  the box.
- **Options that are stated rather than assumed.** Sort, grouping, row density,
  and whether selected topics combine as *any* or *all* — the previous library
  chose union silently on the reader's behalf. Every option is in the URL, so a
  narrowed, sorted view is a link that can be sent.
- **Enough to decide from the list.** Each row carries its summary, length in
  minutes, tags and the date it last changed, instead of a title and a path.
- **A three-column reader.** The file tree, the prose at a 68-character measure
  in a text face, and the document's own headings on the right, tracking the
  reading position. Previously the headings sat below a forty-one-file tree,
  which meant most readers never saw them, and the prose ran to roughly 120
  characters a line — about twice what the eye tracks.

Each document page also carries heading anchors, a copy button on every code
block, a previous/next pager in reading order, and a breadcrumb trail.

## Screenshots

`npm run shots` drives the built artifact at four viewports with animation
disabled, so two runs over one build produce the same images, and writes to
[`screenshots/after/`](screenshots/).

The reading pages were never in that record, which is a large part of how they
came to hold five different palettes while the dashboard was being watched
screenshot by screenshot. The record now also covers the guide, the changelog,
the library, a searched library, a document page, and a document page in the
paper theme.

## December 2026 redesign

Every page was redrawn. **The palette did not change, not by one value**: the
tables above are still exact, and the contrast suite passes unchanged. What
changed is shape, layout and wayfinding.

- **One header for the reading pages.** Home, Guide, Documentation and Updates
  share a sticky, translucent header with icons, the current page marked, the
  language and theme controls, and a single *Open dashboard* action. Below
  900px the navigation folds into a menu button.
- **Landing page.** A hero with the product shot beside the pitch, figures as
  cards, numbered sections, and a closing call to action. Every figure is
  still read from the snapshot rather than typed in.
- **Guide and changelog.** An *On this page* rail that follows the reading
  position, a reading-progress bar, *Back to top*, steps drawn as a timeline,
  and on the changelog a filter by kind of change with counts.
- **Documentation library.** A full-width search hero with `/` and `Ctrl K`
  hints and topic chips, the filter rail as a card, and each document as a
  card with an icon for its topic, its length and its date. The generated
  document pages share the header, carry fact pills and tag links, and have a
  progress bar and *Back to top*.
- **Dashboard: an application frame, not a long page.** From 1080px up, the
  dashboard is laid out like an analyst's tool rather than a 4,800px document:

  | Region | What it holds |
  | --- | --- |
  | Top bar | Identity, the data date and freshness, search (`/` or `Ctrl K`), language, *Generate briefing*, *About*, and the details-panel toggle. While a past date is being reviewed, a *History review* pill with a way back sits here, in every view. |
  | Navigation rail | *Overview* (index, timeline, world map, industry flow, countries), *Facilities* (the facility network), *Intelligence* (events, watchlist, rankings), then *Docs* and *Help*. Each item has a word under its icon. |
  | Main view | A page header (title, one line on what it shows, the shading control), then cards. It scrolls by itself. |
  | Details panel | Whatever is selected, in its own column, scrolling by itself, with back, clear, widen and close. It can be dragged or resized from the keyboard, and the width is remembered. |
  | Status bar | The data source, the dataset date, the model version, any stale-API or graph-validation warning, and the evidence links. |

  The frame itself never scrolls; `browser-smoke` checks that the document is
  exactly the window at every desktop size. Choosing a row in the feed or a
  country on the map changes the details panel and nothing else, so the
  reader never loses their place. The ranking lists are real tables with
  sticky headers, and event rows lay out as one line each when the list is
  wide (a container query, so the same component still works in a phone's
  single column). Below 1080px the dashboard keeps its single scrolling column
  with the panes behind tabs.
- **Map.** Layer toggles (sites, links, hazard), a size switch (S / M / L), a
  full-screen mode that `Escape` leaves, a reset-view control, and the colour
  key floating on the map instead of below it.

Hover still moves nothing: a control changes shade or gains a soft shadow.

