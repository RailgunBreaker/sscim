/* ======================================================================
 * Chinese and Taiwanese filings: the open databases behind the gaps.
 *
 * WHY THESE DATABASES. After the 2026-12-04 upstream pass, 39 of the
 * 102 material producers still had no documented supplier, and most of
 * them were Asian firms whose own filings had not been read. Two filing
 * systems require more supplier disclosure than an American 10-K:
 *
 *   - China (SSE/SZSE, mirrored on cninfo). A STAR Market prospectus
 *     tabulates the top five suppliers and customers, with amounts, and
 *     until about 2022 usually named them.
 *   - Taiwan (MOPS). An annual report lists the suppliers of each main
 *     raw material and every supplier above 10% of purchases, though a
 *     company may replace a name with a code.
 *
 * WHAT THE PASS FOUND. Recent filings withhold names; older ones do not.
 * NSIG's 2020 prospectus names Wacker and Hemlock among its main
 * suppliers, and Wacker already had documented suppliers two levels
 * deep, so NSIG and every fab it supplies (GlobalFoundries, SMIC, Hua
 * Hong, YMTC, and through SMIC, HiSilicon and Microchip) gain a third
 * level from one document. Nexchip's 2023 prospectus names Air
 * Liquide and Siltronic, which already had three. JCET, which names no
 * supplier itself, is reached the other way round: its mould-compound
 * supplier's prospectus names it as a customer and names that firm's own
 * suppliers, and the silica supplier's prospectus goes one level further.
 *
 * WHAT WAS READ AND LEFT OUT. Every document below was fetched and read
 * on 2026-12-04. These were read and gave no name:
 *
 *   - CXMT's December 2025 STAR prospectus codes its suppliers A to I.
 *   - NSIG's 2025 restructuring report withholds customer and supplier
 *     names under its disclosure-exemption policy.
 *   - SMIC's 2020 prospectus ranks its "largest materials supplier" to
 *     its fifth without naming them, and Luxshare's 2020 convertible-bond
 *     prospectus does the same ("第一名" to "第五名").
 *   - KYEC, GlobalWafers, Unimicron and Vanguard code their ten-percent
 *     suppliers in their 2025 annual reports ("Customer A", "Company d",
 *     "K", "M", "Supplier A"); KYEC states it has no main raw materials.
 *     CTCI reports its major suppliers as "Not Applicable", so the
 *     contractor behind Taiwan Power still has no supplier on record.
 *
 * DATES. Prospectus tables cover the years before listing: NSIG 2016-19,
 * AMEC 2016-18, Nexchip 2020-22. Each edge carries the years its
 * document covers, and none is presented as current.
 * ====================================================================== */
