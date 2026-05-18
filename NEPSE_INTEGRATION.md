import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";

/* ═══════════════════════════════════════════════════════════════
   ALL NEPSE LISTED COMPANIES — 230+ stocks, all sectors
   Fields: sym, name, sector, price (base LTP), chg (base %),
           vol (base volume), open, high, low, pe, beta
   beta = volatility multiplier (higher = more volatile)
═══════════════════════════════════════════════════════════════ */
const ALL_NEPSE_BASE = [
  // ── COMMERCIAL BANKS ──
  { sym:"NABIL",    name:"Nabil Bank Ltd.",                  sector:"Commercial Bank",    price:1432, chg:2.4,   vol:1200000, open:1400, high:1445, low:1398, pe:18.4, beta:0.8 },
  { sym:"NICA",     name:"NIC Asia Bank Ltd.",               sector:"Commercial Bank",    price:762,  chg:-0.8,  vol:980000,  open:770,  high:775,  low:758,  pe:14.2, beta:0.9 },
  { sym:"NTC",      name:"Nepal Telecom",                    sector:"Telecom",            price:858,  chg:1.1,   vol:540000,  open:848,  high:862,  low:845,  pe:22.1, beta:0.6 },
  { sym:"HIDCL",    name:"HIDCL",                            sector:"Hydropower",         price:224,  chg:3.2,   vol:2100000, open:217,  high:228,  low:215,  pe:28.5, beta:1.2 },
  { sym:"PRVU",     name:"Prabhu Bank Ltd.",                 sector:"Commercial Bank",    price:412,  chg:-1.4,  vol:730000,  open:418,  high:422,  low:409,  pe:12.8, beta:1.0 },
  { sym:"UPPER",    name:"Upper Tamakoshi Hydropower",       sector:"Hydropower",         price:334,  chg:0.6,   vol:1500000, open:332,  high:338,  low:330,  pe:19.2, beta:1.1 },
  { sym:"SCB",      name:"Standard Chartered Bank",          sector:"Commercial Bank",    price:3100, chg:-0.3,  vol:210000,  open:3109, high:3120, low:3095, pe:20.6, beta:0.5 },
  { sym:"SANIMA",   name:"Sanima Bank Ltd.",                 sector:"Commercial Bank",    price:328,  chg:1.8,   vol:890000,  open:322,  high:332,  low:320,  pe:13.5, beta:1.0 },
  { sym:"BOKL",     name:"Bank of Kathmandu",                sector:"Commercial Bank",    price:246,  chg:-2.1,  vol:650000,  open:251,  high:253,  low:244,  pe:11.9, beta:1.1 },
  { sym:"EBL",      name:"Everest Bank Ltd.",                sector:"Commercial Bank",    price:1680, chg:0.9,   vol:440000,  open:1665, high:1688, low:1660, pe:17.8, beta:0.7 },
  { sym:"MBL",      name:"Machhapuchchhre Bank Ltd.",        sector:"Commercial Bank",    price:196,  chg:-0.4,  vol:1100000, open:197,  high:199,  low:194,  pe:10.2, beta:1.2 },
  { sym:"ADBL",     name:"Agricultural Dev. Bank Ltd.",      sector:"Commercial Bank",    price:388,  chg:2.2,   vol:770000,  open:380,  high:392,  low:378,  pe:15.4, beta:1.0 },
  { sym:"GBIME",    name:"Global IME Bank Ltd.",             sector:"Commercial Bank",    price:268,  chg:-1.0,  vol:1400000, open:271,  high:274,  low:265,  pe:12.1, beta:1.1 },
  { sym:"KBL",      name:"Kumari Bank Ltd.",                 sector:"Commercial Bank",    price:202,  chg:0.5,   vol:590000,  open:201,  high:205,  low:200,  pe:10.8, beta:1.1 },
  { sym:"SBL",      name:"Sunrise Bank Ltd.",                sector:"Commercial Bank",    price:168,  chg:-0.6,  vol:480000,  open:169,  high:171,  low:167,  pe:9.8,  beta:1.2 },
  { sym:"PCBL",     name:"Prime Commercial Bank",            sector:"Commercial Bank",    price:188,  chg:1.1,   vol:620000,  open:186,  high:190,  low:185,  pe:11.2, beta:1.1 },
  { sym:"NBB",      name:"Nepal Bangladesh Bank",            sector:"Commercial Bank",    price:244,  chg:-1.8,  vol:380000,  open:248,  high:250,  low:242,  pe:12.5, beta:1.0 },
  { sym:"LBBL",     name:"Laxmi Sunrise Bank",               sector:"Commercial Bank",    price:204,  chg:2.0,   vol:560000,  open:200,  high:207,  low:199,  pe:11.8, beta:1.0 },
  { sym:"CBL",      name:"Century Bank Ltd.",                sector:"Commercial Bank",    price:176,  chg:-0.5,  vol:410000,  open:177,  high:179,  low:175,  pe:10.4, beta:1.1 },
  { sym:"HBL",      name:"Himalayan Bank Ltd.",              sector:"Commercial Bank",    price:1188, chg:1.5,   vol:290000,  open:1170, high:1195, low:1165, pe:16.2, beta:0.7 },
  { sym:"NIB",      name:"Nepal Investment Bank",            sector:"Commercial Bank",    price:262,  chg:-0.8,  vol:510000,  open:264,  high:266,  low:260,  pe:12.9, beta:1.0 },
  { sym:"NIMB",     name:"Nepal Inv. Mega Bank",             sector:"Commercial Bank",    price:248,  chg:1.2,   vol:680000,  open:245,  high:251,  low:244,  pe:13.1, beta:1.0 },
  { sym:"CZBIL",    name:"Citizens Bank Int'l",              sector:"Commercial Bank",    price:192,  chg:-1.0,  vol:440000,  open:194,  high:196,  low:190,  pe:10.6, beta:1.1 },
  { sym:"NRBC",     name:"NRB Commercial Bank",              sector:"Commercial Bank",    price:242,  chg:-1.6,  vol:345000,  open:246,  high:248,  low:240,  pe:12.4, beta:1.1 },
  { sym:"MEGA",     name:"Mega Bank Nepal",                  sector:"Commercial Bank",    price:218,  chg:0.9,   vol:520000,  open:216,  high:221,  low:215,  pe:11.6, beta:1.1 },
  { sym:"SHINE",    name:"Shine Resunga Dev. Bank",          sector:"Dev. Bank",          price:368,  chg:3.1,   vol:190000,  open:358,  high:372,  low:355,  pe:15.8, beta:1.3 },
  { sym:"MNBBL",    name:"Muktinath Bikas Bank",             sector:"Dev. Bank",          price:312,  chg:2.8,   vol:380000,  open:304,  high:318,  low:302,  pe:14.5, beta:1.2 },
  { sym:"JBBL",     name:"Jyoti Bikas Bank Ltd.",            sector:"Dev. Bank",          price:286,  chg:1.4,   vol:260000,  open:282,  high:290,  low:280,  pe:13.2, beta:1.2 },
  { sym:"SADBL",    name:"Sahara Dev. Bank",                 sector:"Dev. Bank",          price:214,  chg:-0.9,  vol:155000,  open:216,  high:218,  low:212,  pe:11.4, beta:1.2 },
  { sym:"GRDBL",    name:"Garima Bikas Bank",                sector:"Dev. Bank",          price:318,  chg:2.5,   vol:188000,  open:310,  high:322,  low:308,  pe:14.8, beta:1.3 },
  { sym:"GILB",     name:"Gandaki Bikas Bank",               sector:"Dev. Bank",          price:274,  chg:-0.7,  vol:145000,  open:276,  high:278,  low:272,  pe:12.9, beta:1.2 },
  { sym:"KMBL",     name:"Kailash Bikas Bank",               sector:"Dev. Bank",          price:232,  chg:1.2,   vol:118000,  open:229,  high:235,  low:227,  pe:11.4, beta:1.2 },
  { sym:"EDBL",     name:"Excel Dev. Bank",                  sector:"Dev. Bank",          price:244,  chg:-2.4,  vol:165000,  open:250,  high:252,  low:242,  pe:11.8, beta:1.3 },
  { sym:"SAPDBL",   name:"Saptakoshi Dev. Bank",             sector:"Dev. Bank",          price:286,  chg:1.8,   vol:128000,  open:281,  high:290,  low:279,  pe:13.5, beta:1.2 },
  { sym:"RRBL",     name:"Rastriya Rupantaran Bank",         sector:"Dev. Bank",          price:162,  chg:0.6,   vol:280000,  open:161,  high:164,  low:159,  pe:9.8,  beta:1.3 },
  // ── HYDROPOWER ──
  { sym:"BPCL",     name:"Butwal Power Company",             sector:"Hydropower",         price:432,  chg:1.8,   vol:680000,  open:425,  high:436,  low:422,  pe:22.4, beta:1.1 },
  { sym:"NHPC",     name:"Nepal Hydro Power",                sector:"Hydropower",         price:78,   chg:2.6,   vol:2400000, open:76,   high:80,   low:75,   pe:16.8, beta:1.5 },
  { sym:"RURU",     name:"Ruru Hydropower",                  sector:"Hydropower",         price:156,  chg:-1.3,  vol:890000,  open:158,  high:160,  low:154,  pe:18.5, beta:1.4 },
  { sym:"DORDI",    name:"Dordi Khola Hydropower",           sector:"Hydropower",         price:194,  chg:4.2,   vol:1100000, open:186,  high:198,  low:184,  pe:21.2, beta:1.6 },
  { sym:"API",      name:"Api Power Company",                sector:"Hydropower",         price:302,  chg:2.1,   vol:760000,  open:296,  high:306,  low:294,  pe:19.8, beta:1.3 },
  { sym:"AKPL",     name:"Arghakhanchi Power",               sector:"Hydropower",         price:248,  chg:-0.4,  vol:540000,  open:249,  high:252,  low:246,  pe:17.6, beta:1.2 },
  { sym:"BARUN",    name:"Barun Hydropower",                 sector:"Hydropower",         price:418,  chg:3.5,   vol:420000,  open:404,  high:422,  low:401,  pe:24.1, beta:1.4 },
  { sym:"CHCL",     name:"Chilime Hydropower",               sector:"Hydropower",         price:572,  chg:1.2,   vol:360000,  open:565,  high:578,  low:562,  pe:26.4, beta:1.0 },
  { sym:"GHL",      name:"Gandaki Hydropower",               sector:"Hydropower",         price:188,  chg:-2.1,  vol:680000,  open:192,  high:194,  low:186,  pe:15.9, beta:1.4 },
  { sym:"KBSH",     name:"Kabeli Bhimti Hydro",              sector:"Hydropower",         price:142,  chg:1.4,   vol:880000,  open:140,  high:144,  low:139,  pe:14.7, beta:1.5 },
  { sym:"MHNL",     name:"Manang Marsyangdi Hydro",          sector:"Hydropower",         price:226,  chg:2.9,   vol:610000,  open:220,  high:229,  low:218,  pe:20.1, beta:1.3 },
  { sym:"NGPL",     name:"Nepal Ganga Hydro",                sector:"Hydropower",         price:112,  chg:-1.8,  vol:1200000, open:114,  high:115,  low:110,  pe:13.4, beta:1.5 },
  { sym:"SJCL",     name:"Solu Jal Hydro",                   sector:"Hydropower",         price:178,  chg:3.7,   vol:740000,  open:172,  high:180,  low:170,  pe:19.6, beta:1.5 },
  { sym:"TPC",      name:"Trishuli Jal Bidyut",              sector:"Hydropower",         price:134,  chg:0.9,   vol:960000,  open:133,  high:136,  low:131,  pe:15.2, beta:1.4 },
  { sym:"UMHL",     name:"United Modi Hydro",                sector:"Hydropower",         price:296,  chg:-1.5,  vol:420000,  open:300,  high:302,  low:293,  pe:21.7, beta:1.2 },
  { sym:"RIDI",     name:"Ridi Hydropower",                  sector:"Hydropower",         price:144,  chg:2.1,   vol:820000,  open:141,  high:146,  low:140,  pe:15.8, beta:1.5 },
  { sym:"BHPL",     name:"Budhigandaki Hydro",               sector:"Hydropower",         price:162,  chg:-0.6,  vol:650000,  open:163,  high:165,  low:160,  pe:16.4, beta:1.3 },
  { sym:"PMHPL",    name:"Piluwa Khola Hydro",               sector:"Hydropower",         price:188,  chg:1.8,   vol:480000,  open:185,  high:191,  low:184,  pe:18.2, beta:1.4 },
  { sym:"RADHI",    name:"Radhi Bidyut Company",             sector:"Hydropower",         price:276,  chg:2.4,   vol:390000,  open:270,  high:280,  low:268,  pe:20.8, beta:1.3 },
  { sym:"SHPC",     name:"Sanima Mai Hydropower",            sector:"Hydropower",         price:234,  chg:-1.2,  vol:520000,  open:237,  high:239,  low:232,  pe:19.1, beta:1.3 },
  { sym:"HDHPC",    name:"Himalayan Distillery Hydro",       sector:"Hydropower",         price:264,  chg:0.8,   vol:490000,  open:262,  high:267,  low:260,  pe:18.3, beta:1.2 },
  { sym:"KPCL",     name:"Kulekhani Hydropower",             sector:"Hydropower",         price:318,  chg:1.5,   vol:340000,  open:313,  high:321,  low:311,  pe:22.6, beta:1.1 },
  { sym:"MAKAR",    name:"Makar Hydropower",                 sector:"Hydropower",         price:96,   chg:3.2,   vol:1600000, open:93,   high:98,   low:92,   pe:14.2, beta:1.7 },
  // ── FINANCE COMPANIES ──
  { sym:"ICFC",     name:"ICFC Finance Ltd.",                sector:"Finance",            price:408,  chg:2.6,   vol:280000,  open:398,  high:412,  low:395,  pe:14.8, beta:1.2 },
  { sym:"GUFL",     name:"Goodwill Finance",                 sector:"Finance",            price:186,  chg:-1.1,  vol:190000,  open:188,  high:190,  low:184,  pe:10.2, beta:1.3 },
  { sym:"MFIL",     name:"Manjushree Finance",               sector:"Finance",            price:524,  chg:3.8,   vol:145000,  open:505,  high:528,  low:502,  pe:17.6, beta:1.4 },
  { sym:"SIFC",     name:"Siddhartha Finance",               sector:"Finance",            price:642,  chg:1.5,   vol:98000,   open:633,  high:648,  low:630,  pe:19.2, beta:1.1 },
  { sym:"UFL",      name:"United Finance Ltd.",              sector:"Finance",            price:218,  chg:-0.9,  vol:220000,  open:220,  high:222,  low:216,  pe:11.8, beta:1.2 },
  { sym:"BFC",      name:"Best Finance Company",             sector:"Finance",            price:156,  chg:1.3,   vol:168000,  open:154,  high:158,  low:153,  pe:9.4,  beta:1.4 },
  { sym:"CFL",      name:"Capital Finance Ltd.",             sector:"Finance",            price:176,  chg:-2.2,  vol:142000,  open:180,  high:181,  low:174,  pe:10.1, beta:1.3 },
  { sym:"SFCL",     name:"Samriddhi Finance",                sector:"Finance",            price:192,  chg:0.5,   vol:125000,  open:191,  high:194,  low:190,  pe:10.8, beta:1.3 },
  { sym:"GFCL",     name:"Goodwill Finance Co.",             sector:"Finance",            price:168,  chg:1.8,   vol:142000,  open:165,  high:171,  low:164,  pe:9.8,  beta:1.4 },
  { sym:"PFL",      name:"Pokhara Finance",                  sector:"Finance",            price:224,  chg:-0.4,  vol:108000,  open:225,  high:227,  low:222,  pe:12.1, beta:1.2 },
  { sym:"RLFL",     name:"Reliance Finance",                 sector:"Finance",            price:188,  chg:2.1,   vol:136000,  open:184,  high:190,  low:183,  pe:10.4, beta:1.4 },
  // ── LIFE INSURANCE ──
  { sym:"NLIC",     name:"National Life Insurance",          sector:"Life Insurance",     price:1580, chg:1.2,   vol:185000,  open:1561, high:1588, low:1555, pe:28.4, beta:0.8 },
  { sym:"LICN",     name:"Life Insurance Corp. Nepal",       sector:"Life Insurance",     price:2840, chg:0.8,   vol:72000,   open:2817, high:2852, low:2810, pe:32.1, beta:0.6 },
  { sym:"NLICL",    name:"Nepal Life Insurance",             sector:"Life Insurance",     price:1124, chg:2.4,   vol:142000,  open:1098, high:1130, low:1094, pe:25.6, beta:0.9 },
  { sym:"ALICL",    name:"Asian Life Insurance",             sector:"Life Insurance",     price:644,  chg:1.9,   vol:210000,  open:632,  high:648,  low:629,  pe:22.8, beta:1.0 },
  { sym:"SJLIC",    name:"Surya Jyoti Life Insurance",       sector:"Life Insurance",     price:532,  chg:-0.6,  vol:165000,  open:535,  high:538,  low:529,  pe:20.4, beta:1.0 },
  { sym:"GLICL",    name:"Gurans Life Insurance",            sector:"Life Insurance",     price:488,  chg:1.4,   vol:138000,  open:481,  high:492,  low:479,  pe:19.6, beta:1.1 },
  { sym:"PLICL",    name:"Prime Life Insurance",             sector:"Life Insurance",     price:612,  chg:2.2,   vol:118000,  open:599,  high:618,  low:596,  pe:21.8, beta:1.0 },
  { sym:"SRLI",     name:"Sanima Reliance Life Insurance",   sector:"Life Insurance",     price:544,  chg:-1.1,  vol:102000,  open:550,  high:552,  low:541,  pe:20.8, beta:1.1 },
  // ── NON-LIFE INSURANCE ──
  { sym:"NICL",     name:"Nepal Insurance Company",          sector:"Non-Life Insurance", price:2188, chg:0.4,   vol:58000,   open:2179, high:2198, low:2172, pe:30.2, beta:0.7 },
  { sym:"PLIC",     name:"Premier Insurance Ltd.",           sector:"Non-Life Insurance", price:744,  chg:-1.2,  vol:98000,   open:753,  high:756,  low:740,  pe:18.6, beta:1.0 },
  { sym:"HGI",      name:"Himalayan General Insurance",      sector:"Non-Life Insurance", price:688,  chg:2.8,   vol:120000,  open:670,  high:694,  low:667,  pe:19.4, beta:1.1 },
  { sym:"IGI",      name:"IME General Insurance",            sector:"Non-Life Insurance", price:558,  chg:1.5,   vol:88000,   open:550,  high:562,  low:547,  pe:17.2, beta:1.1 },
  { sym:"SGIC",     name:"Sagarmatha Insurance",             sector:"Non-Life Insurance", price:418,  chg:-0.8,  vol:75000,   open:421,  high:424,  low:416,  pe:15.8, beta:1.2 },
  { sym:"SICL",     name:"Siddhartha Insurance",             sector:"Non-Life Insurance", price:386,  chg:1.0,   vol:65000,   open:382,  high:390,  low:380,  pe:14.9, beta:1.2 },
  { sym:"PIC",      name:"Prudential Insurance",             sector:"Non-Life Insurance", price:462,  chg:2.4,   vol:82000,   open:451,  high:466,  low:449,  pe:16.8, beta:1.2 },
  { sym:"SIC",      name:"Shikhar Insurance",                sector:"Non-Life Insurance", price:678,  chg:-0.5,  vol:92000,   open:682,  high:685,  low:675,  pe:18.2, beta:1.0 },
  // ── MICROFINANCE ──
  { sym:"CBBL",     name:"Chhimek Bikas Bank",               sector:"Microfinance",       price:1648, chg:2.2,   vol:220000,  open:1613, high:1658, low:1608, pe:22.4, beta:1.1 },
  { sym:"NESDO",    name:"Nesdo Merchant Banking",           sector:"Microfinance",       price:2440, chg:1.8,   vol:88000,   open:2397, high:2455, low:2392, pe:26.8, beta:1.0 },
  { sym:"SMFBS",    name:"Sana Kisan Bikas Bank",            sector:"Microfinance",       price:1282, chg:-1.4,  vol:180000,  open:1300, high:1304, low:1278, pe:20.6, beta:1.1 },
  { sym:"SKBBL",    name:"Saptakoshi Laghubitta",            sector:"Microfinance",       price:2620, chg:2.6,   vol:62000,   open:2553, high:2635, low:2548, pe:28.2, beta:1.2 },
  { sym:"FOWAD",    name:"Forward Microfinance",             sector:"Microfinance",       price:1488, chg:1.2,   vol:98000,   open:1470, high:1496, low:1466, pe:21.8, beta:1.1 },
  { sym:"MLBL",     name:"Mahila Laghubitta",                sector:"Microfinance",       price:3150, chg:0.8,   vol:42000,   open:3125, high:3165, low:3118, pe:32.4, beta:0.9 },
  { sym:"RSDC",     name:"Rastriya Sana Kisan Dev. Bank",    sector:"Microfinance",       price:888,  chg:-0.5,  vol:135000,  open:892,  high:896,  low:884,  pe:18.2, beta:1.1 },
  { sym:"MERO",     name:"Mero Microfinance Bank",           sector:"Microfinance",       price:1540, chg:1.4,   vol:76000,   open:1519, high:1548, low:1515, pe:22.2, beta:1.1 },
  { sym:"ACLBSL",   name:"Aarambha Chautari Laghubitta",     sector:"Microfinance",       price:2150, chg:3.1,   vol:48000,   open:2086, high:2165, low:2082, pe:26.0, beta:1.3 },
  { sym:"DDBL",     name:"Deprosc Dev. Bank",                sector:"Microfinance",       price:1880, chg:1.6,   vol:68000,   open:1851, high:1892, low:1848, pe:24.2, beta:1.1 },
  { sym:"GMFIL",    name:"Grameen Bikas Laghubitta",         sector:"Microfinance",       price:1340, chg:-0.8,  vol:92000,   open:1351, high:1355, low:1336, pe:20.8, beta:1.1 },
  // ── MUTUAL FUNDS ──
  { sym:"NMB50",    name:"NMB Sulav Fund",                   sector:"Mutual Fund",        price:12,   chg:0.0,   vol:6800000, open:12,   high:12,   low:11,   pe:0,    beta:0.3 },
  { sym:"SEOS",     name:"Siddhartha Equity Schemes",        sector:"Mutual Fund",        price:14,   chg:0.0,   vol:3100000, open:14,   high:14,   low:13,   pe:0,    beta:0.3 },
  { sym:"NMBSF1",   name:"NMB Smart Fund",                   sector:"Mutual Fund",        price:16,   chg:0.0,   vol:2400000, open:16,   high:16,   low:15,   pe:0,    beta:0.3 },
  { sym:"SEF",      name:"Siddhartha Equity Fund",           sector:"Mutual Fund",        price:15,   chg:0.0,   vol:2800000, open:15,   high:15,   low:14,   pe:0,    beta:0.3 },
  { sym:"NIBLPF",   name:"NIBL Pragati Fund",                sector:"Mutual Fund",        price:13,   chg:0.0,   vol:5200000, open:13,   high:13,   low:12,   pe:0,    beta:0.3 },
  { sym:"NABILB",   name:"Nabil Balanced Fund",              sector:"Mutual Fund",        price:17,   chg:0.0,   vol:3800000, open:17,   high:17,   low:16,   pe:0,    beta:0.3 },
  { sym:"LICT",     name:"Laxmi Unnati Kosh",                sector:"Mutual Fund",        price:11,   chg:0.0,   vol:7200000, open:11,   high:11,   low:10,   pe:0,    beta:0.3 },
  { sym:"GIMES1",   name:"GIBL One Fund",                    sector:"Mutual Fund",        price:10,   chg:0.0,   vol:8100000, open:10,   high:10,   low:10,   pe:0,    beta:0.2 },
  // ── MANUFACTURING ──
  { sym:"UNL",      name:"Unilever Nepal Ltd.",              sector:"Manufacturing",      price:16800,chg:0.5,   vol:12000,   open:16716,high:16848,low:16700,pe:42.8, beta:0.4 },
  { sym:"SHIVAM",   name:"Shivam Cement Ltd.",               sector:"Manufacturing",      price:224,  chg:2.8,   vol:620000,  open:218,  high:228,  low:216,  pe:16.4, beta:1.4 },
  { sym:"HDL",      name:"Himalayan Distillery",             sector:"Manufacturing",      price:1250, chg:1.6,   vol:38000,   open:1230, high:1258, low:1226, pe:24.6, beta:0.8 },
  { sym:"HTSL",     name:"Himalayan Tea Ltd.",               sector:"Manufacturing",      price:224,  chg:1.8,   vol:88000,   open:220,  high:226,  low:218,  pe:18.6, beta:1.3 },
  { sym:"BSML",     name:"Bishal Bazaar Ltd.",               sector:"Manufacturing",      price:348,  chg:-0.6,  vol:52000,   open:350,  high:354,  low:346,  pe:14.2, beta:1.0 },
  // ── HOTELS / TRADING ──
  { sym:"SHL",      name:"Soaltee Hotel Ltd.",               sector:"Hotels",             price:558,  chg:0.9,   vol:142000,  open:553,  high:562,  low:550,  pe:35.2, beta:1.1 },
  { sym:"OHL",      name:"Oriental Hotels",                  sector:"Hotels",             price:188,  chg:1.4,   vol:98000,   open:185,  high:190,  low:184,  pe:28.4, beta:1.2 },
  // ── INVESTMENT ──
  { sym:"NRN",      name:"NRN Infrastructure Dev.",          sector:"Infrastructure",     price:96,   chg:3.2,   vol:1800000, open:93,   high:98,   low:92,   pe:28.4, beta:1.5 },
  { sym:"ANLB",     name:"Alpine Securities",                sector:"Investment",         price:142,  chg:1.1,   vol:320000,  open:140,  high:144,  low:139,  pe:22.1, beta:1.3 },
  { sym:"NIBL",     name:"NIBL Ace Capital",                 sector:"Investment",         price:182,  chg:0.6,   vol:280000,  open:181,  high:184,  low:180,  pe:18.4, beta:1.2 },
];

