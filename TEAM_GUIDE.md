# 📈 Stock Price Predictor - Team Development Guide

**Project**: Stock Price Predictor for Nepal Stock Market (COMP 207 - Kathmandu University)  
**Deadline**: April 26, 2026  
**Tech Stack**: Python (Flask), React (TypeScript), MySQL, MongoDB, TensorFlow

---

## 🎯 Team Member Roles & Responsibilities

### **Member 1: Backend Developer (Flask API)**
**Primary Role**: Develop and maintain REST API endpoints

**Tasks**:
- ✅ Set up Flask application structure
- ✅ Configure database connections (MySQL & MongoDB)
- ✅ Create REST API endpoints:
  - `GET /` - Health check
  - `GET /api/health` - System health status
  - `GET /api/stocks` - List available stocks
  - `POST /api/predict` - Get stock price prediction
- ⏳ **CURRENT PRIORITY**: Load trained ML models and integrate with `/api/predict` endpoint
- ⏳ Implement data validation and error handling
- ⏳ Add API authentication if needed
- ⏳ Deploy to cloud (Heroku/AWS)

**Files to Work On**:
- `backend/app.py` - Main Flask application
- `backend/config.py` - Configuration management
- `backend/.env` - Environment variables
- `backend/requirements.txt` - Python dependencies

**How to Setup**:
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate        # Windows
# source venv/bin/activate    # macOS/Linux

