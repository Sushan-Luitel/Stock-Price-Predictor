// ═══════════════════════════════════════════════════════════════════════════════
// EXAMPLE: How to Convert Your Existing App.jsx to Use useLiveMarket
// ═══════════════════════════════════════════════════════════════════════════════

// ─── BEFORE (Your Current Code) ──────────────────────────────────────────────
import { useState, useMemo, useEffect, useRef, useCallback } from "react";

const ALL_NEPSE = [
  { sym:"NABIL",   name:"Nabil Bank Ltd.",               sector:"Commercial Bank",    price:1432, chg:+2.4,  vol:"1.2M" /* ... */ },
  { sym:"NICA",    name:"NIC Asia Bank Ltd.",             sector:"Commercial Bank",    price:762,  chg:-0.8,  vol:"980K" /* ... */ },
  // ... 230+ stocks
];

function useLivePrices(stocks) {
  // old hook that generated synthetic updates
}

export default function App() {
  const prices = useLivePrices(ALL_NEPSE);  // ← REMOVE THIS
  // ... rest of component
}

// ─── AFTER (Using Live Backend) ──────────────────────────────────────────────

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useLiveMarket, DataStatusBar } from "./useLiveMarket";  // ← ADD THIS

// ✓ REMOVE the ALL_NEPSE static array entirely
// ✓ REMOVE the old useLivePrices hook

export default function App() {
  // ← ADD THIS:
  const {
    stocks,       // replaces ALL_NEPSE everywhere
    indices,      // { nepse, sensitive, float, ... }
    marketOpen,
    lastUpdate,
    source,
    loading,
    error,
    lastPollAt,
  } = useLiveMarket();

  // Now replace all references to ALL_NEPSE with stocks
  // And replace prices[sym] lookups with direct stock object access

  return (
    <div>
      {/* Add the status bar at the top of your main dashboard */}
      <DataStatusBar
        loading={loading}
        error={error}
        source={source}
        lastUpdate={lastUpdate}
        lastPollAt={lastPollAt}
        marketOpen={marketOpen}
      />

      {/* Rest of your component */}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAILED CHANGES TO MAKE IN YOUR COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

// 1. Replace ALL_NEPSE filters:
//    BEFORE: const bankStocks = ALL_NEPSE.filter(s => s.sector === "Commercial Bank");
//    AFTER:  const bankStocks = stocks.filter(s => s.sector === "Commercial Bank");

// 2. Replace sorting of ALL_NEPSE:
//    BEFORE: const topGainers = [...ALL_NEPSE].sort((a,b) => b.chg - a.chg);
//    AFTER:  const topGainers = [...stocks].sort((a,b) => b.chg - a.chg);

// 3. Replace single stock lookups:
//    BEFORE: const stock = ALL_NEPSE.find(s => s.sym === "NABIL");
//    AFTER:  const stock = stocks.find(s => s.sym === "NABIL");

// 4. Replace price/change lookups from prices map:
//    BEFORE:
//      const liveStock = ALL_NEPSE.find(s => s.sym === symbol);
//      const livePrice = prices[symbol]?.price ?? liveStock.price;
//      const liveChg   = prices[symbol]?.chg   ?? liveStock.chg;
//    
//    AFTER:
//      const liveStock = stocks.find(s => s.sym === symbol) || {};
//      const livePrice = liveStock.price ?? 0;
//      const liveChg   = liveStock.chg   ?? 0;

// 5. Use flash animations (built in to useLiveMarket):
//    The stocks array now includes a "flash" field: "up" | "dn" | null
//    <tr className={liveStock.flash ? `flash-${liveStock.flash}` : ""}>
//      {/* flash animations happen automatically */}
//    </tr>

// 6. Update NEPSE index display in navbar:
//    BEFORE: <div className="nb-idx">NEPSE ▲ 2,341.18</div>
//    AFTER:
//      <div className="nb-idx">
//        NEPSE{" "}
//        {indices.nepse
//          ? `${indices.nepse > (indices.prev_close ?? 0) ? "▲" : "▼"} ${indices.nepse.toLocaleString()}`
//          : "Loading…"}
//      </div>

// 7. Update market status indicator (if you have one):
//    <div style={{ color: marketOpen ? "#10B981" : "#EF4444" }}>
//      {marketOpen ? "● MARKET OPEN" : "● MARKET CLOSED"}
//    </div>

// ═══════════════════════════════════════════════════════════════════════════════
// STOCK OBJECT SHAPE (what useLiveMarket returns)
// ═══════════════════════════════════════════════════════════════════════════════

/*
{
  sym:      "NABIL",           // unique symbol
  name:     "Nabil Bank Ltd.", // company name
  sector:   "Commercial Bank", // sector classification
  price:    1432.5,            // LIVE last traded price ✓ updates every 30s
  chg:      2.4,               // % change from yesterday ✓ live
  open:     1400,              // today's open price
  high:     1445,              // today's high
  low:      1398,              // today's low
  prev:     1400,              // yesterday's close
  vol:      "1.2M",            // volume (formatted)
  turnover: 1234567.89,        // raw turnover value
  flash:    "up"               // animation flag: "up" | "dn" | null
}
*/

// ═══════════════════════════════════════════════════════════════════════════════
// INDICES OBJECT SHAPE
// ═══════════════════════════════════════════════════════════════════════════════

/*
{
  nepse:      2341.18,   // NEPSE index
  sensitive:  540.23,    // Sensitive index
  float:      1230.45,   // Float index
  turnover:   123456789, // total turnover
  market_cap: 9876543,   // market cap
  prev_close: 2300.00    // previous close for % change calculation
}
*/

// ═══════════════════════════════════════════════════════════════════════════════
// COMMON PATTERNS
// ═══════════════════════════════════════════════════════════════════════════════

// Get all stocks by sector:
function getStocksBySector(sectorName) {
  return stocks.filter(s => s.sector === sectorName);
}

// Get top gainers (already available from backend but shown here for reference):
function getTopGainers(count = 10) {
  return [...stocks]
    .sort((a, b) => b.chg - a.chg)
    .slice(0, count);
}

// Check if market is open:
{marketOpen ? "Live" : "Closed"}

// Format NEPSE display:
indices.nepse?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// or simply:
indices.nepse?.toFixed(2)

// Get single stock by symbol:
const NABIL = stocks.find(s => s.sym === "NABIL");
const nabilPrice = NABIL?.price ?? 0;
const nabilChange = NABIL?.chg ?? 0;
