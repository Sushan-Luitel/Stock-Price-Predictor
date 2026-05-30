# Quick Start Guide - NEPSE Dashboard

## 🚀 Quick Start (30 seconds)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

This starts:
- Express proxy server on `http://localhost:3001`
- Vite React dev server on `http://localhost:5173`

### 3. Open in Browser
- Navigate to `http://localhost:5173`
- You should see the NEPSE Dashboard with live market data!

---

## 📱 What You'll See

**Top Section:**
- NEPSE Index with current value
- Point change and % change
- Market status badge (Open/Closed)
- Current Nepal time

**Main Section:**
- Table of today's stock prices
- Symbol, LTP, point change, % change
- Open, High, Low, Volume for each stock
- Green rows for positive changes, red for negative

**Auto-Refresh:**
- Data updates automatically every 5 seconds
- Watch prices update in real-time!

---

## 🔧 Alternative Commands

### Run Only Backend Proxy
```bash
npm run server
```
Then open your own React app pointing to `http://localhost:3001`

### Run Only Frontend
```bash
npm run vite
```
(Note: Backend server must be running separately)

### Build for Production
```bash
npm run build
```

---

## 📝 Project Files

### Frontend Files Created:
- `src/App.jsx` - Main React component
- `src/App.css` - Dashboard styling  
- `src/hooks/useNepseData.js` - Custom data polling hook

### Backend Files Created:
- `server.js` - Express proxy server

### Documentation:
- `NEPSE_DASHBOARD.md` - Full documentation
- `NEPSE_INTEGRATION.md` - Integration details

---

## ✅ Features

✔ Live NEPSE index with changes  
✔ Real-time stock prices table  
✔ Auto-updates every 5 seconds  
✔ Color-coded changes (green/red)  
✔ Market status badge  
✔ Error handling & retry  
✔ Loading states  
✔ Responsive design  

---

## 🐛 Common Issues

| Issue | Solution |
|-------|----------|
| Port 3001 already in use | Change port in `server.js` and `useNepseData.js` |
| CORS errors | Ensure proxy server is running on 3001 |
| No data showing | Check if NEPSE API is reachable, try during market hours |
| Data not updating | Check browser console for errors, click Retry button |

---

## 📚 File Structure

```
frontend/
├── src/
│   ├── App.jsx                 # Main component
│   ├── App.css                 # Styles
│   ├── hooks/
│   │   └── useNepseData.js     # Data polling hook
│   ├── main.jsx
│   └── index.css
├── server.js                   # Express proxy
├── package.json
├── vite.config.js
├── NEPSE_DASHBOARD.md          # Full docs
├── NEPSE_INTEGRATION.md        # Integration guide
└── QUICK_START.md              # This file
```

---

## 🌍 Market Hours

**NEPSE is open:**
- **Days:** Sunday - Thursday
- **Hours:** 11:00 AM - 3:00 PM (Nepal Time)
- **Time Zone:** UTC+5:45

The dashboard shows "Market Open" or "Market Closed" based on these hours.

---

## 🔌 API Endpoints

The proxy server provides these endpoints:

```
GET http://localhost:3001/api/live
  ↓ Returns NEPSE index data

GET http://localhost:3001/api/today-price
  ↓ Returns today's stock prices
```

Both endpoints fetch from NEPSE official website.

---

## 📊 Data Flow

```
React App (localhost:5173)
    ↓
Express Proxy (localhost:3001)
    ↓
NEPSE Official API
(https://nepalstock.com.np)
```

---

## 💡 Tips

1. **Best Experience:** Use Chrome/Firefox for best compatibility
2. **Market Hours:** Data is most accurate during trading hours (11 AM - 3 PM Nepal Time)
3. **Refresh Rate:** Updates every 5 seconds automatically
4. **Error Recovery:** Click "Retry" button to manually refresh data
5. **Development:** Open browser DevTools (F12) to see console logs

---

## 📞 Support

For issues or questions:
1. Check the browser console for error messages
2. Review `NEPSE_DASHBOARD.md` for detailed documentation
3. Verify proxy server is running: `npm run server`
4. Check that NEPSE website is accessible

---

**Enjoy tracking NEPSE stocks! 📈**