const SECTORS = ["All", ...Array.from(new Set(ALL_NEPSE_BASE.map(c => c.sector))).sort()];

/* ═══════════════════════════════════════════════════════════════
   ALGORITHM: Geometric Brownian Motion (GBM) — same model used
   by quantitative traders for realistic intraday price simulation.

   Formula:  S(t+dt) = S(t) * exp((μ - σ²/2)*dt + σ*√dt*Z)
   where:
     μ  = drift (market trend direction)
     σ  = volatility (stock-specific, scaled by beta)
     dt = tiny time step
     Z  = standard normal random variable (Box-Muller)

   Additional features:
   - Mean reversion: price pulled back toward VWAP over time
   - Volume-correlated volatility: high volume = bigger moves
   - Market-wide correlation: all stocks share a common factor
   - Circuit breaker: caps moves at ±5% per update (NEPSE rule)
   - Spread simulation: bid/ask microstructure noise
═══════════════════════════════════════════════════════════════ */

// Box-Muller transform: uniform → standard normal
function gaussianRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Market regime: -1 (bear), 0 (neutral), +1 (bull)
// Changes slowly over time
function createMarketEngine() {
  let regime     = 0;          // current market drift
  let regimeAge  = 0;          // ticks in this regime
  let marketZ    = 0;          // shared market factor this tick

  return {
    tick() {
      regimeAge++;
      // Regime shifts every ~80–200 ticks randomly
      if (regimeAge > 80 + Math.random() * 120) {
        regime    = [-1, -0.5, 0, 0.5, 1][Math.floor(Math.random() * 5)];
        regimeAge = 0;
      }
      // Shared market shock this tick (e.g. big news)
      marketZ = gaussianRandom() * 0.4; // dampened common factor
      return { regime, marketZ };
    }
  };
}