pip install -r requirements.txt
```

**How to Run**:
```bash
cd backend
.\venv\Scripts\activate        # Windows
python app.py
# Access at: http://localhost:5000
```

---

### **Member 2: Frontend Developer (React UI)**
**Primary Role**: Build and enhance user interface

**Tasks**:
- ✅ Set up React project with TypeScript
- ✅ Create dashboard UI with stock selector
- ✅ Implement prediction button
- ⏳ **CURRENT PRIORITY**: Add Recharts for price visualization charts
- ⏳ Create components for:
  - Stock selector dropdown
  - Historical price line chart
  - Technical indicators display (MA, RSI, MACD)
  - Prediction results panel
  - Confidence score visualization
- ⏳ Implement error handling and loading states
- ⏳ Add responsive design for mobile
- ⏳ Deploy to cloud (Netlify/Vercel)

**Files to Work On**:
- `frontend/src/App.tsx` - Main component
- `frontend/src/App.css` - Styling
- `frontend/package.json` - Dependencies
- `frontend/tsconfig.json` - TypeScript config

**How to Setup**:
```bash
cd frontend
npm install
```

**How to Run**:
```bash
cd frontend
npm start
# Access at: http://localhost:3000
```

---

### **Member 3: ML/Data Science Developer**
**Primary Role**: Build and train machine learning models

**Tasks**:
- ✅ Set up Python ML environment with TensorFlow, scikit-learn
- ✅ Create data processing pipeline (normalization, feature engineering)
- ✅ Implement technical indicators (Moving Average, RSI, MACD)
- ✅ Build ML models:
  - Linear Regression
  - Random Forest
  - LSTM Neural Network
- ⏳ **CURRENT PRIORITY**: Train models using `python backend/ml_pipeline.py`
- ⏳ Evaluate model performance (RMSE, MAE, R² score)
- ⏳ Save trained models to `ml-model/` folder
- ⏳ Optimize model hyperparameters
- ⏳ Create model comparison reports

**Files to Work On**:
- `backend/ml_pipeline.py` - Complete training pipeline
- `backend/models/model_trainer.py` - Model training classes
- `backend/utils/data_processor.py` - Data processing utilities
- `ml-model/` - Trained model storage

**How to Setup**:
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

**How to Run ML Training**:
```bash
cd backend
.\venv\Scripts\activate        # Windows
python ml_pipeline.py
# Models will be saved to ml-model/ folder
```

---

### **Member 4: Database & DevOps**
**Primary Role**: Set up databases and manage deployment

**Tasks**:
- ⏳ **CURRENT PRIORITY**: Create MySQL database and tables:
  ```sql
  CREATE DATABASE stock_predictor;
  CREATE TABLE stocks (id INT PRIMARY KEY, symbol VARCHAR(10), name VARCHAR(100));
  CREATE TABLE historical_data (id INT PRIMARY KEY, stock_id INT, date DATE, open DECIMAL, high DECIMAL, low DECIMAL, close DECIMAL, volume INT);
  CREATE TABLE predictions (id INT PRIMARY KEY, stock_id INT, date DATE, predicted_price DECIMAL, model_type VARCHAR(50), confidence FLOAT);
  CREATE TABLE technical_indicators (id INT PRIMARY KEY, stock_id INT, date DATE, ma_20 DECIMAL, rsi DECIMAL, macd DECIMAL);
  CREATE TABLE users (id INT PRIMARY KEY, username VARCHAR(100), email VARCHAR(100), password_hash VARCHAR(255));
  ```
- ⏳ Set up MongoDB collections
- ⏳ Configure `.env` file with database credentials
- ⏳ Set up backups and disaster recovery
- ⏳ Configure CI/CD pipeline
- ⏳ Deploy to cloud platform
- ⏳ Monitor system performance

**Files to Work On**:
- `backend/.env` - Database credentials
- Database migration scripts
- Deployment configuration

**How to Setup MySQL**:
```bash
# Install MySQL 8.0+
# Create database and tables using the schema above
mysql -u root -p
# Then execute SQL commands above
```

---

### **Member 5: Web Scraper Developer**
**Primary Role**: Fetch real stock data from Nepal Stock Exchange

**Tasks**:
- ⏳ **CURRENT PRIORITY**: Implement web scraper for NEPSE data
- ⏳ Scrape from:
  - Sharesansar (nepse.com.np)
  - NEPSE official website
- ⏳ Extract data:
  - Stock symbol and name
  - Daily OHLCV (Open, High, Low, Close, Volume)
  - Technical indicators
- ⏳ Store scraped data in MySQL
- ⏳ Schedule daily data collection (Celery/APScheduler)
- ⏳ Handle errors and retry logic

**Files to Work On**:
- `scraper/scraper.py` - Web scraper implementation
- Scheduler configuration

**How to Run**:
```bash
cd scraper
python scraper.py
# Data will be stored in database
```

---

## 🚀 Complete Setup Instructions (For All Team Members)

### **Step 1: Clone/Get Project**
```bash
cd c:\Users\Swift\stock-price-predictor
# Already cloned - ready to work!
```

### **Step 2: Install Python (Backend)**
```bash
# Download Python 3.11+ from python.org
# Or use: choco install python (if using Chocolatey)
python --version  # Verify
```

### **Step 3: Install Node.js (Frontend)**
```bash
# Download from nodejs.org or use: choco install nodejs
node --version  # Verify
npm --version   # Verify
```

### **Step 4: Install Database Servers**

**MySQL 8.0+**:
```bash
# Download from mysql.com or use: choco install mysql
# Or use: docker pull mysql:8.0
```

**MongoDB 6.0+**:
```bash
# Download from mongodb.com or use: choco install mongodb
# Or use: docker pull mongodb/mongodb-community-server:6.0
```

### **Step 5: Set Up Environment Variables**
Create `backend/.env`:
```
FLASK_ENV=development
DEBUG=True
FLASK_PORT=5000

MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=stock_predictor

MONGODB_URI=mongodb://localhost:27017/stock_predictor
```

### **Step 6: Setup Each Component**

**Backend**:
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

**Frontend**:
```bash
cd frontend
npm install
```

---

## 🎮 How to Run Everything

### **Option 1: Run Everything Separately (For Development)**

**Terminal 1 - Backend**:
```bash
cd c:\Users\Swift\stock-price-predictor\backend
.\venv\Scripts\activate
python app.py
# Runs on http://localhost:5000
```

**Terminal 2 - Frontend**:
```bash
cd c:\Users\Swift\stock-price-predictor\frontend
npm start
# Runs on http://localhost:3000
```

**Terminal 3 - ML Training** (when needed):
```bash
cd c:\Users\Swift\stock-price-predictor\backend
.\venv\Scripts\activate
python ml_pipeline.py
# Trains models and saves to ml-model/
```

**Terminal 4 - Data Scraper** (when needed):
```bash
cd c:\Users\Swift\stock-price-predictor\scraper
python scraper.py
# Fetches latest stock data
```

### **Option 2: Run Backend Only (Quick Test)**
```bash
cd backend
.\venv\Scripts\activate
python app.py
# Test API at http://localhost:5000/api/health
```

### **Option 3: Run Frontend Only (UI Development)**
```bash
cd frontend
npm start
# Frontend will show errors until backend is running
```

---

## 📋 Workflow & Git Usage

### **Before Starting Work**:
```bash
git pull origin main
git checkout -b feature/your-task-name
```

### **After Making Changes**:
```bash
git add .
git commit -m "Brief description of changes"
git push origin feature/your-task-name
# Create Pull Request for review
```

### **Pull Latest Changes**:
```bash
git pull origin main
```

---

## 🔗 API Endpoints Reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/` | Home page message |
| GET | `/api/health` | System health status |
| GET | `/api/stocks` | Get list of stocks |
| POST | `/api/predict` | Get price prediction |

