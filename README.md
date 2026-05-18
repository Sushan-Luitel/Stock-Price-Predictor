# Stock Price Predictor

An AI-powered web application for predicting stock prices from the Nepal Stock Exchange (NEPSE) using machine learning models.

## Project Overview

This project is developed as part of Kathmandu University's Computer Science and Engineering program. It aims to make stock market analysis accessible to everyday investors through an interactive dashboard powered by LSTM, Random Forest, and Linear Regression models.

## Technology Stack

### Backend
- **Framework**: Flask 2.3+
- **Language**: Python 3.9+
- **ML Libraries**: TensorFlow/Keras, Scikit-learn, TA-Lib
- **Data**: Pandas, NumPy
- **Databases**: MySQL 8.0+, MongoDB 6.0+

### Frontend
- **Framework**: React 18.0+
- **Visualization**: Recharts, Chart.js
- **HTTP Client**: Axios

### Tools & Services
- **Version Control**: Git & GitHub
- **IDE**: Visual Studio Code
- **API Testing**: Postman

## Project Structure

```
stock-price-predictor/
├── backend/              # Flask backend
│   ├── venv/            # Virtual environment
│   ├── models/          # ML models
│   ├── utils/           # Utility functions
│   ├── app.py           # Main Flask app
│   ├── config.py        # Configuration
│   └── requirements.txt # Dependencies
├── frontend/            # React frontend
├── scraper/             # Web scraper for NEPSE data
├── ml-model/            # Pre-trained models
├── dataset/             # Raw and processed data
├── docs/                # Documentation
└── README.md            # This file
```

## Installation & Setup

### 1. Backend Setup

Navigate to the backend directory:
```bash
cd backend
```

Activate virtual environment:
```bash
# Windows
.\venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

### 2. Frontend Setup

Navigate to the frontend directory:
```bash
cd frontend
```

Install dependencies:
```bash
npm install
npm install recharts axios
```

### 3. Database Setup

#### MySQL
```sql
CREATE DATABASE stock_predictor;
USE stock_predictor;
```

#### MongoDB
```bash
# MongoDB should be running locally or configured in .env
mongod
```

## Running the Application

### Backend
```bash
cd backend
python app.py
```
Backend will run on: `http://localhost:5000`

### Frontend
```bash
cd frontend
npm start
```
Frontend will run on: `http://localhost:3000`

## Features

- ✅ Historical stock data collection from NEPSE/Sharesansar
- ✅ Technical indicators: Moving Average, RSI, MACD
- ✅ Multiple ML models: LSTM, Random Forest, Linear Regression
- ✅ Interactive dashboard with real-time predictions
- ✅ Beginner-friendly UI with charts and graphs
- ✅ RESTful API endpoints

## Key Endpoints

- `GET /` - Welcome message
- `GET /api/health` - Health check
- `GET /api/stocks` - List available stocks
- `POST /api/predict` - Get stock price prediction

## Development Phases

1. **Data Collection** - Scrape historical NEPSE data
2. **Feature Engineering** - Create technical indicators
3. **Model Training** - Train ML models
4. **Evaluation** - Evaluate model performance
5. **Backend Integration** - Build Flask APIs
6. **Frontend Development** - Create React dashboard
7. **Testing & Deployment** - Test and deploy

## Team

- Arip Sunar (038006-24)
- Sanat Giri (037971-24)
- Subash Dhungana (037969-24)
- Sushan Luitel (037982-24)

## Submission

- **Department**: Computer Science and Engineering
- **University**: Kathmandu University
- **Date**: 04/26/2026

## License

This project is for educational purposes as part of the Kathmandu University curriculum.

---

**Next Steps**: See the SETUP_GUIDE.md for detailed setup instructions.
