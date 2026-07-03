"""
Prototype backfill script for nepsealapha historic daily OHLC data.

Usage:
  python backfill_nepsealapha.py --symbols EBL, HBL --start 2000-01-01 --end 2026-06-21

This script is a template: configure `BASE_JSON_ENDPOINT` or `HTML_PAGE_URL`
depending on the source. It saves normalized daily candles to `data/daily/{SYMBOL}.json`.

Customize parsing in `parse_json_response` or `parse_html_page`.
"""
import argparse
import json
import os
import time
from datetime import datetime
from typing import List, Dict, Any, Optional

try:
    import requests
except Exception:
    requests = None

try:
    from bs4 import BeautifulSoup
except Exception:
    BeautifulSoup = None
import sys

# Make backend package importable when run as script
BACKEND_DIR = os.path.dirname(__file__)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

try:
    from sql_models import bulk_upsert_daily_candles
except Exception:
    bulk_upsert_daily_candles = None

# Configurable: try JSON endpoint first, otherwise fallback to HTML scraping
BASE_JSON_ENDPOINT = "https://nepsealapha.example/api/historical"  # placeholder
HTML_PAGE_URL = "https://nepsealapha.example/stocks/{symbol}/history"  # placeholder

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'daily')
os.makedirs(OUT_DIR, exist_ok=True)


def parse_json_response(payload: Any) -> List[Dict[str, Any]]:
    """Parse structured JSON payload returned by API into list of daily candles.

    Expected target format per item: { time: 'YYYY-MM-DD', open: float, high: float, low: float, close: float, volume?: int }
    """
    # This must be customized to the real API shape.
    rows: List[Dict[str, Any]] = []
    # Attempt common shapes
    if isinstance(payload, dict):
        series = payload.get('data') or payload.get('prices') or payload.get('history')
        if isinstance(series, list):
            for it in series:
                # adapt common keys
                date = it.get('date') or it.get('time') or it.get('trade_date')
                if not date:
                    continue
                rows.append({
                    'time': date[:10],
                    'open': float(it.get('open') or it.get('o') or it.get('Open') or 0),
                    'high': float(it.get('high') or it.get('h') or it.get('High') or 0),
                    'low': float(it.get('low') or it.get('l') or it.get('Low') or 0),
                    'close': float(it.get('close') or it.get('c') or it.get('Close') or 0),
                    'volume': int(it.get('volume') or it.get('v') or 0) if it.get('volume') is not None else None,
                })
    elif isinstance(payload, list):
        for it in payload:
            date = it.get('date') or it.get('time')
            if not date:
                continue
            rows.append({
                'time': date[:10],
                'open': float(it.get('open') or 0),
                'high': float(it.get('high') or 0),
                'low': float(it.get('low') or 0),
                'close': float(it.get('close') or 0),
                'volume': int(it.get('volume')) if it.get('volume') is not None else None,
            })

    return rows


def parse_html_page(html: str) -> List[Dict[str, Any]]:
    """Fallback HTML parser — customize selectors for nepsealapha pages."""
    soup = BeautifulSoup(html, 'html.parser')
    rows = []
    # Example: table rows with date/open/high/low/close
    table = soup.find('table', {'class': 'historical-data'})
    if not table:
        return rows
    for tr in table.find_all('tr'):
        cols = [td.get_text(strip=True) for td in tr.find_all(['td', 'th'])]
        if len(cols) < 5:
            continue
        # expecting: Date, Open, High, Low, Close, (Volume)
        try:
            date = datetime.strptime(cols[0], '%Y-%m-%d').strftime('%Y-%m-%d')
            open_p = float(cols[1].replace(',', ''))
            high_p = float(cols[2].replace(',', ''))
            low_p = float(cols[3].replace(',', ''))
            close_p = float(cols[4].replace(',', ''))
            vol = None
            if len(cols) > 5:
                try:
                    vol = int(cols[5].replace(',', ''))
                except Exception:
                    vol = None
            rows.append({'time': date, 'open': open_p, 'high': high_p, 'low': low_p, 'close': close_p, 'volume': vol})
        except Exception:
            continue
    return rows