### **Example API Calls**:

**Get Health Status**:
```bash
curl http://localhost:5000/api/health
```

**Get Prediction** (after models are trained):
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"symbol": "NABIL"}'
```

---

## 📦 Project Structure

```
stock-price-predictor/
├── backend/
│   ├── app.py                 # Flask main app
│   ├── config.py              # Configuration
│   ├── requirements.txt        # Python dependencies
│   ├── .env                   # Environment variables
│   ├── models/
│   │   └── model_trainer.py   # ML model training
│   ├── utils/
│   │   └── data_processor.py  # Data processing
│   ├── ml_pipeline.py         # Complete ML training
│   └── venv/                  # Python virtual environment
├── frontend/
│   ├── src/
│   │   ├── App.tsx            # Main React component
│   │   ├── App.css            # Styling
│   │   ├── index.tsx          # Entry point
│   │   └── index.html         # HTML template
│   ├── package.json           # NPM dependencies
│   ├── tsconfig.json          # TypeScript config
│   └── node_modules/          # Installed packages
├── ml-model/                  # Trained ML models storage
├── scraper/
│   └── scraper.py             # Web scraper
├── dataset/                   # Raw data storage
├── README.md                  # Project overview
└── TEAM_GUIDE.md             # This file
```

---

## ✅ Checklist for Project Completion

### **Phase 1: Setup** ✅ DONE
- [x] Python environment setup
- [x] Node.js environment setup
- [x] Flask backend created
- [x] React frontend created

### **Phase 2: Development** ⏳ IN PROGRESS
- [ ] Train ML models (`python backend/ml_pipeline.py`)
- [ ] Connect models to API endpoint
- [ ] Populate stock data via scraper
- [ ] Create database tables
- [ ] Add frontend charts and visualizations

### **Phase 3: Testing** ⏳ PENDING
- [ ] Unit tests for backend
- [ ] Integration tests for API
- [ ] Frontend component tests
- [ ] End-to-end workflow tests

### **Phase 4: Deployment** ⏳ PENDING
- [ ] Deploy backend to Heroku/AWS
- [ ] Deploy frontend to Netlify/Vercel
- [ ] Set up production databases
- [ ] Configure monitoring & logging

---

## 🆘 Troubleshooting

### **"ModuleNotFoundError: No module named 'flask'"**
```bash
cd backend
.\venv\Scripts\activate
pip install -r requirements.txt
```

### **"npm ERR! code ERESOLVE"**
```bash
cd frontend
npm install --legacy-peer-deps
```

### **"Cannot connect to MySQL"**
- Check if MySQL service is running
- Verify credentials in `.env` file
- Ensure database exists: `CREATE DATABASE stock_predictor;`

### **"Port 5000 already in use"**
```bash
netstat -ano | findstr :5000
taskkill /PID <PID> /F
# Or change FLASK_PORT in .env
```

### **"Port 3000 already in use"**
```bash
npx kill-port 3000
```

---

## 📞 Communication

- Use GitHub Issues for bug reports
- Use GitHub Discussions for questions
- Create pull requests for code review
- Tag team members for urgent issues

---

## 🎓 Resources

- **Flask Docs**: https://flask.palletsprojects.com/
- **React Docs**: https://react.dev/
- **TensorFlow Guide**: https://www.tensorflow.org/guide
- **scikit-learn**: https://scikit-learn.org/
- **MySQL Docs**: https://dev.mysql.com/doc/
- **MongoDB Docs**: https://docs.mongodb.com/

---

**Last Updated**: May 14, 2026  
**Project Lead**: AI Assistant  
**Status**: 🟢 Ready for Team Development
