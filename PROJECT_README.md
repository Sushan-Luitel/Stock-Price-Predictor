# Stock Price Predictor Project Documentation

## 1. Project Overview

This project is a stock market analysis and prediction system for NEPSE (Nepal Stock Exchange). It combines a modern web dashboard, live market data handling, historical candle data storage, and machine learning-based price prediction into a single integrated application.

The system is designed to help users:
- view live stock market information,
- analyze historical price movement,
- inspect stock details,
- view charts for daily and intraday data, and
- receive next-day price predictions based on historical patterns.

The project uses a frontend built with React and Vite, a backend built with Flask, a lightweight Node.js proxy for live market data, and a machine learning pipeline for forecasting.

---

## 2. Project Purpose and Objectives

### Main Purpose
To develop a practical stock prediction and visualization platform that can demonstrate how historical market data, live market feeds, and predictive modeling can be combined into a user-friendly application.

### Objectives
1. Build a dashboard for monitoring stock market activity.
2. Collect and organize historical and live stock data.
3. Provide visual charts for daily and intraday market movements.
4. Implement a prediction module for next-day stock price estimation.
5. Create a modular architecture that can be expanded for future improvements.

---

## 3. Problem Statement

Stock market analysis requires access to accurate and timely data, historical performance tracking, and predictive insights. In many cases, investors and students rely on scattered tools or static datasets, which make analysis difficult.

This project addresses that challenge by creating a unified solution that:
- retrieves market data from external sources,
- stores and manages data locally,
- presents it through an interactive dashboard,
- and applies predictive modeling for decision support.

---

## 4. Scope of the Project

### In Scope
- Live stock table display
- Search and sorting in the UI
- Stock detail modal
- Historical price chart rendering
- Intraday live chart support
- Next-day price prediction
- Data persistence in JSON files and optional database integration
- Machine learning model training and inference

### Out of Scope
- Full brokerage integration
- Real-time trading execution
- Advanced portfolio management
- Production-grade multi-user authentication

---

## 5. System Summary

The application follows a layered architecture:

- Frontend layer: React interface for visualization and user interaction
- Middleware/proxy layer: Node.js server to fetch and expose market data
- Backend layer: Flask API for prediction and data access
- Data layer: local JSON files and optional database storage
- ML layer: training and prediction using regression-based models
- Scraping layer: historical data collection from external web sources

This modular structure makes the system easier to understand, maintain, and extend.

---

## 6. Major Functional Modules

### 6.1 Frontend Module
The frontend is implemented with React and Vite.

Main responsibilities:
- render the dashboard,
- show market status and index information,
- display a searchable and sortable stock table,
- open stock detail views,
- call the backend prediction API,
- visualize historical and intraday charts.

Important frontend files:
- src/App.tsx: main dashboard and UI logic
- src/components/: reusable UI components such as charts and stock detail modal
- src/hooks/: live data hooks
- src/api/: API helper code
- src/styles/: CSS and UI styling

### 6.2 Proxy/Live Data Module
The Node.js server acts as a data bridge between the frontend and external market data sources.

Main responsibilities:
- serve live market data to the frontend,
- expose REST endpoints such as live price and stock information,
- store intraday and daily candle samples locally,
- normalize market data into a format usable by the UI.

Important file:
- server.js

### 6.3 Flask Backend Module
The Flask backend provides the core API endpoints for the system.

Main responsibilities:
- serve health checks,
- return historical candle data,
- accept new candle data,
- refresh daily data,
- provide prediction responses,
- manage file-based historical storage.

Important files:
- backend/app.py: main Flask application and prediction routes
- backend/db_api.py: database-related API endpoints
- backend/sql_models.py: SQLAlchemy models for database integration
- backend/prod_app.py: production-style Flask application

### 6.4 Data Storage Module
The project stores historical and intraday data in local JSON files under the data directory.

Key folders:
- data/daily/: daily candle data by symbol
- data/intraday/: intraday sample data files
- data/_manifest.json: manifest list of available symbols

This design allows the application to function even without a database.

### 6.5 Machine Learning Module
The project includes an ML pipeline for training prediction models.

Main responsibilities:
- prepare feature sets from historical prices,
- train regression-based models,
- evaluate model performance,
- save trained models and metrics,
- make predictions for new data.

Important files:
- backend/ml_pipeline.py
- backend/train_real.py
- ml-model/: trained model artifacts and performance metrics

### 6.6 Scraping Module
The scraper module collects historical stock data from online sources.

Main responsibilities:
- fetch stock data from external websites,
- parse tables and rows,
- clean and transform records,
- save data to CSV/JSON for future model training.

Important files:
- scraper/nepse_scraper.py
- scraper/scraper.py
- scraper/selenium_scraper.py
- scraper/backfill_batch.py

---

## 7. Core Data Flow

### 7.1 Live Market Data Flow
1. The frontend requests market data from the Node proxy.
2. The proxy contacts market data sources.
3. Data is normalized and returned to the UI.
4. The UI updates the stock table and live charts.

### 7.2 Historical Data Flow
1. Historical data is collected using the scraper.
2. Data is cleaned and stored in local files or database tables.
3. The backend serves the daily candle data to charts and prediction logic.
4. The frontend renders historical charts using these candle datasets.

### 7.3 Prediction Flow
1. The user selects a stock symbol.
2. The frontend sends a prediction request to the Flask backend.
3. The backend loads historical data for the symbol.
4. It prepares feature values using technical indicators.
5. If model files exist, the model predicts the next price.
6. The backend returns the predicted price and direction to the frontend.
7. The UI displays the prediction result to the user.

