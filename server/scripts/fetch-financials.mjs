import fs from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { COMPANY_TICKERS } from '../src/tickers.js';
import { fetchMarketData, yahooSession, fetchBatch } from '../src/market-data.js';
import { fields, statements } from '../src/financials.js';

const path = relative => new URL(relative, import.meta.url);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const out = path('../../app/public/financials.json');
const old = fs.existsSync(out) ? read(out).issuers : {};
const companies = read(path('../../app/src/data/publicSupplierTiers.json')).companies;
const suppliers = read(path('../src/supplier-tickers.json'));
const byId = {};
for (const [id, company] of Object.entries(companies)) {
  const symbol = COMPANY_TICKERS[company.vaultId] || suppliers[id];
  if (!symbol) continue;
  byId[id] = symbol;
  if (company.vaultId) byId[company.vaultId] = symbol;
}
const symbols = [...new Set(Object.values(byId))].sort();
const requested = process.argv.slice(2);
if (requested.some(s => !symbols.includes(s))) throw Error('Unknown symbol');
const session = await yahooSession();
const quotes = new Map();
const queue = requested.length ? requested : symbols;
for (let i = 0; i < queue.length; i += 35) {
  for (const quote of await fetchBatch(queue.slice(i, i + 35), session)) {
    quotes.set(quote.symbol, quote);
  }
}

async function query(route) {
  const resp = await fetchMarketData('https://query1.finance.yahoo.com/' + route +
    '&crumb=' + encodeURIComponent(session.crumb), { headers: session.headers });
  if (!resp.ok) throw Error('HTTP ' + resp.status);
  return resp.json();
}

const now = new Date();
const asOf = now.toISOString().slice(0, 10);
const types = ['annual', 'quarterly'].flatMap(f => fields.map(key => f + key)).join(',');
const issuers = {};
let failed = 0;
for (const symbol of symbols) {
  if (old[symbol]) issuers[symbol] = old[symbol];
  if (requested.length && !requested.includes(symbol)) continue;
  try {
    const quote = quotes.get(symbol);
    const issuer = quote?.longName || quote?.shortName;
    if (!issuer) throw Error('Missing issuer');
    const result = await query('ws/fundamentals-timeseries/v1/finance/timeseries/' + symbol +
      '?symbol=' + symbol + '&type=' + types + '&period1=1577836800&period2=' + Math.floor(now / 1000));
    const get = f => statements(result.timeseries.result, f, asOf);
    const annual = get('annual'), quarterly = get('quarterly');
    if (!annual.length && !quarterly.length) throw Error('No statements');
    for (const [frequency, rows] of Object.entries({ annual, quarterly })) {
      const previous = old[symbol]?.[frequency]?.[0];
      if (previous && (!rows.length || rows[0].date < previous.date)) throw Error('Incomplete refresh');
    }
    // Keep a quote multiple separate from the period-end series. Foreign
    // listings and ADRs can have incompatible share or currency bases.
    const latest = [annual[0], quarterly[0]].filter(Boolean).sort((a, b) => b.date.localeCompare(a.date))[0];
    const implied = quote.marketCap / latest.StockholdersEquity;
    const pb = quote.priceToBook;
    const market = quote.regularMarketTime && quote.currency === latest.currency && pb > 0 &&
      Math.abs(implied / pb - 1) < 0.1
      ? { date: new Date(quote.regularMarketTime * 1000).toISOString().slice(0, 10), pb }
      : undefined;
    issuers[symbol] = { issuer, asOf, market, annual, quarterly };
  } catch (err) {
    failed++;
    console.warn(symbol, err.message, old[symbol] ? 'retained previous' : 'unavailable');
    if (err.message === 'HTTP 429') throw Error('Provider rate limit. Retry later.');
  }
  await pause(250);
}
if (!Object.keys(issuers).length) throw Error('No data');
const temp = new URL(out.href + '.tmp');
fs.writeFileSync(temp, JSON.stringify({ byId, issuers }, null, 1) + '\n');
fs.renameSync(temp, out);
console.log(Object.keys(issuers).length, 'issuers stored.', failed, 'failed to refresh.');
