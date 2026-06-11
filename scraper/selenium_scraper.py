"""Selenium scraper for Merolagani price history"""
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager
import pandas as pd
import time
import os

def scrape_nabil_history():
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
    
    all_data = []
    
    try:
        url = "https://merolagani.com/CompanyDetail.aspx?symbol=NABIL"
        print(f"Opening {url}...")
        driver.get(url)
        time.sleep(3)

        # Dismiss any alert if present
        try:
            alert = driver.switch_to.alert
            alert.dismiss()
            print("Alert dismissed.")
            time.sleep(1)
        except:
            pass
        
        # Click Price History tab
        wait = WebDriverWait(driver, 10)
        price_tab = wait.until(EC.element_to_be_clickable(
            (By.XPATH, "//a[contains(text(),'Price History')]")
        ))
        price_tab.click()
        time.sleep(2)

        # Dismiss any alert again after clicking tab
        try:
            alert = driver.switch_to.alert
            alert.dismiss()
            time.sleep(1)
        except:
            pass
        
        page = 1
        while True:
            print(f"Scraping page {page}...")

            # Dismiss any alert before scraping
            try:
                alert = driver.switch_to.alert
                alert.dismiss()
            except:
                pass
            
            # Find table rows
            rows = driver.find_elements(By.CSS_SELECTOR, 'table tbody tr')
            
            if not rows:
                print("No rows found, stopping.")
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
            
            print(f"Page {page} done — {len(all_data)} records so far")
            
            # Try clicking next page
            try:
                next_btn = driver.find_element(By.XPATH, "//a[contains(text(),'Next')]")
                if 'disabled' in (next_btn.get_attribute('class') or ''):
                    print("Last page reached.")
                    break
                next_btn.click()
                time.sleep(2)
                page += 1
            except:
                print("No next button, stopping.")
                break
            
            if page > 60:
                break
    
    finally:
        driver.quit()
    
    if all_data:
        df = pd.DataFrame(all_data)
        df['date'] = pd.to_datetime(df['date'], errors='coerce')
        df = df.dropna(subset=['date'])
        df = df.sort_values('date').reset_index(drop=True)
        
        for col in ['close', 'high', 'low', 'open', 'volume']:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        
        df = df.dropna()
        os.makedirs('scraper/data', exist_ok=True)
        path = 'scraper/data/NABIL.csv'
        df.to_csv(path, index=False)
        print(f"\n✅ Done! {len(df)} records saved to {path}")
        print(df.tail())
    else:
        print("No data scraped!")

if __name__ == "__main__":
    scrape_nabil_history()