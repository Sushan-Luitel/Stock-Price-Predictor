import json
import os
import re
import sys
from datetime import datetime

import pandas as pd


def excel_date_to_unix(date_str):
    for fmt in ("%Y-%m-%d", "%Y_%m_%d", "%Y/%m/%d"):
        try:
            dt = datetime.strptime(str(date_str).strip(), fmt)
            return int(dt.timestamp())
        except ValueError:
            continue
    return None


def normalize_col(col_name):
    return re.sub(r"[^a-z0-9]+", "_", str(col_name).strip().lower()).strip("_")


def parse_float(value):
    if pd.isna(value):
        return None
    if isinstance(value, (int, float)):
        return float(value)

    text = str(value).strip()
    if not text or text.lower() in {"nan", "none", "null"}:
        return None

    text = text.replace(",", "")
    if text.startswith("(") and text.endswith(")"):
        text = text[1:-1]

    try:
        return float(text)
    except ValueError:
        return None


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/convert_excel_to_json.py /path/to/nepse_all.xlsx")
        sys.exit(1)

    excel_path = sys.argv[1]
    output_dir = os.path.join(os.path.dirname(__file__), "..", "data", "daily")
    os.makedirs(output_dir, exist_ok=True)

    print(f"📂 Reading: {excel_path}")
    xl = pd.ExcelFile(excel_path)
    sheets = xl.sheet_names
    print(f"📅 Found {len(sheets)} trading day sheets\n")

    by_symbol = {}

    for i, sheet in enumerate(sheets):
        date_str = sheet.strip()
        unix_ts = excel_date_to_unix(date_str)
        if not unix_ts:
            continue

        df = pd.read_excel(excel_path, sheet_name=sheet)
        if df.empty:
            continue

        df.columns = [normalize_col(c) for c in df.columns]

        col_map = {}
        for col in df.columns:
            if col in {"symbol", "ticker"}:
                col_map["symbol"] = col
            elif col in {"open", "opn", "opening"}:
                col_map["open"] = col
            elif col in {"high", "hi"}:
                col_map["high"] = col
            elif col in {"low", "lo"}:
                col_map["low"] = col
            elif col in {"close", "ltp", "closing", "last_trade_price"}:
                col_map.setdefault("close", col)
            elif col in {"vol", "volume", "volumne", "qty", "traded_volume"}:
                col_map["volume"] = col

        required = ["symbol", "open", "high", "low", "close"]
        if not all(k in col_map for k in required):
            continue

        for _, row in df.iterrows():
            symbol = str(row[col_map["symbol"]]).strip().upper()
            if not symbol or symbol in {"NAN", "NONE", "NA"}:
                continue

            open_val = parse_float(row[col_map["open"]])
            high_val = parse_float(row[col_map["high"]])
            low_val = parse_float(row[col_map["low"]])
            close_val = parse_float(row[col_map["close"]])
            if None in {open_val, high_val, low_val, close_val}:
                continue

            volume_val = 0.0
            if "volume" in col_map:
                parsed_volume = parse_float(row[col_map["volume"]])
                if parsed_volume is not None:
                    volume_val = parsed_volume

            candle = {
                "time": unix_ts,
                "open": open_val,
                "high": high_val,
                "low": low_val,
                "close": close_val,
                "volume": volume_val,
            }
            by_symbol.setdefault(symbol, []).append(candle)

        if (i + 1) % 50 == 0:
            print(f"  ✅ Processed {i + 1}/{len(sheets)} sheets...")

    print(f"\n💾 Writing {len(by_symbol)} symbol files...")
    symbols_saved = []

    for symbol, candles in by_symbol.items():
        candles.sort(key=lambda c: c["time"])
        safe_symbol = re.sub(r"[^A-Za-z0-9._-]+", "_", symbol)
        out_path = os.path.join(output_dir, f"{safe_symbol}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(candles, f)
        symbols_saved.append(symbol)

    manifest = {
        "updatedAt": datetime.now().isoformat(),
        "total": len(symbols_saved),
        "symbols": sorted(symbols_saved),
    }
    with open(os.path.join(output_dir, "_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"\n✅ Done! {len(symbols_saved)} symbols saved to data/daily/")
    print(f"📄 Manifest: data/daily/_manifest.json")
    print(f"\nSample symbols: {sorted(symbols_saved)[:10]}")


if __name__ == "__main__":
    main()