export function expandAsiaFilings(data) {
  const RETRIEVED = '2026-12-04';
  const idOf = (ref) => {
    if (data.companies[ref]) return ref;
    const id = Object.keys(data.companies).find((k) => data.companies[k].vaultId === ref);
    if (!id) throw new Error(`Unknown Asia-filings company: ${ref}`);
    return id;
  };
  const firm = (id, name, country, layer, role) => {
    if (data.companies[id]) throw new Error(`Duplicate Asia-filings company: ${id}`);
    data.companies[id] = { name, country, layer, role };
  };
  const source = (id, o) => {
    if (data.sources[id]) throw new Error(`Duplicate Asia-filings source: ${id}`);
    data.sources[id] = { kind: 'Annual securities filing', seen: 'fetched', retrieved: RETRIEVED, ...o };
  };
  /* Merges into an existing pair: a second document on a pair is a
     second source on one edge, never a second edge. */
  const edge = (supplier, customer, product, sourceId, year, detail) => {
    const s = idOf(supplier), c = idOf(customer);
    if (s === c || !data.sources[sourceId]) throw new Error(`Invalid Asia-filings edge ${s} -> ${c}`);
    let e = data.edges.find((x) => x.supplier === s && x.customer === c);
    if (!e) data.edges.push(e = { supplier: s, customer: c, products: [], sources: [], years: [], details: [] });
    for (const [field, value] of [['products', product], ['sources', sourceId], ['years', year], ['details', detail]]) {
      if (value && !e[field].includes(value)) e[field].push(value);
    }
  };

  const TSMC = 'taiwan-semiconductor-manufacturing-company-limited';

  /* ---- firms the registry did not hold ---- */
  firm('marubeni-corporation', 'Marubeni Corporation', 'jp', 'services',
    'Japanese trading house; named among NSIG\'s main overseas suppliers.');
  firm('state-grid-shanghai-municipal-electric-power-company', 'State Grid Shanghai Municipal Electric Power Company', 'cn', 'energy',
    "Shanghai's grid utility, a State Grid subsidiary.");
  firm('state-grid-jiangsu-electric-power-co-ltd', 'State Grid Jiangsu Electric Power Co., Ltd.', 'cn', 'energy',
    "Jiangsu's grid utility, a State Grid subsidiary.");
  firm('vantaan-energia-oy', 'Vantaan Energia Oy', 'fi', 'energy',
    'Municipal energy company in Vantaa, Finland; electricity and district heat.');
  firm('grinm-semiconductor-materials-co-ltd', 'GRINM Semiconductor Materials Co., Ltd.', 'cn', 'wafers',
    'Chinese silicon wafer and substrate maker (有研半导体材料).');
  firm('zhonghuan-advanced-semiconductor-materials-co-ltd', 'Zhonghuan Advanced Semiconductor Materials Co., Ltd.', 'cn', 'wafers',
    'Chinese silicon wafer maker (中环领先), with its Tianjin affiliate.');
  firm('ferrotec-holdings-corporation', 'Ferrotec Holdings Corporation', 'jp', 'equipment',
    'Equipment parts, vacuum seals, quartz and ceramic components and wafer processing, through Ferrotec (USA), ADMAP and its Hangzhou subsidiaries.');
  firm('mks-instruments-inc', 'MKS Instruments, Inc.', 'us', 'equipment',
    'Power, gas-flow, vacuum and measurement subsystems for semiconductor equipment.');
  firm('jingjiang-pioneer-semiconductor-technology-co-ltd', 'Jingjiang Pioneer Semiconductor Technology Co., Ltd.', 'cn', 'mechanical',
    'Precision metal parts for etch and deposition equipment (靖江先锋半导体).');
  firm('guanggang-gases', 'Guanggang Gases', 'cn', 'materials',
    'Chinese electronic and industrial gas supplier (广钢气体), with Guangzhou and Hefei operations.');
  firm('wah-lee-industrial-corp', 'Wah Lee Industrial Corp.', 'tw', 'services',
    'Taiwanese distributor of photoresists, chemicals and materials, with a Shanghai affiliate.');
  firm('sino-american-silicon-products-inc', 'Sino-American Silicon Products Inc.', 'tw', 'energy',
    "GlobalWafers' parent; solar products, solar power plants and green-power matching.");
  firm('chang-wah-technology-corp', 'Chang Wah Technology Corp.', 'tw', 'substrates_pcb',
    'Lead frames and packaging materials.');
  firm('simmtech-co-ltd', 'Simmtech Co., Ltd.', 'kr', 'substrates_pcb',
    'Package substrates and module PCBs.');
  firm('nichiden-seimitsu-kogyo-co-ltd', 'Nichiden Seimitsu Kogyo Co., Ltd.', 'jp', 'substrates_pcb',
    'Lead frames.');
  firm('phoenix-pioneer-technology-inc', 'Phoenix Pioneer Technology Inc.', 'tw', 'substrates_pcb',
    'Package substrates.');
  firm('leading-interconnect-semiconductor-technology-co-ltd', 'Leading Interconnect Semiconductor Technology Co., Ltd.', 'cn', 'substrates_pcb',
    'Package substrates.');
  firm('lintec-corporation', 'LINTEC Corporation', 'jp', 'materials',
    'Adhesive films, including die-attach and dicing tapes.');
  firm('nippon-micrometal-corporation', 'Nippon Micrometal Corporation', 'jp', 'metals',
    'Bonding wire.');
  firm('tanaka-kikinzoku-kogyo-kk', 'TANAKA Kikinzoku Kogyo K.K.', 'jp', 'metals',
    'Precious-metal products, including gold bonding wire.');
  firm('chao-young-corp', 'Chao Young Corp.', 'tw', 'materials',
    'Named supplier of moulding compound to Powertech.');
  firm('jiangsu-huahai-chengke-new-materials-co-ltd', 'Jiangsu Huahai Chengke New Materials Co., Ltd.', 'cn', 'materials',
    'Epoxy moulding compound and packaging adhesives for semiconductor assembly (华海诚科).');
  firm('jiangsu-novoray-new-material-co-ltd', 'Jiangsu Novoray New Material Co., Ltd.', 'cn', 'materials',
    'Silica and spherical alumina powders for moulding compounds and laminates (联瑞新材).');
  firm('chang-chun-plastics-co-ltd', 'Chang Chun Plastics Co., Ltd.', 'tw', 'materials',
    'Epoxy and phenolic resins; part of the Chang Chun Group.');
  firm('xinyi-baoqun-quartz-co-ltd', 'Xinyi Baoqun Quartz Co., Ltd.', 'cn', 'materials',
    'Fused quartz and glass materials (新沂市宝群石英), with an affiliated quartz processing plant.');
  firm('chalco-zhengzhou-research-institute-of-non-ferrous-metals', 'Chalco Zhengzhou Research Institute of Non-ferrous Metals Co., Ltd.', 'cn', 'materials',
    'Alumina products; a wholly owned subsidiary of Aluminum Corporation of China (中铝郑州).');

  /* ================  NSIG: the wafer maker behind SMIC, Hua Hong and YMTC  ======== */

  const NSIG_IPO = 'https://static.cninfo.com.cn/finalpage/2020-04-15/1207500150.PDF';
  source('nsig-ipo-2020-suppliers', {
    kind: 'Securities filing',
    publisher: 'National Silicon Industry Group (沪硅产业)',
    title: 'STAR Market IPO prospectus, April 2020: suppliers',
    url: NSIG_IPO,
    published: '2020-04-15', evidence: 'P1-self',
    quote: '公司主要境内供应商有研半导体材料有限公司、中环领先半导体材料有限公司等已复工，公司主要境外供应商Hemlock、瓦克集团、丸红株式会社、环球晶圆等位于美国、德国、日本与中国台湾地区，其生产经营目前未受疫情影响。',
    note: 'PDF p.15 (printed 1-1-14): "The company\'s main domestic suppliers GRINM Semiconductor Materials and Zhonghuan Advanced Semiconductor Materials have resumed work; its main overseas suppliers Hemlock, the Wacker group, Marubeni and GlobalWafers are in the US, Germany, Japan and Taiwan." The top-five table (printed 1-1-217 to 1-1-218) names State Grid Shanghai (electricity, 8.83% of Jan-Sep 2019 purchases), GRINM (substrate wafers, 5.15%), Zhonghuan Advanced (4.23%) and, for 2017, Vantaan Energia Oy (electricity and district heat for Okmetic in Finland, 4.52%). It codes the rest as S001 to S008 and notes that the top five "include Hemlock, Wacker, Marubeni, GlobalWafers, Umesato Electronic Co and Ferrotec"; the coded rows are polysilicon, dopants, outsourced processing and quartz crucibles. Umesato Electronic and a 2018 packaging supplier are not added.',
  });
  source('nsig-ipo-2020-customers', {
    kind: 'Securities filing',
    publisher: 'National Silicon Industry Group (沪硅产业)',
    title: 'STAR Market IPO prospectus, April 2020: customers',
    url: NSIG_IPO,
    published: '2020-04-15', evidence: 'P1-self',
    quote: '报告期内，公司主要客户包括长江存储、博世、台积电、华微电子、Soitec、Qorvo、Murata、Teledyne DALSA Semiconductor Inc.、Vishay、Pure Wafer、North Texas Epitaxy LLC、EpiTek Silicon 等。',
    note: 'PDF p.212 (printed 1-1-211): "In the reporting period the company\'s main customers include YMTC, Bosch, TSMC, Jilin Sino-Microelectronics, Soitec, Qorvo, Murata ..." The top-five table names YMTC in 2018 (300mm wafers, 6.44% of sales; YMTC there includes Wuhan Xinxin) and Soitec in 2019 (7.26%). Customers without a node here are not added.',
  });
  for (const [poly, name] of [['wacker-chemie-ag', 'the Wacker group (瓦克集团)'], ['hemlock-semiconductor', 'Hemlock']]) {
    edge(poly, 'nsig', 'Polysilicon and other raw materials', 'nsig-ipo-2020-suppliers', 2019,
      `${name} is named among NSIG's main overseas suppliers and among its top five suppliers in 2016-2019. The table codes those rows, so no share is attributed by name; the coded purchases are polysilicon, dopants, processing and crucibles.`);
  }
  edge('marubeni-corporation', 'nsig', 'Raw materials (trading house)', 'nsig-ipo-2020-suppliers', 2019,
    'Named among NSIG\'s main overseas suppliers and its top five in 2016-2019; the filing does not say which goods Marubeni traded.');
  edge('globalwafers', 'nsig', 'Raw materials or processing (not attributed by name)', 'nsig-ipo-2020-suppliers', 2019,
    'Named among NSIG\'s main overseas suppliers and its top five in 2016-2019. The coded rows include outsourced processing, substrate wafers and crucibles; the filing does not say which was GlobalWafers\'.');
  edge('ferrotec-holdings-corporation', 'nsig', 'Raw materials or processing (not attributed by name)', 'nsig-ipo-2020-suppliers', 2019,
    'Named in the note to the 2016-2019 top-five table, not in the main-supplier sentence.');
  edge('state-grid-shanghai-municipal-electric-power-company', 'nsig', 'Electricity', 'nsig-ipo-2020-suppliers', 2019,
    'NSIG\'s largest single supplier in January-September 2019: RMB 44.6 million, 8.83% of purchases.');
  edge('grinm-semiconductor-materials-co-ltd', 'nsig', 'Substrate wafers', 'nsig-ipo-2020-suppliers', 2019,
    'Named main domestic supplier; 5.15% of January-September 2019 purchases.');
  edge('zhonghuan-advanced-semiconductor-materials-co-ltd', 'nsig', 'Substrate wafers', 'nsig-ipo-2020-suppliers', 2019,
    'Named main domestic supplier; 4.23% of January-September 2019 purchases.');
  edge('vantaan-energia-oy', 'nsig', 'Electricity and district heat (Okmetic, Vantaa)', 'nsig-ipo-2020-suppliers', 2017,
    'A top-five supplier in 2017 (4.52%), serving NSIG\'s Finnish subsidiary Okmetic.');

  edge('nsig', 'ymtc', '300mm silicon wafers', 'nsig-ipo-2020-customers', 2018,
    'A top-five customer in 2018 (6.44% of sales), and with Wuhan Xinxin one of the two main customers the filing places in Hubei. NSIG and YMTC were related parties at the time.');
  edge('nsig', 'soitec-sa', '200mm and smaller wafers, including SOI', 'nsig-ipo-2020-customers', 2019,
    'NSIG\'s largest customer in January-September 2019 (7.26%); the filing lists Soitec as a related party.');
  for (const customer of [TSMC, 'bosch', 'qorvo-incorporated', 'murata-manufacturing-company-limited']) {
    edge('nsig', customer, 'Silicon wafers', 'nsig-ipo-2020-customers', 2019,
      'Named among NSIG\'s main customers in 2016-2019; no amount is given by name.');
  }

  /* ================  NEXCHIP: a Hefei foundry with named materials suppliers  ===== */

  const NEXCHIP_IPO = 'https://static.cninfo.com.cn/finalpage/2023-04-26/1216593341.PDF';
  source('nexchip-ipo-2023', {
    kind: 'Securities filing',
    publisher: 'Nexchip Semiconductor (晶合集成)',
    title: 'STAR Market IPO prospectus, April 2023: raw materials and important suppliers',
    url: NEXCHIP_IPO,
    published: '2023-04-26', evidence: 'P1-self',
    quote: '报告期内，发行人生产经营所需的原材料主要包括硅片、化学品、气体、靶材、零配件以及光阻等，重要供应商包括：GlobalWafers、Applied Materials、中环领先半导体等。',
    note: 'PDF p.41: "important suppliers include GlobalWafers, Applied Materials and Zhonghuan Advanced". The top-five raw-material table (PDF pp.209-210) names, for 2020-2022: GlobalWafers (wafers, 22.27% of 2022 raw-material purchases), Applied Materials South East Asia and Applied Materials China (spare parts, 8.88%), Zhonghuan Advanced (wafers, 6.08%), DuPont and Rohm and Haas Electronic Materials entities (photoresist, chemicals and parts, 4.29%), Guanggang Gases (gases, 4.14%), Wah Lee Industrial with Shanghai Yikang (photoresist and chemicals, 2020-2021), Siltronic Singapore (wafers, 4.50% in 2021) and Air Liquide (Shanghai) International Trading with Air Liquide (Hefei) Industrial Gases (gases, 4.33% in 2020). PDF p.395 adds that Nexchip has purchasing relationships with AMEC, E-Town, NAURA, Air Liquide and Chongqing AST outside the qualified-supplier list it inherited from Powerchip.',
  });
  const NEX = 'nexchip';
  edge('globalwafers', NEX, 'Silicon wafers', 'nexchip-ipo-2023', 2022, 'Largest raw-material supplier in each of 2020-2022: 28.93%, 25.59% and 22.27%.');
  edge('amat', NEX, 'Spare parts', 'nexchip-ipo-2023', 2022, 'Second-largest raw-material supplier in each of 2020-2022, at 7.9-10.3% a year.');
  edge('zhonghuan-advanced-semiconductor-materials-co-ltd', NEX, 'Silicon wafers', 'nexchip-ipo-2023', 2022, 'Third-largest raw-material supplier in 2022 (6.08%).');
  edge('dupont', NEX, 'Photoresist, chemicals and parts', 'nexchip-ipo-2023', 2022, 'Through DuPont and Rohm and Haas Electronic Materials entities; a top-five supplier in each of 2020-2022.');
  edge('guanggang-gases', NEX, 'Gases', 'nexchip-ipo-2023', 2022, 'Fifth-largest raw-material supplier in 2022 (4.14%).');
  edge('wah-lee-industrial-corp', NEX, 'Photoresist and chemicals (distribution)', 'nexchip-ipo-2023', 2021, 'A top-five supplier in 2020 and 2021, with its Shanghai affiliate.');
  edge('siltronic', NEX, 'Silicon wafers', 'nexchip-ipo-2023', 2021, 'Through Siltronic Singapore; fifth-largest raw-material supplier in 2021 (4.50%).');
  edge('airliquide', NEX, 'Gases', 'nexchip-ipo-2023', 2020, 'Through its Shanghai trading and Hefei industrial-gas entities; fourth-largest raw-material supplier in 2020 (4.33%), and named again among suppliers Nexchip found itself.');
  for (const tool of ['amec', 'naura']) {
    edge(tool, NEX, 'Process equipment', 'nexchip-ipo-2023', 2023,
      'Named among suppliers Nexchip developed outside the list inherited from Powerchip; no amount is given.');
  }

  /* ================  VANGUARD: TSMC behind its Singapore joint venture  ============ */

  source('nxp-vis-vsmc-2024', {
    kind: 'Press release',
    publisher: 'VIS and NXP Semiconductors',
    title: 'VIS and NXP to Establish a Joint Venture to Build and Operate a 300mm Fab',
    url: 'https://www.nxp.com/company/about-nxp/newsroom/NW-VSMC',
    published: '2024-06-05', evidence: 'P1-buyer',
    quote: 'The underlying process technologies are planned to be licensed and transferred to the joint venture from TSMC.',
    note: 'Joint announcement by VIS and NXP. VIS takes 60% of VisionPower Semiconductor Manufacturing Company (VSMC) and operates the fab. An NXP release of September 28, 2026 reports the fab in risk production, with volume production from the first quarter of 2027.',
  });
  source('tsmc-6k-2025-05-vsmc', {
    kind: 'Securities filing',
    publisher: 'Taiwan Semiconductor Manufacturing Company',
    title: 'Form 6-K, May 13, 2025: board resolutions',
    url: 'https://www.sec.gov/Archives/edgar/data/1046179/000104617925000054/tsm-boardx20250513x6k.htm',
    published: '2025-05-13', evidence: 'P1-supplier',
    quote: 'Approved transaction to sell TSMC equipment valued at about between US$71 million and US$73 million to VisionPower Semiconductor Manufacturing Company Pte Ltd (VSMC), a subsidiary of TSMC\'s affiliate.',
    note: 'The affiliate is VIS, whose 2025 annual report lists TSMC as its largest shareholder; the joint-venture release names VIS as VSMC\'s 60% owner.',
  });
  for (const [src, year, detail] of [
    ['nxp-vis-vsmc-2024', 2024, 'Process technology to be licensed and transferred to VSMC, VIS\'s 60%-owned Singapore joint venture with NXP. Planned in 2024; volume production starts in 2027.'],
    ['tsmc-6k-2025-05-vsmc', 2025, 'Sale of US$71-73 million of TSMC equipment to VSMC, approved by TSMC\'s board in May 2025.'],
  ]) {
    edge(TSMC, 'vis', 'Process technology licence and used fab equipment (VSMC, Singapore)', src, year, detail);
  }

  /* ================  POWERTECH and GLOBALWAFERS: Taiwanese annual reports  ======== */

  source('pti-annual-report-2025', {
    publisher: 'Powertech Technology',
    title: '2025 Annual Report (English edition, MOPS): suppliers of major raw materials',
    url: 'https://doc.twse.com.tw/server-java/t57sb01?step=9&kind=F&co_id=6239&filename=2025_6239_20260527FE4.pdf',
    published: '2026-05-27', evidence: 'P1-self',
    quote: 'Our company mainly provides IC processing for our customers. The suppliers of the key raw materials used in packaging operations are listed below',
    note: 'Printed p.101. The list: lead frames from Shinko Electric, Chang Wah Technology and Nichiden Seimitsu Kogyo; substrates from Kinsus, Shinko, Simmtech, Samsung Electro-Mechanics, Leading Interconnect, Phoenix Pioneer and GTS; die-attach film from Resonac Semiconductor Materials (Taiwan), Nitto Denko, LINTEC and Henkel Korea; gold wire from Nippon Micrometal and TANAKA Kikinzoku; compound from Chao Young, Resonac, KYOCERA Asia-Pacific and Chang Wah. The ten-percent supplier is coded "A" (10.46% of 2025 purchases). GTS is not added because the report gives no fuller name.',
  });
  for (const [supplier, product] of [
    ['shinko', 'Lead frames and substrates'],
    ['chang-wah-technology-corp', 'Lead frames and moulding compound'],
    ['nichiden-seimitsu-kogyo-co-ltd', 'Lead frames'],
    ['kinsus-interconnect-technology-corp', 'Package substrates'],
    ['simmtech-co-ltd', 'Package substrates'],
    ['samsungem', 'Package substrates'],
    ['leading-interconnect-semiconductor-technology-co-ltd', 'Package substrates'],
    ['phoenix-pioneer-technology-inc', 'Package substrates'],
    ['resonac', 'Die-attach film and moulding compound'],
    ['nitto-denko-corporation', 'Die-attach film'],
    ['lintec-corporation', 'Die-attach film'],
    ['henkel-ag-and-company-kgaa', 'Die-attach film (Henkel Korea)'],
    ['nippon-micrometal-corporation', 'Gold bonding wire'],
    ['tanaka-kikinzoku-kogyo-kk', 'Gold bonding wire'],
    ['chao-young-corp', 'Moulding compound'],
    ['kyocera-corporation', 'Moulding compound (KYOCERA Asia-Pacific)'],
  ]) {
    edge(supplier, 'pti', product, 'pti-annual-report-2025', 2025,
      'Listed as a main supplier of a key packaging raw material; the report gives no shares.');
  }

  source('globalwafers-annual-report-2025', {
    publisher: 'GlobalWafers',
    title: '2025 Annual Report (English edition, MOPS)',
    url: 'https://doc.twse.com.tw/server-java/t57sb01?step=9&kind=F&co_id=6488&filename=2025_6488_20260525FE4.pdf',
    published: '2026-05-25', evidence: 'P1-self',
    quote: "the Company's parent, Sino-American Silicon Products Inc. (SAS), as a Green Energy Total Solution Provider, leverages its extensive experience and vertically integrated supply chain advantages to assist the Group in the construction of solar power plants to increase green energy generation",
    note: 'Printed p.10. The ten-percent purchase table (printed p.139) lists "Company g", relationship "Parent company", at NT$1,760,498 thousand or 10.1% of 2024 net purchases; it is below 10% in 2025. The main silicon supplier is coded "Company d" (22.79% of 2025 purchases) and is not identified.',
  });
  edge('sino-american-silicon-products-inc', 'globalwafers', 'Purchases from parent (goods not stated); solar plant construction and green-power matching',
    'globalwafers-annual-report-2025', 2024,
    'The parent was 10.1% of GlobalWafers\' 2024 purchases. The report identifies the supplier only by its relationship, "Parent company", and names the parent elsewhere.');

  /* ================  AMEC: its 2019 prospectus  =================================== */

  source('amec-ipo-2019', {
    kind: 'Securities filing',
    publisher: 'Advanced Micro-Fabrication Equipment Inc. China (中微公司)',
    title: 'STAR Market IPO prospectus, June 2019: principal suppliers',
    url: 'https://static.sse.com.cn/stock/disclosure/announcement/c/201906/000064_20190611_31LJ.pdf',
    published: '2019-06-11', evidence: 'P1-self',
    quote: '2018 年度：1 超科林 气体输送系统 15,898.80 10.53%；2 Ferrotec 机械类 13,879.02 9.19%；3 万机仪器 电器类、仪器仪表类等 8,036.73 5.32%',
    note: 'Table cells from printed p.1-1-173 ("principal suppliers"), amounts in RMB 10,000. The definitions (PDF p.18) identify 超科林 as Ultra Clean Micro-Electronics Equipment (Shanghai), Ferrotec as Ferrotec (USA), ADMAP and the Hangzhou Dahe companies, 万机仪器 as the MKS Instruments entities in China, Hong Kong, Singapore and Korea, and 新光电气 as Shinko Electric Industries. Each year\'s rows sum to the stated total (2018: 52,305.88, 34.63%). Smaller named suppliers (Pearl Kogyo, Rorze, Angkun Vision, Zhilang Xinguang, AT&M) are not added.',
  });
  edge('ultra-clean-holdings-inc', 'amec', 'Gas delivery systems', 'amec-ipo-2019', 2018, 'AMEC\'s largest supplier in 2018 (10.53%) and second-largest in 2017 (9.16%).');
  edge('ferrotec-holdings-corporation', 'amec', 'Mechanical parts', 'amec-ipo-2019', 2018, 'Largest supplier in 2016 and 2017 (12.16%, 10.67%), second in 2018 (9.19%).');
  edge('mks-instruments-inc', 'amec', 'Electrical parts and instruments', 'amec-ipo-2019', 2018, 'Third-largest supplier in 2018 (5.32%), fifth in 2016.');
  edge('jingjiang-pioneer-semiconductor-technology-co-ltd', 'amec', 'Mechanical parts', 'amec-ipo-2019', 2018, 'A top-five supplier in 2017 and 2018 (5.24% in 2018).');
  edge('shinko', 'amec', 'Electromechanical parts', 'amec-ipo-2019', 2016, 'Second-largest supplier in 2016 (5.49%), not in the top five afterwards.');

  /* ================  JCET: reached through its suppliers' prospectuses  =========== */

  source('huahai-chengke-ipo-2023', {
    kind: 'Securities filing',
    publisher: 'Jiangsu Huahai Chengke New Materials (华海诚科)',
    title: 'STAR Market IPO prospectus, March 2023: customers and suppliers',
    url: 'https://static.cninfo.com.cn/finalpage/2023-03-30/1216260520.PDF',
    published: '2023-03-30', evidence: 'P1-self',
    quote: '一方面，公司产品专用性强，主要应用于半导体封装领域，报告期各期前五名客户华天科技、长电科技、扬杰科技、银河微电、重庆平伟、晶导微、虹扬科技均为全球和国内主要的半导体封装厂商。',
    note: 'PDF p.122 (printed 1-1-121). The customer table (printed 1-1-166 to 1-1-167) puts JCET (长电科技, with its Chuzhou and Suqian units) in the top five in every year 2019 to mid-2022. The supplier table (printed 1-1-169 to 1-1-170) names Jiangsu Novoray (silica powder, the largest supplier each year, 18.47% of H1 2022 raw-material purchases) and Chang Chun Plastics (epoxy and phenolic resins, second in H1 2022 at 11.47%), with Hunan Jiashengde, Lianyungang Huawei Silicon Micro Powder (a related party), Kunshan Ruhong, Tozai Boeki and Dalian Liansheng.',
  });
  edge('jiangsu-huahai-chengke-new-materials-co-ltd', 'jcet', 'Epoxy moulding compound', 'huahai-chengke-ipo-2023', 2022,
    'A top-five customer of Huahai Chengke in each year 2019 to mid-2022, at 4.0-7.0% of its sales. Huahai Chengke records JCET as a related party.');
  edge('jiangsu-novoray-new-material-co-ltd', 'jiangsu-huahai-chengke-new-materials-co-ltd', 'Silica powder', 'huahai-chengke-ipo-2023', 2022,
    'Largest raw-material supplier in each year 2019 to mid-2022 (11.52% to 18.47%).');
  edge('chang-chun-plastics-co-ltd', 'jiangsu-huahai-chengke-new-materials-co-ltd', 'Epoxy and phenolic resins', 'huahai-chengke-ipo-2023', 2022,
    'A top-five raw-material supplier in each year 2019 to mid-2022 (7.48% to 11.47%).');

  source('novoray-ipo-2019', {
    kind: 'Securities filing',
    publisher: 'Jiangsu Novoray New Material (联瑞新材)',
    title: 'STAR Market IPO prospectus, November 2019: suppliers',
    url: 'https://static.cninfo.com.cn/finalpage/2019-11-11/1207079484.PDF',
    published: '2019-11-11', evidence: 'P1-self',
    quote: '中铝郑州为中国有色金属行业龙头企业中国铝业股份有限公司（股票代码：601600）全资子公司，公司向其采购的氧化铝粉主要用于生产球形氧化铝粉。',
    note: 'PDF p.288 (printed 1-1-287). The top-five supplier table (printed 1-1-207 to 1-1-208) names Xinyi Baoqun Quartz (fused quartz and glass materials, 13.91% of H1 2019 purchases, with its affiliate Xinyi Liqun Quartz Processing) and Chalco Zhengzhou (alumina, 7.65%), among others. The accounts-payable table (printed 1-1-462) lists State Grid Jiangsu Electric Power\'s Lianyungang supply branch for electricity charges.',
  });
  edge('xinyi-baoqun-quartz-co-ltd', 'jiangsu-novoray-new-material-co-ltd', 'Fused quartz and glass materials', 'novoray-ipo-2019', 2019,
    'Largest supplier in January-June 2019 (13.91%), with its affiliate; also in the 2018 top five.');
  edge('chalco-zhengzhou-research-institute-of-non-ferrous-metals', 'jiangsu-novoray-new-material-co-ltd', 'Alumina powder for spherical alumina', 'novoray-ipo-2019', 2019,
    'A top-five supplier in 2018 and January-June 2019 (7.65%).');
  edge('state-grid-jiangsu-electric-power-co-ltd', 'jiangsu-novoray-new-material-co-ltd', 'Electricity', 'novoray-ipo-2019', 2019,
    'Lianyungang supply branch; the largest accounts-payable balance at June 30, 2019, for electricity charges.');
}
