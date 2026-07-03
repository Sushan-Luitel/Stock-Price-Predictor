const fs = require('fs');
const path = require('path');

const NEPSE_SYMBOLS = [
"ADBL","CZBIL","EBL","GBIME","HBL","KBL","MBL","NABIL","NBL","NICA","NMB","PCBL","SANIMA","SBI","SBL","SCB","PRVU","NIMB","LSL","EBLB2079","GBIMEB2076","SBIB2079","SBLB2076","SAND2085","NICAD85","NMBD2085","SRD80","NICD83","PBLD86","SBLD83","SRBLD83","BOKD2079","KBLD86","SBIBD86","GBD80","PBLD84","BOKD2086","HBLD83","BOKD86","NIBD2084","KSBBLD87","ICFCD83","GWFD83","PBD85","GBILD86","NBBD2085","MFLD85","NBR2087","MBLD2085","LBLD86","ADBLD83","NMBD87","PBLD87","NBLD82","RBBD83","SBD87","SBLD84","SDBD87","NICD88","JBBD87","LBLD88","MBLD87","MND84","NBLD85","NCCD86","GBBD85","NIBD84","CBLD88","EBLD86","PBD88","NBLD87","NMBUR93","CCBD88","PBD84","SBLD89","SBD89","EBLD85","BOKD86KA","HBLD86","KBLD89","SBID83","NIFRAUR85","SCBD","GBILD84","NMBD89","MLBLD89","EBLE89","LBBLD89","CIZBD86","KBLD90","NABILD87","SBID89","NIMBD90","ICFCD88","EBLD91","NICAD2091","RBBD2088","NIFRAGED","SBLD2091","SHINED","NABILD2089","SBID2090","ADBLB86","CORBL","EDBL","GBBL","JBBL","MDB","MNBBL","NABBC","SADBL","SHINE","SINDU","GRDBL","SABBL","MLBL","LBBL","KSBBL","SAPDBL","CFCL","GFCL","GMFIL","ICFC","JFL","MFIL","MPFL","NFS","PFL","PROFL","SIFC","RLFL","GUFL","BFC","SFCL","NRBBR2067","NRBBR2069","NRBBR2071","NRBBR2071K","NRBBR2072","NRBBR2073","NRBBR2075","NRBBR2076","NRBBR2076G","NRBBR2076K","NRBBR2085G","NRBBR2083G","OHL","SHL","TRH","CGH","KDL","CITY","BANDIPUR","HFIN","AHPC","BPCL","CHCL","NHPC","SHPC","HURJA","AKPL","BARUN","API","NGPL","MHL","NYADI","SJCL","RHPL","UMHL","PPL","UPCL","SPL","SPDL","MKJC","SAHAS","KKHC","HPPL","DHPL","BHPL","MHNL","CHL","USHL","SPHL","NHDL","RADHI","BNHC","RHGCL","KPCL","TAMOR","GHL","EHPL","MKHC","BEDC","PMHPL","KBSH","MBJC","GLH","USHEC","AKJCL","LEC","TPC","SHEL","PPCL","TSHL","SSHL","JOSHI","UPPER","TVCL","UNHPL","SPC","SGHC","AHL","BHDC","HDHPC","MHCL","SMH","RFPL","MEN","UHEWA","HHL","UMRH","SIKLES","MEL","RURU","MAKAR","DHEL","SMJC","MKHL","CKHL","MMKJL","DOLTI","BHL","GVL","MSHL","BUNGAL","TPKHL","RIDI","HIMSTAR","MEHL","APHL","IHL","SMHL","MCHL","KHPL","BHCL","SANVI","YMHL","RAWA","ULHC","BGWT","MANDU","MABEL","SIPD","SNORL","VLUCL","SKHL","BJHL","SKHEL","RLEL","SOHL","CIT","HATHY","HIDCL","NIFRA","ENL","NRN","CHDC","ALICL","LICN","NLIC","NLICL","CLI","RNLI","ILI","SNLI","SJLIC","SRLI","HLI","PMLI","GMLI","CREST","BNL","BNT","HDL","NLO","UNL","SHIVM","SARBTM","RSML","SONA","OMPL","GCIL","SAGAR","SAIL","SYPNL","SOPL","PCIL","CBBL","DDBL","FMDBL","KMCDB","NUBL","SKBBL","SLBBL","SWBBL","MLBBL","LLBS","JSLBB","VLBS","RSDC","NMBMF","MERO","NADEP","ALBSL","NMFBS","GMFBS","HLBSL","ILBS","FOWAD","SMATA","MSLB","GILB","SMB","GBLBS","NESDO","MLBSL","GLBSL","NICLBSL","SLBSL","UNLB","SWASTIK","JBLB","SHLB","ULBSL","SMFBS","WNLB","DLBS","ANLB","MLBS","AVYAN","ACLBSL","USLB","CYCL","SWMF","NMLBBL","MATRI","SMPDA","SEF","SAEF","NBF2","CMF2","NIBLSF","NMB50","SIGS2","NICBF","SFMF","LUK","NADDF","SLCF","KEF","SBCF","NIBSF2","PSF","NICSF","SSIS","RMF1","MMF1","NMBSBFE","NBF3","KDBY","NICFC","GIBF1","SLK","NSIF2","SAGF","NFCF","NIBLGF","SFEF","PRSF","KSLY","SIGS3","C30MF","RMF2","LVF2","H8020","NICGF2","NIBLSTF","KSY","MNMF1","GSY","NMBHF2","SFF","MBLEF","RSY","PSIS","GBIMESY2","CSBY","NICELIS","NI31","RBBF40","HLICF","CSY","NSY","NICL","NIL","NLG","SICL","PRIN","RBCL","IGI","HEI","SGIC","SPIL","SALICO","UAIL","NMIC","NTC","NRIC","HRL","MKCL","TTL","JHAPA","NRM","PURE","NWCL","ALICLP","CZBILP","EBLPO","GBIMEP","GFCLPO","HBLPO","ICFCPO","JBBLPO","JFLPO","KBLPO","LBLPO","MBLPO","NABILP","NICAP","NLICLP","NMBPO","PCBLP","PFLPO","PROFLPO","SNMAPO","SBIPO","SBLPO","SIFCPO","SLICLP","SRBLPO","SWBBLP","TBBLP","UFLPO","MDBPO","EDBLPO","NILPO","GLICLP","GBBLPO","SICLPO","PRVUPO","LLBSPO","MNBBLP","NFSPO","RLFLPO","NLBBLP","NUBLPO","SKBBLP","SHINEP","SINDUP","SCBPO","SMFDBP","CFCLPO","RBCLPO","KMCDBP","PRINPO","DDBLPO","NLGPO","NICLPO","LICNPO","CBBLPO","MLBBLP","SADBLPO","MMFDBP","VLBSPO","JSLBBP","SLBBLP","FMDBLP","GMFILP","MFILPO","GUFLPO","KRBLPO","KSBBLP","MLBLPO","MPFLPO","LBBLPO","IGIPO","NADEPP","NMBMFP","SFCLP","GRDBLP","GBLBSP","SAPDBLP","RSDCP","NMFBSP","FOWADP","MSLBP","HLBSLP","MEROPO","KLBSLP","HIDCLP","SMBPO","NICLBSLP","NABBCP","JBLBP","CORBLPO","ACLBSLP","ALBSLP","SMFBSP","ILBSP","SMATAP","GILBPO","SWMFPO","USLBP","HEIP","CLIP","AVYANP","NIMBPO","SJLICP","SPILPO","ANLBP","WNLBP","HLIPO","KPCLPO","SALICOPO","LSLPO","RNLIP","SNLIP","CITPO","NRICP","PMLIP","HRLP","UAILPO","UNLBP","NIFRAP","SGICP","SMPDAP","NMLBBLP","MATRIP","MLBSLP","CYCLP","SLBSLPO","MLBSP","NESDOP","GMFBSP","SRLIP","NMICP","CRESTP","ULBSLPO","SWASTIKP","SABBLP","BBC","STC"
];

