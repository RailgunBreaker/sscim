# Earthquake screening for semiconductor facilities

Open **Map → Earthquake** and choose a semiconductor report, a worldwide record, or a custom scenario. The historical catalogue is independent of the scored event feed. Selecting a record places the event on the map. Only **Apply hazard impact** adds a temporary simulation to the supply chain.

## What percentage can a plant still produce?

Here available capacity means the share of pre-earthquake input throughput that can currently run. A 20% reading means 80% unavailable. Wafer starts can recover before finished chips ship. Revenue, utilization, equipment counts, lost work in progress and elapsed days answer different questions.

The clearest matched comparison comes from Renesas after the March 2022 Fukushima earthquake. The two sites belonged to the same company and went through the same event. Their recovery paths differed substantially. The USGS grid values are spatial estimates at the registered coordinates. Each percentage below comes from a separate operating report.

| Plant | [USGS ShakeMap](https://earthquake.usgs.gov/earthquakes/eventpage/us6000h519/shakemap) | [Immediate stop, 16 March](https://www.renesas.com/en/about/newsroom/impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation-0) | [Day 7, 23 March](https://www.renesas.com/en/about/newsroom/update-3-impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation) | [Day 10, 26 March](https://www.renesas.com/en/about/newsroom/update-4-final-impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation-1) |
| --- | --- | ---: | ---: | ---: |
| Naka | MMI 5.1 | 0% | ≈50% | 100% |
| Takasaki | MMI 4.1 | 0% | 100% | No new reading |

A temporary shutdown is coded as zero at the stop itself. Day numbers count local calendar dates. Blank days stay unassessed. The map also includes [Kawashiri’s full wafer-input recovery in 2016](https://www.renesas.com/en/document/rep/financial-report-fy201603#page=49) and [Naka’s full recovery in 2021](https://www.renesas.com/en/about/newsroom/final-update-impact-february-13-earthquake-coast-fukushima-prefecture-renesas-electronics-operation). In contrast, [TSMC's 20% reading after Chi-Chi](https://pr.tsmc.com/english/news/2172) concerned equipment cleared for use. Treating it as chip production would change the denominator.

## Research on production loss and recovery

[Shimizu and colleagues, JSCE 2024](https://www.jstage.jst.go.jp/article/jscejj/80/20/80_24-20074/_article/-char/en) fit functional fragility curves for 11 industry groups using the 2016 Kumamoto and 2022 Fukushima surveys. They studied the distribution of initial production capacity. Their broader manufacturing classes and spectrum intensity measurements cannot be transplanted directly to a single fab using MMI. [Research on vibration-sensitive fab equipment](https://doi.org/10.1177/1461348418781984) also addresses scanner shutdowns from distant events. A short tool trip and lasting line damage can occur under different motion characteristics.

[Shimizu’s research summary and reference 5, Safety Engineering Symposium 2026](https://www.oyo.co.jp/co-creation-lab/column/015.html) specifically compare semiconductor plants that stopped after Japanese earthquakes. The authors model times to restart and full recovery. Results depend on local instrumental intensity and whether the plant includes front-end processing.

| Local shaking scenario | Process | Median restart | Median full recovery | Illustrative capacity on day 45 |
| --- | --- | ---: | ---: | ---: |
| JMA 6 lower (5.75) | Front end | 33 days | 73 days | 30% |
| JMA 6 lower (5.75) | Back end alone | 18 days | 40 days | 100% |
| JMA 6 upper (6.25) | Front end | 56 days | 123 days | 0% |
| JMA 6 upper (6.25) | Back end alone | 31 days | 68 days | 37.8% |

Only the two timing columns are study medians. The last column uses a planning assumption. After an assumed complete stop, capacity stays at zero through restart, increases linearly to 100% at full recovery, then stays there. For example, (45 − 33) / (73 − 33) = 30%. This interpolation between population medians is an illustrative trajectory. It cannot estimate a particular plant’s expected output or the probability of restarting. Choose a local JMA scenario explicitly for a fab or an assembly-only site. There is no automatic conversion between MMI and JMA.

[Toshiba's technical review](https://toshiba.semicon-storage.com/content/dam/toshiba-ss-v3/apc/ja/company/technical-review/pdf/bcp_jp.pdf) describes 80 days to previous utilization at Iwate after JMA 6 lower in 2011, 36 days at Oita after 5 upper in 2022 and 35 days after Noto in 2024. The repair bottlenecks included ducts and replacement quartz components. These utilization endpoints provide context without being used as wafer-input measurements.

## Interpreting the screen

The result is a contact list for an analyst. Establish site conditions from the operator and local observations before reporting a disruption. A quiet ring can still contain a site affected by a regional blackout, a broken water main or a closed road.

## Evidence from operators

| Event | What was measured | What the operator reported | What to verify |
| --- | --- | --- | --- |
| Ibaraki, 9 November 2022 | [JMA recorded a regional maximum of 5 upper at Shirosato](https://www.jma.go.jp/jma/press/2211/09b/202211091840.html). That maximum was elsewhere than the fab. | [Renesas at Naka](https://www.renesas.com/en/about/newsroom/impact-november-9-earthquake-southern-ibaraki-prefecture-renesas-operation) reported equipment stops with production unaffected. | Did protective trips interrupt wafer starts or just pause individual tools? |
| Offshore Fukushima, 16 March 2022 | [Renesas cited a regional 6 upper](https://www.renesas.com/en/about/newsroom/impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation-0). [JMA’s Hitachinaka Higashiishikawa station](https://www.data.jma.go.jp/eqev/data/gaikyo/monthly/202203/202203tokushuu_1_3.pdf#page=5) in the fab’s city registered 5 lower, instrumental intensity 4.5, at 173.9 km epicentral distance. The station measures ground motion away from the cleanroom. | [Renesas’s final report](https://www.renesas.com/en/about/newsroom/update-4-final-impact-march-16-earthquake-coast-fukushima-prefecture-renesas-operation-1) placed full wafer-input recovery on 26 March. Lost work and reduced production together equalled about two weeks on the 200 mm line and three on the 300 mm line. | Track tool availability, scrapped work, wafer starts and customer shipments separately. |
| Taiwan, 3 April 2024 | [TSMC’s first-quarter call](https://investor.tsmc.com/japanese/encrypt/files/encrypt_file/reports/2024-04/34ff75e23e53246302ce3a8d90d0423c57c6b120/TSMC%201Q24%20Transcript.pdf#page=5) describes recovery across fabs collectively. | More than 70% of tools recovered within ten hours. The remainder were back by the end of day three. | Ask which process tools still constrain throughput even when most have recovered. |
| Hokkaido, 6 September 2018 local time | [USGS M6.6](https://earthquake.usgs.gov/earthquakes/eventpage/us2000h8ty) describes the event. A site intensity was unavailable in the operating notice. | [Sakura Internet at Ishikari](https://www.sakura.ad.jp/corporate/information/announcements/2018/09/06/1968198101/) reported loss of grid supply, continued operation on generators and a temporary connectivity problem for some customers. [Generator use ended on 8 September](https://help.sakura.ad.jp/notification/n-464/). | Check feed independence, transfer equipment, cooling, generator fuel resupply and carrier diversity. [Japan’s SINET4 experience](https://link.springer.com/article/10.1007/s11235-013-9817-8) also illustrates the distinction between equipment survival and network resilience. |

These cases inform the checks. They do not establish a threshold for equipment failure. The Japanese JMA scale and the Modified Mercalli scale (MMI) have different definitions. A town’s reported JMA value cannot be read as a fab’s MMI. The existing inventory includes five data-centre entries. This change adds no new data centres. Semiconductor recovery curves are unavailable for them.

## Computing the rings

[Allen, Wald and Worden (2012)](https://doi.org/10.1007/s10950-012-9278-7) developed an intensity prediction equation for active crustal regions. We use the hypocentral-distance form for an initial screen when only a point origin is known. The [OpenQuake reference implementation](https://github.com/gem/oq-engine/blob/master/openquake/hazardlib/gsim/allen_2012_ipe.py) provides a cross-check of the coefficients.

For epicentral great-circle distance d and depth h in kilometres, approximate hypocentral distance by r = √(d² + h²). With M denoting moment magnitude, use natural logarithms.

```
s = 2.042 exp(M − 5) − 0.209
I = 2.085 + 1.428 M − 1.402 ln(√(r² + s²)) + 0.078 ln(max(1, r/50))
σ = 0.82 + 0.37 / (1 + (r/22.9)²)
```

We solve for the surface distance at each intensity threshold by bisection. A dashed circle truncates the display at 300 km hypocentral distance. If two thresholds extend beyond that limit, they share a boundary and the outer band contains no additional sites. The study covers Mw 5.0–7.9. The application additionally limits depth to 0–40 km for shallow scenarios and latitude to ±85° for the map. Use a regionally appropriate model for deep, stable-continental or subduction events.

A point model omits finite rupture, directionality, basin response, soil amplification, liquefaction, tsunami and lifeline failures. Scatter is roughly one intensity unit. A site just outside a boundary deserves attention too. Prefer the [USGS ShakeMap](https://earthquake.usgs.gov/earthquakes/eventpage/usp0006rew/shakemap) or the local agency’s intensity field when available.

## Historical catalogue and map methods

The 24 December 2026 snapshot contains 107,589 distinct [USGS catalogue](https://earthquake.usgs.gov/fdsnws/event/1/) earthquake IDs with preferred magnitude ≥5. The oldest returned event dates to 1615. The data are uneven across time, geography and magnitude type. Searching uses UTC, including when a local date is one day later. The smaller **Semiconductor reports** collection opens first. The worldwide file loads only on request. **All magnitudes** queries one UTC day online, including smaller earthquakes. Use the linked event page to check the origin or revisions.

1. For the nine linked cases, the app samples the nearest USGS ShakeMap grid node for each current facility and draws the USGS contour lines. A site must have a valid point inside the grid at its registered coordinates and MMI ≥4. The grid is a shaking estimate. The facility inventory is present-day, so some sites may have opened after the event.
2. Other eligible Mw events use the circular screen described above under a shallow active-crust assumption. Confirm that the tectonic setting fits. Non-Mw records, unknown depths and out-of-range events get a 300 km proximity search only. A distance-only screen has no automatic capacity loss.
3. Historical screens start with exact-day reports only. Custom screens enable an illustrative stress test. Its defaults for MMI IV, V, VI and VII or above are respectively 100%, 50%, 20% and 10% available. These percentages are selectable user scenarios. No paper established these cutoffs. Site overrides take priority over operator points, which take priority over band assumptions. Operator evidence remains visible when overridden.
4. For each stage, sum the modeled site weights times (1 − available percentage / 100) over assessed sites. Divide by total modeled site weight in the stage. Unassessed sites add no loss to the numerator and remain unassessed. An explicit 0% capacity contributes the full site weight, while 100% contributes no loss. A site contributes once per stage. No second shaking discount applies. The separate severity slider controls the scale of the downstream simulation. This weighted result is not a measurement of global chip output.

For a refresh run `npm run earthquakes` in `server/`. It checks the number of unique IDs against USGS before replacing the snapshot. After generating the current facility snapshot run `npm run shakemaps` there to refresh the grid samples and contours. The operator evidence register is `app/src/data/earthquakeEvidence.js`. Verify event IDs, local dates, site names and denominators against the source reports before adding new points.
