"""Train ML models on all scraped NEPSE stocks"""
import pandas as pd
import numpy as np
import pickle
import json
import os
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from db import load_historical_data, get_all_symbols

DATA_DIR = 'scraper/data'
MODEL_DIR = 'ml-model'
os.makedirs(MODEL_DIR, exist_ok=True)

def prepare_features(df):
    df = df.copy()
    df['MA_20']       = df['close'].rolling(20).mean()
    df['MA_50']       = df['close'].rolling(50).mean()
    df['EMA_10']      = df['close'].ewm(span=10).mean()
    delta             = df['close'].diff()
    gain              = delta.where(delta > 0, 0).rolling(14).mean()
    loss              = -delta.where(delta < 0, 0).rolling(14).mean()
    df['RSI']         = 100 - (100 / (1 + gain / loss))
    df['MACD']        = df['close'].ewm(span=12).mean() - df['close'].ewm(span=26).mean()
    df['Close_lag_1'] = df['close'].shift(1)
    df['Close_lag_2'] = df['close'].shift(2)
    df['Close_lag_3'] = df['close'].shift(3)
    df['Target']      = df['close'].shift(-1)
    return df.dropna()

def train_stock(symbol):
    print(f"\n{'='*50}")
    print(f"Training models for {symbol}...")
    print(f"{'='*50}")

    try:
        df = load_historical_data(symbol)

        if df.empty:
         print(f"  ❌ No data found for {symbol}")
         return None

        df['date'] = pd.to_datetime(df['date'])

        df = df.sort_values('date').reset_index(drop=True)

        if len(df) < 100:
            print(f"  ⚠️ Not enough data for {symbol} ({len(df)} records), skipping.")
            return None

        df = prepare_features(df)
        print(f"  Records: {len(df)}")

        features = ['close', 'MA_20', 'MA_50', 'EMA_10', 'RSI', 'MACD',
                    'Close_lag_1', 'Close_lag_2', 'Close_lag_3', 'volume']

        X = df[features].values
        y = df['Target'].values

        scaler = MinMaxScaler()
        X_scaled = scaler.fit_transform(X)

        split = int(0.8 * len(X))
        X_train, X_test = X_scaled[:split], X_scaled[split:]
        y_train, y_test = y[:split], y[split:]

        # Linear Regression
        lr = LinearRegression()
        lr.fit(X_train, y_train)
        y_pred = lr.predict(X_test)
        lr_r2 = float(r2_score(y_test, y_pred))
        lr_rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        lr_mae = float(mean_absolute_error(y_test, y_pred))
        print(f"  Linear Regression → R²: {lr_r2:.4f} | RMSE: {lr_rmse:.2f} | MAE: {lr_mae:.2f}")

        # Random Forest
        rf = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
        rf.fit(X_train, y_train)
        y_pred = rf.predict(X_test)
        rf_r2 = float(r2_score(y_test, y_pred))
        rf_rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        rf_mae = float(mean_absolute_error(y_test, y_pred))
        print(f"  Random Forest     → R²: {rf_r2:.4f} | RMSE: {rf_rmse:.2f} | MAE: {rf_mae:.2f}")

        # Save models per stock
        stock_dir = os.path.join(MODEL_DIR, symbol)
        os.makedirs(stock_dir, exist_ok=True)

        with open(f'{stock_dir}/linear_regression.pkl', 'wb') as f:
            pickle.dump(lr, f)
        with open(f'{stock_dir}/random_forest.pkl', 'wb') as f:
            pickle.dump(rf, f)
        with open(f'{stock_dir}/scaler.pkl', 'wb') as f:
            pickle.dump(scaler, f)

        metrics = {
            'symbol': symbol,
            'records': len(df),
            'linear_regression': {'r2': lr_r2, 'rmse': lr_rmse, 'mae': lr_mae},
            'random_forest': {'r2': rf_r2, 'rmse': rf_rmse, 'mae': rf_mae},
        }

        with open(f'{stock_dir}/metrics.json', 'w') as f:
            json.dump(metrics, f, indent=2)

        print(f"  ✅ Models saved to {stock_dir}/")
        return metrics

    except Exception as e:
        print(f"  ❌ Error training {symbol}: {e}")
        return None

# ── Train all stocks ─────────────────────────────────────────
all_metrics = []
symbols = get_all_symbols()

print(f"Found {len(symbols)} companies in database")
print("Training models for all companies...\n")

for symbol in symbols:
    metrics = train_stock(symbol)
    if metrics:
        all_metrics.append(metrics)
# csv_files = [f for f in os.listdir(DATA_DIR) if f.endswith('.csv')]

# print(f"Found {len(csv_files)} stock CSV files")
# print(f"Training models for all stocks...\n")

# for csv_file in sorted(csv_files):
#     symbol = csv_file.replace('.csv', '')
#     csv_path = os.path.join(DATA_DIR, csv_file)
#     metrics = train_stock(symbol, csv_path)
#     if metrics:
#         all_metrics.append(metrics)

# ── Summary ──────────────────────────────────────────────────
print(f"\n{'='*60}")
print("TRAINING SUMMARY")
print(f"{'='*60}")
print(f"{'Symbol':<12} {'Records':<10} {'LR R²':<10} {'RF R²':<10}")
print("-"*42)
for m in all_metrics:
    print(f"{m['symbol']:<12} {m['records']:<10} {m['linear_regression']['r2']:<10.4f} {m['random_forest']['r2']:<10.4f}")

with open(f'{MODEL_DIR}/all_metrics.json', 'w') as f:
    json.dump(all_metrics, f, indent=2)

print(f"\n✅ All models trained! Total stocks: {len(all_metrics)}")
print(f"Models saved in: {MODEL_DIR}/")