const TO = Math.floor(Date.now() / 1000);
const FROM = TO - (3 * 365 * 24 * 60 * 60); // 3 years of history

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchCandles(symbol) {
  const url =
    `https://nepsealpha.com/trading/1/history` +
    `?symbol=${symbol}&resolution=1D&from=${FROM}&to=${TO}&currencyCode=NRS`;

  const res = await fetch(url, {
    headers: {
      Referer: 'https://nepsealpha.com/nepse-chart',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      Accept: 'application/json',
    },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();

  if (data.s !== 'ok' || !data.t?.length) {
    throw new Error(`No data returned (status: ${data.s})`);
  }

  return data.t.map((time, i) => ({
    time,
    open: data.o[i],
    high: data.h[i],
    low: data.l[i],
    close: data.c[i],
    volume: data.v[i],
  }));
}

async function backfillAll() {
  const outputDir = path.join(__dirname, '../data/daily');
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const success = [];
  const failed = [];

  console.log(`\n🚀 Backfilling ${NEPSE_SYMBOLS.length} symbols...\n`);

  for (let i = 0; i < NEPSE_SYMBOLS.length; i++) {
    const symbol = NEPSE_SYMBOLS[i];
    process.stdout.write(`[${i + 1}/${NEPSE_SYMBOLS.length}] ${symbol.padEnd(14)}`);

    try {
      const candles = await fetchCandles(symbol);
      const file = path.join(outputDir, `${symbol}.json`);
      fs.writeFileSync(file, JSON.stringify(candles, null, 2));
      success.push(symbol);
      console.log(`✅  ${candles.length} candles → data/daily/${symbol}.json`);
    } catch (err) {
      failed.push({ symbol, reason: err.message });
      console.log(`❌  ${err.message}`);
    }

    await sleep(1200);
  }

  fs.writeFileSync(
    path.join(outputDir, '_manifest.json'),
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        total: success.length,
        symbols: success,
      },
      null,
      2
    )
  );

  console.log('\n─────────────────────────────────────');
  console.log(`✅  Success : ${success.length}`);
  console.log(`❌  Failed  : ${failed.length}`);
  if (failed.length) {
    console.log('\nFailed:');
    failed.forEach((f) => console.log(`  ${f.symbol}: ${f.reason}`));
  }
  console.log('\n📄 Manifest saved → data/daily/_manifest.json');
}

backfillAll();
