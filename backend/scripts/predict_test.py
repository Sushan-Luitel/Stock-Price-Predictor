import json
import urllib.request

payload = {"symbol": "ADBL", "model": "random_forest"}

data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request('http://localhost:5000/api/predict', data=data, headers={'Content-Type': 'application/json'})
resp = urllib.request.urlopen(req)
print(resp.read().decode('utf-8'))
