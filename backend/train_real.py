"""Train ML models on real NEPSE data"""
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
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout
from tensorflow.keras.callbacks import EarlyStopping

# ── Load real data ──────────────────────────────────────────
print("Loading real NEPSE data...")
df = pd.read_csv('scraper/data/NABIL.csv')
df['date'] = pd.to_datetime(df['date'])
df = df.sort_values('date').reset_index(drop=True)
print(f"Loaded {len(df)} records from {df['date'].min()} to {df['date'].max()}")

# ── Feature engineering ─────────────────────────────────────
print("Creating features...")
df['MA_20']       = df['close'].rolling(20).mean()
df['MA_50']       = df['close'].rolling(50).mean()
df['EMA_10']      = df['close'].ewm(span=10).mean()

# RSI
delta = df['close'].diff()
gain  = delta.where(delta > 0, 0).rolling(14).mean()
loss  = -delta.where(delta < 0, 0).rolling(14).mean()
df['RSI'] = 100 - (100 / (1 + gain / loss))

# MACD
df['MACD'] = df['close'].ewm(span=12).mean() - df['close'].ewm(span=26).mean()

# Lag features
df['Close_lag_1'] = df['close'].shift(1)
df['Close_lag_2'] = df['close'].shift(2)
df['Close_lag_3'] = df['close'].shift(3)

# Target = next day close
df['Target'] = df['close'].shift(-1)
df = df.dropna()
print(f"Features ready. Dataset size: {len(df)}")

# ── Prepare X and y ─────────────────────────────────────────
features = ['close', 'MA_20', 'MA_50', 'EMA_10', 'RSI', 'MACD',
            'Close_lag_1', 'Close_lag_2', 'Close_lag_3', 'volume']

X = df[features].values
y = df['Target'].values

# Scale
scaler = MinMaxScaler()
X_scaled = scaler.fit_transform(X)

# Chronological split
split = int(0.8 * len(X))
X_train, X_test = X_scaled[:split], X_scaled[split:]
y_train, y_test = y[:split], y[split:]
print(f"Train: {len(X_train)} | Test: {len(X_test)}")

os.makedirs('ml-model', exist_ok=True)
all_metrics = []

# ── Linear Regression ───────────────────────────────────────
print("\nTraining Linear Regression...")
lr = LinearRegression()
lr.fit(X_train, y_train)
y_pred = lr.predict(X_test)
metrics = {
    'model': 'Linear Regression',
    'rmse': float(np.sqrt(mean_squared_error(y_test, y_pred))),
    'mae':  float(mean_absolute_error(y_test, y_pred)),
    'r2':   float(r2_score(y_test, y_pred))
}
all_metrics.append(metrics)
print(f"RMSE: {metrics['rmse']:.2f} | MAE: {metrics['mae']:.2f} | R²: {metrics['r2']:.4f}")
with open('ml-model/linear_regression.pkl', 'wb') as f:
    pickle.dump(lr, f)

# ── Random Forest ────────────────────────────────────────────
print("\nTraining Random Forest...")
rf = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
rf.fit(X_train, y_train)
y_pred = rf.predict(X_test)
metrics = {
    'model': 'Random Forest',
    'rmse': float(np.sqrt(mean_squared_error(y_test, y_pred))),
    'mae':  float(mean_absolute_error(y_test, y_pred)),
    'r2':   float(r2_score(y_test, y_pred))
}
all_metrics.append(metrics)
print(f"RMSE: {metrics['rmse']:.2f} | MAE: {metrics['mae']:.2f} | R²: {metrics['r2']:.4f}")
with open('ml-model/random_forest.pkl', 'wb') as f:
    pickle.dump(rf, f)

# ── LSTM ─────────────────────────────────────────────────────
print("\nTraining LSTM...")
SEQ = 30

def make_sequences(data, target, seq_len):
    X_seq, y_seq = [], []
    for i in range(seq_len, len(data)):
        X_seq.append(data[i-seq_len:i])
        y_seq.append(target[i])
    return np.array(X_seq), np.array(y_seq)

X_lstm, y_lstm = make_sequences(X_scaled, y, SEQ)
split_lstm = int(0.8 * len(X_lstm))
X_tr, X_te = X_lstm[:split_lstm], X_lstm[split_lstm:]
y_tr, y_te = y_lstm[:split_lstm], y_lstm[split_lstm:]

model = Sequential([
    LSTM(64, return_sequences=True, input_shape=(SEQ, X_scaled.shape[1])),
    Dropout(0.2),
    LSTM(32),
    Dropout(0.2),
    Dense(1)
])
model.compile(optimizer='adam', loss='mse')
model.fit(X_tr, y_tr, epochs=50, batch_size=32,
          validation_split=0.1,
          callbacks=[EarlyStopping(patience=10, restore_best_weights=True)],
          verbose=1)

y_pred = model.predict(X_te).flatten()
metrics = {
    'model': 'LSTM',
    'rmse': float(np.sqrt(mean_squared_error(y_te, y_pred))),
    'mae':  float(mean_absolute_error(y_te, y_pred)),
    'r2':   float(r2_score(y_te, y_pred))
}
all_metrics.append(metrics)
print(f"RMSE: {metrics['rmse']:.2f} | MAE: {metrics['mae']:.2f} | R²: {metrics['r2']:.4f}")
model.save('ml-model/lstm_model.keras')

# ── Save scaler and metrics ──────────────────────────────────
with open('ml-model/scaler.pkl', 'wb') as f:
    pickle.dump(scaler, f)
with open('ml-model/model_metrics.json', 'w') as f:
    json.dump(all_metrics, f, indent=2)

# ── Summary ──────────────────────────────────────────────────
print("\n" + "="*50)
print("MODEL PERFORMANCE SUMMARY")
print("="*50)
for m in all_metrics:
    print(f"{m['model']}: RMSE={m['rmse']:.2f} | MAE={m['mae']:.2f} | R²={m['r2']:.4f}")

print("\n✅ All models trained and saved to ml-model/")