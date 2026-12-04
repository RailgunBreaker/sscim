/* ======================================================================
 * Upstream depth: the second and third supplier levels.
 *
 * WHAT THIS PASS IS FOR. After four breadth passes, 102 of the 109
 * tracked companies hold at least a 2% share of some production stage
 * in the model, and only 36 of those 102 had a documented supplier at
 * all three upstream levels. Most chains did not stop because the
 * tracked company lacked a supplier: they stopped one step later, at a
 * supplier nobody had documented a supplier FOR. Silicon Motion, the
 * controller vendor behind Kioxia and SK hynix, had no foundry on
 * record. ChipMOS, the assembler behind Nanya and Winbond, had no
 * equipment or utility on record. Wacker, the only documented supplier
 * of Siltronic, had nothing behind it. So this pass works on those
 * dead ends first, because one document behind a dead end deepens
 * every chain that runs through it.
 *
 * MATERIALITY. The aim is suppliers that account for a meaningful share
 * of what a company needs to produce: the foundry that makes most of a
 * fabless firm's silicon, the testers a test house runs on, the FPGA an
 * emulator is built from, the electricity that silicon smelting and air
 * separation consume. Public documents rarely state a purchase share,
 * so the share is recorded where a document gives one (Silicon Motion's
 * ten-percent customers, Wacker's 40% of Holla's power) and is NOT
 * inferred where it does not.
 *
 * ELECTRICITY IS A SUPPLY RELATIONSHIP. Earlier passes left utilities
 * out, but for several stages power is one of the largest inputs:
 * silicon metal is, in Wacker's words, made "in an energy-intensive
 * process", and an air-separation plant's main input is electricity.
 * Where a company's own filing or a signed power purchase agreement
 * names its electricity supplier, the edge is recorded, under a new
 * `energy` layer. The firms that build power plants and turbines for
 * those suppliers follow the same rule as fab equipment does for a fab.
 *
 * WHAT WAS READ AND LEFT OUT. Every document below was fetched and read
 * on 2026-12-04. Some candidates were read and rejected:
 *
 *   - Hemlock's 2020 purchase of DuPont's trichlorosilane business is an
 *     acquisition. The release calls TCS Hemlock's "main raw material"
 *     but never says DuPont sold it any, so no DuPont -> Hemlock edge.
 *   - ASE's 2025 20-F names Kinsus, Nan Ya PCB and Unimicron as "a
 *     limited number of suppliers" of IC substrates in a risk factor
 *     about the market's supply base, not as ASE's own suppliers.
 *   - KYEC's 2025 annual report models "Taipower's electricity tariff"
 *     in a climate scenario. A scenario assumption is not a document
 *     naming a supplier, so KYEC still has no documented supplier.
 *   - Taipower's own pages stating that CPC supplies its natural gas
 *     could not be read (HTTP 403, an empty 202, and two timeouts on the
 *     sustainability-report PDF). The QatarEnergy -> CPC LNG contracts
 *     were read only in press reports (The Peninsula, Oil & Gas
 *     Journal), not on either party's site. Both stay out until read.
 * ====================================================================== */