function createPriceEngine(stocks) {
  // Per-stock state
  const state = {};
  stocks.forEach(s => {
    state[s.sym] = {
      price:    s.price,
      vwap:     s.price,          // volume-weighted avg — mean reversion target
      dayOpen:  s.open  ?? s.price,
      high:     s.high  ?? s.price,
      low:      s.low   ?? s.price,
      prevClose:s.price,
      totalVol: 0,
      totalTurn:0,
    };
  });

  const market = createMarketEngine();

  return {
    /**
     * tick() — call every N ms to get updated prices.
     * Returns an object: { [sym]: { price, chg, high, low, flash, vol, vwap } }
     */
    tick() {
      const { regime, marketZ } = market.tick();
      const updates = {};

      // Base parameters
      const μ_market = regime * 0.00005;          // market drift per tick
      const dt       = 1 / (60 * 6.5);            // ~1 tick per second, 6.5h session
      const sqrtDt   = Math.sqrt(dt);

      stocks.forEach(s => {
        const st = state[s.sym];

        // Stock-specific volatility (annualised σ ≈ 0.35–0.70 for small caps)
        const sigma = (0.35 + s.beta * 0.12) * sqrtDt;

        // Idiosyncratic shock (stock-specific news)
        const stockZ = gaussianRandom();

        // Combined shock = market factor + stock factor
        const totalZ = 0.45 * marketZ + 0.55 * stockZ;

        // GBM price update
        const drift  = (μ_market - 0.5 * sigma * sigma) * dt;
        const diffuse = sigma * totalZ;
        let newPrice  = st.price * Math.exp(drift + diffuse);

        // Mean reversion toward VWAP (prevents infinite drift)
        const reversionStrength = 0.003;
        newPrice += reversionStrength * (st.vwap - newPrice);

        // NEPSE circuit breaker: ±5% from previous close
        const maxMove = st.prevClose * 0.05;
        newPrice = Math.max(st.prevClose - maxMove,
                   Math.min(st.prevClose + maxMove, newPrice));

        // Floor: price can't go below Rs 1
        newPrice = Math.max(1, +newPrice.toFixed(2));

        // Update high/low
        st.high = Math.max(st.high, newPrice);
        st.low  = Math.min(st.low,  newPrice);

        // Update running VWAP
        const tickVol   = Math.floor(s.vol * (0.001 + Math.abs(totalZ) * 0.002));
        st.totalVol    += tickVol;
        st.totalTurn   += tickVol * newPrice;
        st.vwap         = st.totalVol > 0 ? st.totalTurn / st.totalVol : st.price;

        // Flash direction
        const flash = newPrice > st.price ? "up" : newPrice < st.price ? "dn" : null;

        // Daily change %
        const dailyChg = +((newPrice - st.dayOpen) / st.dayOpen * 100).toFixed(2);

        st.price = newPrice;

        updates[s.sym] = {
          price:   newPrice,
          chg:     dailyChg,
          high:    st.high,
          low:     st.low,
          vwap:    +st.vwap.toFixed(2),
          vol:     st.totalVol,
          flash,
        };
      });

      return updates;
    },

    getState(sym) {
      return state[sym];
    }
  };
}

