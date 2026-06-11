"""Merolagani Historical Data Scraper"""
import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import os

def scrape_merolagani(symbol, max_pages=60):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
    
    all_data = []
    session = requests.Session()
    
    print(f"Scraping {symbol} data from Merolagani...")
    print("="*50)
    
    for page in range(1, max_pages + 1):
        try:
            url = f"https://merolagani.com/CompanyDetail.aspx?symbol={symbol}&page={page}#0"
            response = session.get(url, headers=headers, timeout=15)
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Find all tables and print for debugging
            tables = soup.find_all('table')
            
            target_table = None
            for table in tables:
                headers_row = table.find('tr')
                if headers_row:
                    header_text = headers_row.text.strip().lower()
                    if 'date' in header_text or 'ltp' in header_text:
                        target_table = table
                        break
            
            if not target_table:
                print(f"No price table found on page {page}, stopping.")
                break
            
            rows = target_table.find_all('tr')[1:]  # skip header
            if not rows:
                print(f"No rows on page {page}, stopping.")
                break

            page_count = 0
            for row in rows:
                cols = row.find_all('td')
                if len(cols) >= 7:
                    # Print first row of first page to debug columns
                    if page == 1 and page_count == 0:
                        print("Column values found:")
                        for i, col in enumerate(cols):
                            print(f"  col[{i}]: {col.text.strip()}")
                    
                    all_data.append({
                        'date':   cols[1].text.strip(),
                        'close':  cols[2].text.strip().replace(',', ''),
                        'change': cols[3].text.strip().replace(',', ''),
                        'high':   cols[4].text.strip().replace(',', ''),
                        'low':    cols[5].text.strip().replace(',', ''),
                        'open':   cols[6].text.strip().replace(',', ''),
                        'volume': cols[7].text.strip().replace(',', '') if len(cols) > 7 else '0',
                    })
                    page_count += 1
            
            print(f"Page {page}/{max_pages} scraped — {len(all_data)} records so far")
            time.sleep(1)
            
        except Exception as e:
            print(f"Error on page {page}: {e}")
            break
    
    if all_data:
        df = pd.DataFrame(all_data)
        
        # Fix date parsing for Nepali date format
        df['date'] = pd.to_datetime(df['date'], errors='coerce')
        df = df.dropna(subset=['date'])
        df = df.sort_values('date').reset_index(drop=True)
        
        for col in ['close', 'high', 'low', 'open', 'volume']:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        
        df = df.dropna()
        
        os.makedirs('scraper/data', exist_ok=True)
        path = f'scraper/data/{symbol}.csv'
        df.to_csv(path, index=False)
        print(f"\n✅ Done! {len(df)} records saved to {path}")
        print(df.tail())
    else:
        print("No data scraped!")

if __name__ == "__main__":
    scrape_merolagani("NABIL", max_pages=60)