export function expandUpstream(data) {
  const RETRIEVED = '2026-12-04';
  const idOf = (ref) => {
    if (data.companies[ref]) return ref;
    const id = Object.keys(data.companies).find((k) => data.companies[k].vaultId === ref);
    if (!id) throw new Error(`Unknown upstream-pass company: ${ref}`);
    return id;
  };
  const firm = (id, name, country, layer, role) => {
    if (data.companies[id]) throw new Error(`Duplicate upstream-pass company: ${id}`);
    data.companies[id] = { name, country, layer, role };
  };
  const source = (id, o) => {
    if (data.sources[id]) throw new Error(`Duplicate upstream-pass source: ${id}`);
    data.sources[id] = { kind: 'Company disclosure', seen: 'fetched', retrieved: RETRIEVED, ...o };
  };
  /* Merges into an existing pair: a second document on a pair is a
     second source on one edge, never a second edge. */
  const edge = (supplier, customer, product, sourceId, year, detail) => {
    const s = idOf(supplier), c = idOf(customer);
    if (s === c || !data.sources[sourceId]) throw new Error(`Invalid upstream-pass edge ${s} -> ${c}`);
    let e = data.edges.find((x) => x.supplier === s && x.customer === c);
    if (!e) data.edges.push(e = { supplier: s, customer: c, products: [], sources: [], years: [], details: [] });
    for (const [field, value] of [['products', product], ['sources', sourceId], ['years', year], ['details', detail]]) {
      if (value && !e[field].includes(value)) e[field].push(value);
    }
  };

  const TSMC = 'taiwan-semiconductor-manufacturing-company-limited';
  const SMIC = 'semiconductor-manufacturing-international-corporation';
  const SIMO = 'silicon-motion-technology-corp';
  const CHIPMOS = 'chipmos-technologies-inc';
  const UMC = 'united-microelectronics-corporation';

  /* ---- firms the registry did not hold ---- */
  firm('taiwan-power-company', 'Taiwan Power Company', 'tw', 'energy',
    "Taiwan's state-owned electric utility; supplies grid electricity to the island's fabs and assembly plants.");
  firm('mitsubishi-heavy-industries-ltd', 'Mitsubishi Heavy Industries, Ltd.', 'jp', 'energy',
    'Builds gas turbines and combined-cycle power plants under the Mitsubishi Power brand.');
  firm('ctci-corporation', 'CTCI Corporation', 'tw', 'construction',
    'Taiwanese engineering, procurement and construction contractor for power and process plants.');
  firm('statkraft-as', 'Statkraft AS', 'no', 'energy',
    "Norway's state-owned power producer, largely hydropower.");
  firm('andritz-ag', 'ANDRITZ AG', 'at', 'energy',
    'Industrial technology group; its hydro division builds and refurbishes hydropower turbines.');
  firm('vattenfall-ab', 'Vattenfall AB', 'se', 'energy',
    'Swedish state-owned power producer; operator and part-owner of the Hollandse Kust Zuid offshore wind farm.');
  firm('vestas-wind-systems-as', 'Vestas Wind Systems A/S', 'dk', 'energy',
    'Wind turbine manufacturer.');
  firm('kulicke-and-soffa-industries-inc', 'Kulicke & Soffa Industries, Inc.', 'us', 'equipment',
    'Wire bonders and other assembly equipment for semiconductor packaging.');
  firm('shinkawa-ltd', 'Shinkawa Ltd.', 'jp', 'equipment',
    'Wire bonders and die bonders for semiconductor assembly.');
  firm('plexus-corp', 'Plexus Corp.', 'us', 'assembly',
    'Contract manufacturer that builds and tests equipment for industrial and semiconductor-test customers.');

  /* ================  NAND CONTROLLERS: the Kioxia and SK hynix chain  ============ */

  source('simo-20f-2026', {
    kind: 'Annual securities filing',
    publisher: 'Silicon Motion Technology',
    title: 'Form 20-F for fiscal year 2025: manufacturing and significant customers',
    url: 'https://www.sec.gov/Archives/edgar/data/1329394/000119312526197184/d17718d20f.htm',
    published: '2026-04-30', evidence: 'P1-buyer',
    quote: 'TSMC and SMIC are currently our primary foundries that manufacture most of our semiconductors.',
    note: 'The same filing names SPIL, PTI, ASE, OSE, Huatian, Tongfu, KYEC and YTEC as its primary assembly-and-test subcontractors, and states that PHISEMI, Kioxia, AFASTOR and Micron were each 10% or more of 2025 net revenue (SK hynix was one in 2023).',
  });
  for (const foundry of [TSMC, SMIC]) {
    edge(foundry, SIMO, 'NAND flash controller wafer fabrication (6 to 55nm)', 'simo-20f-2026', 2025,
      'One of two named primary foundries that make most of Silicon Motion\'s semiconductors. The filing gives no split between TSMC and SMIC.');
  }
  for (const osat of ['siliconware-precision-industries-co-ltd', 'pti', 'advanced-semiconductor-engineering-technology-holding-co-ltd', 'kyec']) {
    edge(osat, SIMO, 'Assembly and testing of controller ICs', 'simo-20f-2026', 2025,
      'Named among eight primary assembly-and-test subcontractors; no volume split is disclosed.');
  }
  edge(SIMO, 'micron-technology-incorporated', 'NAND flash controllers', 'simo-20f-2026', 2025,
    'A 10%-or-more revenue customer in each of 2023, 2024 and 2025.');
  edge(SIMO, 'kioxia-holdings-corporation', 'NAND flash controllers', 'simo-20f-2026', 2025,
    'A 10%-or-more revenue customer in 2024 and 2025.');
  edge(SIMO, 'sk-hynix-incorporated', 'NAND flash controllers', 'simo-20f-2026', 2023,
    'A 10%-or-more revenue customer in 2023 only; the 2024 and 2025 lists do not include it.');

  /* ================  MEMORY ASSEMBLY: the Nanya and Winbond chain  ================ */

  source('imos-20f-2026', {
    kind: 'Annual securities filing',
    publisher: 'ChipMOS TECHNOLOGIES',
    title: 'Form 20-F for fiscal year 2025: equipment, raw materials and utilities',
    url: 'https://www.sec.gov/Archives/edgar/data/1123134/000119312526153743/imos-20251231.htm',
    published: '2026-04-14', evidence: 'P1-buyer',
    quote: 'We purchase testers from international manufacturers Advantest Corporation. ... We purchase wire bonders principally from Shinkawa Co., Ltd. and Kulicke & Soffa Industries Inc.',
    note: 'The same filing says ChipMOS "purchased additional TCP-related testers from Advantest Corporation and assembly equipment from Shibaura Mechatronics Corp.", and names "its electricity supplier, the Taiwan Power Company". Testers are the most capital-intensive part of a test house. Equipment counts are given as of February 28, 2026: 702 memory and logic testers and 955 wire bonders.',
  });
  edge('advantest-corporation', CHIPMOS, 'Memory, logic and display-driver testers', 'imos-20f-2026', 2025,
    'Named tester manufacturer for both the memory/logic and the display-driver lines.');
  edge('shinkawa-ltd', CHIPMOS, 'Wire bonders', 'imos-20f-2026', 2025,
    'One of two named principal wire-bonder suppliers.');
  edge('kulicke-and-soffa-industries-inc', CHIPMOS, 'Wire bonders', 'imos-20f-2026', 2025,
    'One of two named principal wire-bonder suppliers.');
  edge('shibaura-mechatronics-corporation', CHIPMOS, 'TCP-related assembly equipment', 'imos-20f-2026', null,
    'An undated purchase described in the business history; not evidence of current orders.');
  edge('taiwan-power-company', CHIPMOS, 'Grid electricity', 'imos-20f-2026', 2025,
    'Named as ChipMOS\'s electricity supplier in a risk factor about outages. The filing also says rising Taiwan electricity rates raised assembly and test costs.');

  /* ================  TAIWAN'S GRID: the utility behind the island's fabs  ========== */

  source('umc-20f-2026', {
    kind: 'Annual securities filing',
    publisher: 'United Microelectronics Corporation',
    title: 'Form 20-F for fiscal year 2025: raw materials and utilities',
    url: 'https://www.sec.gov/Archives/edgar/data/1033767/000119312526193757/d91630d20f.htm',
    published: '2026-04-30', evidence: 'P1-buyer',
    quote: 'We also use substantial amounts of dual loop electricity supplied by Taiwan Power Company in the manufacturing process.',
    note: 'The same filing states that UMC "purchased a majority of our silicon wafers from Shin-Etsu Handotai Corporation, or Shin-Etsu, GlobalWafers, Sumco Group (including Sumco Corporation and Formosa Sumco Technology Corporation) and Soitec", under long-term supply contracts.',
  });
  edge('taiwan-power-company', UMC, 'Dual-loop grid electricity', 'umc-20f-2026', 2025,
    'Named electricity supplier; UMC describes the volume only as "substantial".');
  for (const wafer of ['shin-etsu-handotai-co-ltd', 'globalwafers', 'sumco-corporation', 'soitec-sa']) {
    edge(wafer, UMC, 'Silicon wafers', 'umc-20f-2026', 2025,
      'Among the four named suppliers of the majority of UMC\'s silicon wafers in fiscal 2025, under long-term supply contracts.');
  }

  source('mhi-taipower-tunghsiao-2025', {
    publisher: 'Mitsubishi Heavy Industries',
    title: "Mitsubishi Power Receives Contract for 2,800 MW GTCC Project for Taiwan's Tung Hsiao Power Plant",
    url: 'https://www.mhi.com/news/250905.html',
    published: '2025-09-05', evidence: 'P1-supplier',
    quote: 'Mitsubishi Power, a power solutions brand of Mitsubishi Heavy Industries, Ltd. (MHI), has received a contract for a gas turbine combined cycle (GTCC) power plant project with total generation capacity of 2,800 megawatts (MW) for the Tung Hsiao Power Plant operated by Taiwan Power Company',
    note: 'Turnkey contract with CTCI, five M501JAC units, operation scheduled 2030-2031. The release says the existing units at the site, from a contract received jointly with CTCI in 2013, "have been in operation since 2018", so this pair has delivered equipment as well as a new order.',
  });
  edge('mitsubishi-heavy-industries-ltd', 'taiwan-power-company', 'Gas turbine combined-cycle power plants', 'mhi-taipower-tunghsiao-2025', 2025,
    'The 2013 contract\'s units have run since 2018; the 2025 contract adds five units scheduled for 2030-2031.');
  edge('ctci-corporation', 'taiwan-power-company', 'Engineering, procurement and construction of combined-cycle plants', 'mhi-taipower-tunghsiao-2025', 2025,
    'Joint turnkey contractor with Mitsubishi Power on both the 2013 and the 2025 Tung Hsiao contracts.');

  /* ================  DESIGN-SIDE INPUTS: IP and EDA  ================================ */

  source('aws-arm-eda-2020', {
    publisher: 'Amazon Web Services',
    title: 'AWS and Arm Demonstrate Production-Scale Electronic Design Automation in the Cloud',
    url: 'https://press.aboutamazon.com/2020/12/aws-and-arm-demonstrate-production-scale-electronic-design-automation-in-the-cloud',
    published: '2020-12-10', evidence: 'P1-supplier',
    quote: 'Arm, a global leader in semiconductor design and silicon intellectual property development and licensing, will leverage AWS for its cloud use, including the vast majority of its electronic design automation (EDA) workloads.',
    note: 'Supplier-hosted release. For an IP licensor, design and verification compute is the production input, which is why this service relationship is recorded. It is a cloud service, not shipped goods.',
  });
  edge('amazon', 'arm', 'Cloud compute for electronic design automation (Graviton2-based EC2)', 'aws-arm-eda-2020', 2020,
    'Cloud service, not physical goods. Covers "the vast majority" of Arm\'s EDA workloads at the 2020 announcement; current share not disclosed.');

  const VP1902 = 'AMD Versal Premium VP1902 adaptive SoC (FPGA)';
  source('synopsys-hav-2025', {
    publisher: 'Synopsys',
    title: "Synopsys Expands the Industry's Highest Performance Hardware-Assisted Verification Portfolio",
    url: 'https://news.synopsys.com/2025-02-13-Synopsys-Expands-the-Industrys-Highest-Performance-Hardware-Assisted-Verification-Portfolio-to-Propel-Next-Generation-Semiconductor-and-Design-Innovation',
    published: '2025-02-13', evidence: 'P1-buyer',
    quote: 'new HAPS® prototyping and ZeBu® emulation systems using the latest AMD Versal™ Premium VP1902 adaptive SoC',
    note: 'Buyer names the FPGA its new emulation and prototyping hardware is built on; AMD is quoted in the same release.',
  });
  edge('amd', 'synopsys', VP1902, 'synopsys-hav-2025', 2025,
    'The FPGA at the core of HAPS-200 and ZeBu-200 hardware. Unit volumes are not disclosed.');

  source('cadence-protium-x3-datasheet', {
    publisher: 'Cadence Design Systems',
    title: 'Protium X3 System Studio FPGA-Based Prototyping Platform (datasheet)',
    url: 'https://www.cadence.com/zh_TW/home/resources/datasheets/protium-x3-system-studio-ds.html',
    published: null, evidence: 'P1-buyer',
    quote: 'Featuring the latest and largest commercial FPGA in the world, the AMD Versal VP1902, Protium X3 System Studio delivers leading-edge performance',
    note: 'Undated datasheet, read on the Taiwan-locale page (English text). Its hardware table lists the FPGA as "AMD Versal VP1902 ACAP FPGA".',
  });
  edge('amd', 'cadence', VP1902, 'cadence-protium-x3-datasheet', null,
    'The FPGA in the Protium X3 prototyping system. The datasheet is undated, so no year is recorded.');

  source('siemens-profpga-cs-2024', {
    publisher: 'Siemens EDA',
    title: 'Veloce proFPGA CS Changes the Game for Software Prototyping',
    url: 'https://blogs.sw.siemens.com/hardware-assisted-verification/2024/11/13/veloce-profpga-cs-changes-the-game-for-software-prototyping/',
    published: '2024-11-13', evidence: 'P1-buyer',
    quote: 'the Veloce proFPGA CS software prototyping platform, equipped with the VP1902 FPGA device, doubles the capacity',
    note: 'Company blog post; it opens by naming "the AMD VP1902 FPGA device".',
  });
  edge('amd', 'siemens_eda', VP1902, 'siemens-profpga-cs-2024', 2024,
    'The FPGA in the Veloce proFPGA CS prototyping system. Unit volumes are not disclosed.');

  /* ================  CONTRACT MANUFACTURING: the ASM and Teradyne chains  ========= */

  source('celestica-ds5000-2023', {
    publisher: 'Celestica',
    title: 'Celestica Launches its Next Generation 800G Switch (release reprinted by I-Connect007)',
    url: 'https://iconnect007.com/article/138272/celestica-launches-its-next-generation-800g-switch/138269/ein',
    published: '2023-10-16', evidence: 'P1-buyer',
    quote: 'the DS5000 is based on the Broadcom StrataXGS® Tomahawk® 5 Ethernet switch chip',
    note: "Celestica's own release, read in a trade reprint because the GlobeNewswire and Celestica copies returned HTTP 403. Broadcom is quoted in it.",
  });
  source('celestica-ds5000-page', {
    publisher: 'Celestica',
    title: 'DS5000 800G switch product page',
    url: 'https://cls.celestica.com/hardware-platforms/ds5000/',
    published: null, evidence: 'P1-buyer',
    quote: "designed with Broadcom's StrataXGS® Tomahawk® 5 Ethernet switch chip ... High performance Intel Xeon D 2.9Ghz Four-core (up to 8-core) Processor",
    note: 'Undated product specification.',
  });
  edge('broadcom-limited', 'celestica-inc', 'Tomahawk 5 Ethernet switch chips', 'celestica-ds5000-2023', 2023,
    'Switch silicon in a Celestica-designed product. Celestica\'s work for ASM International is contract manufacturing of other equipment, so a path through this edge is company-level.');
  edge('broadcom-limited', 'celestica-inc', 'Tomahawk 5 Ethernet switch chips', 'celestica-ds5000-page', null, null);
  edge('intel-corporation', 'celestica-inc', 'Xeon D processors', 'celestica-ds5000-page', null,
    'Control-plane processor in the DS5000 switch; from an undated specification page.');

  source('teradyne-10k-2026', {
    kind: 'Annual securities filing',
    publisher: 'Teradyne',
    title: 'Form 10-K for fiscal year 2025: outsourced contract manufacturers',
    url: 'https://www.sec.gov/Archives/edgar/data/97210/000119312526059002/ter-20251231.htm',
    published: '2026-02-19', evidence: 'P1-buyer',
    quote: 'We depend on Flex Ltd. ("Flex") to manufacture and test our FLEX and J750 family of products from its facility in Malaysia; Plexus Corp. ("Plexus") to manufacture and test our FLEX and Magnum products from its facilities in Malaysia and Thailand',
    note: 'Risk factor on outsourced manufacturing. A third named contract manufacturer, SAM Meerkat, builds storage-test products and is outside the semiconductor-test line.',
  });
  edge('flex-limited', 'teradyne-inc', 'Contract manufacturing and test of FLEX and J750 testers', 'teradyne-10k-2026', 2025,
    'Named contract manufacturer for two semiconductor-test product families.');
  edge('plexus-corp', 'teradyne-inc', 'Contract manufacturing and test of FLEX, Magnum and ETS testers', 'teradyne-10k-2026', 2025,
    'Named contract manufacturer for three semiconductor-test product families.');

  /* ================  SILICON METAL: the Siltronic chain  ============================= */

  source('wacker-statkraft-2022', {
    publisher: 'Wacker Chemie',
    title: "Statkraft to Supply WACKER's Silicon Metal Production in Norway with Green Electricity from Svean Hydropower Plant",
    url: 'https://www.wacker.com/cms/en-ae/press-and-media/press/press-releases/2022/detail-168768.html',
    published: '2022-03-24', evidence: 'P1-buyer',
    quote: "Statkraft will supply a total of 2.35 TWh of certified Norwegian hydropower to WACKER's Holla site between January 2022 and December 2027.",
    note: 'The release says the agreements cover "around 40 percent of the electricity needs" at Holla, that silicon metal is made there "in an energy-intensive process", and that silicon metal "is needed for producing silicones and hyperpure polysilicon".',
  });
  edge('statkraft-as', 'wacker-chemie-ag', 'Hydropower for silicon-metal production at Holla, Norway', 'wacker-statkraft-2022', 2022,
    'About 40% of the Holla site\'s electricity, 2.35 TWh over January 2022 to December 2027. One of the few edges here with a stated share.');

  source('andritz-statkraft-svartisen-2025', {
    publisher: 'ANDRITZ',
    title: 'Statkraft selects ANDRITZ to refurbish Svartisen hydropower plant in Norway',
    url: 'https://www.andritz.com/newsroom-en/hydro/2025-12-12-svartisen-group',
    published: '2025-12-12', evidence: 'P1-supplier',
    quote: 'Statkraft Energi AS has selected international technology group ANDRITZ to refurbish key components of the Svartisen hydropower plant in Norway.',
    note: 'Refurbishment of both Francis turbines (350 MW and 250 MW) and one main inlet valve; order value in the lower double-digit million-euro range, booked in Q3 2025.',
  });
  edge('andritz-ag', 'statkraft-as', 'Hydropower turbine refurbishment (Svartisen)', 'andritz-statkraft-svartisen-2025', 2025,
    'An order for refurbishment, not yet delivered. Svartisen is not the plant named in the Wacker agreement (Svean is), so a path through this edge is company-level.');

  /* ================  AIR SEPARATION: the Air Liquide chain  ========================== */

  source('vattenfall-airliquide-2021', {
    publisher: 'Vattenfall',
    title: 'Air Liquide first customer for offshore wind farm Hollandse Kust Zuid',
    url: 'https://group.vattenfall.com/press-and-media/newsroom/2021/air-liquide-first-customer-for-offshore-wind-farm-hollandse-kust-zuid/',
    published: '2021-03-18', evidence: 'P1-supplier',
    quote: 'Air Liquide will purchase 100GWh of fossil-free electricity per year from the wind farm located off the Dutch coast.',
    note: 'A 15-year contract stated to start in 2023, when the wind farm was due to be operational; Air Liquide will use the electricity to power its factories in the Netherlands.',
  });
  source('vattenfall-airliquide-2022', {
    publisher: 'Vattenfall',
    title: 'Vattenfall and Air Liquide sign long-term electricity supply agreement for offshore wind',
    url: 'https://group.vattenfall.com/press-and-media/pressreleases/2022/vattenfall-and-air-liquide-sign-long-term-electricity-supply-agreement-for-offshore-wind/',
    published: '2022-06-21', evidence: 'P1-supplier',
    quote: 'Air Liquide has signed its largest long-term Power Purchase Agreement (PPA) to date in the Netherlands with Vattenfall, for 115 MW or around 500 GWh per year, of renewable electricity from the offshore wind farm Hollandse Kust Zuid',
    note: 'Second power purchase agreement on the same wind farm, owned by Vattenfall, BASF and Allianz.',
  });
  for (const [src, year] of [['vattenfall-airliquide-2021', 2021], ['vattenfall-airliquide-2022', 2022]]) {
    edge('vattenfall-ab', 'airliquide', 'Offshore wind electricity (Hollandse Kust Zuid) for Dutch production sites', src, year,
      'Long-term power purchase agreements: 100 GWh a year from 2023 and a further ~500 GWh a year. Air Liquide\'s Dutch sites only, not its semiconductor gas plants in Asia.');
  }

  source('vestas-nordlicht-2025', {
    publisher: 'Vestas',
    title: 'Vestas wins firm order for the Nordlicht 1 offshore wind project in Germany',
    url: 'https://www.vestas.com/en/media/company-news/2025/vestas-wins-firm-order-for-the-nordlicht-1-offshore-win-c4128389',
    published: '2025-03-31', evidence: 'P1-supplier',
    quote: "Vestas has secured a firm order for 68 V236-15.0 MW wind turbines for Vattenfall's Nordlicht 1 offshore wind project.",
    note: 'Supply, installation and commissioning of 1,020 MW, with a five-year service agreement.',
  });
  edge('vestas-wind-systems-as', 'vattenfall-ab', 'V236-15.0 MW offshore wind turbines (Nordlicht 1)', 'vestas-nordlicht-2025', 2025,
    'A firm order, not yet installed. Nordlicht is not the wind farm that supplies Air Liquide, so a path through this edge is company-level.');

  source('vestas-zf-gearbox-2018', {
    publisher: 'Vestas',
    title: 'Vestas partners with leading gearbox manufacturer ZF',
    url: 'https://www.vestas.com/en/media/company-news/2018/vestas-partners-with-leading-gearbox-manufacturer-zf-c2963357',
    published: '2018-07-18', evidence: 'P1-buyer',
    quote: "Through the partnership, Vestas becomes ZF's preferred supplier to perform uptower repair work and ZF becomes Vestas' preferred supplier for shop repairs and replacement units.",
    note: 'Describes an expansion of an existing partnership with "leading gearbox provider ZF". The release runs both ways; only ZF\'s supply of gearbox repairs and replacement units to Vestas is recorded, because the reverse is a service to ZF\'s gearboxes in the field.',
  });
  edge('zf-friedrichshafen-ag', 'vestas-wind-systems-as', 'Gearbox shop repairs and replacement units', 'vestas-zf-gearbox-2018', 2018,
    'Preferred-supplier status from 2018. A partnership announcement, not a disclosed volume.');
}
