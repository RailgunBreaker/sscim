export const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

export const fetchMarketData = (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(12_000) });

export async function yahooSession() {
  const r = await fetchMarketData('https://fc.yahoo.com', { headers: UA, redirect: 'manual' }).catch((e) => e);
  const cookie = (r.headers?.get?.('set-cookie') || '').split(';')[0];
  if (!cookie) throw new Error('No Yahoo session cookie');
  const cr = await fetchMarketData('https://query1.finance.yahoo.com/v1/test/getcrumb', { headers: { ...UA, cookie } });
  const crumb = (await cr.text()).trim();
  if (!cr.ok || !crumb || crumb.includes('{')) throw new Error(`No crumb (HTTP ${cr.status})`);
  return { cookie, crumb, headers: { ...UA, cookie } };
}

export async function fetchBatch(symbols, { cookie, crumb }) {
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols.join(','))}&crumb=${encodeURIComponent(crumb)}`;
  const r = await fetchMarketData(url, { headers: { ...UA, cookie } });
  if (!r.ok) throw new Error(`Quote request failed: HTTP ${r.status}`);
  const j = await r.json();
  return j.quoteResponse?.result ?? [];
}
