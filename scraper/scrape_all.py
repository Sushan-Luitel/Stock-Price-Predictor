import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
"""Scrape historical data for multiple NEPSE stocks"""
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager
from backend.db import save_historical_data
import pandas as pd
import time
import os

# Top NEPSE stocks to scrape
STOCKS = [
    "NLIC", "NIFRA", "NICA", "SCB", "SBI",
    "EBL", "HBL", "KBL", "MBL", "ADBL",
    "SANIMA", "GBIME", "PCBL", "PRVU", "SRBL",
    "UPPER", "CHCL", "NHPC", "BPCL", "AKPL"
]

def scrape_stock(driver, symbol, max_pages=60):
    all_data = []
    try:
        url = f"https://merolagani.com/CompanyDetail.aspx?symbol={symbol}"
        print(f"\n📊 Scraping {symbol}...")
        driver.get(url)
        time.sleep(3)

        # Dismiss alerts
        try:
            driver.switch_to.alert.dismiss()
            time.sleep(1)
        except:
            pass

        # Click Price History tab
        wait = WebDriverWait(driver, 10)
        try:
            price_tab = wait.until(EC.element_to_be_clickable(
                (By.XPATH, "//a[contains(text(),'Price History')]")
            ))
            price_tab.click()
            time.sleep(2)
        except:
            print(f"  ⚠️ Could not find Price History tab for {symbol}")
            return None

        # Dismiss alerts again
        try:
            driver.switch_to.alert.dismiss()
        except:
            pass

        page = 1
        while page <= max_pages:
            try:
                driver.switch_to.alert.dismiss()
            except:
                pass

            rows = driver.find_elements(By.CSS_SELECTOR, 'table tbody tr')
            if not rows:
                break

            for row in rows:
                cols = row.find_elements(By.TAG_NAME, 'td')
                if len(cols) >= 7:
                    all_data.append({
                        'date':   cols[1].text.strip(),
                        'close':  cols[2].text.strip().replace(',', ''),
                        'change': cols[3].text.strip().replace(',', ''),
                        'high':   cols[4].text.strip().replace(',', ''),
                        'low':    cols[5].text.strip().replace(',', ''),
                        'open':   cols[6].text.strip().replace(',', ''),
                        'volume': cols[7].text.strip().replace(',', '') if len(cols) > 7 else '0',
                    })

            print(f"  Page {page} — {len(all_data)} records so far")

            try:
                next_btn = driver.find_element(By.XPATH, "//a[contains(text(),'Next')]")
                if 'disabled' in (next_btn.get_attribute('class') or ''):
                    break
                next_btn.click()
                time.sleep(2)
                page += 1
            except:
                break

    except Exception as e:
        print(f"  ❌ Error scraping {symbol}: {e}")

    if all_data:
        df = pd.DataFrame(all_data)
        df['date'] = pd.to_datetime(df['date'], errors='coerce')
        df = df.dropna(subset=['date'])
        df = df.sort_values('date').reset_index(drop=True)
        for col in ['close', 'high', 'low', 'open', 'volume']:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        df = df.dropna()

        os.makedirs('scraper/data', exist_ok=True)
        path = f'scraper/data/{symbol}.csv'
        df.to_csv(path, index=False)

        save_historical_data(df, symbol)

        print(f"  ✅ {len(df)} records saved to {path}")
        return df
    else:
        print(f"  ❌ No data for {symbol}")
        return None

def main():
    print("Starting browser...")
    options = webdriver.ChromeOptions()
    options.add_argument('--headless')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')
    options.add_argument('--disable-notifications')
    options.add_argument('--disable-popup-blocking')
    prefs = {"profile.default_content_setting_values.notifications": 2}
    options.add_experimental_option("prefs", prefs)

    driver = webdriver.Chrome(
        service=Service(ChromeDriverManager().install()),
        options=options
    )

    results = {}
    try:
        for symbol in STOCKS:
            df = scrape_stock(driver, symbol)
            results[symbol] = len(df) if df is not None else 0
            time.sleep(2)  # be polite between stocks
    finally:
        driver.quit()

    print("\n" + "="*50)
    print("SCRAPING SUMMARY")
    print("="*50)
    for symbol, count in results.items():
        status = "✅" if count > 0 else "❌"
        print(f"{status} {symbol}: {count} records")

if __name__ == "__main__":
    main()