"""Web Scraper for Nepal Stock Exchange Data"""
import requests
from bs4 import BeautifulSoup
import pandas as pd
from datetime import datetime
import time
import os
import json
import re
from typing import List, Dict

class NepseDataScraper:
    """Scrape stock data from NEPSE and Sharesansar"""
    
    def __init__(self):
        self.session = requests.Session()
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    
    def scrape_sharesansar_stocks(self):
        """Scrape stock list from Sharesansar"""
        try:
            url = "https://www.sharesansar.com/"
            response = self.session.get(url, headers=self.headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            stocks = []
            
            # Note: Actual scraping logic will depend on website structure
            print("Attempting to scrape from Sharesansar...")
            
            return stocks
        except Exception as e:
            print(f"Error scraping Sharesansar: {e}")
            return []
    
    def scrape_historical_data(self, stock_symbol, start_date=None, end_date=None):
        """Scrape historical data for a stock"""
        try:
            # Placeholder for actual scraping logic
            print(f"Scraping historical data for {stock_symbol}...")
            return pd.DataFrame()
        except Exception as e:
            print(f"Error scraping data: {e}")
            return pd.DataFrame()

    def _parse_number(self, s: str):
        if not s:
            return None
        m = re.search(r"-?[0-9,]+(?:\.[0-9]+)?", str(s))
        if not m:
            return None
        return float(m.group(0).replace(',', ''))

    def backfill_intraday(self, stock_symbol: str, date: datetime) -> List[Dict]:
        """
        Best-effort intraday backfill: scrape the company page on NepaliPaisa
        for trade / tick rows and aggregate into minute OHLC candles for the
        given date. Saves to data/intraday/{SYMBOL}-{YYYYMMDD}.json.

        Note: site structure may vary; this is resilient and will return [] if
        no usable data is found.
        """
        try:
            symbol = stock_symbol.upper()
            date_str = date.strftime('%Y-%m-%d')
            url = f"https://nepalipaisa.com/company/{symbol}"
            print(f"Fetching {url} for {date_str}...")
            resp = self.session.get(url, headers=self.headers, timeout=15)
            resp.raise_for_status()
            html = resp.text

            # Look for tables or script-embedded trade lists with time, price, qty
            soup = BeautifulSoup(html, 'html.parser')

            rows = []

            # Try to find table rows first
            for table in soup.find_all('table'):
                for tr in table.find_all('tr'):
                    cols = [td.get_text(separator=' ').strip() for td in tr.find_all(['td', 'th'])]
                    if len(cols) >= 3:
                        # heuristic: first col time like '10:31:05', second price, third qty
                        if re.search(r"\b\d{1,2}:\d{2}(?::\d{2})?\b", cols[0]):
                            rows.append(cols)

            # Fallback: search for time/price text patterns in the whole page
            if not rows:
                for m in re.finditer(r"(\d{1,2}:\d{2}(?::\d{2})?).{0,30}?([0-9,]+(?:\.[0-9]+)?).{0,30}?([0-9,]+)", html):
                    rows.append([m.group(1), m.group(2), m.group(3)])

            samples = []
            for cols in rows:
                ttext = cols[0]
                price = self._parse_number(cols[1])
                qty = self._parse_number(cols[2]) or 0
                if price is None:
                    continue
                # build datetime from date + time
                time_parts = [int(x) for x in ttext.split(':')]
                hh = time_parts[0]
                mm = time_parts[1] if len(time_parts) > 1 else 0
                ss = time_parts[2] if len(time_parts) > 2 else 0
                dt = datetime(date.year, date.month, date.day, hh, mm, ss)
                samples.append({'ts': int(dt.timestamp()), 'price': price, 'volume': int(qty)})

            if not samples:
                print('No intraday trades found on page for that date.')
                return []

            # Aggregate into minute OHLC
            buckets = {}
            for s in samples:
                minute = (s['ts'] // 60) * 60
                b = buckets.get(minute)
                if not b:
                    buckets[minute] = {'time': minute, 'open': s['price'], 'high': s['price'], 'low': s['price'], 'close': s['price'], 'volume': s.get('volume', 0)}
                else:
                    b['high'] = max(b['high'], s['price'])
                    b['low'] = min(b['low'], s['price'])
                    b['close'] = s['price']
                    b['volume'] += s.get('volume', 0)

            candles = [buckets[k] for k in sorted(buckets.keys())]

            # Save to disk
            out_dir = os.path.join(os.getcwd(), 'data', 'intraday')
            os.makedirs(out_dir, exist_ok=True)
            out_path = os.path.join(out_dir, f"{symbol}-{date.strftime('%Y%m%d')}.json")
            with open(out_path, 'w', encoding='utf8') as fh:
                json.dump(candles, fh)

            print(f"Saved {len(candles)} minute candles to {out_path}")
            return candles
        except Exception as e:
            print(f"Error during backfill_intraday: {e}")
            return []

if __name__ == "__main__":
    scraper = NepseDataScraper()
    print("Scraper initialized successfully!")
    import sys
    if len(sys.argv) >= 3 and sys.argv[1] in ('backfill', 'bf'):
        sym = sys.argv[2]
        date = datetime.today()
        if len(sys.argv) >= 4:
            try:
                date = datetime.strptime(sys.argv[3], '%Y-%m-%d')
            except Exception:
                print('Invalid date format, use YYYY-MM-DD')
                sys.exit(1)
        scraper.backfill_intraday(sym, date)