def fetch_historical_json(symbol: str, start: Optional[str], end: Optional[str]) -> Optional[List[Dict[str, Any]]]:
    params = {'symbol': symbol}
    if start:
        params['start'] = start
    if end:
        params['end'] = end
    try:
        resp = requests.get(BASE_JSON_ENDPOINT, params=params, timeout=30)
        if resp.status_code == 200:
            payload = resp.json()
            return parse_json_response(payload)
        else:
            print(f"JSON endpoint returned {resp.status_code} for {symbol}")
    except Exception as e:
        print(f"JSON fetch error for {symbol}: {e}")
    return None


def fetch_historical_html(symbol: str) -> Optional[List[Dict[str, Any]]]:
    url = HTML_PAGE_URL.format(symbol=symbol)
    try:
        resp = requests.get(url, timeout=30)
        if resp.status_code == 200:
            return parse_html_page(resp.text)
        else:
            print(f"HTML page returned {resp.status_code} for {symbol}")
    except Exception as e:
        print(f"HTML fetch error for {symbol}: {e}")
    return None


def save_symbol_data(symbol: str, rows: List[Dict[str, Any]]):
    if not rows:
        print(f"No rows for {symbol}, skipping save.")
        return
    # sort by date ascending
    rows_sorted = sorted(rows, key=lambda r: r['time'])
    out_path = os.path.join(OUT_DIR, f"{symbol}.json")
    with open(out_path, 'w', encoding='utf-8') as fh:
        json.dump(rows_sorted, fh, ensure_ascii=False, indent=2)
    print(f"Saved {len(rows_sorted)} rows to {out_path}")


def upsert_to_db(symbol: str, rows: List[Dict[str, Any]]):
    if not bulk_upsert_daily_candles:
        print("DB upsert function not available (SQLAlchemy not installed or import failed). Skipping DB upsert.")
        return None
    # attach symbol and source
    for r in rows:
        r['symbol'] = symbol
        if 'source' not in r:
            r['source'] = 'nepsealpha'
    try:
        count = bulk_upsert_daily_candles(rows)
        print(f"Upserted {count} rows for {symbol} into DB")
        return count
    except Exception as e:
        print(f"DB upsert failed for {symbol}: {e}")
        return None


def backfill_symbols(symbols: List[str], start: Optional[str], end: Optional[str], delay: float = 1.0):
    for symbol in symbols:
        print(f"Processing {symbol}...")
        data = fetch_historical_json(symbol, start, end)
        if data is None:
            print("JSON endpoint not available or returned no data; trying HTML fallback...")
            data = fetch_historical_html(symbol)
        if not data:
            print(f"No data found for {symbol}")
        else:
            save_symbol_data(symbol, data)
            # attempt DB upsert
            upsert_to_db(symbol, data)
        time.sleep(delay)


def parse_args():
    p = argparse.ArgumentParser()
    p.add_argument('--symbols', required=True, help='Comma-separated symbols')
    p.add_argument('--start', required=False)
    p.add_argument('--end', required=False)
    p.add_argument('--delay', type=float, default=1.0)
    p.add_argument('--test-sample', action='store_true', help='Generate a small sample dataset and upsert to DB (skip fetching)')
    return p.parse_args()


if __name__ == '__main__':
    args = parse_args()
    syms = [s.strip().upper() for s in args.symbols.split(',') if s.strip()]
    if args.test_sample:
        # generate a small sample of 30 days ending yesterday
        from datetime import timedelta, date
        today = date.today()
        sample_end = today - timedelta(days=1)
        sample_rows = []
        # simple synthetic price series
        price = 100.0
        for i in range(30):
            d = sample_end - timedelta(days=29 - i)
            open_p = round(price + (i % 5) - 2, 2)
            close_p = round(open_p + ((i % 3) - 1) * 0.5, 2)
            high_p = round(max(open_p, close_p) + 1.0, 2)
            low_p = round(min(open_p, close_p) - 1.0, 2)
            vol = 1000 + i * 10
            sample_rows.append({'time': d.isoformat(), 'open': open_p, 'high': high_p, 'low': low_p, 'close': close_p, 'volume': vol})
        for s in syms:
            save_symbol_data(s, sample_rows)
            upsert_to_db(s, sample_rows)
        print('Test sample backfill complete.')
    else:
        backfill_symbols(syms, args.start, args.end, args.delay)
