# S. 6088 and issuer financial exposure

Open **Events**, search for **S. 6088** and select the December 21 entry. Adjust the share of sales affected and the share replaced for each group. Select a company to open its profile. Its separate stress test resets when you change reporting periods.

## What the vote established

The [House passed the Export Controls Modernization Act of 2026 on December 21](https://foreignaffairs.house.gov/news/press-releases/chairman-mast-applauds-house-passage-of-the-export-controls-modernization-act-of-2026) after Senate approval. The [enrolled bill](https://www.govinfo.gov/content/pkg/BILLS-119s6088enr/xhtml/BILLS-119s6088enr.html) covers licensing, congressional oversight and remote user screening in section 2, equipment and service controls in section 3, and measures against chip diversion in section 4. The [December 24 report](https://www.axios.com/2026/12/24/trump-chip-export-control-veto-nvidia) described presidential intent to sign. This December 25 review has no confirmation of enactment. Implementation dates that depend on enactment cannot be inferred from the vote.

The equipment provisions call for a review within 90 days of enactment and regulations within 150 days, with provisions for allied coordination. Check the product list, destination, end user, exemptions, licensing outcome and timing before assigning a financial effect. Count only changes beyond existing controls. The [chain index](MODEL_V7_SPEC.md) already represents the existing policy environment. No new operational loss or policy family enters it here.

## One percent sensitivity

Each row asks what would happen to one historical year if an additional **1% of the indicated sales base** were lost and none replaced. This common unit makes the arithmetic easy to check. The actual affected fraction is unknown. The table shows decreases as positive amounts in **millions of the named currency**. Each company name links to its disclosure.

| Issuer | Statement month | Sales base | Currency | Base, millions | Sales decrease | EBITDA decrease |
| --- | --- | --- | --- | ---: | ---: | ---: |
| [NVIDIA](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm) | 2026-01 | China incl. Hong Kong · customer headquarters | USD | 19,677.00 | 196.77 | 139.84 |
| [AMD](https://www.sec.gov/Archives/edgar/data/2488/000000248826000018/amd-20251227.htm) | 2025-12 | China incl. Hong Kong · customer billing address | USD | 7,751.00 | 77.51 | 38.38 |
| [ASML](https://www.sec.gov/Archives/edgar/data/937966/000162828026011377/asml-2025xannualxreportx.htm) | 2025-12 | China · customer facilities | EUR | 9,519.70 | 95.20 | 50.29 |
| [Applied Materials](https://www.sec.gov/Archives/edgar/data/6951/000162828025056742/amat-20251026.htm) | 2025-10 | China · delivery and service locations | USD | 8,529.00 | 85.29 | 41.51 |
| [Tokyo Electron](https://www.tel.com/ir/library/ar/g4alje00000000pq-att/ir2026_data_section_en.pdf#page=3) | 2026-03 | China · 34.1% of total net sales (rounded) | JPY | 833,244.75 | 8,332.45 | 3,777.87 |
| [Lam Research](https://www.sec.gov/Archives/edgar/data/707549/000070754926000037/R47.htm) | 2026-06 | China · customer facilities | USD | 7,859.81 | 78.60 | 39.67 |
| [KLA](https://www.sec.gov/Archives/edgar/data/319201/000031920126000027/klac-20260630.htm) | 2026-06 | China · shipping destination | USD | 4,048.36 | 40.48 | 24.82 |
| [Microsoft](https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/R107.htm) | 2026-06 | Worldwide · Intelligent Cloud | USD | 137,791.00 | 1,377.91 | 936.21 |
| [Alphabet](https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm) | 2025-12 | Worldwide · Google Cloud | USD | 58,705.00 | 587.05 | 350.19 |
| [Amazon](https://www.sec.gov/Archives/edgar/data/1018724/000101872426000004/amzn-20251231.htm) | 2025-12 | Worldwide · AWS | USD | 128,725.00 | 1,287.25 | 647.30 |

The first seven disclosures cover broad regions including unrestricted business. Customer headquarters, billing, delivery and installation can point to different countries. Tokyo Electron's share is rounded. The last three are worldwide cloud segments, including services unrelated to advanced chips. Use them only to explore an indirect scenario. A common 1% assumption does not imply similar legal exposure. The figures span different fiscal periods and currencies and can overlap across suppliers and customers. Do not sum them.

## Calculation and limits

1. Match the disclosure to an annual [financial statement](FINANCIALS.md) by symbol, provider month-end date, currency and consolidated revenue. A mismatch leaves the comparison unavailable. Other profile periods offer a manual share of issuer revenue starting at zero. This initial value says nothing about actual exposure.
2. Multiply the sales base by the assumed fraction affected and by one minus the fraction replaced. Subtract the resulting loss from operating revenue. Replacement assumes equal prices and margins.
3. Estimate the change in EBITDA as the negative of lost sales times consolidated gross profit divided by consolidated operating revenue. Add that change to starting EBITDA. This approximates variable costs using the group gross margin and holds overhead and depreciation fixed. The model omits inventory charges, compliance costs, operating leverage, diversion costs and changes in valuation. Missing inputs stay unavailable. Percentage changes require positive starting EBITDA.

For example, the NVIDIA filing reports $19,677 million of revenue by customer headquarters in China including Hong Kong. A 1% stress removes $196.77 million. Multiplying by the group margin of $153,463 million divided by $215,938 million gives a $139.84 million EBITDA decrease. Replacing half of the affected sales halves both changes.

The inputs live in `app/src/data/exportControls.js`. Recheck each disclosure when updating the financial snapshot. The numerical tests verify the join and calculation. They provide no evidence of actual loss.
