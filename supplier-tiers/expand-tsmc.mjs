/* ======================================================================
 * TSMC: the first three supplier levels, from documents TSMC did not write.
 *
 * WHY A SEPARATE PASS. TSMC is the largest single node in the system, and
 * before this pass 72 suppliers reached it directly while only 33 firms sat
 * one level further up. Most of TSMC's direct suppliers had no documented
 * supplier of their own. TSMC itself cannot fill the gap: its 20-F and its
 * MOPS annual report code every supplier, and the 20-F refers only to "our
 * electricity supplier". So every edge below comes from the other party:
 *
 *   - a power seller announcing a contract with TSMC (level 1);
 *   - TSMC's equipment makers naming their own suppliers in award lists
 *     (Applied Materials, ASM), a supplier announcing an award from one
 *     (ASML's suppliers), or a power contract announced by one of TSMC's
 *     equipment, gas or chemical suppliers or by its seller (level 2);
 *   - the contracts behind those suppliers: a tungsten offtake, a utility,
 *     power contracts and a turbine order (level 3).
 *
 * WHAT THE PASS ADDS. Counted by shortest distance from TSMC:
 *
 *   Level 1  72 -> 73. Northland Power, for Hai Long offshore wind power.
 *   Level 2  33 -> 73. 27 Applied Materials award winners from 2024 and
 *            2026, six ASM award winners, four ASML suppliers, and the power
 *            sellers behind ASML (RWE), Applied (Apex), Linde (Guangdong
 *            Energy, China Three Gorges), Air Products (Macquarie's Green
 *            Investment Group) and Merck (Recurrent Energy).
 *   Level 3  17 -> 19. Almonty's tungsten behind Plansee, Vestas behind
 *            RWE, and Consumers Energy behind Hemlock. Statkraft, already
 *            at level 3 through Wacker, gains a second path through ZEISS.
 *
 * Among the material producers, Applied Materials and ASML now have all
 * three levels, and so do their documented customers imec (ASML) and
 * CEA-Leti (Applied): 58 of 102 become 62. Microsoft, an Applied award winner, adds
 * no new level-3 firm: its documented suppliers, AMD and NVIDIA, already
 * sat at TSMC's level 2 as suppliers of Cadence and Pegatron.
 *
 * Level 3 stays thin because most of the new level-2 firms (Fujikin,
 * Frencken, VAT, Kyocera, Jabil and the rest) publish nothing that names
 * their own suppliers.
 *
 * WHAT WAS READ AND LEFT OUT. Every document below was fetched and read on
 * 2026-12-04, from the publisher or from a verbatim reprint where the
 * publisher's site refuses scripted requests (Applied Materials and
 * GlobeNewswire do). These were read and gave no usable edge:
 *
 *   - Ørsted's February 2025 release on Greater Changhua 2b and 4 names the
 *     66 Siemens Gamesa turbines but not the offtaker; it says only "a
 *     corporate customer". The July 2020 announcement that named TSMC could
 *     not be retrieved, and press coverage of it is secondary. Ørsted stays
 *     out until a primary document naming TSMC is read.
 *   - Northland's releases on Hai Long do not name the turbine supplier.
 *   - ASML's own 2026 supplier-award list exists only as a LinkedIn repost.
 *   - Applied Materials' 2025 award release: the copy retrieved held no
 *     release text.
 *   - Plexus's page on its KLA Supplier of the Year award returned 404, so
 *     KLA still has no documented supplier.
 *   - Merck's 2025 Korean power contract: the reprint returned nothing.
 *   - Linde's July 2026 release on six power contracts in Spain, Greece,
 *     South Africa and India names no counterparty.
 *
 * AWARDS. An award documents that a buyer bought from the firm. It does
 * not say what, how much, or for how long, and the edges say so.
 * ====================================================================== */