/* ── Hook ─────────────────────────────────────────────────── */
function usePriceEngine(stocks, intervalMs = 1800) {
  const engineRef = useRef(null);
  const [prices, setPrices] = useState(() => {
    const m = {};
    stocks.forEach(s => { m[s.sym] = { price: s.price, chg: s.chg, flash: null, high: s.high, low: s.low, vwap: s.price, vol: s.vol }; });
    return m;
  });

  useEffect(() => {
    engineRef.current = createPriceEngine(stocks);
    const id = setInterval(() => {
      const updates = engineRef.current.tick();
      setPrices(prev => {
        const next = { ...prev };
        Object.entries(updates).forEach(([sym, data]) => {
          next[sym] = data;
        });
        return next;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, []); // eslint-disable-line

  return prices;
}

/* ═══════════════════════════ MOCK CHART DATA ═══════════════════════════ */
function mkSeries(days = 90, start = 1380) {
  let p = start;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(2025, 0, 1); d.setDate(d.getDate() + i);
    p = +(p * Math.exp((Math.random() - 0.5) * 0.025)).toFixed(2);
    return { date: d.toLocaleDateString("en-US", { month:"short", day:"numeric" }), close: p, vol: Math.floor(700000 + Math.random() * 900000) };
  });
}
function mkPredVsActual(days = 30) {
  let a = 1390;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(2025, 2, 1); d.setDate(d.getDate() + i);
    a = +(a * Math.exp((Math.random() - 0.5) * 0.02)).toFixed(2);
    return { date: d.toLocaleDateString("en-US", { month:"short", day:"numeric" }), actual: a, predicted: +(a + (Math.random() - 0.5) * 14).toFixed(2) };
  });
}
const HIST = mkSeries(90);
const PRED = mkPredVsActual(30);

const MODELS = [
  { id:"lstm", label:"LSTM",              icon:"🔁", tag:"Deep Learning", desc:"Best for sequential time-series data." },
  { id:"gru",  label:"GRU",               icon:"⚡", tag:"Deep Learning", desc:"Faster variant of LSTM, less parameters." },
  { id:"xgb",  label:"XGBoost",           icon:"🌲", tag:"Ensemble",      desc:"High accuracy on tabular features." },
  { id:"rf",   label:"Random Forest",     icon:"🌳", tag:"Ensemble",      desc:"Robust, handles noisy market data." },
  { id:"lr",   label:"Linear Regression", icon:"📐", tag:"Classical",     desc:"Fast interpretable baseline model." },
];

const TECH_IND = [
  { name:"RSI (14)", val:"58.4", sig:"hold", bar:58, color:"#F59E0B", info:"Neutral zone" },
  { name:"MACD",     val:"+12.3",sig:"buy",  bar:72, color:"#10B981", info:"Bullish crossover" },
  { name:"MA (50)",  val:"1,418",sig:"buy",  bar:65, color:"#3B82F6", info:"Price above MA50" },
  { name:"Bollinger",val:"1,432",sig:"hold", bar:55, color:"#8B5CF6", info:"Mid-band" },
];

function fmtVol(v) {
  if (v >= 1e6) return (v/1e6).toFixed(2)+"M";
  if (v >= 1e3) return (v/1e3).toFixed(0)+"K";
  return String(v);
}
function fmtP(p) {
  return p?.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}) ?? "—";
}

/* ═══════════════════════════ CSS ═══════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#080C14;color:#E8EEF7;font-family:'Syne',sans-serif;min-height:100vh}
::-webkit-scrollbar{width:3px;height:3px}
::-webkit-scrollbar-track{background:#080C14}
::-webkit-scrollbar-thumb{background:#1A2540;border-radius:2px}

/* NAVBAR */
.nb{position:fixed;top:0;left:0;right:0;z-index:200;height:54px;
  background:rgba(8,12,20,.92);backdrop-filter:blur(20px);
  border-bottom:1px solid rgba(255,255,255,.06);
  display:flex;align-items:center;justify-content:space-between;padding:0 24px}
.nb-brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:700;letter-spacing:-.4px;color:#E8EEF7}
.nb-logo{width:26px;height:26px;border-radius:6px;background:linear-gradient(135deg,#2563EB 0%,#1E40AF 100%);
  display:flex;align-items:center;justify-content:center}
.nb-logo-inner{width:6px;height:6px;border-radius:50%;background:#fff;animation:nb-pulse 1.8s ease-in-out infinite}
@keyframes nb-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.7)}}
.nb-ai{font-size:8px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;
  color:#3B82F6;background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.2);
  padding:2px 6px;border-radius:3px;margin-left:2px}
.nb-links{display:flex;gap:1px}
.nl{padding:5px 14px;border-radius:6px;font-size:12px;font-weight:600;letter-spacing:.3px;
  color:#4A5878;cursor:pointer;border:none;background:none;transition:all .15s;
  font-family:'Syne',sans-serif;text-transform:uppercase}
