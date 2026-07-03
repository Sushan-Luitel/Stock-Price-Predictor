#!/usr/bin/env python3
"""Batch backfill intraday candles for a set of symbols over a date range.

Usage: python backfill_batch.py [symbols(comma-separated)] [days]
Example: python backfill_batch.py NABIL,NBL 30
If no symbols provided, defaults to a sample of 10 common symbols.
"""
import sys
import time
from datetime import datetime, timedelta
import os
from importlib import util

# Dynamically load scraper/scraper.py as a module (works even without package __init__)
spec = util.spec_from_file_location('scraper_mod', os.path.join(os.getcwd(), 'scraper', 'scraper.py'))
scraper_mod = util.module_from_spec(spec)
spec.loader.exec_module(scraper_mod)
NepseDataScraper = getattr(scraper_mod, 'NepseDataScraper')

DEFAULT_SYMBOLS = [
    'NABIL', 'NBL', 'NLIC', 'NIBL', 'EBL', 'NMB', 'SANIMA', 'KBL', 'HBL', 'SBI'
]

def last_n_days_dates(n):
    today = datetime.utcnow().date()
    dates = []
    for i in range(1, n+1):
        d = today - timedelta(days=i)
        # skip weekends (Saturday=5, Sunday=6)
        if d.weekday() in (5, 6):
            continue
        dates.append(d)
    return dates

def main():
    syms_arg = sys.argv[1] if len(sys.argv) >= 2 else None
    days_arg = int(sys.argv[2]) if len(sys.argv) >= 3 else 30

    symbols = [s.strip().upper() for s in syms_arg.split(',')] if syms_arg else DEFAULT_SYMBOLS
    days = max(1, min(days_arg, 180))

    dates = last_n_days_dates(days)
    print(f"Backfilling {len(symbols)} symbols for {len(dates)} days ({dates[0]}..{dates[-1] if dates else 'N/A'})")

    scraper_client = NepseDataScraper()

    for symbol in symbols:
        print(f"\n=== Symbol: {symbol} ===")
        for d in dates:
            ds = d.strftime('%Y-%m-%d')
            try:
                print(f"  Backfilling {symbol} {ds}...", end=' ')
                candles = scraper_client.backfill_intraday(symbol, d)
                print(f"saved {len(candles)}")
            except Exception as e:
                print(f"error: {e}")
            # polite rate limit between dates
            time.sleep(2)
        # brief pause after each symbol
        time.sleep(3)

if __name__ == '__main__':
    main()
