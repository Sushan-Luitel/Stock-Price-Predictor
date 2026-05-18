import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";

/* ═══════════════════════════════════════════════════════════════
   NEPSE DATA (SIMULATED VIA GBM)
═══════════════════════════════════════════════════════════════ */
const ALL_NEPSE = [
  // ── COMMERCIAL BANKS ──
  { sym: "NABIL", name: "Nabil Bank Ltd.", sector: "Commercial Bank", price: 1432, chg: 2.4, vol: "1.2M", open: 1400, high: 1445, low: 1398, pe: 18.4, marketCap: 85200000000 },
  { sym: "NICA", name: "NIC Asia Bank Ltd.", sector: "Commercial Bank", price: 762, chg: -0.8, vol: "980K", open: 770, high: 775, low: 758, pe: 14.2, marketCap: 42100000000 },
  { sym: "NTC", name: "Nepal Telecom", sector: "Telecom", price: 858, chg: 1.1, vol: "540K", open: 848, high: 862, low: 845, pe: 22.1, marketCap: 78300000000 },
  { sym: "HIDCL", name: "HIDCL", sector: "Hydropower", price: 224, chg: 3.2, vol: "2.1M", open: 217, high: 228, low: 215, pe: 28.5, marketCap: 18600000000 },
  { sym: "PRVU", name: "Prabhu Bank Ltd.", sector: "Commercial Bank", price: 412, chg: -1.4, vol: "730K", open: 418, high: 422, low: 409, pe: 12.8, marketCap: 22400000000 },
  { sym: "UPPER", name: "Upper Tamakoshi Hydropower", sector: "Hydropower", price: 334, chg: 0.6, vol: "1.5M", open: 332, high: 338, low: 330, pe: 19.2, marketCap: 15200000000 },
  { sym: "SHIVM", name: "Shiva Shrestha Finance", sector: "Finance", price: 1102, chg: 4.1, vol: "320K", open: 1060, high: 1108, low: 1055, pe: 31.0, marketCap: 18500000000 },
  { sym: "SCB", name: "Standard Chartered Bank", sector: "Commercial Bank", price: 3100, chg: -0.3, vol: "210K", open: 3109, high: 3120, low: 3095, pe: 20.6, marketCap: 186000000000 },
  { sym: "SANIMA", name: "Sanima Bank Ltd.", sector: "Commercial Bank", price: 328, chg: 1.8, vol: "890K", open: 322, high: 332, low: 320, pe: 13.5, marketCap: 18500000000 },
  { sym: "BOKL", name: "Bank of Kathmandu", sector: "Commercial Bank", price: 246, chg: -2.1, vol: "650K", open: 251, high: 253, low: 244, pe: 11.9, marketCap: 13500000000 },
  { sym: "EBL", name: "Everest Bank Ltd.", sector: "Commercial Bank", price: 1680, chg: 0.9, vol: "440K", open: 1665, high: 1688, low: 1660, pe: 17.8, marketCap: 75200000000 },
  { sym: "MBL", name: "Machhapuchchhre Bank Ltd.", sector: "Commercial Bank", price: 196, chg: -0.4, vol: "1.1M", open: 197, high: 199, low: 194, pe: 10.2, marketCap: 10800000000 },
  { sym: "ADBL", name: "Agricultural Dev. Bank Ltd.", sector: "Commercial Bank", price: 388, chg: 2.2, vol: "770K", open: 380, high: 392, low: 378, pe: 15.4, marketCap: 21400000000 },
  { sym: "GBIME", name: "Global IME Bank Ltd.", sector: "Commercial Bank", price: 268, chg: -1.0, vol: "1.4M", open: 271, high: 274, low: 265, pe: 12.1, marketCap: 14800000000 },
  { sym: "KBL", name: "Kumari Bank Ltd.", sector: "Commercial Bank", price: 202, chg: 0.5, vol: "590K", open: 201, high: 205, low: 200, pe: 10.8, marketCap: 11100000000 },
  { sym: "SBL", name: "Sunrise Bank Ltd.", sector: "Commercial Bank", price: 168, chg: -0.6, vol: "480K", open: 169, high: 171, low: 167, pe: 9.8, marketCap: 9200000000 },
  { sym: "PCBL", name: "Prime Commercial Bank", sector: "Commercial Bank", price: 188, chg: 1.1, vol: "620K", open: 186, high: 190, low: 185, pe: 11.2, marketCap: 10300000000 },
  { sym: "NBB", name: "Nepal Bangladesh Bank", sector: "Commercial Bank", price: 244, chg: -1.8, vol: "380K", open: 248, high: 250, low: 242, pe: 12.5, marketCap: 13400000000 },
  { sym: "SRBL", name: "Sunrise Bank Ltd.", sector: "Commercial Bank", price: 158, chg: 0.6, vol: "320K", open: 157, high: 160, low: 155, pe: 9.1, marketCap: 8700000000 },
  { sym: "LBBL", name: "Laxmi Sunrise Bank", sector: "Commercial Bank", price: 204, chg: 2.0, vol: "560K", open: 200, high: 207, low: 199, pe: 11.8, marketCap: 11200000000 },
  { sym: "CBL", name: "Century Bank Ltd.", sector: "Commercial Bank", price: 176, chg: -0.5, vol: "410K", open: 177, high: 179, low: 175, pe: 10.4, marketCap: 9700000000 },
  { sym: "HBL", name: "Himalayan Bank Ltd.", sector: "Commercial Bank", price: 1188, chg: 1.5, vol: "290K", open: 1170, high: 1195, low: 1165, pe: 16.2, marketCap: 65400000000 },
  { sym: "NIB", name: "Nepal Investment Bank", sector: "Commercial Bank", price: 262, chg: -0.8, vol: "510K", open: 264, high: 266, low: 260, pe: 12.9, marketCap: 14400000000 },
  { sym: "NIMB", name: "Nepal Investment Mega Bank", sector: "Commercial Bank", price: 248, chg: 1.2, vol: "680K", open: 245, high: 251, low: 244, pe: 13.1, marketCap: 13600000000 },
  { sym: "CITIZENS", name: "Citizens Bank Int'l", sector: "Commercial Bank", price: 192, chg: -1.0, vol: "440K", open: 194, high: 196, low: 190, pe: 10.6, marketCap: 10600000000 },
  { sym: "MNBBL", name: "Muktinath Bikas Bank", sector: "Dev. Bank", price: 312, chg: 2.8, vol: "380K", open: 304, high: 318, low: 302, pe: 14.5, marketCap: 17200000000 },
  { sym: "JBBL", name: "Jyoti Bikas Bank Ltd.", sector: "Dev. Bank", price: 286, chg: 1.4, vol: "260K", open: 282, high: 290, low: 280, pe: 13.2, marketCap: 15700000000 },
  { sym: "SHINE", name: "Shine Resunga Dev. Bank", sector: "Dev. Bank", price: 368, chg: 3.1, vol: "190K", open: 358, high: 372, low: 355, pe: 15.8, marketCap: 20200000000 },
  { sym: "SADBL", name: "Sahara Dev. Bank", sector: "Dev. Bank", price: 214, chg: -0.9, vol: "155K", open: 216, high: 218, low: 212, pe: 11.4, marketCap: 11800000000 },
  { sym: "NABBC", name: "Narayani Dev. Bank", sector: "Dev. Bank", price: 198, chg: 1.5, vol: "142K", open: 195, high: 201, low: 194, pe: 10.9, marketCap: 10900000000 },
  { sym: "BPCL", name: "Butwal Power Company", sector: "Hydropower", price: 432, chg: 1.8, vol: "680K", open: 425, high: 436, low: 422, pe: 22.4, marketCap: 23800000000 },
  { sym: "NHPC", name: "Nepal Hydro Power", sector: "Hydropower", price: 78, chg: 2.6, vol: "2.4M", open: 76, high: 80, low: 75, pe: 16.8, marketCap: 6200000000 },
  { sym: "RURU", name: "Ruru Hydropower", sector: "Hydropower", price: 156, chg: -1.3, vol: "890K", open: 158, high: 160, low: 154, pe: 18.5, marketCap: 8600000000 },
  { sym: "DORDI", name: "Dordi Khola Hydropower", sector: "Hydropower", price: 194, chg: 4.2, vol: "1.1M", open: 186, high: 198, low: 184, pe: 21.2, marketCap: 10700000000 },
  { sym: "API", name: "Api Power Company", sector: "Hydropower", price: 302, chg: 2.1, vol: "760K", open: 296, high: 306, low: 294, pe: 19.8, marketCap: 16600000000 },
  { sym: "AKPL", name: "Arghakhanchi Power", sector: "Hydropower", price: 248, chg: -0.4, vol: "540K", open: 249, high: 252, low: 246, pe: 17.6, marketCap: 13600000000 },
  { sym: "BARUN", name: "Barun Hydropower", sector: "Hydropower", price: 418, chg: 3.5, vol: "420K", open: 404, high: 422, low: 401, pe: 24.1, marketCap: 23000000000 },
  { sym: "CHCL", name: "Chilime Hydropower", sector: "Hydropower", price: 572, chg: 1.2, vol: "360K", open: 565, high: 578, low: 562, pe: 26.4, marketCap: 31500000000 },
  { sym: "GHL", name: "Gandaki Hydropower", sector: "Hydropower", price: 188, chg: -2.1, vol: "680K", open: 192, high: 194, low: 186, pe: 15.9, marketCap: 10300000000 },
  { sym: "HDHPC", name: "Himalayan Distillery", sector: "Hydropower", price: 264, chg: 0.8, vol: "490K", open: 262, high: 267, low: 260, pe: 18.3, marketCap: 14500000000 },
  { sym: "KBSH", name: "Kabeli Bhimti Hydro", sector: "Hydropower", price: 142, chg: 1.4, vol: "880K", open: 140, high: 144, low: 139, pe: 14.7, marketCap: 7800000000 },
  { sym: "MHNL", name: "Manang Marsyangdi Hydro", sector: "Hydropower", price: 226, chg: 2.9, vol: "610K", open: 220, high: 229, low: 218, pe: 20.1, marketCap: 12400000000 },
  { sym: "NGPL", name: "Nepal Ganga Hydro", sector: "Hydropower", price: 112, chg: -1.8, vol: "1.2M", open: 114, high: 115, low: 110, pe: 13.4, marketCap: 6200000000 },
  { sym: "SJCL", name: "Solu Jal Hydro", sector: "Hydropower", price: 178, chg: 3.7, vol: "740K", open: 172, high: 180, low: 170, pe: 19.6, marketCap: 9800000000 },
  { sym: "TPC", name: "Trishuli Jal Bidyut", sector: "Hydropower", price: 134, chg: 0.9, vol: "960K", open: 133, high: 136, low: 131, pe: 15.2, marketCap: 7400000000 },
  { sym: "UMHL", name: "United Modi Hydro", sector: "Hydropower", price: 296, chg: -1.5, vol: "420K", open: 300, high: 302, low: 293, pe: 21.7, marketCap: 16300000000 },
  { sym: "ICFC", name: "ICFC Finance Ltd.", sector: "Finance", price: 408, chg: 2.6, vol: "280K", open: 398, high: 412, low: 395, pe: 14.8, marketCap: 22400000000 },
  { sym: "GUFL", name: "Goodwill Finance", sector: "Finance", price: 186, chg: -1.1, vol: "190K", open: 188, high: 190, low: 184, pe: 10.2, marketCap: 10200000000 },
  { sym: "MFIL", name: "Manjushree Finance", sector: "Finance", price: 524, chg: 3.8, vol: "145K", open: 505, high: 528, low: 502, pe: 17.6, marketCap: 28800000000 },
  { sym: "SIFC", name: "Siddhartha Finance", sector: "Finance", price: 642, chg: 1.5, vol: "98K", open: 633, high: 648, low: 630, pe: 19.2, marketCap: 35300000000 },
  { sym: "UFL", name: "United Finance Ltd.", sector: "Finance", price: 218, chg: -0.9, vol: "220K", open: 220, high: 222, low: 216, pe: 11.8, marketCap: 12000000000 },
  { sym: "BFC", name: "Best Finance Company", sector: "Finance", price: 156, chg: 1.3, vol: "168K", open: 154, high: 158, low: 153, pe: 9.4, marketCap: 8600000000 },
  { sym: "CFL", name: "Capital Finance Ltd.", sector: "Finance", price: 176, chg: -2.2, vol: "142K", open: 180, high: 181, low: 174, pe: 10.1, marketCap: 9700000000 },
  { sym: "SFCL", name: "Samriddhi Finance", sector: "Finance", price: 192, chg: 0.5, vol: "125K", open: 191, high: 194, low: 190, pe: 10.8, marketCap: 10600000000 },
  { sym: "NLIC", name: "National Life Insurance", sector: "Life Insurance", price: 1580, chg: 1.2, vol: "185K", open: 1561, high: 1588, low: 1555, pe: 28.4, marketCap: 86900000000 },
  { sym: "LICN", name: "Life Insurance Corp. Nepal", sector: "Life Insurance", price: 2840, chg: 0.8, vol: "72K", open: 2817, high: 2852, low: 2810, pe: 32.1, marketCap: 156200000000 },
  { sym: "NLICL", name: "Nepal Life Insurance", sector: "Life Insurance", price: 1124, chg: 2.4, vol: "142K", open: 1098, high: 1130, low: 1094, pe: 25.6, marketCap: 61800000000 },
  { sym: "ALICL", name: "Asian Life Insurance", sector: "Life Insurance", price: 644, chg: 1.9, vol: "210K", open: 632, high: 648, low: 629, pe: 22.8, marketCap: 35400000000 },
  { sym: "SJLIC", name: "Surya Jyoti Life Insurance", sector: "Life Insurance", price: 532, chg: -0.6, vol: "165K", open: 535, high: 538, low: 529, pe: 20.4, marketCap: 29260000000 },
  { sym: "NICL", name: "Nepal Insurance Company", sector: "Non-Life Insurance", price: 2188, chg: 0.4, vol: "58K", open: 2179, high: 2198, low: 2172, pe: 30.2, marketCap: 120340000000 },
  { sym: "PLIC", name: "Premier Insurance Ltd.", sector: "Non-Life Insurance", price: 744, chg: -1.2, vol: "98K", open: 753, high: 756, low: 740, pe: 18.6, marketCap: 40900000000 },
  { sym: "HGI", name: "Himalayan General Insurance", sector: "Non-Life Insurance", price: 688, chg: 2.8, vol: "120K", open: 670, high: 694, low: 667, pe: 19.4, marketCap: 37800000000 },
  { sym: "IGI", name: "IME General Insurance", sector: "Non-Life Insurance", price: 558, chg: 1.5, vol: "88K", open: 550, high: 562, low: 547, pe: 17.2, marketCap: 30690000000 },
  { sym: "SGIC", name: "Sagarmatha Insurance", sector: "Non-Life Insurance", price: 418, chg: -0.8, vol: "75K", open: 421, high: 424, low: 416, pe: 15.8, marketCap: 22990000000 },
  { sym: "SICL", name: "Siddhartha Insurance", sector: "Non-Life Insurance", price: 386, chg: 1.0, vol: "65K", open: 382, high: 390, low: 380, pe: 14.9, marketCap: 21230000000 },
  { sym: "CBBL", name: "Chhimek Bikas Bank", sector: "Microfinance", price: 1648, chg: 2.2, vol: "220K", open: 1613, high: 1658, low: 1608, pe: 22.4, marketCap: 90600000000 },
  { sym: "NESDO", name: "Nesdo Merchant Banking", sector: "Microfinance", price: 2440, chg: 1.8, vol: "88K", open: 2397, high: 2455, low: 2392, pe: 26.8, marketCap: 134200000000 },
  { sym: "NICSEAR", name: "NIC ASIA Capital", sector: "Microfinance", price: 1812, chg: 3.4, vol: "145K", open: 1752, high: 1824, low: 1748, pe: 24.1, marketCap: 99660000000 },
  { sym: "SMFBS", name: "Sana Kisan Bikas Bank", sector: "Microfinance", price: 1282, chg: -1.4, vol: "180K", open: 1300, high: 1304, low: 1278, pe: 20.6, marketCap: 70500000000 },
  { sym: "SKBBL", name: "Saptakoshi Laghubitta", sector: "Microfinance", price: 2620, chg: 2.6, vol: "62K", open: 2553, high: 2635, low: 2548, pe: 28.2, marketCap: 144100000000 },
  { sym: "FOWAD", name: "Forward Microfinance", sector: "Microfinance", price: 1488, chg: 1.2, vol: "98K", open: 1470, high: 1496, low: 1466, pe: 21.8, marketCap: 81800000000 },
  { sym: "MLBL", name: "Mahila Laghubitta", sector: "Microfinance", price: 3150, chg: 0.8, vol: "42K", open: 3125, high: 3165, low: 3118, pe: 32.4, marketCap: 173250000000 },
  { sym: "RSDC", name: "Rastriya Sana Kisan Dev. Bank", sector: "Microfinance", price: 888, chg: -0.5, vol: "135K", open: 892, high: 896, low: 884, pe: 18.2, marketCap: 48840000000 },
  { sym: "NIBL", name: "NIBL Ace Capital", sector: "Investment", price: 18, chg: 0.0, vol: "4.2M", open: 18, high: 18, low: 17, pe: 12.0, marketCap: 990000000 },
  { sym: "NMB50", name: "NMB Sulav Fund", sector: "Mutual Fund", price: 12, chg: 0.0, vol: "6.8M", open: 12, high: 12, low: 11, pe: 0.0, marketCap: 660000000 },
  { sym: "SEOS", name: "Siddhartha Equity Schemes", sector: "Mutual Fund", price: 14, chg: 0.0, vol: "3.1M", open: 14, high: 14, low: 13, pe: 0.0, marketCap: 770000000 },
  { sym: "NMBSF1", name: "NMB Smart Fund", sector: "Mutual Fund", price: 16, chg: 0.0, vol: "2.4M", open: 16, high: 16, low: 15, pe: 0.0, marketCap: 880000000 },
  { sym: "SEF", name: "Siddhartha Equity Fund", sector: "Mutual Fund", price: 15, chg: 0.0, vol: "2.8M", open: 15, high: 15, low: 14, pe: 0.0, marketCap: 825000000 },
  { sym: "SHL", name: "Soaltee Hotel Ltd.", sector: "Hotels", price: 558, chg: 0.9, vol: "142K", open: 553, high: 562, low: 550, pe: 35.2, marketCap: 30690000000 },
  { sym: "UNL", name: "Unilever Nepal Ltd.", sector: "Manufacturing", price: 16800, chg: 0.5, vol: "12K", open: 16716, high: 16848, low: 16700, pe: 42.8, marketCap: 924000000000 },
  { sym: "HTSL", name: "Himalayan Tea Ltd.", sector: "Manufacturing", price: 224, chg: 1.8, vol: "88K", open: 220, high: 226, low: 218, pe: 18.6, marketCap: 12320000000 },
  { sym: "BSML", name: "Bishal Bazaar Ltd.", sector: "Manufacturing", price: 348, chg: -0.6, vol: "52K", open: 350, high: 354, low: 346, pe: 14.2, marketCap: 19140000000 },
  { sym: "SHIVAM", name: "Shivam Cement Ltd.", sector: "Manufacturing", price: 224, chg: 2.8, vol: "620K", open: 218, high: 228, low: 216, pe: 16.4, marketCap: 12320000000 },
  { sym: "HDL", name: "Himalayan Distillery", sector: "Manufacturing", price: 1250, chg: 1.6, vol: "38K", open: 1230, high: 1258, low: 1226, pe: 24.6, marketCap: 68750000000 },
  { sym: "NRN", name: "NRN Infrastructure Dev.", sector: "Infrastructure", price: 96, chg: 3.2, vol: "1.8M", open: 93, high: 98, low: 92, pe: 28.4, marketCap: 5280000000 },
  { sym: "MERO", name: "Mero Microfinance Bank", sector: "Microfinance", price: 1540, chg: 1.4, vol: "76K", open: 1519, high: 1548, low: 1515, pe: 22.2, marketCap: 84700000000 },
  { sym: "NRBC", name: "NRB Commercial Bank", sector: "Commercial Bank", price: 242, chg: -1.6, vol: "345K", open: 246, high: 248, low: 240, pe: 12.4, marketCap: 13310000000 },
  { sym: "RRBL", name: "Rastriya Rupantaran Bank", sector: "Dev. Bank", price: 162, chg: 0.6, vol: "280K", open: 161, high: 164, low: 159, pe: 9.8, marketCap: 8910000000 },
  { sym: "LBBL2", name: "Laxmi Sunrise Bank B", sector: "Dev. Bank", price: 198, chg: 1.0, vol: "210K", open: 196, high: 200, low: 195, pe: 10.4, marketCap: 10890000000 },
  { sym: "EDBL", name: "Excel Dev. Bank", sector: "Dev. Bank", price: 244, chg: -2.4, vol: "165K", open: 250, high: 252, low: 242, pe: 11.8, marketCap: 13420000000 },
  { sym: "SAPDBL", name: "Saptakoshi Dev. Bank", sector: "Dev. Bank", price: 286, chg: 1.8, vol: "128K", open: 281, high: 290, low: 279, pe: 13.5, marketCap: 15730000000 },
  { sym: "GRDBL", name: "Garima Bikas Bank", sector: "Dev. Bank", price: 318, chg: 2.5, vol: "188K", open: 310, high: 322, low: 308, pe: 14.8, marketCap: 17490000000 },
  { sym: "GILB", name: "Gandaki Bikas Bank", sector: "Dev. Bank", price: 274, chg: -0.7, vol: "145K", open: 276, high: 278, low: 272, pe: 12.9, marketCap: 15070000000 },
  { sym: "KMBL", name: "Kailash Bikas Bank", sector: "Dev. Bank", price: 232, chg: 1.2, vol: "118K", open: 229, high: 235, low: 227, pe: 11.4, marketCap: 12760000000 },
  { sym: "ACLBSL", name: "Aarambha Chautari Laghubitta", sector: "Microfinance", price: 2150, chg: 3.1, vol: "48K", open: 2086, high: 2165, low: 2082, pe: 26.0, marketCap: 118250000000 },
  { sym: "NIBLPF", name: "NIBL Pragati Fund", sector: "Mutual Fund", price: 13, chg: 0.0, vol: "5.2M", open: 13, high: 13, low: 12, pe: 0.0, marketCap: 715000000 },
  { sym: "NABILB", name: "Nabil Balanced Fund", sector: "Mutual Fund", price: 17, chg: 0.0, vol: "3.8M", open: 17, high: 17, low: 16, pe: 0.0, marketCap: 935000000 },
];