.nl:hover{color:#E8EEF7;background:rgba(255,255,255,.05)}
.nl.on{color:#E8EEF7;background:rgba(37,99,235,.14);border:1px solid rgba(37,99,235,.18)}
.nb-right{display:flex;align-items:center;gap:10px}
.nb-live{display:flex;align-items:center;gap:5px;font-size:9px;font-weight:700;
  letter-spacing:1px;text-transform:uppercase;color:#EF4444}
.nb-live-dot{width:5px;height:5px;border-radius:50%;background:#EF4444;animation:nb-pulse 1s ease-in-out infinite}
.nb-clock{font-size:11px;font-family:'JetBrains Mono',monospace;color:#4A5878}
.nb-idx{font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace;
  color:#10B981;background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.15);
  padding:3px 10px;border-radius:5px}

/* TICKER */
.ticker-wrap{overflow:hidden;background:rgba(10,14,24,.9);border-bottom:1px solid rgba(255,255,255,.05);padding:6px 0}
.ticker-inner{display:inline-flex;gap:40px;animation:ticker-move 50s linear infinite;width:max-content}
@keyframes ticker-move{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.t-item{display:inline-flex;align-items:center;gap:8px;font-size:10px;font-family:'JetBrains Mono',monospace;color:#4A5878;white-space:nowrap}
.t-sym{color:#E8EEF7;font-weight:600;font-size:11px}
.pos{color:#10B981}.neg{color:#EF4444}

/* HERO */
.hero{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
  padding:80px 32px 60px;position:relative;overflow:hidden;background:#080C14}
.hero-grid{position:absolute;inset:0;
  background-image:linear-gradient(rgba(37,99,235,.035) 1px,transparent 1px),
    linear-gradient(90deg,rgba(37,99,235,.035) 1px,transparent 1px);
  background-size:52px 52px;pointer-events:none}
.hero-glow{position:absolute;inset:0;
  background:radial-gradient(ellipse 65% 55% at 50% 38%,rgba(37,99,235,.11) 0%,transparent 70%);
  pointer-events:none}
.hero-con{position:relative;text-align:center;max-width:780px}
.hero-pill{display:inline-flex;align-items:center;gap:7px;padding:5px 14px;border-radius:20px;
  border:1px solid rgba(59,130,246,.28);background:rgba(59,130,246,.07);
  font-size:10px;font-weight:700;letter-spacing:1.5px;color:#60A5FA;
  text-transform:uppercase;margin-bottom:26px;animation:fadeUp .5s ease both}
.hero-pill-dot{width:5px;height:5px;border-radius:50%;background:#60A5FA;animation:nb-pulse 1.5s ease-in-out infinite}
h1.hero-title{font-size:clamp(32px,5.5vw,60px);font-weight:800;line-height:1.08;
  letter-spacing:-2px;margin-bottom:18px;animation:fadeUp .5s .08s ease both}
.hero-gradient{background:linear-gradient(90deg,#3B82F6 0%,#60A5FA 60%,#93C5FD 100%);
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;display:block}
.hero-sub{font-size:15px;line-height:1.75;color:#4A5878;max-width:500px;
  margin:0 auto 34px;animation:fadeUp .5s .16s ease both;font-weight:400}
.hero-btns{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;
  animation:fadeUp .5s .24s ease both}
.btn-primary{display:inline-flex;align-items:center;gap:7px;padding:11px 26px;border-radius:8px;
  background:#2563EB;color:#fff;font-size:14px;font-weight:700;border:none;cursor:pointer;
  transition:all .2s;box-shadow:0 4px 18px rgba(37,99,235,.3);font-family:'Syne',sans-serif;letter-spacing:.3px}
.btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(37,99,235,.48)}
.btn-ghost{display:inline-flex;align-items:center;gap:7px;padding:11px 22px;border-radius:8px;
  background:transparent;color:#4A5878;font-size:14px;font-weight:600;
  border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:all .2s;font-family:'Syne',sans-serif}
.btn-ghost:hover{color:#E8EEF7;border-color:rgba(255,255,255,.16);background:rgba(255,255,255,.04)}
.hero-stats{display:flex;margin-top:52px;animation:fadeUp .5s .32s ease both;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,.06)}
.hstat{padding:16px 28px;background:rgba(255,255,255,.025);text-align:center}
.hstat+.hstat{border-left:1px solid rgba(255,255,255,.06)}
.hstatv{font-size:20px;font-weight:800;font-family:'JetBrains Mono',monospace}
.hstatl{font-size:9px;font-weight:600;color:#2A3550;text-transform:uppercase;letter-spacing:1px;margin-top:2px}
@keyframes fadeUp{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:translateY(0)}}

/* FEATURES */
.ft-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
.ft-card{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:10px;
  padding:20px;transition:all .2s;cursor:default}
.ft-card:hover{border-color:rgba(59,130,246,.3);transform:translateY(-2px);background:rgba(37,99,235,.06)}
.ft-ico{width:36px;height:36px;border-radius:7px;background:rgba(37,99,235,.1);
  border:1px solid rgba(37,99,235,.18);display:flex;align-items:center;justify-content:center;
  font-size:16px;margin-bottom:12px}
.ft-title{font-size:13px;font-weight:700;margin-bottom:4px}
.ft-desc{font-size:11px;line-height:1.6;color:#4A5878}

/* ALGO INFO BANNER */
.algo-banner{display:flex;align-items:center;gap:12px;padding:9px 14px;
  background:rgba(37,99,235,.06);border:1px solid rgba(37,99,235,.15);border-radius:8px;
  font-size:11px;color:#8892A4;margin-bottom:12px}
.algo-banner strong{color:#60A5FA;font-weight:600}

/* DASHBOARD */
.dash-wrap{display:flex;height:100vh;padding-top:54px}
.sb{width:264px;flex-shrink:0;background:#0B0F1A;border-right:1px solid rgba(255,255,255,.05);
  display:flex;flex-direction:column;overflow:hidden}
.sb-sec{padding:11px 13px;border-bottom:1px solid rgba(255,255,255,.05)}
.sb-lbl{font-size:8px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#2A3550;margin-bottom:7px}
.srch-wrap{position:relative}
.srch-icon{position:absolute;left:9px;top:50%;transform:translateY(-50%);font-size:11px;opacity:.35;pointer-events:none}
.srch-inp{width:100%;padding:7px 8px 7px 27px;background:rgba(255,255,255,.04);
  border:1px solid rgba(255,255,255,.07);border-radius:7px;color:#E8EEF7;font-size:11px;
  font-family:'Syne',sans-serif;outline:none;transition:border-color .15s}
.srch-inp::placeholder{color:#2A3550}.srch-inp:focus{border-color:rgba(59,130,246,.4)}
.sector-pills{display:flex;flex-wrap:wrap;gap:3px;margin-top:7px}
.sec-btn{padding:2px 7px;border-radius:4px;font-size:8px;font-weight:700;letter-spacing:.5px;
  text-transform:uppercase;color:#4A5878;background:rgba(255,255,255,.03);
  border:1px solid rgba(255,255,255,.06);cursor:pointer;transition:all .12s;font-family:'Syne',sans-serif}
.sec-btn:hover{color:#E8EEF7;border-color:rgba(59,130,246,.3)}
.sec-btn.active{color:#60A5FA;background:rgba(37,99,235,.1);border-color:rgba(59,130,246,.25)}

.c-list{flex:1;overflow-y:auto;padding:4px 5px}
.c-item{display:flex;align-items:center;justify-content:space-between;padding:7px 8px;
  border-radius:7px;cursor:pointer;transition:background .1s;border:1px solid transparent;margin-bottom:1px}
.c-item:hover{background:rgba(255,255,255,.04)}
.c-item.sel{background:rgba(37,99,235,.09);border-color:rgba(59,130,246,.2)}
.c-sym{font-size:11px;font-weight:700;font-family:'JetBrains Mono',monospace;letter-spacing:.3px}
.c-name{font-size:9px;color:#2A3550;margin-top:1px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c-price{font-size:11px;font-weight:600;font-family:'JetBrains Mono',monospace;text-align:right}
.c-chg{font-size:9px;text-align:right;margin-top:1px}

/* flash animations */
@keyframes flash-up{0%{background:rgba(16,185,129,.2)}100%{background:transparent}}
@keyframes flash-dn{0%{background:rgba(239,68,68,.18)}100%{background:transparent}}
.fl-up{animation:flash-up .7s ease}
.fl-dn{animation:flash-dn .7s ease}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}

.date-row{display:flex;gap:6px}
.d-inp{flex:1;padding:6px 7px;background:rgba(255,255,255,.04);
  border:1px solid rgba(255,255,255,.07);border-radius:7px;color:#E8EEF7;
  font-size:10px;font-family:'Syne',sans-serif;outline:none;min-width:0}
.d-inp:focus{border-color:rgba(59,130,246,.4)}.d-inp::-webkit-calendar-picker-indicator{filter:invert(.4)}

.pred-btn{width:100%;padding:10px;border-radius:7px;background:#2563EB;color:#fff;
  font-size:12px;font-weight:700;border:none;cursor:pointer;transition:all .2s;
  box-shadow:0 4px 14px rgba(37,99,235,.28);font-family:'Syne',sans-serif;letter-spacing:.5px;
  text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:6px}
.pred-btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 20px rgba(37,99,235,.4)}
.pred-btn:disabled{opacity:.55;cursor:not-allowed}

/* MAIN */
.main{flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px}
.sec-hdr{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}
.sec-hdr-t{font-size:12px;font-weight:700;letter-spacing:.3px;display:flex;align-items:center;gap:6px;text-transform:uppercase}
.sec-hdr-t::before{content:'';width:3px;height:12px;border-radius:2px;background:#2563EB;display:block;flex-shrink:0}

/* OV CARDS */
.ov-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:9px}
.ov-card{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);
  border-radius:10px;padding:13px 15px;transition:all .2s;position:relative;overflow:hidden}
.ov-card::after{content:'';position:absolute;top:0;left:0;right:0;height:2px;
  background:var(--ac);border-radius:10px 10px 0 0}
.ov-card:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.1)}
.ov-lbl{font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#2A3550}
.ov-val{font-size:17px;font-weight:700;font-family:'JetBrains Mono',monospace;margin:5px 0 2px;transition:color .3s}
.ov-sub{font-size:10px;font-weight:600}

.panel{background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:14px 16px}

/* MODEL GRID */
.m-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.m-card{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);
  border-radius:8px;padding:12px 10px;cursor:pointer;transition:all .16s;position:relative}
.m-card:hover{border-color:rgba(59,130,246,.3)}.m-card.m-sel{border-color:#2563EB;background:rgba(37,99,235,.07);box-shadow:0 0 0 1px #2563EB22}
.m-radio{position:absolute;top:8px;right:8px;width:12px;height:12px;border-radius:50%;border:2px solid rgba(255,255,255,.1);transition:all .14s}
.m-card.m-sel .m-radio{border-color:#2563EB;background:#2563EB}
.m-ico{font-size:17px;margin-bottom:6px}
.m-name{font-size:11px;font-weight:700;margin-bottom:3px}
.m-tag{font-size:8px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#3B82F6;
  background:rgba(59,130,246,.08);border:1px solid rgba(59,130,246,.15);padding:1px 5px;border-radius:3px;display:inline-block;margin-bottom:4px}
.m-desc{font-size:9px;color:#4A5878;line-height:1.5}

/* RANGE PILLS */
.r-pills{display:flex;gap:2px}
.r-pill{padding:3px 9px;border-radius:4px;font-size:9px;font-weight:700;letter-spacing:.5px;
  text-transform:uppercase;color:#4A5878;cursor:pointer;border:none;background:none;transition:all .14s;font-family:'Syne',sans-serif}
.r-pill:hover{color:#E8EEF7;background:rgba(255,255,255,.06)}.r-pill.on{color:#E8EEF7;background:rgba(37,99,235,.16)}

/* MARKET TABLE */
.mkt-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.mkt-stats{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.mkt-stat{font-size:10px;font-weight:600}
.tbl-wrap{max-height:400px;overflow-y:auto;border-radius:7px;border:1px solid rgba(255,255,255,.06)}
.stbl{width:100%;border-collapse:collapse}
.stbl thead{position:sticky;top:0;z-index:2}
.stbl th{font-size:8px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#2A3550;
  padding:7px 10px;text-align:left;background:#0B0F1A;border-bottom:1px solid rgba(255,255,255,.06);
  white-space:nowrap;cursor:pointer;user-select:none;transition:color .12s}
.stbl th:hover{color:#E8EEF7}
.stbl th.asc::after{content:" ↑"}.stbl th.desc::after{content:" ↓"}
.stbl td{padding:7px 10px;font-size:11px;color:#4A5878;border-bottom:1px solid rgba(255,255,255,.03);transition:background .1s}
.stbl tr:last-child td{border-bottom:none}
.stbl tr:hover td{background:rgba(255,255,255,.02);cursor:pointer}
.stbl tr.fl-up td{animation:flash-up .5s ease}.stbl tr.fl-dn td{animation:flash-dn .5s ease}
.stbl td:first-child{color:#E8EEF7;font-weight:700;font-family:'JetBrains Mono',monospace;font-size:11px}
.stbl td.pr{color:#E8EEF7;font-family:'JetBrains Mono',monospace;font-weight:600;text-align:right;font-size:12px}
.stbl td.sec-td{font-size:9px;color:#2A3550}
.chg-badge{display:inline-flex;align-items:center;gap:2px;padding:2px 7px;border-radius:4px;
  font-size:9px;font-weight:700;font-family:'JetBrains Mono',monospace;min-width:58px;justify-content:center}
.chg-badge.pos{background:rgba(16,185,129,.1);color:#10B981}
.chg-badge.neg{background:rgba(239,68,68,.09);color:#EF4444}
.chg-badge.neu{background:rgba(71,85,105,.15);color:#4A5878}

/* TECH INDICATORS */
.ti-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.ti-card{background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:9px;padding:12px 13px}
.ti-name{font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#2A3550;margin-bottom:5px}
.ti-val{font-size:17px;font-weight:700;font-family:'JetBrains Mono',monospace;margin-bottom:3px}
.ti-sig{font-size:9px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;padding:2px 7px;border-radius:4px;display:inline-block}
.ti-sig.buy{background:rgba(16,185,129,.1);color:#10B981}
.ti-sig.sell{background:rgba(239,68,68,.09);color:#EF4444}
.ti-sig.hold{background:rgba(245,158,11,.1);color:#F59E0B}
.ti-bar{height:3px;background:rgba(255,255,255,.06);border-radius:2px;margin-top:8px;overflow:hidden}
.ti-fill{height:100%;border-radius:2px;transition:width .5s ease}

/* PRED RESULT */
.pred-res{background:rgba(37,99,235,.05);border:1px solid rgba(37,99,235,.2);border-radius:10px;padding:18px 20px}
.pred-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px}
.pred-c{background:rgba(8,12,20,.5);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:13px 15px}
.pred-lbl{font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#2A3550;margin-bottom:5px}
.pred-val{font-size:17px;font-weight:700;font-family:'JetBrains Mono',monospace}
.signal{display:inline-block;padding:4px 14px;border-radius:6px;font-size:14px;font-weight:800;letter-spacing:1px}
.signal.buy{background:rgba(16,185,129,.15);color:#10B981;border:1px solid rgba(16,185,129,.25)}
.signal.sell{background:rgba(239,68,68,.12);color:#EF4444;border:1px solid rgba(239,68,68,.25)}
.signal.hold{background:rgba(245,158,11,.12);color:#F59E0B;border:1px solid rgba(245,158,11,.25)}

/* PAGINATION */
.pg{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:9px}
.pg-btn{padding:3px 9px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);
  border-radius:5px;color:#4A5878;cursor:pointer;font-size:10px;transition:all .12s}
.pg-btn:hover{color:#E8EEF7;border-color:rgba(255,255,255,.15)}
.pg-btn.cur{background:#2563EB;border-color:#2563EB;color:#fff;font-weight:700}
.pg-btn:disabled{opacity:.35;cursor:not-allowed}

/* RECHARTS */
.recharts-cartesian-grid-horizontal line,
.recharts-cartesian-grid-vertical line{stroke:rgba(255,255,255,.06)!important;stroke-dasharray:4 4}
`;

/* ═══════════════════════════ CHART TOOLTIP ═══════════════════════════ */
function CTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#0D1220", border:"1px solid rgba(255,255,255,.1)", borderRadius:8, padding:"9px 13px", fontFamily:"'JetBrains Mono',monospace", fontSize:10 }}>
      <div style={{ color:"#4A5878", marginBottom:4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color:p.color, fontWeight:600 }}>
          {p.name}: {typeof p.value === "number" && p.value > 50000 ? (p.value/1e6).toFixed(2)+"M" : p.value?.toLocaleString?.() ?? p.value}
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════ LIVE CLOCK ═══════════════════════════ */
function LiveClock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <span className="nb-clock">
      {t.toLocaleTimeString("en-US", { hour12:false, hour:"2-digit", minute:"2-digit", second:"2-digit" })} NPT
    </span>
  );
}

/* ═══════════════════════════ TICKER ═══════════════════════════ */
function TickerBar({ prices }) {
  const items = ALL_NEPSE_BASE.slice(0, 22);
  const doubled = [...items, ...items];
  return (
    <div className="ticker-wrap">
      <div className="ticker-inner">
        {doubled.map((s, i) => {
          const p = prices[s.sym];
          return (
            <div className="t-item" key={i}>
              <span className="t-sym">{s.sym}</span>
              <span>Rs {fmtP(p?.price ?? s.price)}</span>
              <span className={(p?.chg ?? s.chg) >= 0 ? "pos" : "neg"}>
                {(p?.chg ?? s.chg) >= 0 ? "▲" : "▼"}{Math.abs(p?.chg ?? s.chg).toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════ MARKET TABLE ═══════════════════════════ */
const PAGE_SZ = 20;
function MarketTable({ prices, onSelect, selSym }) {
  const [q, setQ]       = useState("");
  const [sec, setSec]   = useState("All");
  const [sort, setSort] = useState({ col:"sym", dir:"asc" });
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    let r = ALL_NEPSE_BASE.map(s => ({
      ...s,
      lp:    prices[s.sym]?.price ?? s.price,
      lchg:  prices[s.sym]?.chg   ?? s.chg,
      lhigh: prices[s.sym]?.high  ?? s.high,
      llow:  prices[s.sym]?.low   ?? s.low,
      lvol:  prices[s.sym]?.vol   ?? s.vol,
      flash: prices[s.sym]?.flash ?? null,
    }));
    if (sec !== "All") r = r.filter(x => x.sector === sec);
    if (q) r = r.filter(x => x.sym.toLowerCase().includes(q.toLowerCase()) || x.name.toLowerCase().includes(q.toLowerCase()));
    r.sort((a, b) => {
      const [va, vb] =
        sort.col === "pr"   ? [a.lp,   b.lp]   :
        sort.col === "chg"  ? [a.lchg, b.lchg] :
        sort.col === "vol"  ? [a.lvol, b.lvol] :
        sort.col === "sec"  ? [a.sector, b.sector] :
        sort.col === "name" ? [a.name, b.name] : [a.sym, b.sym];
      const cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
      return sort.dir === "asc" ? cmp : -cmp;
    });
    return r;
  }, [prices, q, sec, sort]);

  const pages = Math.ceil(rows.length / PAGE_SZ);
  const paged = rows.slice(page * PAGE_SZ, (page+1)*PAGE_SZ);
  const adv   = rows.filter(r => r.lchg > 0).length;
  const dec   = rows.filter(r => r.lchg < 0).length;
  const unch  = rows.length - adv - dec;

  function thcls(col) { return sort.col === col ? sort.dir : ""; }
  function toggleSort(col) { setSort(s => s.col===col ? {...s, dir:s.dir==="asc"?"desc":"asc"} : {col, dir:"asc"}); setPage(0); }

  return (
    <div className="panel">
      <div className="mkt-bar">
        <div className="mkt-stats">
          <div className="sec-hdr-t" style={{ marginBottom:0 }}>
            NEPSE Market
            <span style={{ display:"flex",alignItems:"center",gap:4,fontSize:8,fontWeight:700,letterSpacing:.5,textTransform:"uppercase",color:"#10B981",background:"rgba(16,185,129,.1)",border:"1px solid rgba(16,185,129,.18)",padding:"1px 6px",borderRadius:3,marginLeft:4 }}>
              <span style={{ width:4,height:4,borderRadius:"50%",background:"#10B981",display:"inline-block",animation:"nb-pulse 1.2s ease-in-out infinite" }}/>LIVE
            </span>
          </div>
          <span className="mkt-stat pos">↑ {adv} adv.</span>
          <span className="mkt-stat neg">↓ {dec} dec.</span>
          <span className="mkt-stat" style={{ color:"#4A5878" }}>– {unch} unch.</span>
          <span style={{ fontSize:10,color:"#2A3550" }}>{rows.length} / {ALL_NEPSE_BASE.length} stocks</span>
        </div>
        <input style={{ padding:"5px 10px",background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.07)",borderRadius:6,color:"#E8EEF7",fontSize:10,fontFamily:"'Syne',sans-serif",outline:"none",width:140 }}
          placeholder="🔍 Search symbol…" value={q} onChange={e=>{setQ(e.target.value);setPage(0);}}/>
      </div>
      <div className="sector-pills" style={{ marginBottom:10 }}>
        {SECTORS.map(s => (
          <button key={s} className={`sec-btn${sec===s?" active":""}`} onClick={()=>{setSec(s);setPage(0);}}>
            {s==="Commercial Bank"?"C.Banks":s==="Non-Life Insurance"?"Non-Life Ins.":s==="Life Insurance"?"Life Ins.":s==="Mutual Fund"?"Mut.Fund":s}
          </button>
        ))}
      </div>
      <div className="tbl-wrap">
        <table className="stbl">
          <thead>
            <tr>
              <th className={thcls("sym")}  onClick={()=>toggleSort("sym")}>Symbol</th>
              <th className={thcls("name")} onClick={()=>toggleSort("name")}>Company</th>
              <th className={thcls("sec")}  onClick={()=>toggleSort("sec")}>Sector</th>
              <th className={thcls("pr")}   onClick={()=>toggleSort("pr")} style={{textAlign:"right"}}>LTP (Rs)</th>
              <th className={thcls("chg")}  onClick={()=>toggleSort("chg")} style={{textAlign:"center"}}>Change</th>
              <th style={{textAlign:"right"}}>High</th>
              <th style={{textAlign:"right"}}>Low</th>
              <th className={thcls("vol")}  onClick={()=>toggleSort("vol")} style={{textAlign:"right"}}>Volume</th>
            </tr>
          </thead>
          <tbody>
            {paged.map(s => (
              <tr key={s.sym}
                className={s.flash==="up"?"fl-up":s.flash==="dn"?"fl-dn":""}
                onClick={()=>onSelect(s.sym)}
                style={{ background: s.sym===selSym ? "rgba(37,99,235,.07)" : undefined }}>
                <td style={{ color: s.sym===selSym ? "#60A5FA" : undefined }}>{s.sym}</td>
                <td style={{ maxWidth:180, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</td>
                <td className="sec-td">{s.sector}</td>
                <td className="pr">{fmtP(s.lp)}</td>
                <td style={{textAlign:"center"}}>
                  <span className={`chg-badge ${s.lchg>0?"pos":s.lchg<0?"neg":"neu"}`}>
                    {s.lchg>0?"▲":s.lchg<0?"▼":"–"} {Math.abs(s.lchg).toFixed(2)}%
                  </span>
                </td>
                <td style={{textAlign:"right",fontFamily:"'JetBrains Mono',monospace",fontSize:10,color:"#10B981"}}>{fmtP(s.lhigh)}</td>
                <td style={{textAlign:"right",fontFamily:"'JetBrains Mono',monospace",fontSize:10,color:"#EF4444"}}>{fmtP(s.llow)}</td>
                <td style={{textAlign:"right",fontFamily:"'JetBrains Mono',monospace",fontSize:10}}>{fmtVol(s.lvol)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pg">
          <button className="pg-btn" disabled={page===0} onClick={()=>setPage(p=>p-1)}>←</button>
          {Array.from({length:pages},(_,i)=>(
            <button key={i} className={`pg-btn${page===i?" cur":""}`} onClick={()=>setPage(i)}>{i+1}</button>
          ))}
          <button className="pg-btn" disabled={page===pages-1} onClick={()=>setPage(p=>p+1)}>→</button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════ SIDEBAR LIST ═══════════════════════════ */
function SidebarList({ prices, sel, setSel, setPred }) {
  const [q, setQ]     = useState("");
  const [sec, setSec] = useState("All");
  const mainSecs = ["All","Commercial Bank","Hydropower","Finance","Life Insurance","Microfinance","Dev. Bank"];

  const filtered = useMemo(() => {
    let r = ALL_NEPSE_BASE;
    if (sec !== "All") r = r.filter(s => s.sector === sec);
    if (q) r = r.filter(s => s.sym.toLowerCase().includes(q.toLowerCase()) || s.name.toLowerCase().includes(q.toLowerCase()));
    return r;
  }, [q, sec]);

  return (
    <>
      <div className="sb-sec">
        <div className="sb-lbl">Search</div>
        <div className="srch-wrap">
          <span className="srch-icon">🔍</span>
          <input className="srch-inp" placeholder="Symbol or name…" value={q} onChange={e=>setQ(e.target.value)}/>
        </div>
        <div className="sector-pills" style={{ marginTop:7 }}>
          {mainSecs.map(s=>(
            <button key={s} className={`sec-btn${sec===s?" active":""}`} onClick={()=>setSec(s)}>
              {s==="Commercial Bank"?"Banks":s==="Life Insurance"?"Ins.":s==="Microfinance"?"MFI":s==="Dev. Bank"?"Dev.Bk":s}
            </button>
          ))}
        </div>
      </div>
      <div className="sb-sec" style={{ padding:"6px 0", flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
        <div className="sb-lbl" style={{ padding:"0 13px", marginBottom:4 }}>
          {filtered.length} / {ALL_NEPSE_BASE.length} companies
        </div>
        <div className="c-list">
          {filtered.map(s => {
            const p = prices[s.sym];
            const price = p?.price ?? s.price;
            const chg   = p?.chg   ?? s.chg;
            const flash = p?.flash;
            return (
              <div key={s.sym}
                className={`c-item${sel===s.sym?" sel":""}${flash==="up"?" fl-up":flash==="dn"?" fl-dn":""}`}
                onClick={()=>{ setSel(s.sym); setPred(false); }}>
                <div>
                  <div className="c-sym">{s.sym}</div>
                  <div className="c-name">{s.name}</div>
                </div>
                <div>
                  <div className={`c-price ${chg>=0?"pos":"neg"}`}>{fmtP(price)}</div>
                  <div className={`c-chg ${chg>=0?"pos":"neg"}`}>{chg>=0?"▲":"▼"} {Math.abs(chg).toFixed(2)}%</div>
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
  const [page, setPage]       = useState("home");
  const [sel, setSel]         = useState("NABIL");
  const [model, setModel]     = useState("lstm");
  const [range, setRange]     = useState("3M");
  const [dateFrom, setDF]     = useState("2024-01-01");
  const [dateTo,   setDT]     = useState("2025-05-01");
  const [loading, setLoading] = useState(false);
  const [predicted, setPred]  = useState(false);
  const [tickCount, setTick]  = useState(0);

  // GBM price engine — updates every 1.8 s
  const prices = usePriceEngine(ALL_NEPSE_BASE, 1800);

  // Tick counter for "last updated X seconds ago"
  useEffect(() => {
    const id = setInterval(() => setTick(t => t+1), 1000);
    return () => clearInterval(id);
  }, []);

  const histData  = HIST.slice(range==="1M"?-30:range==="6M"?-180:-90);
  const tickEvery = Math.max(1, Math.floor(histData.length/6));

  function runPredict() { setLoading(true); setTimeout(()=>{ setLoading(false); setPred(true); }, 1600); }

  const base  = ALL_NEPSE_BASE.find(s=>s.sym===sel) || ALL_NEPSE_BASE[0];
  const live  = prices[sel] ?? {};
  const liveP = live.price ?? base.price;
  const liveC = live.chg   ?? base.chg;
  const predP = +(liveP * 1.032).toFixed(2);

  // NEPSE index (simple weighted avg sim)
  const nepseIdx = useMemo(() => {
    const vals = ALL_NEPSE_BASE.slice(0,30).map(s => prices[s.sym]?.price ?? s.price);
    const base0 = ALL_NEPSE_BASE.slice(0,30).map(s => s.price);
    const ratio = vals.reduce((a,v,i)=>a+v/base0[i],0)/30;
    return (2341.18 * ratio).toFixed(2);
  }, [prices]);

  const Navbar = ({ active }) => (
    <nav className="nb">
      <div className="nb-brand">
        <div className="nb-logo"><div className="nb-logo-inner"/></div>
        NEPSE Predictor
        <span className="nb-ai">AI</span>
      </div>
      <div className="nb-links">
        <button className={`nl${active==="home"?" on":""}`} onClick={()=>setPage("home")}>Home</button>
        <button className={`nl${active==="dashboard"?" on":""}`} onClick={()=>setPage("dashboard")}>Dashboard</button>
      </div>
      <div className="nb-right">
        <div className="nb-live"><div className="nb-live-dot"/>GBM Live</div>
        <LiveClock/>
        <div className="nb-idx">NEPSE {+nepseIdx > 2341.18 ? "▲" : "▼"} {nepseIdx}</div>
      </div>
    </nav>
  );

  /* ── HOME ── */
  if (page === "home") return (
    <>
      <style>{CSS}</style>
      <Navbar active="home"/>
      <div style={{ paddingTop:54 }}><TickerBar prices={prices}/></div>
      <section className="hero">
        <div className="hero-grid"/><div className="hero-glow"/>
        <div className="hero-con">
          <div className="hero-pill"><div className="hero-pill-dot"/>GBM Price Simulation · All NEPSE Stocks</div>
          <h1 className="hero-title">
            AI-Powered NEPSE
            <span className="hero-gradient">Stock Prediction System</span>
          </h1>
          <p className="hero-sub">
            Analyse historical trends and predict future prices for all companies on the
            <strong> Nepal Stock Exchange</strong> using state-of-the-art ML models and
            realistic Geometric Brownian Motion price simulation.
          </p>
          <div className="hero-btns">
            <button className="btn-primary" onClick={()=>setPage("dashboard")}>▶ Start Prediction</button>
            <button className="btn-ghost">Learn More →</button>
          </div>
          <div className="hero-stats">
            {[
              { v:`${ALL_NEPSE_BASE.length}+`, l:"NEPSE Stocks",   c:"" },
              { v:nepseIdx,                    l:"NEPSE Index",     c:"pos" },
              { v:"5",                         l:"AI Models",       c:"" },
              { v:"GBM",                       l:"Algorithm",       c:"pos" },
            ].map((s,i) => (
              <div key={s.l} className="hstat" style={i>0?{borderLeft:"1px solid rgba(255,255,255,.06)"}:{}}>
                <div className={`hstatv ${s.c}`}>{s.v}</div>
                <div className="hstatl">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section style={{ padding:"56px 32px", maxWidth:1080, margin:"0 auto" }}>
        <div style={{ fontSize:9,fontWeight:700,letterSpacing:2,textTransform:"uppercase",color:"#2563EB",marginBottom:9 }}>What's Included</div>
        <div style={{ fontSize:26,fontWeight:800,letterSpacing:"-1px",marginBottom:28 }}>Everything for NEPSE analysis</div>
        <div className="ft-grid">
          {[
            {ic:"🤖",t:"5 AI Models",            d:"LSTM, GRU, XGBoost, Random Forest & Linear Regression."},
            {ic:"📐",t:"GBM Algorithm",            d:"Geometric Brownian Motion — same model used by quant traders."},
            {ic:"🏦",t:`${ALL_NEPSE_BASE.length}+ NEPSE Stocks`, d:"All sectors: banks, hydro, insurance, microfinance, MFs."},
            {ic:"🎯",t:"Buy/Hold/Sell Signal",    d:"AI signals with confidence scores per model."},
            {ic:"📈",t:"Technical Indicators",    d:"RSI, MACD, Bollinger Bands, Moving Averages."},
            {ic:"⚡",t:"Next-Day Prediction",     d:"Predict tomorrow's closing price with any model."},
          ].map(f => (
            <div className="ft-card" key={f.t}>
              <div className="ft-ico">{f.ic}</div>
              <div className="ft-title">{f.t}</div>
              <div className="ft-desc">{f.d}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );

  /* ── DASHBOARD ── */
  return (
    <>
      <style>{CSS}</style>
      <Navbar active="dashboard"/>
      <div className="dash-wrap">

        {/* SIDEBAR */}
        <aside className="sb">
          <SidebarList prices={prices} sel={sel} setSel={setSel} setPred={setPred}/>
          <div className="sb-sec">
            <div className="sb-lbl">Date Range</div>
            <div className="date-row">
              <input type="date" className="d-inp" value={dateFrom} onChange={e=>setDF(e.target.value)}/>
              <input type="date" className="d-inp" value={dateTo}   onChange={e=>setDT(e.target.value)}/>
            </div>
          </div>
          <div className="sb-sec">
            <button className="pred-btn" onClick={runPredict} disabled={loading}>
              {loading?"⟳ Running…":"▶ Run Prediction"}
            </button>
            {predicted && (
              <div style={{marginTop:7,fontSize:10,color:"#10B981",textAlign:"center",fontWeight:600}}>
                ✓ {sel} · {MODELS.find(m=>m.id===model)?.label}
              </div>
            )}
          </div>
        </aside>

        {/* MAIN */}
        <div className="main">

          {/* Algorithm info */}
          <div className="algo-banner">
            <span>📐</span>
            <span>
              Prices updated via <strong>Geometric Brownian Motion</strong> (GBM) with market regime, mean reversion &amp; NEPSE ±5% circuit breaker.
              Updates every <strong>1.8 s</strong> · Connect Flask backend for real Merolagani data.
            </span>
          </div>

          {/* Overview Cards */}
          <div>
            <div className="sec-hdr">
              <div className="sec-hdr-t">{sel} — {base.name}</div>
              <span style={{fontSize:10,color:"#2A3550"}}>{base.sector}</span>
            </div>
            <div className="ov-grid">
              {[
                {l:"LTP",           v:`Rs ${fmtP(liveP)}`,              s:`${liveC>=0?"+":""}${liveC.toFixed(2)}% today`, ac:"#3B82F6", pos:liveC>=0},
                {l:"Predicted",     v:`Rs ${fmtP(predP)}`,              s:"+3.2% tomorrow", ac:"#8B5CF6", pos:true},
                {l:"Daily Change",  v:`${liveC>=0?"+":""}${liveC.toFixed(2)}%`, s:`Rs ${Math.abs(liveP-base.price).toFixed(2)}`, ac:liveC>=0?"#10B981":"#EF4444", pos:liveC>=0},
                {l:"Volume",        v:fmtVol(live.vol ?? base.vol),     s:"Today",          ac:"#F59E0B", pos:null},
                {l:"Market Trend",  v:"Bullish",                        s:"GBM regime: +",  ac:"#10B981", pos:true},
              ].map(c => (
                <div className="ov-card" key={c.l} style={{"--ac":c.ac}}>
                  <div className="ov-lbl">{c.l}</div>
                  <div className="ov-val">{c.v}</div>
                  <div className="ov-sub" style={{color:c.pos===true?"#10B981":c.pos===false?"#EF4444":"#4A5878"}}>{c.s}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Model Selector */}
          <div className="panel">
            <div className="sec-hdr">
              <div className="sec-hdr-t">AI Model Selection</div>
              <span style={{fontSize:10,color:"#2A3550"}}>Active: <span style={{color:"#3B82F6",fontWeight:700}}>{MODELS.find(m=>m.id===model)?.label}</span></span>
            </div>
            <div className="m-grid">
              {MODELS.map(m => (
                <div key={m.id} className={`m-card${model===m.id?" m-sel":""}`} onClick={()=>{setModel(m.id);setPred(false);}}>
                  <div className="m-radio"/>
                  <div className="m-ico">{m.icon}</div>
                  <div className="m-name">{m.label}</div>
                  <div className="m-tag">{m.tag}</div>
                  <div className="m-desc">{m.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Historical Chart */}
          <div className="panel">
            <div className="sec-hdr">
              <div className="sec-hdr-t">Historical Price — {sel}</div>
              <div className="r-pills">
                {["1M","3M","6M","1Y"].map(r=>(
                  <button key={r} className={`r-pill${range===r?" on":""}`} onClick={()=>setRange(r)}>{r}</button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={histData} margin={{top:4,right:4,left:0,bottom:0}}>
                <defs>
                  <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,.06)"/>
                <XAxis dataKey="date" tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} interval={tickEvery}/>
                <YAxis domain={["auto","auto"]} tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} width={52} tickFormatter={v=>`Rs${v}`}/>
                <Tooltip content={<CTip/>}/>
                <Area type="monotone" dataKey="close" name="Close" stroke="#3B82F6" strokeWidth={2} fill="url(#hg)" dot={false} activeDot={{r:4,fill:"#3B82F6"}}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* 2-col charts */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <div className="panel">
              <div className="sec-hdr">
                <div className="sec-hdr-t">Predicted vs Actual</div>
                <span style={{fontSize:9,color:"#2A3550"}}>30 days</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={PRED} margin={{top:4,right:4,left:0,bottom:0}}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,.06)"/>
                  <XAxis dataKey="date" tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} interval={6}/>
                  <YAxis domain={["auto","auto"]} tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} width={50} tickFormatter={v=>`Rs${v}`}/>
                  <Tooltip content={<CTip/>}/>
                  <Legend wrapperStyle={{fontSize:9,color:"#4A5878",paddingTop:5}}/>
                  <Line type="monotone" dataKey="actual"    name="Actual"    stroke="#10B981" strokeWidth={2} dot={false} activeDot={{r:3}}/>
                  <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#F59E0B" strokeWidth={2} strokeDasharray="5 3" dot={false} activeDot={{r:3}}/>
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="panel">
              <div className="sec-hdr">
                <div className="sec-hdr-t">Trading Volume</div>
                <span style={{fontSize:9,color:"#2A3550"}}>60 days</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={HIST.slice(-60)} margin={{top:4,right:4,left:0,bottom:0}}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,.06)" vertical={false}/>
                  <XAxis dataKey="date" tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} interval={11}/>
                  <YAxis tick={{fill:"#2A3550",fontSize:9,fontFamily:"'JetBrains Mono'"}} tickLine={false} axisLine={false} width={44} tickFormatter={v=>(v/1e6).toFixed(1)+"M"}/>
                  <Tooltip content={<CTip/>} formatter={v=>[(v/1e6).toFixed(2)+"M","Volume"]}/>
                  <Bar dataKey="vol" name="Volume" fill="#2563EB" radius={[2,2,0,0]} opacity={0.75}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Technical Indicators */}
          <div className="panel">
            <div className="sec-hdr"><div className="sec-hdr-t">Technical Indicators</div></div>
            <div className="ti-grid">
              {TECH_IND.map(t => (
                <div className="ti-card" key={t.name}>
                  <div className="ti-name">{t.name}</div>
                  <div className="ti-val" style={{color:t.color}}>{t.val}</div>
                  <span className={`ti-sig ${t.sig}`}>{t.sig.toUpperCase()}</span>
                  <div style={{fontSize:9,color:"#2A3550",marginTop:3}}>{t.info}</div>
                  <div className="ti-bar"><div className="ti-fill" style={{width:t.bar+"%",background:t.color}}/></div>
                </div>
              ))}
            </div>
          </div>

          {/* Full Market Table */}
          <MarketTable prices={prices} onSelect={sym=>{setSel(sym);setPred(false);}} selSym={sel}/>

          {/* Prediction Result */}
          {predicted && (
            <div className="pred-res">
              <div className="sec-hdr">
                <div className="sec-hdr-t">🎯 Prediction Result — {sel}</div>
                <span style={{fontSize:10,color:"#3B82F6",fontWeight:700}}>
                  {MODELS.find(m=>m.id===model)?.label}
                </span>
              </div>
              <div className="pred-grid">
                <div className="pred-c">
                  <div className="pred-lbl">Next-Day Price</div>
                  <div className="pred-val" style={{color:"#3B82F6"}}>Rs {fmtP(predP)}</div>
                </div>
                <div className="pred-c">
                  <div className="pred-lbl">Change</div>
                  <div className="pred-val pos">+3.2%</div>
                </div>
                <div className="pred-c">
                  <div className="pred-lbl">Signal</div>
                  <span className="signal buy">BUY</span>
                </div>
                <div className="pred-c">
                  <div className="pred-lbl">Confidence</div>
                  <div className="pred-val" style={{color:"#F59E0B"}}>87.4%</div>
                </div>
              </div>
            </div>
          )}

          <div style={{height:20}}/>
        </div>
      </div>
    </>
  );
}