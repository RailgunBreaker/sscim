/* ====================================================================
   browser-smoke.mjs — the checks that only a real browser can make.

   vitest+jsdom already covers behaviour. What it cannot cover is LAYOUT,
   and layout is where the defects this suite exists for actually lived:
   jsdom reports every element as 0×0, so a 900px blank region under the
   Events feed, a page that scrolls horizontally at 375px, and a feed
   pinned to 420px inside a 1317px panel are all completely invisible to
   it. Those need measured boxes from an engine that does layout.

   Deliberately NOT a new framework. It drives the production build with
   playwright-core against the browser already installed on the machine
   (Edge, then Chrome), serves ../dist-app over a plain node http server,
   and reports pass/fail lines. No test runner, no config file, no new
   dependency to install — playwright-core is already in the tree.

   Run:  npm run smoke              (headless, all viewports)
         npm run smoke -- --shots   (also writes screenshots)
         npm run smoke -- --headed  (watch it work)
   ==================================================================== */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', 'dist-app');
const shotDir = path.resolve(here, '..', '..', 'docs', 'screenshots');
const WANT_SHOTS = process.argv.includes('--shots');
const HEADED = process.argv.includes('--headed');

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.md': 'text/markdown',
};

const VIEWPORTS = [
  { name: '375x812', width: 375, height: 812 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1366x936', width: 1366, height: 936 },
  { name: '1920x1080', width: 1920, height: 1080 },
];

const results = [];
const pass = (name, detail = '') => { results.push({ ok: true, name, detail }); console.log(`  PASS  ${name}${detail ? ` — ${detail}` : ''}`); };
const fail = (name, detail = '') => { results.push({ ok: false, name, detail }); console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`); };
const check = (cond, name, detail) => (cond ? pass(name, detail) : fail(name, detail));

function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    let file = path.join(root, urlPath === '/' ? 'index.html' : urlPath);
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

async function launch() {
  /* CHROME_PATH is how CI hands over the browser it installed (see the
     "Install Chromium for the browser smoke" step in
     .github/workflows/static.yml). Locally it is unset and the channel
     search below finds whatever is on the machine. */
  if (process.env.CHROME_PATH) {
    try { return await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: !HEADED }); } catch (e) {
      throw new Error(`CHROME_PATH is set to "${process.env.CHROME_PATH}" but that browser did not launch. ${e.message}`);
    }
  }
  for (const channel of ['msedge', 'chrome', 'chromium']) {
    try { return await chromium.launch({ channel, headless: !HEADED }); } catch { /* try the next one */ }
  }
  try { return await chromium.launch({ headless: !HEADED }); } catch (e) {
    throw new Error(`No usable Chromium found (tried CHROME_PATH, Edge, Chrome, Chromium, bundled). ${e.message}`);
  }
}

/* Exercise the same fallback even when a developer has the API running.
   Intercept only the startup request. Verify the static label below. */
async function offlineContext(browser, options) {
  const context = await browser.newContext(options);
  await context.route('**/api/bundle', (route) => route.fulfill({ status: 502, body: 'Bad Gateway' }));
  return context;
}
const RESOURCE_FAILURE = /Failed to load resource|net::ERR|ERR_CONNECTION/i;
const CORS_BLOCK = /blocked by CORS policy|Access-Control-Allow-Origin|Cross-Origin Request Blocked/i;

function isExpectedVaultFailure(text, message, base) {
  // The app's own deliberate notice that it fell back.
  if (/vault API unreachable/i.test(text)) return true;
  // Resource load failures were already tolerated at any origin, and stay
  // that way: this build legitimately requests third-party favicons for
  // company logos. (The site's own favicon.ico is now served, so that
  // same-origin 404 no longer occurs.) Narrowing the tolerance is a
  // separate question from this one, and is not smuggled in here.
  if (RESOURCE_FAILURE.test(text)) return true;
  /* A CORS block is tolerated ONLY when the blocked request left this
     server's origin. A same-origin CORS failure would mean the build is
     asking this very server for something it will not serve, which is a
     real defect and still fails. */
  if (!CORS_BLOCK.test(text)) return false;
  const urls = [...(text.match(/https?:\/\/[^\s'"]+/gi) || []), message.location?.()?.url].filter(Boolean);
  return urls.some((u) => !u.startsWith(base));
}

/* THE DESKTOP FRAME (≥1080px). The dashboard is an application there: a
   navigation rail picks the view (Overview, Facilities, Intelligence), the
   selection has a details panel of its own, and the frame never scrolls —
   each region scrolls inside itself. Below 1080px it is still one column
   with the panes behind tabs. These two helpers reach a view the way a
   reader would at either width. */
async function openView(page, label) {
  const rail = page.locator('nav[aria-label="Dashboard views"] button').filter({ hasText: new RegExp(`^${label}$`, 'i') }).first();
  if (await rail.count()) { await rail.click(); await page.waitForTimeout(400); return true; }
  return false;
}
async function openIntelligence(page) {
  if (await openView(page, 'Intelligence')) return;
  const intelTab = page.locator('button', { hasText: /^Intel$/ }).first();
  if (await intelTab.count()) { await intelTab.click(); await page.waitForTimeout(250); }
}

let nav = 0;
async function openDashboard(page, base, hash = '') {
  /* A unique query string per navigation. Without it, going from
     "sscim-app.html" to "sscim-app.html#fac=..." changes only the fragment,
     so the browser fires hashchange instead of loading the document — and
     the dashboard reads its shareable state once, on mount. That is correct
     behaviour for the app (a shared link opened or reloaded restores the
     state, which is what is required) but it means a smoke test must force
     a real navigation to exercise the restore path at all. */
  nav += 1;
  await page.goto(`${base}/sscim-app.html?nav=${nav}${hash}`, { waitUntil: 'load' });
  /* The footer only renders once the vault has resolved (live or static
     fallback), so it is the one selector that means "the dashboard is up"
     at every viewport — Layer 3 itself is behind a tab below 1080px. */
  await page.waitForSelector('footer', { timeout: 30000 });
  await page.waitForTimeout(500);
}

const shot = async (page, name) => {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(shotDir, { recursive: true });
  await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage: false });
};

async function main() {
  if (!fs.existsSync(path.join(root, 'sscim-app.html'))) {
    console.error(`No build found at ${root}. Run "npm run build" first.`);
    process.exit(2);
  }
  const { server, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  const browser = await launch();
  const consoleErrors = [];

  try {
    for (const vp of VIEWPORTS) {
      console.log(`\n── ${vp.name} ─────────────────────────────`);
      const context = await offlineContext(browser, { viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const text = m.text();
        if (isExpectedVaultFailure(text, m, base)) return;
        consoleErrors.push(`${vp.name}: ${text}`);
      });
      page.on('pageerror', (e) => consoleErrors.push(`${vp.name}: ${e.message}`));

      await openDashboard(page, base);

      /* ---- THE FALLBACK ACTUALLY ENGAGED ----
         The console filter above tolerates the vault API being unreachable
         from this harness. This is the assertion that makes that tolerance
         safe: the app must SAY it is reading the static snapshot. Without
         it, a failed fetch plus a fallback that never rendered would pass
         as silently as a healthy page. */
      const sourceLabel = await page.locator('body').innerText();
      const isStatic = /static snapshot/i.test(sourceLabel);
      const isLive = /live vault/i.test(sourceLabel);
      check(isStatic || isLive, `${vp.name} states which data source it is reading`,
        isStatic ? 'static snapshot' : isLive ? 'live vault' : 'NEITHER — the page names no data source');
      check(isStatic, `${vp.name} fell back to the bundled snapshot when the vault API was unreachable`,
        isLive ? 'reported LIVE VAULT — a vault API answered this run' : 'static snapshot');

      /* ---- no page-level horizontal overflow, at any width ---- */
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(overflow <= 2, `${vp.name} no horizontal page overflow`, `${overflow}px`);

      const wide = vp.width >= 1080;
      if (wide) {
        /* The frame itself never scrolls: the document is exactly the
           viewport, and every region scrolls inside itself. */
        const frame = await page.evaluate(() => ({ docH: document.documentElement.scrollHeight, vh: window.innerHeight }));
        check(frame.docH <= frame.vh + 2, `${vp.name} the application frame fits the window`, `${frame.docH}px for a ${frame.vh}px window`);
      }
      // The feed and rankings: a view of their own on desktop, a tab on narrow.
      await openIntelligence(page);

      /* ---- THE LAYOUT DEFECT: blank space under the active tab ---- */
      for (const tab of ['WATCH', 'EXPLORE', 'EVENTS', 'HISTORY', 'COMPANIES', 'MOVERS', 'CAPITAL']) {
        const btn = page.locator('[role="tab"]').filter({ hasText: new RegExp(tab, 'i') }).first();
        if (!(await btn.count())) { fail(`${vp.name} tab ${tab} present`); continue; }
        await btn.click();
        await page.waitForTimeout(220);

        const box = await page.evaluate(() => {
          const panel = document.querySelector('[role="tabpanel"]');
          if (!panel) return null;
          const r = panel.getBoundingClientRect();
          return {
            panelH: Math.round(r.height),
            top: Math.round(r.top),
            bottom: Math.round(r.bottom),
            overflowY: getComputedStyle(panel).overflowY,
            scrolls: panel.scrollHeight > panel.clientHeight + 1,
            docH: Math.round(document.documentElement.scrollHeight),
            vh: window.innerHeight,
          };
        });
        if (!box) { fail(`${vp.name} ${tab} panel found`); continue; }

        if (wide) {
          /* The old defect was a feed pinned to a 420px scroller inside a
             panel three times that height. In the frame the list fills the
             view down to the status bar and scrolls by itself: its box ends
             inside the window, it is the scroller, and the page does not
             grow to fit 186 events. */
          check(box.overflowY === 'auto' && box.bottom <= box.vh && box.panelH >= 240,
            `${vp.name} ${tab}: the list fills the view and scrolls inside it`,
            `panel ${box.top}–${box.bottom} of ${box.vh}px, overflow ${box.overflowY}${box.scrolls ? ', scrolls' : ''}`);
          check(box.docH <= box.vh + 2, `${vp.name} ${tab}: the page itself does not scroll`, `${box.docH}px`);
        } else {
          // Narrow: no nested scroller — the content flows into the document.
          check(!box.scrolls, `${vp.name} ${tab}: no nested scroll box on narrow`, `panel ${box.panelH}px`);
        }
      }

      if (vp.name === '1366x936') {
        await page.locator('[role="tab"]').filter({ hasText: /EVENTS/i }).first().click();
        await page.waitForTimeout(250);
        const countText = await page.locator('[role="tabpanel"] [aria-live="polite"]').first().innerText().catch(() => '');
        check(/matching event/i.test(countText), 'events feed reports a match count', countText.split('\n')[0]);
        await shot(page, 'events-layout-1366x936');
        const bill = page.locator('.ev-row').filter({ hasText: 'S. 6088' }).first();
        await bill.click();
        const scenarios = page.getByRole('region', { name: 'S. 6088 financial scenarios' });
        await scenarios.waitFor();
        check(/196.8M/.test(await scenarios.innerText()), 'S. 6088 uses NVIDIA geographic sales');
        await scenarios.getByLabel('Affected sales replaced').first().press('End');
        check(/Sales lost 0 /.test(await scenarios.innerText()), 'full replacement removes the loss');
        await scenarios.getByText(/^Equipment · controls/).click();
        await scenarios.getByText(/^Cloud · indirect/).click();
        check(await scenarios.getByRole('button').count() === 10, 'ten issuers in the export controls review');
        await scenarios.getByRole('button', { name: /NVIDIA/ }).click();
        const profileTest = page.getByText('S. 6088 · Export control stress test').first();
        await profileTest.click();
        check(/196.8M/.test(await page.locator('.financials').first().innerText()), 'issuer profile shows independent 1% scenario');
      }

      /* ---- Facility Playground ---- */
      /* The workspace is now called "Facilities". Scoped to the workspace
         radiogroup, because the small-viewport pane switcher has a tab with
         a colliding name and an unscoped lookup finds whichever comes
         first in the document. */
      const pgBtn = page.locator('[role="radiogroup"][aria-label="Workspace"] [role="radio"]')
        .filter({ hasText: /^Facilities$/i }).first();
      if (wide ? await openView(page, 'Facilities') : await pgBtn.count()) {
        if (!wide) await pgBtn.click();
        await page.waitForTimeout(400);
        if (!wide) {
          // Below 1080px the three panes are one-at-a-time tabs, and the
          // playground lives behind the "Map" pane tab.
          const mapTab = page.locator('[role="tablist"][aria-label="Panel"] [role="tab"]', { hasText: /^Map$/ }).first();
          if (await mapTab.count()) await mapTab.click();
          await page.waitForTimeout(400);
        }
        const hasSearch = await page.locator('input[type="search"]').first().count();
        check(hasSearch > 0, `${vp.name} playground opens on a search field`);
        const ov2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(ov2 <= 2, `${vp.name} playground: no horizontal page overflow`, `${ov2}px`);
        if (vp.name === '1920x1080') await shot(page, 'playground-start-1920x1080');
        if (vp.name === '375x812') await shot(page, 'playground-mobile-375x812');
      } else {
        fail(`${vp.name} Facilities workspace button present`);
      }

      await context.close();
    }

    // Touch devices, including a rotation across the desktop breakpoint.
    for (const [width, height] of [[820, 1180], [390, 844]]) {
      const touch = await offlineContext(browser, { viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      const tablet = await touch.newPage();
      tablet.on('pageerror', e => consoleErrors.push(`${width} touch: ${e.message}`));
      await tablet.addInitScript(() => {
        new MutationObserver(() => {
          if (document.querySelector('.sscim-map')) window.mountedMap = true;
        }).observe(document, { childList: true, subtree: true });
      });
      await openDashboard(tablet, base);
      check(!await tablet.evaluate(() => window.mountedMap), width + ' avoids starting Leaflet behind Flow');
      await tablet.getByRole('tab', { name: 'Map', exact: true }).tap();
      await tablet.getByRole('button', { name: 'Earthquake', exact: true }).tap();
      await tablet.getByRole('button', { name: /Fukushima · Renesas.*2022-03-16/ }).tap();
      const panel = tablet.locator('.hazard-panel');
      await panel.waitFor();
      const fits = () => tablet.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      check(await fits(), width + ' earthquake controls fit');
      check(await tablet.locator('.shaking-contour').count() === 4 && /50% available/.test(await panel.innerText()),
        width + ' plots ShakeMap and reports Naka capacity');
      await panel.getByRole('button', { name: /Apply hazard impact/ }).tap();
      await tablet.getByRole('button', { name: 'Clear hazard', exact: true }).waitFor();
      if (width === 820) {
        await tablet.setViewportSize({ width: height, height: width });
        await tablet.locator('.app-frame').waitFor();
        check(await fits() && await tablet.locator('.shaking-contour').count() === 4, 'tablet landscape retains screen');
        await tablet.setViewportSize({ width, height });
        await tablet.locator('[aria-label="Panel"]').waitFor();
      }
      await panel.getByRole('button', { name: 'Day 10' }).tap();
      check(await panel.getByRole('button', { name: /Apply hazard impact/ }).isDisabled(),
        width + ' no assessed loss at full recovery');
      await tablet.getByLabel('History collection').selectOption('all');
      await tablet.getByLabel('Search earthquakes').fill('2011-03-11 tohoku');
      await tablet.getByRole('button', { name: /Tohoku · Toshiba/ }).tap();
      check(/80 days/.test(await panel.innerText()), width + ' historical megathrust uses the operator report');
      await tablet.getByRole('button', { name: 'Custom scenario' }).tap();
      await tablet.getByLabel('Magnitude Mw').fill('5.1');
      await tablet.getByRole('button', { name: 'Screen sites' }).tap();
      check(/Mw 5.1/.test(await panel.innerText()) && !await tablet.getByRole('button', { name: 'Clear hazard', exact: true }).count(),
        width + ' editing the screen drops the old shock');
      await openDashboard(tablet, base, '#sel=company:tsmc');
      const financial = tablet.locator('.financials').first();
      await financial.waitFor();
      await financial.getByText(/^Statement lines in/).tap();
      await financial.locator('select').selectOption({ index: 4 });
      check(await fits() && /TWD/.test(await financial.innerText()) && /Free cash flow/.test(await financial.innerText()),
        width + ' TSMC quarterly financials fit');
      await touch.close();
    }

    /* ---- deep checks, one viewport ---- */
    console.log('\n── deep checks (1920x1080) ─────────────');
    const context = await offlineContext(browser, { viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => consoleErrors.push(`deep: ${e.message}`));
    await openDashboard(page, base);

    // Newest event is selected, not EVENTS[0].
    const detailText = await page.locator('#pane-intel').first().innerText();
    check(!/Jul 0?3, 2026/.test(detailText.slice(0, 400)), 'dashboard does not open on the stale July 3 event');

    // Static-snapshot labelling.
    const bodyText = await page.locator('body').innerText();
    check(/static snapshot/i.test(bodyText), 'static fallback is labelled Static snapshot, not live');
    check(!/●\s*LIVE\b(?!\s*VAULT)/.test(bodyText), 'no bare "LIVE" label while on the static snapshot');

    // No internal review notes anywhere in the rendered page.
    const html = await page.content();
    const leak = html.match(/Published:\s*Review|Review:\s*(approve|reject)\b|cand_[a-z0-9_]{8,}/i);
    check(!leak, 'no internal review notes in the rendered dashboard', leak ? leak[0] : '');

    // TSMC Fab 18: all 53 inbound relationships reachable.
    await openDashboard(page, base, '#view=playground&fac=tsmc_fab18');
    await page.waitForSelector('section[aria-label="Complete connection table"]', { timeout: 20000 });
    await page.waitForTimeout(400);
    const pgText = await page.locator('#pane-map').innerText();
    check(/53 INBOUND/i.test(pgText), 'TSMC Fab 18 reports 53 inbound relationships', (pgText.match(/\d+ INBOUND · \d+ OUTBOUND/i) || [''])[0]);
    check(/Showing \d+ of \d+ matching connections/i.test(pgText) || /Showing all \d+/i.test(pgText),
      'connection table states an exact visible-of-total count');

    const showAll = page.locator('button', { hasText: /^Show all \d+$/ }).first();
    if (await showAll.count()) {
      await showAll.click();
      await page.waitForTimeout(500);
      const rows = await page.locator('section[aria-label="Complete connection table"] ul > li').count();
      check(rows >= 60, 'Show all reveals every one of the 60 connections', `${rows} rows`);
    } else {
      fail('Show all control present on a 60-connection facility');
    }
    // The graph must state its own cap honestly.
    check(/showing the strongest \d+ of \d+ suppliers/i.test(pgText), 'graph states the exact visible-of-total supplier count');
    await shot(page, 'playground-tsmc-fab18');

    // URL round-trip: the shared link reproduces the state.
    const hash = await page.evaluate(() => window.location.hash);
    check(/fac=tsmc_fab18/.test(hash), 'playground focus is encoded in the URL', hash.slice(0, 90));

    // ASML, two hops.
    await openDashboard(page, base, '#view=playground&fac=asml_veldhoven&facd=2');
    await page.waitForSelector('section[aria-label="Complete connection table"]', { timeout: 20000 });
    await page.waitForTimeout(600);
    const asml = await page.locator('#pane-map').innerText();
    check(/ASML — Veldhoven/i.test(asml), 'ASML Veldhoven opens in the playground');
    const hop2 = await page.locator('svg text').filter({ hasText: /hop 2/ }).count();
    check(hop2 > 0, 'two-hop traversal draws hop-2 nodes', `${hop2} nodes`);
    await shot(page, 'playground-asml-2hop');

    /* THREE HOPS — the depth the playground now opens on, and the depth at
       which the accessible name previously started lying. Past hop 1 the
       connection table below the graph lists only the FOCUSED plant's own
       connections, so a label promising "a complete table of every
       connection" was false for everything the graph drew further out. */
    await openDashboard(page, base, '#view=playground&fac=asml_veldhoven&facd=3');
    await page.waitForSelector('section[aria-label="Complete connection table"]', { timeout: 20000 });
    await page.waitForTimeout(700);
    const hop3 = await page.locator('svg text').filter({ hasText: /hop 3/ }).count();
    check(hop3 > 0, 'three-hop traversal draws hop-3 nodes', `${hop3} nodes`);

    /* The accessible name must count what is ON THE CANVAS, not what the
       traversal reached: nodes are dropped by the per-column cap and by the
       drawn-parent rule, and a screen-reader user has no other way to find
       that out. */
    const graphSvg = page.locator('svg[role="img"][aria-label*="Modeled connection graph"]').first();
    const label3 = (await graphSvg.getAttribute('aria-label')) || '';
    const claimedNodes = Number((label3.match(/(\d+)\s+connected facilit/) || [])[1] ?? -1);
    const drawnNodes = await graphSvg.locator('g.fg-node').count();
    check(claimedNodes === drawnNodes,
      'the graph label counts the nodes actually drawn, not the nodes reached',
      `label says ${claimedNodes}, canvas has ${drawnNodes}`);
    check(/lists every modeled connection of/i.test(label3),
      'the graph label describes the table as the FOCUSED plant\'s connections, not every connection');
    check(!/complete, searchable table of every connection/i.test(label3),
      'the graph label no longer promises a table of every connection in the graph');
    await shot(page, 'playground-asml-3hop');

    // Focus survives a Layer-3 tab switch (the state-loss defect).
    await openDashboard(page, base, '#fac=asml_veldhoven');
    await page.waitForTimeout(600);
    await openIntelligence(page);
    await page.locator('[role="tab"]').filter({ hasText: /EVENTS/i }).first().click();
    await page.waitForTimeout(300);
    await page.locator('[role="tab"]').filter({ hasText: /EXPLORE/i }).first().click();
    await page.waitForTimeout(500);
    const explore = await page.locator('[role="tabpanel"]').first().innerText();
    check(/ASML/i.test(explore), 'facility focus survives switching Layer-3 tabs');

    /* HAZARD RADIUS BY KEYBOARD — the regression the brief says must be
       preserved: End takes the radius to 800km and the affected-facility
       readout recomputes. The control only exists once an epicentre is on
       the map, so this drives the real flow (enable hazard mode, click the
       map over the Taiwan/Japan cluster, then use the keyboard) rather
       than asserting against a control that is not on screen yet. */
    await openDashboard(page, base);
    const hazardBtn = page.locator('button[aria-pressed]').filter({ hasText: /hazard/i }).first();
    if (await hazardBtn.count()) {
      await hazardBtn.click();
      await page.waitForTimeout(300);
      /* The centre of the Leaflet pane: away from the site markers, which
         have their own click handlers and would open a facility instead of
         dropping an epicentre. */
      const mapBox = await page.locator('.leaflet-container').first().boundingBox();
      if (mapBox) {
        await page.mouse.click(mapBox.x + mapBox.width * 0.5, mapBox.y + mapBox.height * 0.5);
        await page.waitForTimeout(900);
      }
      const radius = page.locator('input[aria-label="Hazard radius in kilometres"]').first();
      if (await radius.count()) {
        await radius.focus();
        const before = await radius.inputValue();
        const readoutBefore = await page.locator('#pane-map').first().innerText();
        await radius.press('End');
        await page.waitForTimeout(500);
        const after = await radius.inputValue();
        const readoutAfter = await page.locator('#pane-map').first().innerText();
        check(after === '800' && after !== before, 'hazard radius: End takes it to the maximum', `${before} -> ${after} km`);
        /* The readout must actually recompute, not just redraw the ring.
           Whether the epicentre catches plants depends where the click
           landed, so both outcomes are accepted — what is asserted is that
           the panel re-derived itself against the new radius. */
        check(readoutAfter !== readoutBefore && /800 km/.test(readoutAfter),
          'hazard radius: the affected-facility readout recomputes',
          (readoutAfter.match(/(No modeled site within \d+ km|\d+ modeled sites? inside the radius)/) || [''])[0]);
        await radius.press('Home');
        await page.waitForTimeout(400);
        check(await radius.inputValue() === '25', 'hazard radius: Home takes it to the minimum');
      } else {
        fail('hazard radius control did not appear after placing an epicentre');
      }
    } else {
      fail('hazard mode button not found on the map toolbar');
    }

    await context.close();

    /* ---- the Layer-1 workspaces, the company profile, history review ---- */
    console.log('\n── workspaces, company profile, history review ────────');
    const vctx = await offlineContext(browser, { viewport: { width: 1600, height: 1000 } });
    const vp = await vctx.newPage();
    vp.on('pageerror', (e) => consoleErrors.push(`views: ${e.message}`));
    await openDashboard(vp, base);

    /* The view control used to be four peers in a radiogroup labelled
       "View mode": Geographic, Topology, Split and "⇄ Facility Playground";
       then three workspaces with side-by-side as a modifier. It is TWO now.
       The documented supplier network was never a view of the world — it is
       one firm and its counterparties — so it is a section of that firm's
       profile, asserted below where it actually lives. */
    /* In the desktop frame the views are a navigation rail: Overview (the
       map and the industry flow), Facilities, and Intelligence. The two
       workspaces each render their own Layer 1 into #pane-map; the current
       view is announced with aria-current. */
    for (const [label, expect] of [
      ['Overview', /World map/i],
      ['Facilities', /Facility network/i],
    ]) {
      if (!(await openView(vp, label))) { fail(`view "${label}" is offered`); continue; }
      await vp.waitForTimeout(500);
      const title = await vp.locator('#pane-map').first().innerText();
      check(expect.test(title), `view "${label}" renders its own Layer 1`, title.split(/\r?\n/)[0].slice(0, 70));
      const ov = await vp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(ov <= 2, `view "${label}": no horizontal overflow`, `${ov}px`);
      const current = await vp.locator('nav[aria-label="Dashboard views"] [aria-current="page"]').allInnerTexts();
      check(current.length === 1 && new RegExp(label, 'i').test(current[0]),
        `view "${label}" is announced as the current page`, current.join(' · '));
    }

    /* The Network workspace and the side-by-side modifier that existed to
       place it beside the map are both gone, and must not come back as
       page-level chrome competing with the two workspaces. */
    {
      const views = await vp.locator('nav[aria-label="Dashboard views"] button').allInnerTexts();
      check(views.length === 4 && ['Overview', 'Facilities', 'Intelligence'].every((v) => views.some((x) => x.trim() === v)),
        'the rail offers Overview, Facilities and Intelligence (and Help)', views.map((v) => v.trim()).join(' · '));
      check(!views.some((v) => /network/i.test(v)), 'no Network workspace competes with the company profile');
      check(!(await vp.locator('button', { hasText: /^Side by side/ }).count()),
        'no side-by-side modifier is left behind');
    }

    /* The details panel: resizable by keyboard, and closable and
       re-openable from the header. */
    {
      const handle = vp.locator('#pane-intel [role="separator"]').first();
      if (!(await handle.count())) { fail('the details panel has a resize handle'); } else {
        const before = Math.round((await vp.locator('#pane-intel').boundingBox()).width);
        await handle.focus();
        for (let i = 0; i < 4; i += 1) await vp.keyboard.press('ArrowLeft');
        await vp.waitForTimeout(250);
        const after = Math.round((await vp.locator('#pane-intel').boundingBox()).width);
        check(after > before, 'the details panel widens from the keyboard', `${before} -> ${after}px`);
        await handle.dblclick();
        await vp.waitForTimeout(250);
      }
      await vp.locator('button[aria-label="Close the details panel"]').first().click();
      await vp.waitForTimeout(250);
      check(!(await vp.locator('#pane-intel').count()), 'the details panel closes');
      await vp.locator('button[aria-label="Show the details panel"]').first().click();
      await vp.waitForTimeout(250);
      check(await vp.locator('#pane-intel').count() === 1, 'and opens again from the header');
    }

    /* ---- THE COMPANY PROFILE IS THE WHOLE COMPANY ----

       This is the gate jsdom cannot hold. The profile now carries three
       things that used to live elsewhere — the documented supplier network,
       the merged modeled chain, and the company's plants — and the industry
       flow has become a sticky rail so the stage diagram stays on screen for
       the whole length of that column. Whether a graph actually DREW, and
       whether the rail is actually still on screen once a reader is deep in
       the profile, are both questions about layout in a real browser. */
    {
      await openDashboard(vp, base, '#sel=company:tsmc');
      await vp.waitForTimeout(1200);

      const profile = await vp.locator('#pane-intel').first().innerText();
      check(/TSMC/.test(profile), 'the linked company opens its profile');
      /* One URL per company: the link is stated, not merely in the bar. */
      check(profile.includes('#sel=company:tsmc'), 'the profile states the company’s own link');

      /* The merged chain: one row through the company, not two trees that
         each drew its card and broke the chain in the middle. */
      check(/MODELED CHAIN · TWO LAYERS EACH SIDE/.test(profile), 'the modeled chain is one row through the company');
      check(!/UPSTREAM ORIGINS/.test(profile) && !/CUSTOMER-GRAPH SPREAD/.test(profile),
        'the two separate spread trees are gone');
      for (const col of ['TIER-2 ORIGINS', 'DIRECT SUPPLIERS', 'THIS COMPANY', 'DIRECT CUSTOMERS', 'THEIR CUSTOMERS']) {
        check(profile.includes(col), `the chain draws its "${col}" column`);
      }

      const net = vp.locator('#company-network').first();
      if (!(await net.count())) { fail('the documented network is a section of the profile'); } else {
        pass('the documented network is a section of the profile');
        await net.scrollIntoViewIfNeeded();
        await vp.waitForTimeout(1500);
        const nodes = await net.locator('svg circle').count();
        check(nodes > 10, 'the network actually draws firms, not an empty canvas', `${nodes} nodes`);
        /* The point of the layout: a reader reading the network in the
           details panel must still be able to see the chain it belongs to,
           which sits in the Overview beside the panel and does not move
           when the panel scrolls. */
        const railVisible = await vp.evaluate(() => {
          const r = document.getElementById('pane-flow')?.getBoundingClientRect();
          return Boolean(r && r.bottom > 0 && r.top < window.innerHeight && r.width > 100);
        });
        check(railVisible, 'the industry flow stays on screen beside the network');
      }

      const fac = vp.locator('#company-facilities').first();
      if (!(await fac.count())) { fail("the company's plants are a section of the profile"); } else {
        await fac.scrollIntoViewIfNeeded();
        await vp.waitForTimeout(600);
        const text = await fac.innerText();
        check(/plants? in the facility register/i.test(text), "the company's plants are a section of the profile");
        check(/TSMC Fab/i.test(text), 'it lists this company’s own plants', text.split('\n').slice(2, 3).join('').slice(0, 60));
      }

      const ov = await vp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(ov <= 2, 'the merged profile: no horizontal overflow', `${ov}px`);
      await shot(vp, 'company-profile-merged');
      await openDashboard(vp, base);
    }

    /* ---- THE CUSTOMER SIDE OF A NETWORK IS HALF OF IT ----

       Renesas is the company the directional pass was built around, and
       the reason it was needed: its documented network was 74 firms
       upstream and ONE downstream, because the dataset grew out of
       buyer-published supplier lists in which every firm arrives as
       somebody's supplier. A graph drawn from that reads as if an MCU
       maker sells to nobody.

       Checked in a browser rather than in jsdom because what matters is
       what gets DRAWN: how many nodes land on each side of the company,
       and whether the customer half is on screen at all. */
    {
      await openDashboard(vp, base, '#sel=company:renesas');
      await vp.waitForTimeout(1200);

      const net = vp.locator('#company-network').first();
      if (!(await net.count())) { fail('Renesas has a documented network section'); } else {
        pass('Renesas has a documented network section');
        /* The section heading is a styled div, uppercased by CSS, so a
           real browser reports it uppercase where jsdom does not. Match
           case-insensitively or this passes in tests and fails here. */
        const heading = await net.innerText();
        const counts = heading.match(/(\d+) documented suppliers?, (\d+) documented customers?/i);
        if (!counts) { fail('the network heading counts both directions', heading.split('\n')[0].slice(0, 70)); } else {
          const [, sup, cus] = counts.map(Number);
          pass('the network heading counts both directions', `${sup} suppliers · ${cus} customers`);
          check(cus >= 27, 'the customer side is populated, not a single firm', `${cus} documented customers`);
          /* 中小企業 / 非上場企業: the profile has to state how much of
             its own network it can classify, because the answer is
             "most of it, not at all". */
          const silent = heading.match(/(\d+) say nothing either way/i);
          check(Boolean(silent), 'the profile counts the firms it cannot classify',
            silent ? `${silent[1]} unclassified` : 'no standing sentence');
          check(cus > sup, 'Renesas has more documented customers than suppliers');
        }

        await net.scrollIntoViewIfNeeded();
        await vp.waitForTimeout(1600);
        const nodes = await net.locator('svg circle').count();
        /* One step each way: 10 + 27 + the company itself. If this ever
           draws a hundred, the embedded graph has gone back to two steps
           and the page is showing TSMC's supplier list again. */
        check(nodes >= 30 && nodes <= 80, 'the graph opens on this company, not on a cloud', `${nodes} nodes`);

        /* The customer side has to be drawn to the RIGHT of the company,
           which is the whole convention the layout rests on. Renesas
           sits in the middle; its customers must have nodes beyond it. */
        const spread = await net.evaluate((root) => {
          const svg = root.querySelector('svg');
          if (!svg) return null;
          const cs = [...svg.querySelectorAll('circle')].map((c) => c.getBoundingClientRect());
          if (!cs.length) return null;
          const xs = cs.map((r) => r.left + r.width / 2).sort((a, b) => a - b);
          const mid = (xs[0] + xs[xs.length - 1]) / 2;
          return { left: xs.filter((x) => x < mid).length, right: xs.filter((x) => x > mid).length };
        });
        check(Boolean(spread && spread.left > 0 && spread.right > 0),
          'suppliers and customers are drawn on opposite sides',
          spread ? `${spread.left} left · ${spread.right} right` : 'no circles');

        /* Read the names out of the SVG itself. innerText does not reach
           SVG text nodes, and the complete relationship table is
           collapsed in an embedded graph, so either of those would be
           checking something other than what a reader can see.

           Each node carries its name in its accessible name, which is
           what a screen reader and the hover title both read; the drawn
           text labels are a separate claim, because collision rejection
           is allowed to drop a label in a crowded place. */
        const drawn = await net.evaluate((root) => ({
          accessible: [...root.querySelectorAll('svg [aria-label]')].map((n) => n.getAttribute('aria-label')).join(' | '),
          visible: [...root.querySelectorAll('svg text')].map((t) => t.textContent).join(' | '),
          nodes: root.querySelectorAll('svg circle').length,
        }));
        /* Two suppliers, two partnership customers, and the two tier
           ones the second pass added — the firms that actually put the
           parts in boxes, and the pair the modeled chain also names. */
        const expected = ['Wolfspeed', 'GlobalFoundries', 'Honda', 'VinFast', 'Bosch', 'Denso'];
        for (const firm of expected) {
          check(drawn.accessible.includes(firm), `the drawn network carries ${firm}`);
        }
        const namesShown = expected.filter((f) => drawn.visible.includes(f)).length;
        check(namesShown >= 4, 'most of those names are also drawn as labels', `${namesShown}/${expected.length} labelled`);
      }

      const ov = await vp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(ov <= 2, 'the Renesas profile: no horizontal overflow', `${ov}px`);
      await shot(vp, 'company-renesas-network');
      await openDashboard(vp, base);
    }

    /* History review: a past date, then back to the live reading. The two
       are different claims and must be labelled differently. */
    await openView(vp, 'Overview');
    await vp.waitForTimeout(500);
    const liveLabel = await vp.locator('body').innerText();
    check(/static snapshot/i.test(liveLabel), 'starts on the current snapshot, labelled as such');

    const timeSlider = vp.locator('input[aria-label="Review the chain as of a past date"]').first();
    if (await timeSlider.count()) {
      await timeSlider.focus();
      const before = await timeSlider.inputValue();
      for (let i = 0; i < 40; i += 1) await timeSlider.press('ArrowLeft');
      await vp.waitForTimeout(700);
      const after = await timeSlider.inputValue();
      check(after !== before, 'history review moves to a past date by keyboard', `${before} -> ${after}`);
      const reviewing = await vp.locator('body').innerText();
      check(/history review/i.test(reviewing), 'a reviewed past date is labelled History review, not live');
      check(/static snapshot/i.test(reviewing), 'the data source is still stated while reviewing the past');

      const back = vp.locator('button', { hasText: /Return to live/i }).first();
      if (await back.count()) {
        await back.click();
        await vp.waitForTimeout(700);
        const returned = await vp.locator('body').innerText();
        check(!/history review/i.test(returned), 'returning to live clears the history-review label');
        check(/static snapshot/i.test(returned), 'and lands back on the current snapshot');
      } else {
        fail('"Return to live" control not found while reviewing a past date');
      }
    } else {
      fail('history-review slider not found');
    }
    await vctx.close();

    /* ---- accessibility: keyboard reach and announced state ---- */
    console.log('\n── accessibility ──────────────────────');
    const actx = await offlineContext(browser, { viewport: { width: 1366, height: 936 } });
    const ap = await actx.newPage();
    ap.on('pageerror', (e) => consoleErrors.push(`a11y: ${e.message}`));
    await openDashboard(ap, base);
    await openIntelligence(ap);

    // Layer 3 is a real tablist with the standard keyboard contract.
    const tabs = ap.locator('[role="tab"]');
    check(await tabs.count() === 7, 'seven Layer-3 tabs with role="tab"', `${await tabs.count()}`);
    const selected = ap.locator('[role="tab"][aria-selected="true"]');
    check(await selected.count() === 1, 'exactly one tab is announced as selected');
    const roving = await ap.locator('[role="tab"][tabindex="0"]').count();
    check(roving === 1, 'roving tabindex: the tab group is one tab stop', `${roving}`);

    await selected.first().focus();
    const beforeTab = await selected.first().innerText();
    await ap.keyboard.press('ArrowRight');
    await ap.waitForTimeout(250);
    const afterTab = await ap.locator('[role="tab"][aria-selected="true"]').first().innerText();
    check(afterTab !== beforeTab, 'ArrowRight moves between tabs', `${beforeTab.trim()} -> ${afterTab.trim()}`);
    await ap.keyboard.press('End');
    await ap.waitForTimeout(250);
    const endTab = await ap.locator('[role="tab"][aria-selected="true"]').first().innerText();
    check(/CAPITAL/i.test(endTab), 'End jumps to the last tab', endTab.trim());
    await ap.keyboard.press('Home');
    await ap.waitForTimeout(250);
    check(/WATCH/i.test(await ap.locator('[role="tab"][aria-selected="true"]').first().innerText()), 'Home jumps to the first tab');

    // The tabpanel is associated with its tab, in both directions.
    const panelId = await ap.locator('[role="tabpanel"]').first().getAttribute('id');
    const controls = await ap.locator('[role="tab"][aria-selected="true"]').first().getAttribute('aria-controls');
    const labelledBy = await ap.locator('[role="tabpanel"]').first().getAttribute('aria-labelledby');
    const tabIdNow = await ap.locator('[role="tab"][aria-selected="true"]').first().getAttribute('id');
    check(controls === panelId && labelledBy === tabIdNow, 'tab and panel reference each other');

    // Focus indicators survive.
    await ap.locator('button').first().focus();
    const outline = await ap.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return { w: cs.outlineWidth, style: cs.outlineStyle };
    });
    check(outline.style !== 'none' || parseFloat(outline.w) > 0, 'focused controls show a visible outline', JSON.stringify(outline));

    // Graph nodes and connections are keyboard-reachable in the playground.
    await openDashboard(ap, base, '#view=playground&fac=asml_veldhoven');
    await ap.waitForSelector('section[aria-label="Complete connection table"]', { timeout: 20000 });
    await ap.waitForTimeout(500);
    const svgFocusable = await ap.locator('svg [role="button"][tabindex="0"]').count();
    check(svgFocusable > 0, 'graph nodes and edges are keyboard-reachable', `${svgFocusable} focus targets`);
    const nodeLabels = await ap.locator('svg g[data-node][role="button"]').evaluateAll(
      (els) => els.filter((e) => (e.getAttribute('aria-label') || '').length > 10).length,
    );
    check(nodeLabels > 0, 'graph nodes carry an accessible name', `${nodeLabels} named`);

    // The graph is an image WITH a text alternative that points at the table.
    const svgLabel = await ap.locator('svg[role="img"]').first().getAttribute('aria-label');
    check(/table/i.test(svgLabel || ''), 'the graph points at its accessible table alternative');

    // Label legibility: no critical SVG text below 9px after scaling.
    const tiny = await ap.evaluate(() => {
      const svg = document.querySelector('#pane-map svg[role="img"]');
      if (!svg) return -1;
      const vb = svg.viewBox.baseVal;
      const scale = svg.getBoundingClientRect().width / (vb.width || 1);
      return [...svg.querySelectorAll('text')]
        .filter((t) => (t.textContent || '').trim().length > 2)
        .filter((t) => parseFloat(getComputedStyle(t).fontSize) * scale < 9).length;
    });
    check(tiny === 0, 'no facility-graph label renders below 9px', `${tiny} too small`);

    // The filter slider announces its current value.
    const filtersBtn = ap.locator('button', { hasText: /Filters/ }).first();
    if (await filtersBtn.count()) {
      await filtersBtn.click();
      await ap.waitForTimeout(250);
      const slider = ap.locator('input[type="range"][aria-valuetext]').first();
      check(await slider.count() > 0, 'the strength slider announces its current value',
        (await slider.getAttribute('aria-valuetext')) || '');
    }
    await actx.close();

    /* ---- landing page: every language, real buttons, honest figures ---- */
    console.log('\n── landing page ────────────────────────');
    const lctx = await offlineContext(browser, { viewport: { width: 1366, height: 936 } });
    const lp = await lctx.newPage();
    lp.on('pageerror', (e) => consoleErrors.push(`landing: ${e.message}`));
    await lp.goto(`${base}/index.html`, { waitUntil: 'load' });
    await lp.waitForSelector('footer', { timeout: 20000 });
    await lp.waitForTimeout(400);

    const langButtons = lp.locator('.langbar button');
    check(await langButtons.count() === 4, 'four language selectors, as real buttons', `${await langButtons.count()}`);
    check(await lp.locator('.langbar b').count() === 0, 'no clickable <b> elements left in the language bar');

    // Keyboard reachable — the whole point of the conversion.
    await lp.locator('.langbar button').first().focus();
    const focused = await lp.evaluate(() => document.activeElement?.tagName);
    check(focused === 'BUTTON', 'the language control takes keyboard focus', focused);

    for (const i of [0, 1, 2, 3]) {
      const btn = langButtons.nth(i);
      const label = (await btn.innerText()).trim();
      await btn.click();
      await lp.waitForTimeout(250);
      const pressed = await btn.getAttribute('aria-pressed');
      const body = await lp.locator('body').innerText();
      check(pressed === 'true' && body.length > 500, `language "${label}" renders`, `${body.length} chars`);
      const ov = await lp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(ov <= 2, `language "${label}": no horizontal overflow`, `${ov}px`);
    }

    await langButtons.first().click();
    await lp.waitForTimeout(250);
    const landing = await lp.locator('body').innerText();
    /* The stale claims. 244 was the count when the vault held 275; the
       one-tap hypothetical and the Taiwan Strait briefing described
       features that were removed. */
    check(!/\b244\b/.test(landing), 'landing no longer advertises 244 named sites');
    check(/275 named/.test(landing), 'landing quotes the real facility count', (landing.match(/\d+ named sites?/) || [''])[0]);
    check(!/Taiwan Strait crisis briefing/i.test(landing), 'no Taiwan Strait crisis-briefing example');
    check(!/One tap runs a hypothetical/i.test(landing), 'no one-tap hypothetical-scenario claim');
    check(/16 scored countries|16 carry a production share/.test(landing), 'scored vs host-only countries is spelled out');
    check(/Facility Playground/i.test(landing) || /FACILITY PLAYGROUND/.test(landing), 'the Facility Playground is described');
    check(/What it actually does/i.test(landing), 'the page lists what the product actually does');
    await shot(lp, 'landing-1366x936');
    await lctx.close();

    check(consoleErrors.length === 0, 'no SSCIM console errors', consoleErrors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
    server.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (WANT_SHOTS) console.log(`Screenshots written to ${shotDir}`);
  if (failed.length) {
    console.log('\nFailures:');
    failed.forEach((f) => console.log(`  - ${f.name}${f.detail ? ` (${f.detail})` : ''}`));
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