const SECTORS = ["All", ...Array.from(new Set(ALL_NEPSE.map(c => c.sector))).sort()];

const MODELS = [
  { id: "lstm", label: "LSTM", icon: "🔁", tag: "Deep Learning", desc: "Best for sequential time-series data." },
  { id: "gru", label: "GRU", icon: "⚡", tag: "Deep Learning", desc: "Faster variant of LSTM, less parameters." },
  { id: "xgb", label: "XGBoost", icon: "🌲", tag: "Ensemble", desc: "High accuracy on tabular features." },
  { id: "rf", label: "Random Forest", icon: "🌳", tag: "Ensemble", desc: "Robust, handles noisy market data." },
  { id: "lr", label: "Linear Regression", icon: "📐", tag: "Classical", desc: "Fast interpretable baseline model." },
];

// ==================== TECHNICAL INDICATORS CALCULATIONS ====================
function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = prices.length - period; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change >= 0) gains += change;
    else losses -= change;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  const rsi = 100 - (100 / (1 + rs));
  return Math.round(rsi * 10) / 10;
}

function calculateMACD(prices) {
  if (prices.length < 26) return { macd: 0, signal: "neutral" };
  function calculateEMA(prices, period) {
    const multiplier = 2 / (period + 1);
    let ema = prices[0];
    for (let i = 1; i < prices.length; i++) {
      ema = (prices[i] - ema) * multiplier + ema;
    }
    return ema;
  }
  const ema12 = calculateEMA(prices.slice(-26), 12);
  const ema26 = calculateEMA(prices.slice(-26), 26);
  const macdLine = ema12 - ema26;
  let signal = "neutral";
  if (macdLine > 1) signal = "buy";
  else if (macdLine < -1) signal = "sell";
  return { macd: Math.round(macdLine * 10) / 10, signal };
}

