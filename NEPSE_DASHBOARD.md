# NEPSE Stock Market Dashboard

A React-based real-time dashboard for monitoring Nepal Stock Exchange (NEPSE) market data with a Node.js/Express proxy server to handle CORS.

## Features

- **Live NEPSE Index Display**: Shows current NEPSE index value with point and percentage changes
- **Real-time Stock Prices**: Table displaying top 50 stocks with:
  - Symbol, Last Traded Price (LTP)
  - Point Change & % Change
  - Open, High, Low, Volume
- **Polling Every 5 Seconds**: Data automatically refreshes every 5 seconds using `useEffect` and `setInterval`
- **Color Coding**: Green for positive changes, red for negative changes
- **Market Status Badge**: Shows "Market Open" or "Market Closed" based on NEPSE hours
  - NEPSE Hours: Sunday–Thursday, 11:00 AM – 3:00 PM Nepal Time
- **Loading States**: Spinner while data is being fetched
- **Error Handling**: Error banners with retry functionality
- **Responsive Design**: Mobile, tablet, and desktop friendly

## Project Structure

```
frontend/
├── src/
│   ├── App.jsx              # Main React component
│   ├── App.css              # Styling
│   ├── hooks/
│   │   └── useNepseData.js  # Custom hook for polling data
│   ├── index.tsx
│   ├── main.jsx
│   └── index.css
├── server.js                # Express proxy server
├── package.json
├── vite.config.js
└── README.md
```

## Setup

### Prerequisites

- Node.js 16+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:

```bash
npm install
```

This installs:
- **React 19**: UI framework
- **Express 4.18**: Backend proxy server
- **CORS 2.8.5**: Cross-origin resource sharing
- **node-fetch 3.3.2**: Fetch API for Node.js
- **concurrently 8.2.2**: Run multiple commands in parallel
- **Vite 8**: Build tool
- **ESLint**: Code linting

## Running the Application

### Development Mode (Recommended)

Start both the Express proxy server and Vite dev server simultaneously:

```bash
npm run dev
```

This command:
- Starts Express proxy on `http://localhost:3001`
- Starts Vite dev server on `http://localhost:5173`

### Server Only

To run just the proxy server:

```bash
npm run server
```

### Frontend Only

To run just the Vite dev server:

```bash
npm run vite
```

### Build for Production

```bash
npm run build
```

## Architecture

### Frontend (React)

**Custom Hook: `useNepseData`**

```javascript
const { liveData, todayPrices, loading, error, refetch } = useNepseData();
```

- Fetches live NEPSE index data from proxy
- Fetches today's stock prices from proxy
- Polls every 5 seconds using `setInterval`
- Proper cleanup with `useEffect` return function
- Returns: `{ liveData, todayPrices, loading, error, refetch }`

**Components:**

1. **NepseIndexCard**: Displays NEPSE index with changes and market status
2. **MarketStatus**: Shows market open/closed badge with Nepal time
3. **StockTable**: Renders table of stock prices with color-coded changes
4. **App**: Main component orchestrating the dashboard

### Backend (Express Proxy Server)

**Endpoints:**

```
GET /health
  → Health check endpoint

GET /api/live
  → Proxies to: https://nepalstock.com.np/api/nots/market/data/live
  → Returns: Live NEPSE index data

GET /api/today-price
  → Proxies to: https://nepalstock.com.np/api/nots/nepse-data/today-price
  → Returns: Today's stock price data
```

**Features:**

- CORS enabled for all routes
- Automatic User-Agent header to avoid blocking
- Error handling with descriptive messages
- Runs on port 3001

## API Integration

The app connects to two NEPSE endpoints via the proxy:

1. **Live Market Data**: `/api/live`
   - Provides NEPSE index, current value, changes
   
2. **Today's Prices**: `/api/today-price`
   - Provides all stock prices for the day

Both are proxied through the Express server to bypass CORS restrictions.

## Data Polling Strategy

- **Interval**: 5 seconds
- **On Mount**: Data is fetched immediately
- **Cleanup**: Interval is cleared on unmount
- **Error Recovery**: Errors are caught and displayed with retry option
- **No Race Conditions**: Using `useRef` for interval ID to prevent multiple intervals

## Market Status Logic

The market status is calculated based on Nepal Standard Time (UTC+5:45):

```javascript
function isMarketOpen() {
  // Open: Sunday (0) - Thursday (4), NOT Friday (5) or Saturday (6)
  // Hours: 11:00 AM (660 mins) to 3:00 PM (900 mins)
}
```

## Styling

- **Modern UI**: Clean, minimal design with gradients
- **Color Scheme**: 
  - Green (#10b981): Positive changes
  - Red (#ef4444): Negative changes
  - Blue (#3b82f6): Primary accent
- **Responsive**: Mobile, tablet, and desktop optimized
- **Accessibility**: High contrast, readable fonts

## Error Handling

- Network errors are caught and displayed with retry button
- Graceful fallbacks when data is unavailable
- Loading spinners during data fetches
- Descriptive error messages for debugging

## Performance Optimizations

- `useMemo` for filtering/transforming stock data
- `useRef` to prevent recreating interval callbacks
- Proper cleanup with `useEffect` return
- Efficient re-renders with React 19

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting

### "Failed to fetch live data"
- Check if the proxy server is running on port 3001
- Verify NEPSE website is accessible
- Check browser console for detailed errors

### "No stock data available"
- NEPSE API may not have data outside market hours
- Try during market hours: Sun-Thu, 11 AM - 3 PM Nepal time
- Click "Retry" button to manually refresh

### Port Already in Use
- Change proxy port in `server.js` from 3001 to another port
- Update `useNepseData.js` to use new port

## Future Enhancements

- [ ] Historical price charts
- [ ] Technical indicators (RSI, MACD)
- [ ] Watchlist functionality
- [ ] Search and filter
- [ ] Stock details page
- [ ] Price alerts
- [ ] Export to CSV
- [ ] Dark mode toggle

## License

MIT

## Notes

- Data updates every 5 seconds automatically
- Market status reflects NEPSE trading hours (Sun-Thu, 11 AM - 3 PM Nepal Time)
- No authentication required
- Educational purpose - not for real trading decisions
