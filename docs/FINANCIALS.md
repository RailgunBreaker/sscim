# Financial statements in company profiles

Open a company profile and choose an annual or quarterly reporting period. The summary shows operating revenue, EBITDA and price to book (PBR). Expand **Statement lines** for unscaled amounts, cash flows, balance sheet items, earnings and valuation ratios.

The [S. 6088 stress test](EXPORT_CONTROLS.md) uses the selected period. Ten issuer periods have a filing-based sales breakdown. Other periods start with a manual input of zero, leaving actual exposure unknown.

## Coverage on 24 December 2026

The downloadable snapshot in `app/public/financials.json` contains 1,355 annual and 1,262 quarterly records for 340 distinct tickers. It links to 343 of SSCIM’s 528 supplier-network profiles. That includes all 94 nonempty ticker mappings among the 109 modeled companies. Some profiles share a listed group. The remaining 185 profiles have no verified mapping in this release. That count includes private firms, acquired entities and companies still needing research.

| Field | Latest annual reports with a value |
| --- | ---: |
| Operating revenue | 340 |
| Total assets | 340 |
| EBITDA | 335 |
| Operating cash flow | 334 |
| Period PBR | 296 |

319 issuers have a PBR in at least one stored period or a separately dated quote. 319 issuers have quarterly records. Missing quarters can reflect a different reporting cadence. Do not infer zero from an unavailable value.

## What the figures mean

- [Yahoo Finance](https://finance.yahoo.com/) supplies standardized issuer data via its fundamentals time series and quote feeds. Every profile links to the issuer’s financial page. Check original filings before relying on a value. Standardized period dates can differ from an issuer’s precise fiscal closing date.
- Amounts use the reported currency for each period. No FX conversion is applied. A US-traded receipt can show accounts in a different currency from its traded price. The issuer name identifies consolidated group accounts even when the profile represents only one business or plant operator.
- Revenue is the operating revenue series. The separate summary feed produced conflicting totals for some issuers, including zero values inconsistent with the same period’s gross profit and cost of revenue. We exclude that feed.
- EBITDA uses a provider value if supplied, otherwise same-period EBIT plus depreciation and amortization or, when absent, reconciled depreciation. The display names the calculation. Company-defined adjusted EBITDA may differ. Missing inputs stay missing.
- PBR and P/E are dimensionless provider ratios for each period. A separate quote PBR appears only if positive, in a matching currency and within 10% of quote market capitalization divided by the latest stored stockholders’ equity. This consistency screen can omit otherwise usable figures. It cannot resolve every split, share-class or depositary receipt discrepancy.
- The selection stays independent of incident history review. Statement data never change propagation scores.

## Refresh and validation

Run `npm run financials` in `server/` to request all linked issuers, or `npm run financials -- TSM ASML` for a subset. Rebuild the app to update the static site. The browser loads the snapshot on the first company view. The vault API and static fallback use the same file.

The collector reads `server/src/tickers.js` and `server/src/supplier-tickers.json`. Add a ticker only after confirming the issuer, security, exchange and relationship to the profile. A text search alone can confuse similarly named issuers. The `byId` dictionary resolves both modeled and public profile IDs. The `issuers` dictionary stores each symbol once with its issuer name, retrieval date, up to four periods of each frequency and optional quote PBR.

Run `node --test server/test/financials.test.mjs` from the repository root to check date, frequency, currency, ratio and calculation rules. Review refresh warnings. On a failed issuer request the previous record retains its original date. The provider can revise data or change its endpoints. Check redistribution rights before publishing a new snapshot.