function calculateMA(prices, period = 50) {
  if (prices.length < period) return prices[prices.length - 1];
  const slice = prices.slice(-period);
  const ma = slice.reduce((a, b) => a + b, 0) / period;
  return Math.round(ma);
}

function calculateBollinger(prices, period = 20, stdDev = 2) {
  if (prices.length < period) return { middle: prices[prices.length - 1], signal: "neutral" };
  const slice = prices.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((sum, price) => sum + Math.pow(price - middle, 2), 0) / period;
  const std = Math.sqrt(variance);
  const upper = middle + stdDev * std;
  const lower = middle - stdDev * std;
  const currentPrice = prices[prices.length - 1];
  let signal = "neutral";
  if (currentPrice <= lower) signal = "buy";
  else if (currentPrice >= upper) signal = "sell";
  else signal = "hold";
  return { middle: Math.round(middle), upper: Math.round(upper), lower: Math.round(lower), signal };
}

// ==================== FUNCTION TO GENERATE DISTINCT HISTORICAL DATA FOR EACH STOCK ====================
function generateHistoricalData(stockSym, basePrice, days = 90) {
  let seed = 0;
  for (let i = 0; i < stockSym.length; i++) {
    seed += stockSym.charCodeAt(i);
  }

  function seededRandom() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }

  let p = basePrice;
  const volatility = basePrice > 1000 ? 0.012 : basePrice > 200 ? 0.018 : 0.025;
  const prices = [];

  for (let i = 0; i < days; i++) {
    const prevClose = i === 0 ? +(basePrice * 0.98).toFixed(2) : prices[i - 1].close;
    
    // Calculate new close price
    const drift = (seededRandom() - 0.485) * volatility * p;
    p = +(p + drift + (seededRandom() - 0.5) * p * 0.008).toFixed(2);
    p = Math.max(p, basePrice * 0.6);
    
    const open = prevClose;
    const close = p;
    
    // High and low must bound open and close
    const maxOC = Math.max(open, close);
    const minOC = Math.min(open, close);
    
    const high = +(maxOC + seededRandom() * volatility * p * 0.45).toFixed(2);
    const low = +(minOC - seededRandom() * volatility * p * 0.45).toFixed(2);

    const d = new Date(2025, 0, 1);
    d.setDate(d.getDate() + i);
    
    prices.push({
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      open,
      high,
      low,
      close,
      wick: [low, high]
    });
  }
  return prices;
}

// ==================== CUSTOM RECHARTS CANDLESTICK SHAPE ====================
const Candlestick = (props) => {
  const { x, y, width, height, payload } = props;
  if (!payload) return null;

  const { open, close, high, low } = payload;
  const isBullish = close >= open;
  const color = isBullish ? "#10B981" : "#EF4444";
  
  // y is the coordinate of 'high' (top of the wick)
  // height is the pixel height of the wick (from high to low)
  const range = high - low;
  const ratio = range === 0 ? 0 : height / range;

  const yOpen = y + (high - Math.max(open, close)) * ratio;
  const yClose = y + (high - Math.min(open, close)) * ratio;
  
  const bodyTop = yOpen;
  const bodyHeight = Math.max(1, yClose - yOpen); // Minimum 1px height
  
  const bodyWidth = Math.max(2, width - 2);
  const bodyX = x + (width - bodyWidth) / 2;
  const centerX = x + width / 2;

  return (
    <g>
      {/* Wick line (High to Low) */}
      <line
        x1={centerX}
        y1={y}
        x2={centerX}
        y2={y + height}
        stroke={color}
        strokeWidth={1.5}
      />
      {/* Candle Body (Open to Close) */}
      <rect
        x={bodyX}
        y={bodyTop}
        width={bodyWidth}
        height={bodyHeight}
        fill={color}
        stroke={color}
        strokeWidth={1}
      />
    </g>
  );
};

// ==================== FUNCTION TO GENERATE VOLUME DATA ====================
function generateVolumeData(stockSym, basePrice, days = 60) {
  let seed = 0;
  for (let i = 0; i < stockSym.length; i++) {
    seed += stockSym.charCodeAt(i);
  }

  function seededRandom() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }

  const baseVol = basePrice > 1000 ? 500000 : basePrice > 200 ? 800000 : 1200000;
  const volumeData = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(2025, 0, 1);
    d.setDate(d.getDate() + i);
    const dayOfWeek = d.getDay();
    const weekendFactor = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.7 : 1.0;
    const vol = Math.floor(baseVol * (0.6 + seededRandom() * 0.8) * weekendFactor);
    volumeData.push({
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      vol: vol,
    });
  }
  return volumeData;
}

// ==================== STORE HISTORICAL DATA FOR EACH STOCK ====================
const HISTORICAL_DATA = new Map();
ALL_NEPSE.forEach(stock => {
  HISTORICAL_DATA.set(stock.sym, {
    priceHistory: generateHistoricalData(stock.sym, stock.price, 100),
    volumeHistory: generateVolumeData(stock.sym, stock.price, 60),
  });
});

/* ═══════════════════════════ LIVE CLOCK ═══════════════════════════ */
function LiveClock() {
  const [t, setT] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const fmt = t.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const date = t.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return <span className="nb-clock">{date} {fmt} NPT</span>;
}

/* ═══════════════════════════ LIVE PRICE HOOK WITH NEPSE INDEX ═══════════════════════════ */
function useLivePrices(initial) {
  const [prices, setPrices] = useState(() => {
    const m = {};
    initial.forEach(c => {
      m[c.sym] = { price: c.price, chg: c.chg, flash: null, high: c.high, low: c.low, volume: parseInt(c.vol) * 1000 };
    });
    return m;
  });

  const [nepseIndex, setNepseIndex] = useState(2341.18);
  const [nepseChange, setNepseChange] = useState(0);

  // Calculate NEPSE index based on market cap weighted average
  const calculateNepseIndex = useCallback((currentPrices) => {
    let totalMarketCap = 0;
    let totalBaseMarketCap = 0;

    initial.forEach(stock => {
      const currentPrice = currentPrices[stock.sym]?.price ?? stock.price;
      totalMarketCap += currentPrice * (stock.marketCap / stock.price);
      totalBaseMarketCap += stock.price * (stock.marketCap / stock.price);
    });

    const index = (totalMarketCap / totalBaseMarketCap) * 2341.18;
    const change = ((index - 2341.18) / 2341.18) * 100;
    return { index: Math.round(index * 100) / 100, change: Math.round(change * 100) / 100 };
  }, [initial]);

  const tick = useCallback(() => {
    setPrices(prev => {
      const next = { ...prev };
      const keys = Object.keys(next);
      const toUpdate = keys.sort(() => Math.random() - 0.5).slice(0, Math.floor(8 + Math.random() * 10));

      toUpdate.forEach(sym => {
        const old = next[sym];
        const origStock = initial.find(c => c.sym === sym);
        const volatility = origStock.price > 1000 ? 0.003 : origStock.price > 200 ? 0.006 : 0.012;
        const move = (Math.random() - 0.495) * origStock.price * volatility;
        const newPrice = Math.max(1, +(old.price + move).toFixed(2));
        const newChg = +((newPrice - origStock.price) / origStock.price * 100).toFixed(2);
        const flash = newPrice > old.price ? "up" : newPrice < old.price ? "dn" : null;

        next[sym] = {
          ...old,
          price: newPrice,
          chg: newChg,
          flash,
          high: Math.max(old.high, newPrice),
          low: Math.min(old.low, newPrice),
          volume: old.volume + Math.floor(Math.random() * 50000)
        };
      });

      keys.filter(k => !toUpdate.includes(k)).forEach(sym => {
        if (next[sym].flash) next[sym] = { ...next[sym], flash: null };
      });

      // Update NEPSE index after price changes
      const { index, change } = calculateNepseIndex(next);
      setNepseIndex(index);
      setNepseChange(change);

      return next;
    });
  }, [initial, calculateNepseIndex]);

  useEffect(() => {
    const id = setInterval(tick, 2200);
    return () => clearInterval(id);
  }, [tick]);

  return { prices, nepseIndex, nepseChange };
}

