// Dates and elapsed days follow operators' local calendars. Only reported
// production capacity points map to sites. Utilization and tool counts stay text.
const renesas = 'https://www.renesas.com/en/about/newsroom/';
const toshiba = 'https://toshiba.semicon-storage.com/content/dam/toshiba-ss-v3/apc/ja/company/technical-review/pdf/bcp_jp.pdf';
const march = 'impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation';

export const evidence = {
  us6000tgb9: {
    title: 'Kumamoto · Renesas',
    note: 'Kawashiri resumed production in stages on 4 August 2026. The three-week target for full capacity was a forecast.',
    sources: [renesas + 'impact-26-earthquake-kumamoto-4'],
  },
  us7000m9g4: {
    title: 'Hualien · TSMC',
    note: 'Across its fabs, TSMC recovered over 70% of tools within 10 hours and all by the end of day three. Tool counts cannot establish the share of usable production.',
    sources: ['https://investor.tsmc.com/japanese/encrypt/files/encrypt_file/reports/2024-04/34ff75e23e53246302ce3a8d90d0423c57c6b120/TSMC%201Q24%20Transcript.pdf#page=5'],
  },
  us6000m0xl: {
    title: 'Noto · Toshiba',
    note: 'Toshiba reports 21 days for exhaust duct repairs and 35 days to regain pre-event utilization.',
    sources: [toshiba],
  },
  us6000h519: {
    title: 'Fukushima · Renesas',
    note: 'Naka and Takasaki stopped immediately. On 23 March Naka had about half of its normal wafer-input capacity while Takasaki had recovered fully. Naka reached full capacity on 26 March. Lost output and scrapped work still amounted to 2–3 weeks by line.',
    sources: [renesas + march + '-0', renesas + 'update-3-' + march, renesas + 'update-4-final-' + march + '-1'],
    observations: [
      { day: 0, date: '16 Mar', site: 'renesas_naka', name: 'Naka', pct: 0, source: 0 },
      { day: 0, date: '16 Mar', site: 'renesas_takasaki', name: 'Takasaki', pct: 0, source: 0 },
      { day: 7, date: '23 Mar', site: 'renesas_naka', name: 'Naka', pct: 50, approximate: true, source: 1 },
      { day: 7, date: '23 Mar', site: 'renesas_takasaki', name: 'Takasaki', pct: 100, source: 1 },
      { day: 10, date: '26 Mar', site: 'renesas_naka', name: 'Naka', pct: 100, source: 2 },
    ],
  },
  us7000gdwz: {
    title: 'Hyuga-nada · Toshiba',
    note: 'Oita measured JMA 5 upper and 304 Gal. Infrastructure recovered within a day. Replacement parts delayed pre-event utilization until day 36.',
    sources: [toshiba],
  },
  us6000dher: {
    title: 'Fukushima · Renesas',
    note: 'Naka recovered its full wafer-input capacity on 21 February 2021.',
    sources: [renesas + 'final-update-impact-february-13-earthquake-coast-fukushima-prefecture-renesas-electronics-operation'],
    observations: [{ day: 8, date: '21 Feb', site: 'renesas_naka', name: 'Naka', pct: 100, source: 0 }],
  },
  us20005iis: {
    title: 'Kumamoto · Renesas',
    note: 'The earthquake sequence began on 14 April. Kawashiri restored wafer-input capacity on 22 May, 36 calendar days after the mainshock on 16 April in Japan.',
    sources: ['https://www.renesas.com/en/document/rep/financial-report-fy201603#page=49'],
    observations: [{ day: 36, date: '22 May', site: 'renesas_kawashiri', name: 'Kawashiri', pct: 100, source: 0 }],
  },
  official20110311054624120_30: {
    title: 'Tohoku · Toshiba',
    note: 'Iwate measured JMA 6 lower and 827 Gal. Pre-event utilization took 80 days to recover. An older line was abandoned.',
    sources: [toshiba],
  },
  usp0009eq0: {
    title: 'Chi-Chi · TSMC',
    note: 'By 25 September, 20% of wafer processing equipment was cleared for production. This was an equipment milestone. Factory output remained unspecified.',
    sources: ['https://pr.tsmc.com/english/news/2172'],
  },
};
