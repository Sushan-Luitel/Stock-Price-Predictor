import requests
import json

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json'
}

# Try NepaliPaisa historical data endpoints
urls = [
    "https://nepalipaisa.com/api/GetStockHistory?stockSymbol=NABIL&pageNo=1",
    "https://nepalipaisa.com/api/GetStockHistory?stockSymbol=NABIL&pageNo=1&pageSize=100",
    "https://nepalipaisa.com/api/GetCompanyHistory?symbol=NABIL",
    "https://nepalipaisa.com/api/GetStockHistoryBySymbol?symbol=NABIL",
]

for url in urls:
    try:
        response = requests.get(url, headers=headers, timeout=10, verify=False)
        print(f"\nURL: {url}")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text[:400]}")
        print("-"*50)
    except Exception as e:
        print(f"Error: {e}")