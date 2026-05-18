import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

interface StockData {
  name: string;
  price: number;
  change: number;
}

const App: React.FC = () => {
  const [stocks, setStocks] = useState<StockData[]>([]);
  const [selectedStock, setSelectedStock] = useState<string>('');

  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:5000/api/stocks');
      setStocks(response.data.data || []);
    } catch (error) {
      console.error('Error fetching stocks:', error);
    }
  };

  const handlePredict = async (): Promise<void> => {
    if (!selectedStock) return;
    try {
      const response = await axios.post('http://localhost:5000/api/predict', {
        symbol: selectedStock
      });
      console.log('Prediction:', response.data);
      alert('Prediction: ' + JSON.stringify(response.data.prediction));
    } catch (error) {
      console.error('Error getting prediction:', error);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>📈 Stock Price Predictor</h1>
        <p>AI-Powered Predictions for Nepal Stock Exchange</p>
      </header>

      <main className="App-main">
        <section className="stock-section">
          <h2>Select a Stock</h2>
          <div className="control-group">
            <select
              value={selectedStock}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedStock(e.target.value)}
              className="stock-select"
            >
              <option value="">Choose a stock...</option>
              {stocks.map((stock: StockData, idx: number) => (
                <option key={idx} value={stock.name}>
                  {stock.name}
                </option>
              ))}
            </select>
            <button onClick={handlePredict} className="predict-btn">
              Get Prediction
            </button>
          </div>
        </section>

        <section className="info-section">
          <h2>Welcome!</h2>
          <p>
            Stock Price Predictor is an AI-powered platform that helps you make
            informed investment decisions using machine learning models trained
            on Nepal Stock Exchange data.
          </p>
          <ul>
            <li>✅ Real-time stock data analysis</li>
            <li>✅ AI-powered price predictions</li>
            <li>✅ Technical indicators visualization</li>
            <li>✅ Beginner-friendly dashboard</li>
          </ul>
        </section>
      </main>

      <footer className="App-footer">
        <p>© 2026 Stock Price Predictor | Kathmandu University</p>
      </footer>
    </div>
  );
};

export default App;