---

## 8. System Flow Diagram (Text-Based)

The following simplified diagram describes the overall architecture:

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Node.js Proxy Server]
    B --> D[Flask Backend API]
    C --> E[Live Market Data Source]
    D --> F[Historical Data Files]
    D --> G[Machine Learning Models]
    D --> H[Optional Database]
    I[Scraper Module] --> F
    I --> G
    F --> D
    G --> D
    D --> B
```

---

## 9. Component Interaction Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant N as Node Proxy
    participant B as Flask Backend
    participant M as ML Model
    participant D as Data Store

    U->>F: Open dashboard
    F->>N: Request live stock data
    N->>D: Read/write intraday/daily samples
    N-->>F: Return live market data

    U->>F: Select stock and predict
    F->>B: POST /api/predict
    B->>D: Load historical data
    B->>M: Use trained model if available
    M-->>B: Predicted price
    B-->>F: Return prediction result
    F-->>U: Show forecast
```

---

## 10. Database and Data Storage Design

The project supports both file-based and database-oriented storage.

### File-Based Storage
Used by default for simplicity and portability.
- data/daily/: daily OHLCV candles
- data/intraday/: intraday samples
- ml-model/: trained model artifacts and metrics

### Optional Database Storage
The backend includes SQLAlchemy-based support for structured storage.
- daily_candles table
- prediction table
- company table

This makes the project suitable for future upgrades into a more scalable system.

---

## 11. Machine Learning Approach

The prediction module uses historical stock price data and technical indicators.

### Features used in training
- Close price
- Moving averages (MA_20, MA_50)
- EMA_10
- RSI
- MACD
- Lag features such as previous close values
- Volume

### Algorithms used
- Linear Regression
- Random Forest Regressor
- LSTM (optional training path depending on environment support)

### Output
The prediction API returns:
- current price,
- predicted price,
- change amount,
- percentage change,
- direction (up/down),
- whether fallback logic was used.

---

## 12. Development Procedure

The development process followed a modular approach:

### Step 1: Requirement Analysis
- Identify the core business goal: stock monitoring and prediction.
- Decide on required user features and data requirements.

### Step 2: Frontend Development
- Create the UI structure with React.
- Add charts, cards, search, filtering, and modal components.

### Step 3: Data Collection Setup
- Configure the live data proxy.
- Implement scraper logic for historical data collection.
- Store fetched data in structured files.

### Step 4: Backend API Development
- Implement Flask endpoints for health checks, candlestick retrieval, and prediction.
- Connect API responses to the frontend.

### Step 5: Machine Learning Integration
- Prepare training datasets.
- Train suitable regression models.
- Save model artifacts and evaluate results.

### Step 6: Testing and Validation
- Validate API responses.
- Check UI rendering and chart data loading.
- Test prediction logic for supported symbols.

### Step 7: Deployment Preparation
- Run the frontend and backend locally.
- Prepare Docker-based deployment options if needed.
- Make the project ready for demonstration or further enhancement.

---

## 13. Development Tools and Technologies

### Frontend
- React
- Vite
- Axios
- Recharts
- Lightweight Charts

### Backend
- Flask
- Flask-CORS
- Python
- Pandas
- NumPy
- Requests

### Data and ML
- Scikit-learn
- Pandas
- NumPy
- Pickle for model persistence
- JSON for structured local storage

### Additional Tools
- Node.js
- Express
- Docker Compose
- ESLint

---

## 14. Project Structure Summary

```text
project-root/
├── src/                     # React frontend source files
├── backend/                 # Flask backend, ML logic, data APIs
├── scraper/                 # web scraping scripts
├── data/                    # historical and intraday stock data
├── ml-model/                # trained model files and metrics
├── server.js                # Node proxy server
├── main.py                  # standalone Python entry point
├── package.json             # frontend and Node dependencies
├── docker-compose.yml       # container orchestration file
└── README.md                # basic project information
```

---

## 15. Important Design Notes for Diagrams

This project can be represented in several diagram styles:

### A. Context Diagram
- User interacts with the frontend
- Frontend connects to live proxy and Flask backend
- Backend interacts with models and data files

### B. Data Flow Diagram
- Scraper collects data
- Data stored in local files/database
- Backend serves to UI
- Prediction is generated using historical features

### C. Sequence Diagram
- Prediction request lifecycle from UI to backend to model and back

### D. Deployment Diagram
- Frontend served locally via Vite
- Backend served via Flask
- Proxy server via Node.js
- Optional database and Docker layer for deployment

---

## 16. Advantages of the Current System

- Simple and easy to understand architecture
- Low dependency on external services for basic operation
- Clear separation between UI, API, data, and model layers
- Good for academic project demonstrations and report writing
- Extensible for future upgrades such as real-time alerts, more models, or database scaling

---

## 17. Limitations / Future Enhancements

### Current Limitations
- Some functionality depends on external market data availability
- Local JSON storage may not scale as well as a full database system
- Prediction accuracy depends on the available historical dataset and model quality

### Possible Future Improvements
- Add user authentication
- Integrate a real database system in production
- Add more advanced deep learning models
- Introduce automated daily backfill
- Improve visualization with more charts and forecasting options
- Add alerts and portfolio analysis features

---

## 18. Conclusion

This project demonstrates a complete workflow for building a stock price prediction and visualization system. It combines frontend development, backend API design, live data handling, web scraping, machine learning, and data storage into a single working application.

It is especially suitable for academic and project-report purposes because it clearly shows:
- system architecture,
- data flow,
- module responsibilities,
- model training logic,
- and the full development lifecycle.