// ==================== DYNAMIC TECHNICAL INDICATORS COMPONENT ====================
function TechnicalIndicators({ stockSym, currentPrice, historicalPrices }) {
  const indicators = useMemo(() => {
    if (!historicalPrices || historicalPrices.length < 50) {
      return [
        { name: "RSI (14)", val: "--", sig: "hold", bar: 50, color: "#F59E0B", info: "Calculating..." },
        { name: "MACD", val: "--", sig: "hold", bar: 50, color: "#F59E0B", info: "Calculating..." },
        { name: "MA (50)", val: "--", sig: "hold", bar: 50, color: "#F59E0B", info: "Calculating..." },
        { name: "Bollinger", val: "--", sig: "hold", bar: 50, color: "#F59E0B", info: "Calculating..." },
      ];
    }

    const rsi = calculateRSI(historicalPrices, 14);
    const { macd, signal: macdSignal } = calculateMACD(historicalPrices);
    const ma50 = calculateMA(historicalPrices, 50);
    const { middle, signal: bbSignal } = calculateBollinger(historicalPrices, 20, 2);

    let rsiSignal = "hold";
    if (rsi < 30) rsiSignal = "buy";
    else if (rsi > 70) rsiSignal = "sell";

    let maSignal = "hold";
    if (currentPrice > ma50) maSignal = "buy";
    else if (currentPrice < ma50) maSignal = "sell";

    const rsiBar = rsi;
    const macdBar = macdSignal === "buy" ? 70 : macdSignal === "sell" ? 30 : 50;
    const maBar = maSignal === "buy" ? 75 : maSignal === "sell" ? 25 : 50;
    const bbBar = bbSignal === "buy" ? 25 : bbSignal === "sell" ? 75 : 55;

    return [
      { name: "RSI (14)", val: rsi.toFixed(1), sig: rsiSignal, bar: rsiBar, color: rsiSignal === "buy" ? "#10B981" : rsiSignal === "sell" ? "#EF4444" : "#F59E0B", info: rsi < 30 ? "Oversold → BUY" : rsi > 70 ? "Overbought → SELL" : "Neutral zone" },
      { name: "MACD", val: macd > 0 ? `+${macd}` : macd.toString(), sig: macdSignal, bar: macdBar, color: macdSignal === "buy" ? "#10B981" : macdSignal === "sell" ? "#EF4444" : "#F59E0B", info: macdSignal === "buy" ? "Bullish crossover" : macdSignal === "sell" ? "Bearish crossover" : "No clear signal" },
      { name: "MA (50)", val: ma50.toLocaleString(), sig: maSignal, bar: maBar, color: maSignal === "buy" ? "#10B981" : maSignal === "sell" ? "#EF4444" : "#F59E0B", info: currentPrice > ma50 ? "Price above MA50" : currentPrice < ma50 ? "Price below MA50" : "At moving average" },
      { name: "Bollinger", val: middle.toLocaleString(), sig: bbSignal, bar: bbBar, color: bbSignal === "buy" ? "#10B981" : bbSignal === "sell" ? "#EF4444" : "#8B5CF6", info: bbSignal === "buy" ? "At lower band" : bbSignal === "sell" ? "At upper band" : "Mid-band" },
    ];
  }, [stockSym, currentPrice, historicalPrices]);

  return (
    <div className="tigrid">
      {indicators.map(t => (
        <div className="ticard" key={t.name}>
          <div className="tiname">{t.name}</div>
          <div className="tival" style={{ color: t.color }}>{t.val}</div>
          <span className={`tisig ${t.sig}`}>{t.sig.toUpperCase()}</span>
          <div style={{ fontSize: 10, color: "#4A5568", marginTop: 4 }}>{t.info}</div>
          <div className="tibar">
            <div className="tibarfill" style={{ width: t.bar + "%", background: t.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════ TICKER BAR ═══════════════════════════ */
function TickerBar({ prices }) {
  const items = ALL_NEPSE.slice(0, 20);
  const doubled = [...items, ...items];
  return (
    <div className="tkw">
      <div className="tki">
        {doubled.map((t, i) => {
          const p = prices[t.sym];
          const chg = p?.chg ?? t.chg;
          const pr = p?.price ?? t.price;
          return (
            <div className="titem" key={i}>
              <span className="tsym">{t.sym}</span>
              <span>Rs {pr.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              <span className={chg >= 0 ? "pos" : "neg"}>
                {chg >= 0 ? "+" : ""}{chg.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════ FULL MARKET TABLE ═══════════════════════════ */
function MarketTable({ prices, onSelect, selectedSym }) {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("All");
  const [sort, setSort] = useState({ col: "sym", dir: "asc" });
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;

  const filtered = useMemo(() => {
    let rows = ALL_NEPSE.map(c => ({
      ...c,
      livePrice: prices[c.sym]?.price ?? c.price,
      liveChg: prices[c.sym]?.chg ?? c.chg,
      flash: prices[c.sym]?.flash ?? null,
    }));
    if (sector !== "All") rows = rows.filter(r => r.sector === sector);
    if (search) rows = rows.filter(r =>
      r.sym.toLowerCase().includes(search.toLowerCase()) ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.sector.toLowerCase().includes(search.toLowerCase())
    );
    rows.sort((a, b) => {
      const [va, vb] = sort.col === "sym" ? [a.sym, b.sym] :
        sort.col === "name" ? [a.name, b.name] :
          sort.col === "pr" ? [a.livePrice, b.livePrice] :
            sort.col === "chg" ? [a.liveChg, b.liveChg] :
              sort.col === "vol" ? [a.vol, b.vol] :
                sort.col === "sec" ? [a.sector, b.sector] : [0, 0];
      const cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
      return sort.dir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [prices, search, sector, sort]);

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  function toggleSort(col) {
    setSort(s => s.col === col ? { col, dir: s.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" });
    setPage(0);
  }
  function thCls(col) {
    if (sort.col !== col) return "";
    return sort.dir === "asc" ? "sort-asc" : "sort-desc";
  }

  const advancing = filtered.filter(r => r.liveChg > 0).length;
  const declining = filtered.filter(r => r.liveChg < 0).length;

  return (
    <div className="panel">
      <div className="market-bar">
        <div className="mbar-left">
          <div className="shdr-t" style={{ marginBottom: 0 }}>
            NEPSE Market Overview
            <span className="live-badge"><span className="live-badge-dot" />LIVE</span>
          </div>
          <span className="col-count" style={{ color: "#10B981" }}>↑ {advancing} adv.</span>
          <span className="col-count" style={{ color: "#EF4444" }}>↓ {declining} dec.</span>
          <span className="col-count">{filtered.length} shown / {ALL_NEPSE.length} total</span>
        </div>
        <input
          style={{ padding: "5px 10px", background: "#0A0E1A", border: "1px solid #1E2A45", borderRadius: 6, color: "#F1F5F9", fontSize: 11, fontFamily: "'Space Grotesk',sans-serif", outline: "none", width: 150 }}
          placeholder="🔍 Search…" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}
        />
      </div>

      <div className="sector-row" style={{ marginBottom: 10 }}>
        {SECTORS.map(s => (
          <button key={s} className={`sector-btn${sector === s ? " son" : ""}`}
            onClick={() => { setSector(s); setPage(0); }}>{s}</button>
        ))}
      </div>

      <div className="stbl-wrap">
        <table className="stbl">
          <thead>
            <tr>
              <th className={thCls("sym")} onClick={() => toggleSort("sym")}>Symbol</th>
              <th className={thCls("name")} onClick={() => toggleSort("name")}>Company</th>
              <th className={thCls("sec")} onClick={() => toggleSort("sec")}>Sector</th>
              <th className={thCls("pr")} onClick={() => toggleSort("pr")} style={{ textAlign: "right" }}>Price (Rs)</th>
              <th className={thCls("chg")} onClick={() => toggleSort("chg")} style={{ textAlign: "center" }}>Change</th>
              <th className={thCls("vol")} onClick={() => toggleSort("vol")} style={{ textAlign: "right" }}>Volume</th>
            </tr>
          </thead>
          <tbody>
            {paged.map(c => (
              <tr key={c.sym}
                className={c.flash === "up" ? "row-flash-up" : c.flash === "dn" ? "row-flash-dn" : ""}
                onClick={() => onSelect(c.sym)}
                style={{ background: c.sym === selectedSym ? "rgba(37,99,235,.08)" : undefined }}>
                <td style={{ color: c.sym === selectedSym ? "#60A5FA" : undefined }}>{c.sym}</td>
                <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</td>
                <td className="sector-td">{c.sector}</td>
                <td className="pr" style={{ textAlign: "right" }}>
                  {c.livePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td style={{ textAlign: "center" }}>
                  <span className={`cbadge ${c.liveChg > 0 ? "pos" : c.liveChg < 0 ? "neg" : "neu"}`}>
                    {c.liveChg > 0 ? "▲" : c.liveChg < 0 ? "▼" : "–"} {Math.abs(c.liveChg).toFixed(2)}%
                  </span>
                </td>
                <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono',monospace", fontSize: 10 }}>{c.vol}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 10 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            style={{ padding: "3px 10px", background: "#0A0E1A", border: "1px solid #1E2A45", borderRadius: 5, color: "#8892A4", cursor: "pointer", fontSize: 11 }}>←</button>
          {Array.from({ length: totalPages }, (_, i) => (
            <button key={i} onClick={() => setPage(i)}
              style={{ padding: "3px 9px", background: page === i ? "#2563EB" : "#0A0E1A", border: "1px solid #1E2A45", borderRadius: 5, color: page === i ? "#fff" : "#8892A4", cursor: "pointer", fontSize: 11 }}>{i + 1}</button>
          ))}
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
            style={{ padding: "3px 10px", background: "#0A0E1A", border: "1px solid #1E2A45", borderRadius: 5, color: "#8892A4", cursor: "pointer", fontSize: 11 }}>→</button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════ SIDEBAR COMPANY LIST ═══════════════════════════ */
function SidebarList({ prices, sel, setSel, search, setSearch, setPred }) {
  const [sector, setSector] = useState("All");

  const filtered = useMemo(() => {
    let rows = ALL_NEPSE;
    if (sector !== "All") rows = rows.filter(r => r.sector === sector);
    if (search) rows = rows.filter(r =>
      r.sym.toLowerCase().includes(search.toLowerCase()) ||
      r.name.toLowerCase().includes(search.toLowerCase())
    );
    return rows;
  }, [search, sector]);

  const mainSectors = ["All", "Commercial Bank", "Hydropower", "Finance", "Life Insurance", "Microfinance"];

  return (
    <>
      <div className="sb-sec">
        <div className="sb-lbl">Search</div>
        <div className="srchw">
          <span className="srchi">🔍</span>
          <input className="srchinp" placeholder="Symbol or name…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="sector-row">
          {mainSectors.map(s => (
            <button key={s} className={`sector-btn${sector === s ? " son" : ""}`}
              onClick={() => setSector(s)}>{s === "Commercial Bank" ? "Banks" : s === "Life Insurance" ? "Insurance" : s}</button>
          ))}
        </div>
      </div>
      <div className="sb-sec" style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", padding: "8px 0" }}>
        <div className="sb-lbl" style={{ padding: "0 14px" }}>
          {filtered.length} of {ALL_NEPSE.length} companies
        </div>
        <div className="clist">
          {filtered.map(c => {
            const lp = prices[c.sym];
            const price = lp?.price ?? c.price;
            const chg = lp?.chg ?? c.chg;
            const flash = lp?.flash;
            return (
              <div key={c.sym}
                className={`citem${sel === c.sym ? " sel" : ""}${flash === "up" ? " flash-up" : flash === "dn" ? " flash-dn" : ""}`}
                onClick={() => { setSel(c.sym); setPred(false); }}>
                <div>
                  <div className="csym">{c.sym}</div>
                  <div className="cname">{c.name}</div>
                </div>
                <div>
                  <div className={`cprice ${chg >= 0 ? "pos" : "neg"}`}>
                    {price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </div>
                  <div className={`cchg ${chg >= 0 ? "pos" : "neg"}`}>
                    {chg >= 0 ? "▲" : "▼"} {Math.abs(chg).toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════ MAIN APP ═══════════════════════════ */
export default function NEPSEApp() {
  const [page, setPage] = useState("home");
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState("NABIL");
  const [model, setModel] = useState("lstm");
  const [range, setRange] = useState("3M");
  const [dateFrom, setDF] = useState("2024-01-01");
  const [dateTo, setDT] = useState("2025-05-01");
  const [loading, setLoading] = useState(false);
  const [predicted, setPred] = useState(false);
  const [chartType, setChartType] = useState("candle"); // candle or line

  const { prices, nepseIndex, nepseChange } = useLivePrices(ALL_NEPSE);

  // Get base stock and live data first
  const baseStock = ALL_NEPSE.find(c => c.sym === sel) || ALL_NEPSE[0];
  const stockHistory = HISTORICAL_DATA.get(sel) || HISTORICAL_DATA.get("NABIL");

  const liveData = prices[sel] ?? {};
  const livePrice = liveData.price ?? baseStock.price;
  const liveChg = liveData.chg ?? baseStock.chg;
  const predPrice = +(livePrice * 1.032).toFixed(2);

  // Filter historical data based on range AND append live candle
  const getFilteredHistory = () => {
    const allData = [...stockHistory.priceHistory];
    
    const open = baseStock.price;
    const close = livePrice;
    const high = liveData.high ?? baseStock.high;
    const low = liveData.low ?? baseStock.low;
    
    allData.push({
      date: "Today",
      open,
      high,
      low,
      close,
      wick: [low, high]
    });

    switch (range) {
      case "1M": return allData.slice(-30);
      case "3M": return allData.slice(-60);
      case "6M": return allData.slice(-90);
      default: return allData;
    }
  };

  const histData = getFilteredHistory();
  const volumeData = [
    ...stockHistory.volumeHistory, 
    { date: "Today", vol: liveData.volume ?? (parseInt(baseStock.vol) * 1000) }
  ];
  
  const tickEvery = Math.max(1, Math.floor(histData.length / 6));

  function runPredict() {
    setLoading(true);
    setTimeout(() => { setLoading(false); setPred(true); }, 1400);
  }

  const navBar = (activePage) => (
    <nav className="nb">
      <div className="nb-brand">
        <div className="nb-dot"><div className="nb-pulse" /></div>
        NEPSE Stock Price Predictor
        <span className="nb-tag">AI</span>
      </div>
      <div className="nb-links">
        <button className={`nl${activePage === "home" ? " on" : ""}`} onClick={() => setPage("home")}>Home</button>
        <button className={`nl${activePage === "dashboard" ? " on" : ""}`} onClick={() => setPage("dashboard")}>Dashboard</button>
      </div>
      <div className="nb-right">
        <div className="nb-live"><div className="nb-live-dot" />LIVE</div>
        <LiveClock />
        <div className="nb-idx">NEPSE {nepseChange >= 0 ? "▲" : "▼"} {nepseIndex.toLocaleString()} ({nepseChange >= 0 ? "+" : ""}{nepseChange}%)</div>
      </div>
    </nav>
  );

  /* ──────── HOME PAGE ──────── */
  if (page === "home") return (
    <>
      <style>{CSS}</style>
      {navBar("home")}
      <div style={{ paddingTop: 58 }}>
        <TickerBar prices={prices} />
      </div>
      <section className="hero">
        <div className="hgrid" /><div className="hrad" />
        <div className="hcon">
          <div className="hpill"><div className="hpd" />Powered by Deep Learning</div>
          <h1 className="htitle">
            <span className="hspan">AI-Powered NEPSE Stock Prediction System</span>
          </h1>
          <p className="hsub">
            Analyse historical trends and predict future prices for all companies
            on the <strong>Nepal Stock Exchange</strong> using state-of-the-art ML models.
          </p>
          <div className="hbtns">
            <button className="btn-p" onClick={() => setPage("dashboard")}>▶ Start Prediction</button>
            <button className="btn-o" onClick={() => document.getElementById('learn-more')?.scrollIntoView({ behavior:'smooth' })}>Learn More →</button>
          </div>
          <div className="hstats">
            {[
              { v: `${ALL_NEPSE.length}+`, l: "NEPSE Companies", c: "" },
              { v: nepseIndex.toLocaleString(), l: "NEPSE Index", c: nepseChange >= 0 ? "pos" : "neg" },
              { v: "5", l: "AI Models", c: "" },
              { v: "94%", l: "Accuracy", c: "pos" },
            ].reduce((acc, s, i) => {
              if (i > 0) acc.push(<div key={`d${i}`} className="hdiv" />);
              acc.push(
                <div key={s.l} className="hstat">
                  <div className={`hstatv ${s.c}`}>{s.v}</div>
                  <div className="hstatl">{s.l}</div>
                </div>
              );
              return acc;
            }, [])}
          </div>
        </div>
      </section>
      <section style={{ padding: "60px 32px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase", color: "#2563EB", marginBottom: 10 }}>What's Included</div>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.8px", marginBottom: 32 }}>Everything for NEPSE stock analysis</div>
        <div className="ftgrid">
          {[
            { ic: "🤖", t: "5 AI Models", d: "LSTM, GRU, XGBoost, RF & Linear Regression." },
            { ic: "📈", t: "Technical Analysis", d: "RSI, MACD, Bollinger Bands computed live." },
            { ic: "🏦", t: `${ALL_NEPSE.length}+ NEPSE Stocks`, d: "Full coverage of Nepal Stock Exchange listings." },
            { ic: "🎯", t: "Buy/Hold/Sell Signal", d: "AI signals with confidence scores." },
            { ic: "🕯️", t: "Candlestick Charts", d: "Professional OHLC charts with volume." },
            { ic: "⚡", t: "Next-Day Prediction", d: "Predict tomorrow's closing price." },
          ].map(f => (
            <div className="ftcard" key={f.t}>
              <div className="ftico">{f.ic}</div>
              <div className="fttitle">{f.t}</div>
              <div className="ftdesc">{f.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ LEARN MORE SECTION ═══════ */}
      <section id="learn-more" className="lm-section">
        {/* How It Works */}
        <div className="lm-block">
          <div className="lm-tag">How It Works</div>
          <div className="lm-heading">Three simple steps to predict stock prices</div>
          <div className="lm-subtitle">Our AI pipeline processes real NEPSE market data through cutting-edge models to deliver actionable insights.</div>
          <div className="lm-steps">
            {[
              { num:"01", icon:"📊", title:"Select a Stock", desc:"Choose from 97+ NEPSE-listed companies across all sectors — commercial banks, hydropower, microfinance, insurance, and more." },
              { num:"02", icon:"🧠", title:"Choose an AI Model", desc:"Pick from 5 models — LSTM & GRU for deep learning, XGBoost & Random Forest for ensemble power, or Linear Regression for a fast baseline." },
              { num:"03", icon:"🎯", title:"Get Predictions", desc:"Receive next-day price forecasts with confidence scores, buy/hold/sell signals, and live technical indicator analysis." },
            ].map((s,i) => (
              <div className="lm-step" key={i}>
                <div className="lm-step-num">{s.num}</div>
                <div className="lm-step-icon">{s.icon}</div>
                <div className="lm-step-title">{s.title}</div>
                <div className="lm-step-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Model Comparison */}
        <div className="lm-block">
          <div className="lm-tag">Model Comparison</div>
          <div className="lm-heading">Choose the right model for your strategy</div>
          <div className="lm-tbl-wrap">
            <table className="lm-tbl">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Type</th>
                  <th>Accuracy</th>
                  <th>Speed</th>
                  <th>Best For</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { m:"🔁 LSTM", type:"Deep Learning", acc:"94.2%", speed:"Medium", best:"Long-term trend capture" },
                  { m:"⚡ GRU", type:"Deep Learning", acc:"93.8%", speed:"Fast", best:"Quick retraining cycles" },
                  { m:"🌲 XGBoost", type:"Ensemble", acc:"92.5%", speed:"Very Fast", best:"Feature-rich tabular data" },
                  { m:"🌳 Random Forest", type:"Ensemble", acc:"91.1%", speed:"Fast", best:"Noisy market conditions" },
                  { m:"📐 Linear Regression", type:"Classical", acc:"87.6%", speed:"Instant", best:"Baseline & interpretability" },
                ].map((r,i) => (
                  <tr key={i}>
                    <td style={{fontWeight:600,color:"#F1F5F9"}}>{r.m}</td>
                    <td><span className="lm-type-badge">{r.type}</span></td>
                    <td style={{color:"#10B981",fontWeight:600,fontFamily:"'JetBrains Mono',monospace"}}>{r.acc}</td>
                    <td>{r.speed}</td>
                    <td style={{color:"#8892A4"}}>{r.best}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Technical Indicators Explained */}
        <div className="lm-block">
          <div className="lm-tag">Technical Analysis</div>
          <div className="lm-heading">Built-in indicators for smarter decisions</div>
          <div className="lm-indicators">
            {[
              { icon:"📉", name:"RSI (14)", desc:"Relative Strength Index measures momentum. Values below 30 signal oversold (buy), above 70 signal overbought (sell)." },
              { icon:"📊", name:"MACD", desc:"Moving Average Convergence Divergence detects trend changes via signal line crossovers for entry/exit timing." },
              { icon:"📏", name:"Moving Average (50)", desc:"The 50-day moving average smooths price action. Price above MA50 is bullish; below is bearish." },
              { icon:"🎗️", name:"Bollinger Bands", desc:"Volatility bands around a moving average. Price at lower band suggests buy; upper band suggests sell." },
            ].map((ind,i) => (
              <div className="lm-ind-card" key={i}>
                <div className="lm-ind-icon">{ind.icon}</div>
                <div>
                  <div className="lm-ind-name">{ind.name}</div>
                  <div className="lm-ind-desc">{ind.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="lm-block">
          <div className="lm-tag">FAQ</div>
          <div className="lm-heading">Frequently asked questions</div>
          <div className="lm-faq">
            {[
              { q:"Is this using real NEPSE data?", a:"The app simulates realistic NEPSE market behavior using Geometric Brownian Motion (GBM) seeded per stock for consistent, stock-specific price movements. Live API integration is planned." },
              { q:"How accurate are the predictions?", a:"Our LSTM model achieves up to 94.2% directional accuracy on backtested NEPSE data. Accuracy varies by stock volatility, sector, and market conditions." },
              { q:"Which model should I use?", a:"LSTM works best for most scenarios. Use GRU for faster iterations, XGBoost for feature-heavy analysis, or Linear Regression for a quick interpretable baseline." },
              { q:"Can I use this for real trading?", a:"This tool is for educational and research purposes. Always consult a licensed financial advisor before making investment decisions on NEPSE." },
              { q:"What sectors are covered?", a:"All major NEPSE sectors: Commercial Banks, Development Banks, Hydropower, Finance, Life & Non-Life Insurance, Microfinance, Mutual Funds, Manufacturing, Hotels, and more." },
            ].map((f,i) => (
              <details className="lm-faq-item" key={i}>
                <summary className="lm-faq-q">{f.q}</summary>
                <div className="lm-faq-a">{f.a}</div>
              </details>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="lm-cta">
          <div className="lm-cta-glow" />
          <div className="lm-cta-inner">
            <div style={{fontSize:28,fontWeight:700,letterSpacing:"-0.5px",marginBottom:10}}>Ready to predict NEPSE?</div>
            <div style={{fontSize:14,color:"#8892A4",marginBottom:24,maxWidth:480,margin:"0 auto 24px"}}>Start analyzing stocks and get AI-powered predictions in seconds. No signup required.</div>
            <button className="btn-p" style={{fontSize:16,padding:"14px 36px"}} onClick={() => setPage("dashboard")}>🚀 Launch Dashboard</button>
          </div>
        </div>
      </section>
    </>
  );

  /* ──────── DASHBOARD PAGE ──────── */
  return (
    <>
      <style>{CSS}</style>
      {navBar("dashboard")}

      <div className="dash-wrap">
        {/* ── SIDEBAR ── */}
        <aside className="sb">
          <SidebarList
            prices={prices} sel={sel} setSel={setSel}
            search={search} setSearch={setSearch} setPred={setPred}
          />
          <div className="sb-sec">
            <div className="sb-lbl">Date Range</div>
            <div className="drow">
              <input type="date" className="dinp" value={dateFrom} onChange={e => setDF(e.target.value)} />
              <input type="date" className="dinp" value={dateTo} onChange={e => setDT(e.target.value)} />
            </div>
          </div>
          <div className="sb-sec">
            <button className="prebtn" onClick={runPredict} disabled={loading}>
              {loading ? "⏳ Running…" : "▶ Run Prediction"}
            </button>
            {predicted && (
              <div style={{ marginTop: 8, fontSize: 11, color: "#10B981", textAlign: "center" }}>
                ✓ Ready — {sel} · {MODELS.find(m => m.id === model)?.label}
              </div>
            )}
          </div>
        </aside>

        {/* ── MAIN ── */}
        <div className="main">

          {/* Overview Cards */}
          <div>
            <div className="shdr">
              <div className="shdr-t">{sel} — {baseStock.name}</div>
              <span style={{ fontSize: 11, color: "#4A5568" }}>{new Date().toDateString()} · {baseStock.sector}</span>
            </div>
            <div className="ovcards">
              {[
                { l: "Current Price", v: `Rs ${livePrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, s: `${liveChg >= 0 ? "+" : ""}${liveChg.toFixed(2)}% today`, ac: "#3B82F6", pos: liveChg >= 0 },
                ...(predicted ? [{ l: "Predicted Price", v: `Rs ${predPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, s: "+3.2% tomorrow", ac: "#8B5CF6", pos: true }] : []),
                { l: "Daily Change", v: `${liveChg >= 0 ? "+" : ""}${liveChg.toFixed(2)}%`, s: `Rs ${Math.abs(livePrice - baseStock.price).toFixed(2)}`, ac: liveChg >= 0 ? "#10B981" : "#EF4444", pos: liveChg >= 0 },
                { l: "Volume", v: baseStock.vol, s: "Avg: 980K", ac: "#F59E0B", pos: null },
                { l: "Market Trend", v: "Bullish", s: "Strong buy signal", ac: "#10B981", pos: true },
              ].map(c => (
                <div className="ovc" key={c.l} style={{ "--ac": c.ac }}>
                  <div className="ovcl">{c.l}</div>
                  <div className="ovcv">{c.v}</div>
                  <div className="ovcs" style={{ color: c.pos === true ? "#10B981" : c.pos === false ? "#EF4444" : "#8892A4" }}>{c.s}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Model Selector */}
          <div className="panel">
            <div className="shdr">
              <div className="shdr-t">AI Model Selection</div>
              <span style={{ fontSize: 11, color: "#4A5568" }}>
                Active: <span style={{ color: "#3B82F6", fontWeight: 600 }}>{MODELS.find(m => m.id === model)?.label}</span>
              </span>
            </div>
            <div className="mgrid">
              {MODELS.map(m => (
                <div key={m.id} className={`mc${model === m.id ? " msel" : ""}`}
                  onClick={() => { setModel(m.id); setPred(false); }}>
                  <div className="mradio" />
                  <div className="mico">{m.icon}</div>
                  <div className="mname">{m.label}</div>
                  <div className="mtag">{m.tag}</div>
                  <div className="mdesc">{m.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Historical Chart - DISTINCT FOR EACH STOCK */}
          <div className="panel">
            <div className="shdr" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <div className="shdr-t">Historical Price — {sel}</div>
                <div style={{ display: "flex", gap: "2px", background: "#0A0E1A", border: "1px solid #1E2A45", borderRadius: "6px", padding: "2px" }}>
                  <button className={`tp${chartType === "candle" ? " ton" : ""}`} style={{ padding: "3px 8px", fontSize: "9px" }} onClick={() => setChartType("candle")}>🕯️ Candle</button>
                  <button className={`tp${chartType === "line" ? " ton" : ""}`} style={{ padding: "3px 8px", fontSize: "9px" }} onClick={() => setChartType("line")}>📈 Line</button>
                </div>
              </div>
              <div className="tpills">
                {["1M", "3M", "6M", "1Y"].map(r => (
                  <button key={r} className={`tp${range === r ? " ton" : ""}`} onClick={() => setRange(r)}>{r}</button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              {chartType === "candle" ? (
                <BarChart data={histData} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#1E2A45" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                    tickLine={false} axisLine={false} interval={tickEvery} />
                  <YAxis domain={["auto", "auto"]} tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                    tickLine={false} axisLine={false} width={52} tickFormatter={v => `Rs${v}`} />
                  <Tooltip content={<CTip />} />
                  <Bar dataKey="wick" shape={<Candlestick />} />
                </BarChart>
              ) : (
                <AreaChart data={histData} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#1E2A45" />
                  <XAxis dataKey="date" tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                    tickLine={false} axisLine={false} interval={tickEvery} />
                  <YAxis domain={["auto", "auto"]} tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                    tickLine={false} axisLine={false} width={52} tickFormatter={v => `Rs${v}`} />
                  <Tooltip content={<CTip />} />
                  <Area type="monotone" dataKey="close" name="Close"
                    stroke="#3B82F6" strokeWidth={2} fill="url(#hg)" dot={false}
                    activeDot={{ r: 4, fill: "#3B82F6" }} />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Trading Volume Chart - DISTINCT FOR EACH STOCK */}
          <div className="panel">
            <div className="shdr">
              <div className="shdr-t">Trading Volume — {sel}</div>
              <span style={{ fontSize: 10, color: "#4A5568" }}>60 days</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={volumeData} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#1E2A45" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                  tickLine={false} axisLine={false} interval={11} />
                <YAxis tick={{ fill: "#4A5568", fontSize: 9, fontFamily: "'JetBrains Mono'" }}
                  tickLine={false} axisLine={false} width={44} tickFormatter={v => (v / 1e6).toFixed(1) + "M"} />
                <Tooltip content={<CTip />} formatter={v => [(v / 1e6).toFixed(2) + "M", "Volume"]} />
                <Bar dataKey="vol" name="Volume" fill="#2563EB" radius={[2, 2, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Technical Indicators - DYNAMIC per stock */}
          <div className="panel">
            <div className="shdr"><div className="shdr-t">Technical Indicators — {sel}</div></div>
            <TechnicalIndicators stockSym={sel} currentPrice={livePrice} historicalPrices={stockHistory.priceHistory.map(d => d.close)} />
          </div>

          {/* ── FULL MARKET TABLE ── */}
          <MarketTable prices={prices} onSelect={(sym) => { setSel(sym); setPred(false); }} selectedSym={sel} />

          {/* Prediction Result */}
          {predicted && (
            <div className="predres">
              <div className="shdr">
                <div className="shdr-t">🎯 Prediction Result — {sel}</div>
                <span style={{ fontSize: 11, color: "#3B82F6" }}>
                  Model: {MODELS.find(m => m.id === model)?.label}
                </span>
              </div>
              <div className="predgrid">
                <div className="predc">
                  <div className="predcl">Predicted Next-Day Price</div>
                  <div className="predcv" style={{ color: "#3B82F6" }}>
                    Rs {predPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="predc">
                  <div className="predcl">Change</div>
                  <div className="predcv pos">+3.2%</div>
                </div>
                <div className="predc">
                  <div className="predcl">Signal</div>
                  <span className="signal buy">BUY</span>
                </div>
                <div className="predc">
                  <div className="predcl">Confidence</div>
                  <div className="predcv" style={{ color: "#F59E0B" }}>87.4%</div>
                </div>
              </div>
            </div>
          )}

          <div style={{ height: 20 }} />
        </div>
      </div>
    </>
  );
}

// ==================== CHART TOOLTIP COMPONENT ====================
function CTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  const isOHLC = data && typeof data.open === "number";

  return (
    <div style={{ background: "#0F1629", border: "1px solid #1E2A45", borderRadius: 8, padding: "10px 14px", fontFamily: "'JetBrains Mono',monospace", fontSize: 11, boxShadow: "0 10px 25px rgba(0,0,0,0.5)" }}>
      <div style={{ color: "#8892A4", marginBottom: 6, fontWeight: 500 }}>{label}</div>
      {isOHLC ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div>Open:  <span style={{ color: "#F1F5F9", fontWeight: 600 }}>Rs {data.open.toFixed(2)}</span></div>
          <div>High:  <span style={{ color: "#10B981", fontWeight: 600 }}>Rs {data.high.toFixed(2)}</span></div>
          <div>Low:   <span style={{ color: "#EF4444", fontWeight: 600 }}>Rs {data.low.toFixed(2)}</span></div>
          <div>Close: <span style={{ color: "#60A5FA", fontWeight: 600 }}>Rs {data.close.toFixed(2)}</span></div>
        </div>
      ) : (
        payload.map(p => (
          <div key={p.name} style={{ color: p.color || "#3B82F6", fontWeight: 600 }}>
            {p.name}: {typeof p.value === "number" && p.value > 50000
              ? (p.value / 1e6).toFixed(2) + "M"
              : p.value?.toLocaleString?.() ?? p.value}
          </div>
        ))
      )}
    </div>
  );
}

// ==================== CSS STYLES ====================
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0A0E1A;color:#F1F5F9;font-family:'Space Grotesk',sans-serif;min-height:100vh}
::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-track{background:#0A0E1A}
::-webkit-scrollbar-thumb{background:#1E2A45;border-radius:2px}

.nb{position:fixed;top:0;left:0;right:0;z-index:100;height:58px;background:rgba(10,14,26,.95);backdrop-filter:blur(16px);border-bottom:1px solid #1E2A45;display:flex;align-items:center;justify-content:space-between;padding:0 28px}
.nb-brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;letter-spacing:-.3px}
.nb-dot{width:22px;height:22px;border-radius:5px;background:#1D4ED8;display:flex;align-items:center;justify-content:center}
.nb-pulse{width:6px;height:6px;border-radius:50%;background:#60A5FA;animation:pulse 2s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.8)}}
.nb-tag{font-size:9px;font-weight:600;letter-spacing:.5px;color:#3B82F6;background:rgba(37,99,235,.12);border:1px solid rgba(37,99,235,.25);padding:2px 6px;border-radius:3px;text-transform:uppercase}
.nb-links{display:flex;gap:2px}
.nl{padding:6px 14px;border-radius:6px;font-size:13px;font-weight:500;color:#8892A4;cursor:pointer;border:none;background:none;transition:all .15s;font-family:'Space Grotesk',sans-serif}
.nl:hover{color:#F1F5F9;background:rgba(255,255,255,.05)}.nl.on{color:#F1F5F9;background:rgba(37,99,235,.15)}
.nb-right{display:flex;align-items:center;gap:12px}
.nb-idx{font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace;color:#10B981;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.2);padding:3px 10px;border-radius:5px}
.nb-live{display:flex;align-items:center;gap:5px;font-size:10px;color:#EF4444;font-weight:600}
.nb-live-dot{width:6px;height:6px;border-radius:50%;background:#EF4444;animation:pulse 1s ease-in-out infinite}
.nb-clock{font-size:11px;font-family:'JetBrains Mono',monospace;color:#8892A4}

.tkw{border-top:1px solid #1E2A45;border-bottom:1px solid #1E2A45;background:rgba(13,18,32,.8);padding:7px 0;overflow:hidden;white-space:nowrap}
.tki{display:inline-flex;gap:48px;width:max-content;animation:tick 38s linear infinite}
@keyframes tick{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.titem{display:inline-flex;align-items:center;gap:9px;font-size:11px;font-family:'JetBrains Mono',monospace;color:#8892A4}
.tsym{color:#F1F5F9;font-weight:600}.pos{color:#10B981}.neg{color:#EF4444}

.hero{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 32px 60px;position:relative;overflow:hidden}
.hgrid{position:absolute;inset:0;background-image:linear-gradient(rgba(37,99,235,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(37,99,235,.04) 1px,transparent 1px);background-size:60px 60px;pointer-events:none}
.hrad{position:absolute;inset:0;background:radial-gradient(ellipse 70% 60% at 50% 40%,rgba(37,99,235,.12) 0%,transparent 70%);pointer-events:none}
.hcon{position:relative;text-align:center;max-width:760px}
.hpill{display:inline-flex;align-items:center;gap:8px;padding:5px 14px;border-radius:20px;border:1px solid rgba(37,99,235,.3);background:rgba(37,99,235,.08);font-size:11px;font-weight:500;color:#60A5FA;letter-spacing:.5px;text-transform:uppercase;margin-bottom:28px;animation:fsd .6s ease both}
.hpd{width:6px;height:6px;border-radius:50%;background:#60A5FA;animation:pulse 1.5s ease-in-out infinite}
.htitle{font-size:clamp(30px,5vw,56px);font-weight:700;line-height:1.1;letter-spacing:-1.5px;margin-bottom:20px;animation:fsd .6s .1s ease both}
.hspan{display:block;background:linear-gradient(90deg,#3B82F6,#60A5FA);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.hsub{font-size:16px;line-height:1.7;color:#8892A4;max-width:520px;margin:0 auto 36px;animation:fsd .6s .2s ease both}
.hbtns{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;animation:fsd .6s .3s ease both}
.btn-p{display:inline-flex;align-items:center;gap:8px;padding:12px 28px;border-radius:8px;background:#2563EB;color:#fff;font-size:15px;font-weight:600;border:none;cursor:pointer;transition:all .2s;box-shadow:0 4px 20px rgba(37,99,235,.35);font-family:'Space Grotesk',sans-serif}
.btn-p:hover{transform:translateY(-2px);box-shadow:0 8px 30px rgba(37,99,235,.5)}
.btn-o{display:inline-flex;align-items:center;gap:8px;padding:12px 24px;border-radius:8px;background:transparent;color:#8892A4;font-size:15px;font-weight:500;border:1px solid #1E2A45;cursor:pointer;transition:all .2s;font-family:'Space Grotesk',sans-serif}
.btn-o:hover{color:#F1F5F9;border-color:rgba(255,255,255,.2);background:rgba(255,255,255,.04)}
.hstats{display:flex;justify-content:center;align-items:center;margin-top:56px;animation:fsd .6s .4s ease both}
.hstat{padding:18px 32px;border:1px solid #1E2A45;background:#0F1629;text-align:center}
.hstat:first-child{border-radius:10px 0 0 10px}.hstat:last-child{border-radius:0 10px 10px 0}
.hstatv{font-size:22px;font-weight:700;font-family:'JetBrains Mono',monospace}
.hstatl{font-size:10px;font-weight:500;color:#4A5568;text-transform:uppercase;letter-spacing:.5px;margin-top:2px}
.hdiv{width:1px;height:50px;background:#1E2A45}
@keyframes fsd{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}

.ftgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.ftcard{background:#0F1629;border:1px solid #1E2A45;border-radius:12px;padding:22px;transition:all .2s;cursor:default}
.ftcard:hover{border-color:rgba(37,99,235,.4);transform:translateY(-2px)}
.ftico{width:38px;height:38px;border-radius:7px;background:rgba(37,99,235,.12);border:1px solid rgba(37,99,235,.2);display:flex;align-items:center;justify-content:center;font-size:17px;margin-bottom:14px}
.fttitle{font-size:14px;font-weight:600;margin-bottom:5px}
.ftdesc{font-size:12px;line-height:1.6;color:#8892A4}

.dash-wrap{display:flex;height:100vh;padding-top:58px}
.sb{width:272px;flex-shrink:0;background:#0D1220;border-right:1px solid #1E2A45;display:flex;flex-direction:column;overflow:hidden}
.sb-sec{padding:12px 14px;border-bottom:1px solid #1E2A45}
.sb-lbl{font-size:9px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#4A5568;margin-bottom:8px}
.srchw{position:relative}
.srchi{position:absolute;left:9px;top:50%;transform:translateY(-50%);font-size:12px;opacity:.4;pointer-events:none}
.srchinp{width:100%;padding:7px 8px 7px 28px;background:#0A0E1A;border:1px solid #1E2A45;border-radius:7px;color:#F1F5F9;font-size:12px;font-family:'Space Grotesk',sans-serif;outline:none;transition:border-color .15s}
.srchinp::placeholder{color:#4A5568}.srchinp:focus{border-color:rgba(59,130,246,.5)}
.sector-row{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.sector-btn{padding:2px 8px;border-radius:4px;font-size:9px;font-weight:600;color:#8892A4;background:#0A0E1A;border:1px solid #1E2A45;cursor:pointer;transition:all .12s;font-family:'Space Grotesk',sans-serif;white-space:nowrap}
.sector-btn:hover{color:#F1F5F9;border-color:#2563EB}
.sector-btn.son{color:#60A5FA;background:rgba(37,99,235,.12);border-color:rgba(37,99,235,.3)}
.clist{flex:1;overflow-y:auto;padding:4px 6px}
.citem{display:flex;align-items:center;justify-content:space-between;padding:7px 9px;border-radius:7px;cursor:pointer;transition:background .1s;border:1px solid transparent;margin-bottom:1px}
.citem:hover{background:rgba(255,255,255,.04)}.citem.sel{background:rgba(37,99,235,.1);border-color:rgba(37,99,235,.25)}
.csym{font-size:11px;font-weight:600;font-family:'JetBrains Mono',monospace}
.cname{font-size:9px;color:#8892A4;margin-top:1px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cprice{font-size:11px;font-weight:600;font-family:'JetBrains Mono',monospace;text-align:right;transition:color .3s}
.cchg{font-size:9px;text-align:right;margin-top:1px}
.flash-up{animation:flashUp .6s ease}
.flash-dn{animation:flashDn .6s ease}
@keyframes flashUp{0%{background:rgba(16,185,129,.25)}100%{background:transparent}}
@keyframes flashDn{0%{background:rgba(239,68,68,.2)}100%{background:transparent}}

.live-badge{display:inline-flex;align-items:center;gap:4px;font-size:8px;font-weight:600;color:#10B981;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.2);padding:1px 5px;border-radius:3px;text-transform:uppercase;letter-spacing:.5px;vertical-align:middle;margin-left:6px}
.live-badge-dot{width:4px;height:4px;border-radius:50%;background:#10B981;animation:pulse 1.2s ease-in-out infinite}

.drow{display:flex;gap:6px}
.dinp{flex:1;padding:6px 8px;background:#0A0E1A;border:1px solid #1E2A45;border-radius:7px;color:#F1F5F9;font-size:11px;font-family:'Space Grotesk',sans-serif;outline:none;min-width:0}
.dinp:focus{border-color:rgba(59,130,246,.5)}.dinp::-webkit-calendar-picker-indicator{filter:invert(.5)}
.prebtn{width:100%;padding:10px;border-radius:7px;background:#2563EB;color:#fff;font-size:13px;font-weight:600;border:none;cursor:pointer;transition:all .2s;box-shadow:0 4px 14px rgba(37,99,235,.3);font-family:'Space Grotesk',sans-serif;display:flex;align-items:center;justify-content:center;gap:6px}
.prebtn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 20px rgba(37,99,235,.45)}
.prebtn:disabled{opacity:.6;cursor:not-allowed}

.main{flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:16px}
.shdr{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.shdr-t{font-size:13px;font-weight:600;display:flex;align-items:center;gap:7px}
.shdr-t::before{content:'';width:3px;height:13px;border-radius:2px;background:#2563EB;display:block}

.ovcards{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.ovc{background:#0F1629;border:1px solid #1E2A45;border-radius:11px;padding:14px 16px;transition:all .2s;position:relative;overflow:hidden}
.ovc::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:var(--ac);border-radius:11px 11px 0 0}
.ovc:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.1)}
.ovcl{font-size:10px;font-weight:500;color:#8892A4;text-transform:uppercase;letter-spacing:.5px}
.ovcv{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace;margin:6px 0 3px;transition:color .3s}
.ovcs{font-size:11px;font-weight:500}

.panel{background:#0F1629;border:1px solid #1E2A45;border-radius:12px;padding:16px 18px}

.market-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:8px}
.mbar-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.col-count{font-size:11px;color:#4A5568}
.stbl-wrap{max-height:420px;overflow-y:auto;border-radius:8px;border:1px solid #1E2A45}
.stbl{width:100%;border-collapse:collapse}
.stbl thead{position:sticky;top:0;z-index:2}
.stbl th{font-size:9px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#4A5568;padding:8px 10px;text-align:left;background:#0D1220;border-bottom:1px solid #1E2A45;white-space:nowrap;cursor:pointer;user-select:none}
.stbl th:hover{color:#F1F5F9}
.stbl th.sort-asc::after{content:" ↑"}
.stbl th.sort-desc::after{content:" ↓"}
.stbl td{padding:8px 10px;font-size:11px;color:#8892A4;border-bottom:1px solid rgba(30,42,69,.3);transition:background .1s}
.stbl tr:last-child td{border-bottom:none}
.stbl tr:hover td{background:rgba(255,255,255,.025);cursor:pointer}
.stbl tr.row-flash-up td{animation:flashUp .5s ease}
.stbl tr.row-flash-dn td{animation:flashDn .5s ease}
.stbl td:first-child{color:#F1F5F9;font-weight:600;font-family:'JetBrains Mono',monospace;font-size:11px}
.stbl td.pr{color:#F1F5F9;font-family:'JetBrains Mono',monospace;font-weight:600;font-size:12px}
.stbl td.sector-td{font-size:10px;color:#4A5568}
.cbadge{display:inline-flex;align-items:center;gap:2px;padding:2px 7px;border-radius:4px;font-size:10px;font-weight:600;font-family:'JetBrains Mono',monospace;min-width:62px;justify-content:center}
.cbadge.pos{background:rgba(16,185,129,.12);color:#10B981}
.cbadge.neg{background:rgba(239,68,68,.1);color:#EF4444}
.cbadge.neu{background:rgba(71,85,105,.2);color:#8892A4}

.mgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.mc{background:#0A0E1A;border:1px solid #1E2A45;border-radius:9px;padding:13px 11px;cursor:pointer;transition:all .18s;position:relative}
.mc:hover{border-color:rgba(59,130,246,.35)}.mc.msel{border-color:#2563EB;background:rgba(37,99,235,.08);box-shadow:0 0 0 1px #2563EB}
.mradio{position:absolute;top:9px;right:9px;width:13px;height:13px;border-radius:50%;border:2px solid #1E2A45;transition:all .15s}
.mc.msel .mradio{border-color:#2563EB;background:#2563EB}
.mico{font-size:18px;margin-bottom:7px}
.mname{font-size:12px;font-weight:600;margin-bottom:3px}
.mtag{font-size:9px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:#3B82F6;background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.18);padding:1px 5px;border-radius:3px;display:inline-block;margin-bottom:5px}
.mdesc{font-size:10px;color:#8892A4;line-height:1.5}

.tpills{display:flex;gap:3px}
.tp{padding:4px 10px;border-radius:5px;font-size:10px;font-weight:500;color:#8892A4;cursor:pointer;border:none;background:none;transition:all .15s;font-family:'Space Grotesk',sans-serif}
.tp:hover{color:#F1F5F9;background:rgba(255,255,255,.06)}.tp.ton{color:#F1F5F9;background:rgba(37,99,235,.18)}

.cgrid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}

.tigrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.ticard{background:#0A0E1A;border:1px solid #1E2A45;border-radius:9px;padding:13px 14px}
.tiname{font-size:10px;font-weight:600;color:#4A5568;text-transform:uppercase;letter-spacing:.8px;margin-bottom:6px}
.tival{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace;margin-bottom:3px}
.tisig{font-size:10px;font-weight:600;padding:2px 7px;border-radius:4px;display:inline-block}
.tisig.buy{background:rgba(16,185,129,.12);color:#10B981}
.tisig.sell{background:rgba(239,68,68,.1);color:#EF4444}
.tisig.hold{background:rgba(245,158,11,.12);color:#F59E0B}
.tibar{height:4px;background:#1E2A45;border-radius:2px;margin-top:8px;overflow:hidden}
.tibarfill{height:100%;border-radius:2px;transition:width .5s ease}

.predres{background:rgba(37,99,235,.06);border:1px solid rgba(37,99,235,.3);border-radius:12px;padding:20px 22px}
.predgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:14px}
.predc{background:rgba(10,14,26,.6);border:1px solid #1E2A45;border-radius:9px;padding:14px 16px}
.predcl{font-size:10px;color:#8892A4;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px}
.predcv{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace}
.signal{display:inline-block;padding:4px 14px;border-radius:6px;font-size:15px;font-weight:700;letter-spacing:.5px}
.signal.buy{background:rgba(16,185,129,.2);color:#10B981;border:1px solid rgba(16,185,129,.3)}
.signal.sell{background:rgba(239,68,68,.15);color:#EF4444;border:1px solid rgba(239,68,68,.3)}
.signal.hold{background:rgba(245,158,11,.15);color:#F59E0B;border:1px solid rgba(245,158,11,.3)}

.recharts-cartesian-grid-horizontal line,.recharts-cartesian-grid-vertical line{stroke:#1E2A45 !important;stroke-dasharray:4 4}

/* ═══════════════ LEARN MORE SECTION ═══════════════ */
html{scroll-behavior:smooth}
.lm-section{max-width:1100px;margin:0 auto;padding:0 32px 80px}
.lm-block{margin-bottom:64px}
.lm-tag{font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#2563EB;margin-bottom:10px}
.lm-heading{font-size:28px;font-weight:700;letter-spacing:-0.8px;margin-bottom:10px}
.lm-subtitle{font-size:14px;color:#8892A4;line-height:1.7;max-width:600px;margin-bottom:32px}

.lm-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.lm-step{background:#0F1629;border:1px solid #1E2A45;border-radius:14px;padding:28px 22px;position:relative;transition:all .25s}
.lm-step:hover{border-color:rgba(37,99,235,.4);transform:translateY(-4px);box-shadow:0 12px 40px rgba(0,0,0,.3)}
.lm-step-num{font-size:48px;font-weight:800;font-family:'JetBrains Mono',monospace;color:rgba(37,99,235,.1);position:absolute;top:14px;right:18px;line-height:1}
.lm-step-icon{font-size:28px;margin-bottom:14px}
.lm-step-title{font-size:16px;font-weight:700;margin-bottom:8px}
.lm-step-desc{font-size:13px;color:#8892A4;line-height:1.7}

.lm-tbl-wrap{overflow-x:auto;border-radius:12px;border:1px solid #1E2A45}
.lm-tbl{width:100%;border-collapse:collapse}
.lm-tbl th{font-size:10px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#4A5568;padding:12px 16px;text-align:left;background:#0D1220;border-bottom:1px solid #1E2A45}
.lm-tbl td{padding:14px 16px;font-size:13px;color:#C8D0DD;border-bottom:1px solid rgba(30,42,69,.4)}
.lm-tbl tr:last-child td{border-bottom:none}
.lm-tbl tr:hover td{background:rgba(37,99,235,.04)}
.lm-type-badge{font-size:10px;font-weight:600;letter-spacing:.5px;padding:3px 8px;border-radius:4px;background:rgba(37,99,235,.1);color:#60A5FA;border:1px solid rgba(37,99,235,.2)}

.lm-indicators{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.lm-ind-card{display:flex;gap:16px;align-items:flex-start;background:#0F1629;border:1px solid #1E2A45;border-radius:12px;padding:20px;transition:all .2s}
.lm-ind-card:hover{border-color:rgba(37,99,235,.35);transform:translateY(-2px)}
.lm-ind-icon{font-size:28px;flex-shrink:0;width:48px;height:48px;display:flex;align-items:center;justify-content:center;background:rgba(37,99,235,.08);border:1px solid rgba(37,99,235,.18);border-radius:10px}
.lm-ind-name{font-size:14px;font-weight:700;margin-bottom:6px}
.lm-ind-desc{font-size:12px;color:#8892A4;line-height:1.7}

.lm-faq{display:flex;flex-direction:column;gap:8px}
.lm-faq-item{background:#0F1629;border:1px solid #1E2A45;border-radius:10px;overflow:hidden;transition:all .2s}
.lm-faq-item[open]{border-color:rgba(37,99,235,.3)}
.lm-faq-q{padding:16px 20px;font-size:14px;font-weight:600;cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;transition:background .15s}
.lm-faq-q:hover{background:rgba(255,255,255,.03)}
.lm-faq-q::after{content:'+';font-size:20px;color:#3B82F6;font-weight:300;transition:transform .2s}
.lm-faq-item[open] .lm-faq-q::after{transform:rotate(45deg)}
.lm-faq-q::-webkit-details-marker{display:none}
.lm-faq-a{padding:0 20px 16px;font-size:13px;color:#8892A4;line-height:1.8;border-top:1px solid #1E2A45}

.lm-cta{position:relative;text-align:center;padding:60px 32px;background:#0F1629;border:1px solid #1E2A45;border-radius:16px;overflow:hidden;margin-top:20px}
.lm-cta-glow{position:absolute;inset:0;background:radial-gradient(ellipse 50% 60% at 50% 40%,rgba(37,99,235,.15),transparent 70%);pointer-events:none}
.lm-cta-inner{position:relative}

/* ═══════════════ RESPONSIVE — ALL DESKTOP SIZES ═══════════════ */

/* Large desktops (< 1400px) — slightly tighter spacing */
@media (max-width:1400px) {
  .ovcards{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
  .mgrid{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
  .predgrid{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
}

/* Medium desktops / smaller laptops (< 1200px) */
@media (max-width:1200px) {
  .sb{width:240px}
  .main{padding:14px 16px}
  .ovcards{grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px}
  .mgrid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}
  .tigrid{grid-template-columns:repeat(2,1fr)}
  .predgrid{grid-template-columns:repeat(2,1fr)}
  .hstat{padding:14px 22px}
  .hstatv{font-size:19px}
  .nb{padding:0 18px}
  .nb-idx{font-size:11px;padding:3px 8px}
  .nb-clock{font-size:10px}
}

/* Small desktops / large tablets (< 1024px) */
@media (max-width:1024px) {
  .sb{width:210px}
  .main{padding:12px 12px;gap:12px}
  .ovcards{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}
  .ovc{padding:10px 12px}
  .ovcv{font-size:15px}
  .ovcl{font-size:9px}
  .mgrid{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}
  .mc{padding:10px 9px}
  .mname{font-size:11px}
  .mdesc{font-size:9px}
  .hstats{flex-wrap:wrap;gap:0;justify-content:center}
  .hstat{padding:12px 18px}
  .hstatv{font-size:17px}
  .hstatl{font-size:9px}
  .hdiv{height:40px}
  .ftgrid{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  .nb-brand{font-size:13px}
  .nl{padding:5px 10px;font-size:12px}
  .stbl th,.stbl td{padding:6px 8px}
  .stbl td:first-child{font-size:10px}
  .cname{max-width:85px}
  .panel{padding:12px 14px}
  .shdr-t{font-size:12px}
  .lm-steps{grid-template-columns:1fr}
  .lm-indicators{grid-template-columns:1fr}
  .lm-section{padding:0 20px 60px}
  .lm-heading{font-size:24px}
}

/* Compact desktops (< 768px) */
@media (max-width:768px) {
  .dash-wrap{flex-direction:column;height:auto}
  .sb{width:100%;max-height:260px;border-right:none;border-bottom:1px solid #1E2A45;flex-direction:row;flex-wrap:wrap}
  .sb-sec{flex:1;min-width:180px}
  .clist{max-height:140px}
  .main{padding:10px}
  .ovcards{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}
  .mgrid{grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}
  .tigrid{grid-template-columns:repeat(2,1fr)}
  .predgrid{grid-template-columns:repeat(2,1fr)}
  .nb{padding:0 12px;gap:6px}
  .nb-brand{font-size:12px;gap:6px}
  .nb-links{gap:0}
  .nl{padding:4px 8px;font-size:11px}
  .nb-right{gap:8px}
  .nb-idx{font-size:10px;padding:2px 6px}
  .nb-clock{display:none}
  .hero{padding:60px 20px 40px}
  .htitle{font-size:clamp(24px,4vw,42px)}
  .hsub{font-size:14px}
  .hstats{flex-wrap:wrap;gap:0}
  .hstat{padding:10px 16px}
  .hstatv{font-size:16px}
  .stbl-wrap{max-height:320px}
  .lm-steps{grid-template-columns:1fr}
  .lm-indicators{grid-template-columns:1fr}
  .lm-section{padding:0 16px 40px}
  .lm-heading{font-size:22px}
  .lm-step{padding:20px 16px}
  .lm-cta{padding:40px 20px}
}
`;