"""Train a single stock's models and save them to ml-model/<SYMBOL>

Usage: python backend/train_one.py ADBL
"""
import os
import sys
import pickle
import json
from datetime import datetime

import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

# Import DB loader (when running this script as `python backend/train_one.py`,
# the script directory `backend` is added to sys.path so `db` resolves to backend/db.py)
try:
    from db import load_historical_data
except Exception:
    # Fallback if running from a different cwd
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__))))
    from db import load_historical_data

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml-model')
os.makedirs(MODEL_DIR, exist_ok=True)


def prepare_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['MA_20'] = df['close'].rolling(20).mean()
    df['MA_50'] = df['close'].rolling(50).mean()
    df['EMA_10'] = df['close'].ewm(span=10).mean()
    delta = df['close'].diff()
    gain = delta.where(delta > 0, 0).rolling(14).mean()
    loss = -delta.where(delta < 0, 0).rolling(14).mean()
    df['RSI'] = 100 - (100 / (1 + gain / loss))
    df['MACD'] = df['close'].ewm(span=12).mean() - df['close'].ewm(span=26).mean()
    df['Close_lag_1'] = df['close'].shift(1)
    df['Close_lag_2'] = df['close'].shift(2)
    df['Close_lag_3'] = df['close'].shift(3)
    df['Target'] = df['close'].shift(-1)
    return df.dropna()


def train_symbol(symbol: str):
    symbol = symbol.strip().upper()
    print(f"Training models for {symbol}...")

    df = load_historical_data(symbol)
    if df is None or df.empty:
        print(f"No historical data for {symbol}")
        return 1

    if 'date' in df.columns:
        df['date'] = pd.to_datetime(df['date'], errors='coerce')
    else:
        print(f"Historical data for {symbol} missing 'date' column")
        return 1

    df = df.sort_values('date').reset_index(drop=True)
    if len(df) < 100:
        print(f"Not enough records for {symbol}: {len(df)}")
        return 1

    df = prepare_features(df)
    features = ['close','MA_20','MA_50','EMA_10','RSI','MACD','Close_lag_1','Close_lag_2','Close_lag_3','volume']
    X = df[features].values
    y = df['Target'].values

    scaler = MinMaxScaler()
    X_scaled = scaler.fit_transform(X)

    split = int(0.8 * len(X_scaled))
    X_train, X_test = X_scaled[:split], X_scaled[split:]
    y_train, y_test = y[:split], y[split:]

    # Train linear regression
    lr = LinearRegression()
    lr.fit(X_train, y_train)
    y_pred_lr = lr.predict(X_test)
    lr_r2 = r2_score(y_test, y_pred_lr)

    # Train random forest
    rf = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
    rf.fit(X_train, y_train)
    y_pred_rf = rf.predict(X_test)
    rf_r2 = r2_score(y_test, y_pred_rf)

    # Save models
    stock_dir = os.path.join(MODEL_DIR, symbol)
    os.makedirs(stock_dir, exist_ok=True)

    with open(os.path.join(stock_dir, 'linear_regression.pkl'), 'wb') as fh:
        pickle.dump(lr, fh)
    with open(os.path.join(stock_dir, 'random_forest.pkl'), 'wb') as fh:
        pickle.dump(rf, fh)
    with open(os.path.join(stock_dir, 'scaler.pkl'), 'wb') as fh:
        pickle.dump(scaler, fh)

    metrics = {
        'symbol': symbol,
        'records': len(df),
        'linear_regression': {'r2': float(lr_r2)},
        'random_forest': {'r2': float(rf_r2)},
    }
    with open(os.path.join(stock_dir, 'metrics.json'), 'w') as fh:
        json.dump(metrics, fh, indent=2)

    print(f"Saved models to {stock_dir}")
    print(json.dumps(metrics, indent=2))
    return 0


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('Usage: python backend/train_one.py SYMBOL')
        sys.exit(1)
    symbol_arg = sys.argv[1]
    code = train_symbol(symbol_arg)
    sys.exit(code)
