// Annual financial snapshot keys use provider month ends. The revenue tie-out
// prevents a restated or mismatched group total from inheriting an old split.
export const BILL_EVENT = 'n261221_s6088';
export const BILL_TEXT = 'https://www.govinfo.gov/content/pkg/BILLS-119s6088enr/xhtml/BILLS-119s6088enr.html';
export const channels = {
  chips: 'AI chips · licensing and diversion',
  tools: 'Equipment · controls and servicing',
  cloud: 'Cloud · indirect remote access scenario',
};

export const disclosures = [
  {
    symbol: 'NVDA', id: 'nvidia', name: 'NVIDIA', channel: 'chips',
    date: '2026-01-31', currency: 'USD', revenue: 215938000000, base: 19677000000,
    label: 'China incl. Hong Kong · customer headquarters',
    source: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm',
  },
  {
    symbol: 'AMD', id: 'amd', name: 'AMD', channel: 'chips',
    date: '2025-12-31', currency: 'USD', revenue: 34639000000, base: 7751000000,
    label: 'China incl. Hong Kong · customer billing address',
    source: 'https://www.sec.gov/Archives/edgar/data/2488/000000248826000018/amd-20251227.htm',
  },
  {
    symbol: 'ASML', id: 'asml', name: 'ASML', channel: 'tools',
    date: '2025-12-31', currency: 'EUR', revenue: 32667300000, base: 9519700000,
    label: 'China · customer facilities',
    source: 'https://www.sec.gov/Archives/edgar/data/937966/000162828026011377/asml-2025xannualxreportx.htm',
  },
  {
    symbol: 'AMAT', id: 'amat', name: 'Applied Materials', channel: 'tools',
    date: '2025-10-31', currency: 'USD', revenue: 28368000000, base: 8529000000,
    label: 'China · delivery and service locations',
    source: 'https://www.sec.gov/Archives/edgar/data/6951/000162828025056742/amat-20251026.htm',
  },
  {
    symbol: '8035.T', id: 'tel', name: 'Tokyo Electron', channel: 'tools',
    date: '2026-03-31', currency: 'JPY', revenue: 2443533000000, share: 0.341,
    label: 'China · 34.1% of total net sales (rounded)',
    source: 'https://www.tel.com/ir/library/ar/g4alje00000000pq-att/ir2026_data_section_en.pdf#page=3',
  },
  {
    symbol: 'LRCX', id: 'lam', name: 'Lam Research', channel: 'tools',
    date: '2026-06-30', currency: 'USD', revenue: 23232690000, base: 7859811000,
    label: 'China · customer facilities',
    source: 'https://www.sec.gov/Archives/edgar/data/707549/000070754926000037/R47.htm',
  },
  {
    symbol: 'KLAC', id: 'kla', name: 'KLA', channel: 'tools',
    date: '2026-06-30', currency: 'USD', revenue: 13579476000, base: 4048358000,
    label: 'China · shipping destination',
    source: 'https://www.sec.gov/Archives/edgar/data/319201/000031920126000027/klac-20260630.htm',
  },
  {
    symbol: 'MSFT', id: 'microsoft', name: 'Microsoft', channel: 'cloud',
    date: '2026-06-30', currency: 'USD', revenue: 331839000000, base: 137791000000,
    label: 'Worldwide · Intelligent Cloud',
    source: 'https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/R107.htm',
  },
  {
    symbol: 'GOOGL', id: 'google', name: 'Alphabet', channel: 'cloud',
    date: '2025-12-31', currency: 'USD', revenue: 402836000000, base: 58705000000,
    label: 'Worldwide · Google Cloud',
    source: 'https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm',
  },
  {
    symbol: 'AMZN', id: 'amazon', name: 'Amazon', channel: 'cloud',
    date: '2025-12-31', currency: 'USD', revenue: 716924000000, base: 128725000000,
    label: 'Worldwide · AWS',
    source: 'https://www.sec.gov/Archives/edgar/data/1018724/000101872426000004/amzn-20251231.htm',
  },
];