export function expandTsmc(data) {
  const RETRIEVED = '2026-12-04';
  const idOf = (ref) => {
    if (data.companies[ref]) return ref;
    const id = Object.keys(data.companies).find((k) => data.companies[k].vaultId === ref);
    if (!id) throw new Error(`Unknown TSMC-pass company: ${ref}`);
    return id;
  };
  const firm = (id, name, country, layer, role) => {
    if (data.companies[id]) throw new Error(`Duplicate TSMC-pass company: ${id}`);
    data.companies[id] = { name, country, layer, role };
  };
  const source = (id, o) => {
    if (data.sources[id]) throw new Error(`Duplicate TSMC-pass source: ${id}`);
    data.sources[id] = { kind: 'Company disclosure', seen: 'fetched', retrieved: RETRIEVED, ...o };
  };
  /* Merges into an existing pair: a second document on a pair is a
     second source on one edge, never a second edge. */
  const edge = (supplier, customer, product, sourceId, year, detail) => {
    const s = idOf(supplier), c = idOf(customer);
    if (s === c || !data.sources[sourceId]) throw new Error(`Invalid TSMC-pass edge ${s} -> ${c}`);
    let e = data.edges.find((x) => x.supplier === s && x.customer === c);
    if (!e) data.edges.push(e = { supplier: s, customer: c, products: [], sources: [], years: [], details: [] });
    for (const [field, value] of [['products', product], ['sources', sourceId], ['years', year], ['details', detail]]) {
      if (value && !e[field].includes(value)) e[field].push(value);
    }
  };

  const TSMC = 'taiwan-semiconductor-manufacturing-company-limited';
  const AMAT = 'applied-materials-inc';
  const ASML = 'asml-holding-n-v';
  const ASMI = 'asm-international-n-v';
  const ZEISS = 'zeiss-semiconductor-manufacturing-technology-carl-zeiss-smt-gmbh';

  /* ---- firms the registry did not hold ---- */
  firm('northland-power-inc', 'Northland Power Inc.', 'ca', 'energy',
    'Canadian power producer; developer and 30.6% owner of the Hai Long offshore wind project in Taiwan.');
  firm('rwe-ag', 'RWE AG', 'de', 'energy',
    'German power producer and trader, with offshore and onshore wind in Europe.');
  firm('consumers-energy-company', 'Consumers Energy Company', 'us', 'energy',
    "Michigan's largest electric and gas utility, a CMS Energy subsidiary.");
  firm('apex-clean-energy', 'Apex Clean Energy', 'us', 'energy',
    'US developer of wind and solar projects.');

  firm('applied-energy-systems-inc', 'Applied Energy Systems, Inc.', 'us', 'equipment',
    'High-purity gas and chemical delivery systems.');
  firm('coredux-france-sas', 'CoreDux France S.A.S.', 'fr', 'mechanical',
    'French unit of CoreDux, a maker of flexible lines for gas and fluid transfer.');
  firm('cortec-precision-manufacturing', 'Cortec Precision Manufacturing', 'us', 'mechanical',
    'Precision sheet-metal fabrication and machining.');
  firm('frencken-group-limited', 'Frencken Group Limited', 'sg', 'mechanical',
    'Precision machining, mechatronics and contract manufacturing.');
  firm('fujikin-incorporated', 'Fujikin Incorporated', 'jp', 'equipment',
    'Ultra-high-purity valves and fluid-control components.');
  firm('gltechno-holdings-inc', 'GLTechno Holdings, Inc.', 'jp', 'materials',
    'Holding company of Techno Quartz, a maker of quartz parts for semiconductor equipment, and GL Sciences.');
  firm('kawasaki-heavy-industries-ltd', 'Kawasaki Heavy Industries, Ltd.', 'jp', 'mechanical',
    'Industrial conglomerate whose products include wafer-handling robots.');
  firm('rockwell-automation-inc', 'Rockwell Automation, Inc.', 'us', 'equipment',
    'Industrial automation and control systems.');
  firm('singapore-aerospace-manufacturing-pte-ltd', 'Singapore Aerospace Manufacturing Pte. Ltd.', 'sg', 'mechanical',
    'Precision machining and module assembly.');
  firm('daihen-corporation', 'DAIHEN Corporation', 'jp', 'equipment',
    'RF power supplies and wafer-transfer robots, alongside welding and power equipment.');
  firm('edis-anlagenbau-gmbh', 'EDIS Anlagenbau GmbH', 'de', 'mechanical',
    'German fabricator of machine frames and complete assemblies.');
  firm('etla-limited', 'ETLA Limited', 'zz', 'equipment',
    'Named by Applied Materials as a supplier; the release states neither its business nor its country.');
  firm('indicon-llc', 'Indicon LLC', 'zz', 'equipment',
    'Named by Applied Materials as a supplier; the release states neither its business nor its country.');
  firm('mirapro-co-ltd', 'MIRAPRO Co., Ltd.', 'jp', 'mechanical',
    'Vacuum chambers and vacuum components.');
  firm('moog-gat-gmbh', 'Moog GAT GmbH', 'de', 'mechanical',
    'Rotary unions and slip rings; a Moog Inc. subsidiary.');
  firm('paradigm-manufacturing-inc', 'Paradigm Manufacturing, Inc.', 'us', 'mechanical',
    'Precision-machined components.');
  firm('smc-corporation', 'SMC Corporation', 'jp', 'mechanical',
    'Pneumatic and fluid-control components.');
  firm('snt-motiv-co-ltd', 'SNT Motiv Co., Ltd.', 'kr', 'mechanical',
    'Motors and precision parts.');
  firm('tocalo-co-ltd', 'TOCALO Co., Ltd.', 'jp', 'materials',
    'Thermal-spray coatings, including for semiconductor-equipment parts.');
  firm('unisem-co-ltd', 'UNISEM Co., Ltd.', 'kr', 'equipment',
    'Gas scrubbers and chillers for fabs and their equipment.');
  firm('fox-automation-technology-inc', 'Fox Automation Technology Inc.', 'zz', 'equipment',
    'Named by Applied Materials for aftermarket support; the release states neither its business nor its country.');
  firm('brooks-automation', 'Brooks Automation', 'us', 'equipment',
    'Wafer-handling robots and vacuum automation; Applied names Brooks Automation US, LLC.');

  firm('mico-ceramics-co-ltd', 'MiCo Ceramics Co., Ltd.', 'kr', 'materials',
    'Ceramic heaters and components for semiconductor equipment.');
  firm('vat-group-ag', 'VAT Group AG', 'ch', 'mechanical',
    'Vacuum valves.');
  firm('ares-green-technology-corporation', 'Ares Green Technology Corporation', 'tw', 'services',
    "Cleaning, coating and spare parts for equipment; a subsidiary of Malaysia's Frontken Corporation.");
  firm('ceva-logistics', 'CEVA Logistics', 'fr', 'services',
    'Logistics; a CMA CGM subsidiary. ASM names its Singapore unit.');
  firm('pfeiffer-vacuum', 'Pfeiffer Vacuum', 'de', 'equipment',
    'Vacuum pumps and fab vacuum systems; part of the Busch Group.');

  firm('plansee-group', 'Plansee Group', 'at', 'metals',
    'Molybdenum and tungsten products. Plansee SE\'s High Performance Materials division supplies ASML; Global Tungsten & Powders is a subsidiary.');
  firm('aalberts-nv', 'Aalberts N.V.', 'nl', 'mechanical',
    'Industrial group; its advanced mechatronics business builds precision modules for semiconductor equipment.');
  firm('vdl-enabling-technologies-group', 'VDL Enabling Technologies Group (VDL ETG)', 'nl', 'mechanical',
    'Mechatronic modules and systems; part of VDL Groep.');
  firm('vdl-tbp-electronics', 'VDL TBP Electronics', 'nl', 'assembly',
    'Electronics manufacturing services; part of VDL Groep.');

  firm('almonty-industries-inc', 'Almonty Industries Inc.', 'ca', 'metals',
    'Tungsten miner: Panasqueira in Portugal and the Sangdong mine in South Korea.');
  firm('recurrent-energy', 'Recurrent Energy', 'us', 'energy',
    'Solar and storage developer; a Canadian Solar subsidiary.');
  firm('guangdong-energy-group', 'Guangdong Energy Group', 'cn', 'energy',
    "Guangdong's provincial state-owned energy group.");
  firm('china-three-gorges-corporation', 'China Three Gorges Corporation', 'cn', 'energy',
    'State-owned power producer: hydropower, wind and solar.');
  firm('macquarie-green-investment-group', 'Macquarie Green Investment Group', 'uk', 'energy',
    "Macquarie's green-infrastructure investor and developer; owner of the Ścieki wind farm in Poland.");

  /* ================  LEVEL 1: power sold to TSMC  ================================== */

  source('northland-tsmc-cppa-2026', {
    publisher: 'Northland Power',
    title: 'Northland Power Signs Long-Term Corporate Power Purchase Agreement for Hai Long Offshore Wind Project',
    url: 'https://northlandpower.com/northland-power-signs-long-term-corporate-power-purchase-agreement-for-hai-long-offshore-wind-project/',
    published: '2026-04-30', evidence: 'P1-supplier',
    quote: 'today announced the signing of a long-term Corporate Power Purchase Agreement (“CPPA”) with Taiwan Semiconductor Manufacturing Company (“TSMC”) for additional power from its Hai Long offshore wind project in Taiwan',
    note: 'The new 30-year agreement "builds on the existing long-term partnership with TSMC, established in 2022, which already covers Hai Long 2B and Hai Long 3"; Hai Long 2A (294 MW) will switch to it, "and TSMC will offtake 100% of the project\'s generating capacity". Hai Long is 1,022 MW in total, owned by Northland (30.6%), Mitsui & Co. (40%) and Gentari (29.4%).',
  });
  edge('northland-power-inc', TSMC, 'Offshore wind power (Hai Long 2A, 2B and 3)', 'northland-tsmc-cppa-2026', 2026,
    'A 30-year CPPA signed in April 2026, extending a partnership from 2022. Drawn to Northland as the announcing developer and largest operator; Mitsui and Gentari co-own the project.');

  /* ================  LEVEL 2: Applied Materials' named suppliers  ================== */

  source('amat-supplier-awards-2026', {
    publisher: 'Applied Materials (GlobeNewswire release, reprinted verbatim by Finviz)',
    title: 'Applied Materials Awards Suppliers for Outstanding Performance',
    url: 'https://finviz.com/news/319997/applied-materials-awards-suppliers-for-outstanding-performance',
    published: '2026-02-24', evidence: 'P1-buyer',
    quote: 'The following 12 companies received Supplier Excellence Awards for consistently exceeding Applied’s performance expectations over the past year',
    note: 'Dateline "SANTA CLARA, Calif., Feb. 24, 2026 (GLOBE NEWSWIRE)". All 12 are listed under Best in Class Performance: Applied Energy Systems, CoreDux France, Cortec Precision Manufacturing, Frencken Group, Fujikin, GLTechno Holdings, Jabil, Kawasaki Heavy Industries, Kyocera, Microsoft, Rockwell Automation and Singapore Aerospace Manufacturing. appliedmaterials.com and globenewswire.com refuse scripted requests, so the reprint was read.',
  });
  source('amat-supplier-awards-2024', {
    publisher: 'Applied Materials (release reprinted verbatim by Semiconductor Digest)',
    title: 'Applied Materials Announces Supplier Excellence Awards',
    url: 'https://www.semiconductor-digest.com/applied-materials-announces-supplier-excellence-awards/',
    published: '2024-02-06', evidence: 'P1-buyer',
    quote: 'The following 16 companies received Supplier Excellence Awards in their designated categories for consistently meeting or exceeding Applied’s performance expectations over the past year',
    note: 'Best in Class Performance: DAIHEN, EDIS Anlagenbau, ETLA, Fujikin, Indicon, MIRAPRO, Moog GAT, Paradigm Manufacturing, SMC, SNT Motiv, TOCALO and UNISEM. Aftermarket Support: Fox Automation Technology. ESG: Brooks Automation US. Innovation and New Product Support: Foxsemicon Integrated Technology. Quality: Ichor Holdings.',
  });
  const AWARD = 'Supplier to Applied Materials (product not stated in the award)';
  const awardNote = (year) => `Named in Applied's Supplier Excellence Awards for ${year}. An award documents that Applied buys from the firm, not what, how much, or for how long.`;
  for (const s of [
    'applied-energy-systems-inc', 'coredux-france-sas', 'cortec-precision-manufacturing', 'frencken-group-limited',
    'fujikin-incorporated', 'gltechno-holdings-inc', 'jabil-incorporated', 'kawasaki-heavy-industries-ltd',
    'kyocera-corporation', 'rockwell-automation-inc', 'singapore-aerospace-manufacturing-pte-ltd',
  ]) edge(s, AMAT, AWARD, 'amat-supplier-awards-2026', 2025, awardNote(2025));
  edge('microsoft', AMAT, AWARD, 'amat-supplier-awards-2026', 2025,
    `${awardNote(2025)} The release does not say what Microsoft supplies.`);
  for (const s of [
    'daihen-corporation', 'edis-anlagenbau-gmbh', 'etla-limited', 'fujikin-incorporated', 'indicon-llc',
    'mirapro-co-ltd', 'moog-gat-gmbh', 'paradigm-manufacturing-inc', 'smc-corporation', 'snt-motiv-co-ltd',
    'tocalo-co-ltd', 'unisem-co-ltd', 'fox-automation-technology-inc', 'brooks-automation',
    'foxsemicon-integrated-technology', 'ichor-holdings-ltd',
  ]) edge(s, AMAT, AWARD, 'amat-supplier-awards-2024', 2023, awardNote(2023));

  source('amat-apex-white-mesa-2020', {
    publisher: 'Applied Materials (release hosted by Apex Clean Energy)',
    title: 'Applied Materials Commits to 100 Percent Renewable Energy Sourcing Worldwide',
    url: 'https://www.apexcleanenergy.com/news/applied-materials-commits-to-100-percent-renewable-energy-sourcing-worldwide/',
    published: '2020-07-21', evidence: 'P1-buyer',
    quote: 'Applied has joined other technology leaders in committing to purchase energy from the 500 megawatt (MW) White Mesa Wind project being developed by Apex Clean Energy in Crockett County, Texas.',
    note: 'Applied\'s own release, dated Santa Clara, July 21, 2020: "Applied\'s power purchase agreement (PPA) covers 10 percent of the project\'s clean energy output".',
  });
  edge('apex-clean-energy', AMAT, 'Wind power (White Mesa Wind, Texas)', 'amat-apex-white-mesa-2020', 2020,
    'A PPA for 10% of a 500 MW project that Apex was developing when Applied signed. The document names Apex as developer, not as the contract counterparty, so the edge is company-level.');

  /* ================  LEVEL 2: ASM's named suppliers  =============================== */

  source('asm-supplier-day-2026', {
    publisher: 'ASM International',
    title: 'Supplier Day 2026: partnering to enable next-level growth',
    url: 'https://www.asm.com/news/supplier-day-2026-partnering-to-enable-next-level-growth',
    published: '2026', evidence: 'P1-buyer',
    quote: 'Supplier Day also featured ASM’s Supplier Performance awards, recognizing suppliers for their outstanding performance and partnership contributions over the past year.',
    note: 'Supplier Excellence: Plexus Corp (Overall), MiCo Ceramics (Partnership), VAT Group AG (NPI Enabler), Ares Green Technology Corporation (Spares). PRISM Sustainability Award: Plexus Corp (Circularity), Ceva Logistics Solutions Singapore (Climate), Pfeiffer Vacuum+Fab Solutions (Social Impact). Held in Singapore; the page carries no day or month.',
  });
  for (const [s, what] of [
    ['plexus-corp', 'Supplier Excellence: Overall, and the PRISM Circularity award'],
    ['mico-ceramics-co-ltd', 'Supplier Excellence: Partnership'],
    ['vat-group-ag', 'Supplier Excellence: NPI Enabler'],
    ['ares-green-technology-corporation', 'Supplier Excellence: Spares'],
    ['ceva-logistics', 'PRISM Climate award, to its Singapore unit'],
    ['pfeiffer-vacuum', 'PRISM Social Impact award, as Pfeiffer Vacuum+Fab Solutions'],
  ]) {
    edge(s, ASMI, 'Supplier to ASM (product not stated in the award)', 'asm-supplier-day-2026', 2025,
      `${what}. An award documents that ASM buys from the firm, not what, how much, or for how long.`);
  }

  /* ================  LEVEL 2: ASML's suppliers, in their own words  ================= */

  source('plansee-asml-award-2022', {
    publisher: 'Plansee',
    title: 'Plansee receives ASML Excellence Award for its commitment to sustainability',
    url: 'https://www.plansee.com/en/company/news/2022/plansee-receives-asml-excellence-award.html',
    published: '2022-10-12', evidence: 'P1-supplier',
    quote: 'Plansee High Performance Materials has been awarded the Sustainability Excellence Award 2022 by ASML for its sustainability strategy.',
    note: 'Received "in the Netherlands at the end of September" at ASML\'s Supplier Days. The release adds: "Through its long customer relationship with ASML, Plansee has adapted to ASML\'s way of working over the years" and now assembles "entire components in our own clean room".',
  });
  edge('plansee-group', ASML, 'Refractory-metal components and assemblies', 'plansee-asml-award-2022', 2022,
    'Supplier-announced award; Plansee says it assembles entire components for ASML in its own clean room. No volume stated.');

  source('aalberts-asml-award-2023', {
    publisher: 'Aalberts',
    title: "Aalberts advanced mechatronics honoured with ASML's supplier award",
    url: 'https://aalberts.com/progress/winner-ASML-suppliers-awards',
    published: '2023-11-15', evidence: 'P1-supplier',
    quote: 'During the annual ASML Suppliers’ Day event, Aalberts advanced mechatronics was honoured with an award for Excellent Cost Performance.',
    note: '"With the annual awards, ASML recognises key suppliers for their excellence in quality, technology, logistics, collaboration, cost, and sustainability performance."',
  });
  edge('aalberts-nv', ASML, 'Mechatronic modules (product not stated in the award)', 'aalberts-asml-award-2023', 2023,
    "Supplier-announced award to Aalberts' advanced mechatronics business; the part supplied is not named.");

  source('vdl-asml-awards-2021', {
    publisher: 'FHI, federation of technology sectors (VDL Groep release)',
    title: 'VDL wins prizes during Supplier Day ASML',
    url: 'https://fhi.nl/en/nieuws/vdl-in-de-prijzen-tijdens-supplier-day-asml/',
    published: '2021-11-09', evidence: 'P1-supplier',
    quote: 'The so-called Supplier Recognition Award for Excellent Cost Performance has gone to VDL ETG, in recognition of the excellent commitment to successful transfer, localization and cost reduction of the RH DUV V-frame, a module for ASML\'s lithography machine.',
    note: 'VDL\'s release as carried by the FHI federation: "VDL TBP Electronics from Dirksland proudly took home the Supplier Recognition Award for Excellent Collaboration". VDL ETG\'s CEO: "We have been working on various modules for ASML for years."',
  });
  edge('vdl-enabling-technologies-group', ASML, 'DUV lithography modules, including the RH DUV V-frame', 'vdl-asml-awards-2021', 2021,
    'Supplier-announced award naming the module; VDL ETG says it has made "various modules for ASML for years".');
  edge('vdl-tbp-electronics', ASML, 'Electronics manufacturing (product not stated in the award)', 'vdl-asml-awards-2021', 2021,
    'Supplier-announced award for collaboration; the product is not named.');

  source('rwe-asml-ppa-2026', {
    publisher: 'RWE',
    title: 'RWE deepens cooperation with ASML',
    url: 'https://www.rwe.com/-/media/RWE/documents/07-presse/rwe-supply-and-trading/2026/2026-04-02-rwe-deepens-cooperation-with-asml.pdf',
    published: '2026-04-02', evidence: 'P1-supplier',
    quote: 'RWE expands Power Purchase Agreement with ASML, which has been in place since 2021, to 130 megawatts of installed renewable capacity and extends it until 2038',
    note: '"A portfolio consisting of a Belgian offshore wind farm and RWE\'s onshore and offshore wind farms in the Netherlands will supply the electricity"; "ASML will use this power for its facilities in the Netherlands". OranjeWind is named among the offshore projects.',
  });
  edge('rwe-ag', ASML, 'Renewable electricity for ASML\'s Dutch facilities', 'rwe-asml-ppa-2026', 2026,
    'A PPA in place since 2021, expanded in April 2026 to 130 MW of capacity and extended to 2038.');

  /* ================  LEVEL 3: behind the level-2 suppliers  ======================== */

  source('rwe-vestas-vanguard-east-2026', {
    publisher: 'RWE',
    title: 'RWE and Vestas agree turbine supply agreement for Vanguard East offshore wind farm',
    url: 'https://www.rwe.com/en/press/rwe-offshore-wind-gmbh/2026-03-10-rwe-and-vestas-agree-turbine-supply-agreement-for-vanguard-east-offshore-wind-farm/',
    published: '2026-03-10', evidence: 'P1-buyer',
    quote: 'RWE has confirmed a further contract with Vestas, to supply offshore wind turbines to its Vanguard East project, which is being constructed in the UK.',
    note: '"Second Vanguard contract for Vestas to supply 92 of its 15 megawatts machines"; "Turbine commissioning at Vanguard East is expected to take place in 2030". A February 2026 award covered Vanguard West.',
  });
  edge('vestas-wind-systems-as', 'rwe-ag', 'Offshore wind turbines (Vanguard East and West, UK)', 'rwe-vestas-vanguard-east-2026', 2026,
    'An order, with commissioning expected in 2030. Vanguard is not among the wind farms supplying ASML, so a path through this edge is company-level.');

  source('statkraft-zeiss-ppa-2023', {
    publisher: 'Statkraft',
    title: 'Statkraft supplies solar and wind power to ZEISS in Germany',
    url: 'https://www.statkraft.com/newsroom/news-and-stories/2023/statkraft-supplies-solar-and-wind-power-to-zeiss-in-germany/',
    published: '2023-09-28', evidence: 'P1-supplier',
    quote: 'Statkraft will supply 800 GWh of green electricity to German ZEISS sites over a period of eleven years. To achieve this, the companies have concluded several Power Purchase Agreements (PPAs).',
    note: '"The first supply of green electricity started in 2021, and was sourced from several older onshore wind farms in Statkraft\'s wind portfolio." Two new onshore wind farms in Lower Saxony follow in 2025.',
  });
  edge('statkraft-as', ZEISS, 'Wind and solar power for German ZEISS sites', 'statkraft-zeiss-ppa-2023', 2023,
    'An 11-year, 800 GWh contract with supply from 2021. Signed with the ZEISS group for its German sites; the document does not single out Carl Zeiss SMT, so the edge is group-level.');

  source('hsc-consumers-energy-2022', {
    publisher: 'Hemlock Semiconductor',
    title: 'Hemlock Semiconductor Applauds Approval of Consumers Energy’s Plan to Speed Cleaner Michigan Grid',
    url: 'https://www.hscpoly.com/hemlock-semiconductor-applauds-approval-of-consumers-energys-plan-to-speed-cleaner-michigan-grid/',
    published: '2022-06-23', evidence: 'P1-buyer',
    quote: 'At full production, HSC is the largest single-site user of electricity in the state of Michigan and the largest customer of Consumers Energy.',
    note: '"A majority of HSC\'s greenhouse gas emissions are Scope 2, associated with its purchased electricity." The page also shows a September 2025 update date.',
  });
  edge('consumers-energy-company', 'hemlock-semiconductor', 'Electricity for polysilicon production (Hemlock, Michigan)', 'hsc-consumers-energy-2022', 2022,
    "Hemlock calls itself Consumers Energy's largest customer. Polysilicon refining is electricity-intensive, so this is one of the more material energy edges here.");

  /* ================  LEVEL 2: power behind TSMC's gas and chemical suppliers  ====== */

  source('linde-china-ppa-2024', {
    publisher: 'Linde (release via ACCESSWIRE)',
    title: 'Linde Signs Long-Term Agreements to Purchase Renewable Energy in China',
    url: 'https://www.accessnewswire.com/newsroom/en/chemicals/linde-signs-long-term-agreements-to-purchase-renewable-energy-in-china-830062',
    published: '2024-02-01', evidence: 'P1-buyer',
    quote: 'Linde has signed separate 25-year agreements with Guangdong Energy Group (GEG) and China Three Gorges Corporation (CTG) to secure a total of 320 gigawatt hours per year of renewable energy.',
    note: '"The renewable power will be generated by solar projects located in the provinces of Guangdong and Jiangsu, and supply is due to start in the first quarter of 2024." Linde\'s July 2026 release on six further PPAs in Spain, Greece, South Africa and India names no counterparty and is not used.',
  });
  for (const s of ['guangdong-energy-group', 'china-three-gorges-corporation']) {
    edge(s, 'linde', 'Solar power for Linde\'s operations in China', 'linde-china-ppa-2024', 2024,
      'One of two 25-year agreements totalling 320 GWh a year, supply from Q1 2024. Linde\'s Chinese plants are not the ones serving TSMC in Taiwan, so a path through this edge is company-level.');
  }

  source('air-products-poland-vppa-2021', {
    publisher: 'Air Products',
    title: 'Air Products Signs Virtual Power Purchase Agreement for Wind Electricity in Poland',
    url: 'https://www.airproducts.com/company/news-center/2021/03/0330-air-products-virtual-power-purchase-agreement-for-wind-electricity-in-poland',
    published: '2021-03-30', evidence: 'P1-buyer',
    quote: 'Air Products (NYSE: APD), a world-leading industrial gases company, has signed a long-term, virtual power purchase agreement (VPPA) in Poland with Scieki onshore wind farm, owned by Macquarie’s Green Investment Group (GIG).',
    note: 'A virtual PPA: a financial contract on the wind farm\'s output and its certificates, not physical delivery to an Air Products plant.',
  });
  edge('macquarie-green-investment-group', 'airproducts', 'Wind power, virtual PPA (Ścieki wind farm, Poland)', 'air-products-poland-vppa-2021', 2021,
    'A long-term virtual PPA with a wind farm GIG owns. Virtual means financial settlement and certificates, not electricity delivered to a plant, and Poland is not where Air Products serves TSMC.');

  source('recurrent-emd-liberty-solar-2023', {
    publisher: 'Recurrent Energy (Canadian Solar)',
    title: 'Recurrent Energy Signs Aggregation Deal for 100 MW of Solar Energy in Texas with Industry Consortium',
    url: 'https://recurrentenergy.com/recurrent-energy-signs-aggregation-deal-for-100-mw-of-solar-energy-in-texas-with-industry-consortium/',
    published: '2023-05-15', evidence: 'P1-supplier',
    quote: 'today announced that it has signed an aggregated virtual power purchase agreement with EMD Electronics, Biogen Inc., Wayfair Inc., Autodesk, Inc. and a large healthcare company for 100% of the production capacity of the Liberty Solar project.',
    note: '"EMD Electronics, the U.S. and Canada electronics business of Merck KGaA, Darmstadt, Germany, will purchase renewable energy generated by a 40 MW portion of Liberty Solar, serving as the anchor buyer of the project." The project, 100 MWac in Liberty County, Texas, was expected to operate in 2024.',
  });
  edge('recurrent-energy', 'merck', 'Solar power, virtual PPA (Liberty Solar, Texas)', 'recurrent-emd-liberty-solar-2023', 2023,
    "A 40 MW share of a virtual PPA, signed by Merck's US and Canadian electronics business; group-level, and financial rather than physical delivery.");

  /* ================  LEVEL 3: tungsten behind ASML's refractory-metal supplier  ===== */

  source('almonty-aif-2025-plansee', {
    kind: 'Annual securities filing',
    publisher: 'Almonty Industries',
    title: 'Annual Information Form for the year ended December 31, 2025 (exhibit 99.1 to Form 40-F)',
    url: 'https://www.sec.gov/Archives/edgar/data/1670061/000149315226011503/ex99-1.htm',
    published: '2026-03-18', evidence: 'P1-supplier',
    quote: 'AKTC has also entered into an Amended and Restated Supply Agreement (the “Amended and Restated Supply Agreement”), dated December 4, 2020, with Global Tungsten & Powders Corp. (“GTP”) and Plansee Holding AG (“Plansee”), parent company to GTP, for the tungsten concentrate to be mined and processed at the Sangdong Mine.',
    note: 'AKTC is Almonty\'s Korean subsidiary. The form says Almonty "will be economically dependent on the revenue received from GTP pursuant to the Amended and Restated Supply Agreement once the Sangdong Mine reaches commercial production", so deliveries had not reached commercial scale at filing. Plansee is also a lender to Almonty and was a 10% shareholder.',
  });
  edge('almonty-industries-inc', 'plansee-group', 'Tungsten concentrate (Sangdong mine offtake)', 'almonty-aif-2025-plansee', 2025,
    'A contracted offtake, signed in 2020, for a mine not yet in commercial production at filing. Plansee\'s tungsten is not tied in the documents to the parts it makes for ASML, so the path is company-level.');
}
