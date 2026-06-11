from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import pickle
import numpy as np
import pandas as pd
from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)
CORS(app)
app.config['JSON_SORT_KEYS'] = False

# ── Load models ─────────────────────────────────────────────
MODEL_DIR = 'ml-model'

def load_models():
    models = {}
    try:
        with open(f'{MODEL_DIR}/linear_regression.pkl', 'rb') as f:
            models['linear_regression'] = pickle.load(f)
        with open(f'{MODEL_DIR}/random_forest.pkl', 'rb') as f:
            models['random_forest'] = pickle.load(f)
        with open(f'{MODEL_DIR}/scaler.pkl', 'rb') as f:
            models['scaler'] = pickle.load(f)
        print("✅ Models loaded successfully!")
    except Exception as e:
        print(f"❌ Error loading models: {e}")
    return models

models = load_models()

# ── Helper: prepare features ─────────────────────────────────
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
    return df.dropna()

# ── Routes ───────────────────────────────────────────────────
@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'status': 'success',
        'message': 'Stock Price Predictor API is running!',
        'version': '1.0.0'
    }), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'Stock Price Predictor Backend',
        'models_loaded': list(models.keys())
    }), 200

@app.route('/api/stocks', methods=['GET'])
def get_stocks():
    return jsonify({
        'status': 'success',
        'data': ['NABIL']
    }), 200

@app.route('/api/predict', methods=['POST'])
def predict_stock():
    try:
        data = request.get_json()
        symbol = data.get('symbol', 'NABIL')
        model_type = data.get('model', 'random_forest')

        # Load historical data
        csv_path = f'scraper/data/{symbol}.csv'
        if not os.path.exists(csv_path):
            return jsonify({'status': 'error', 'message': f'No data for {symbol}'}), 404

        df = pd.read_csv(csv_path)
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date').reset_index(drop=True)

        # Prepare features
        df = prepare_features(df)

        features = ['close', 'MA_20', 'MA_50', 'EMA_10', 'RSI', 'MACD',
                    'Close_lag_1', 'Close_lag_2', 'Close_lag_3', 'volume']

        # Get latest row for prediction
        latest = df[features].iloc[-1].values.reshape(1, -1)
        latest_scaled = models['scaler'].transform(latest)

        # Predict
        model = models.get(model_type)
        if model is None:
            return jsonify({'status': 'error', 'message': 'Model not found'}), 400

        predicted_price = float(model.predict(latest_scaled)[0])
        current_price   = float(df['close'].iloc[-1])
        change          = predicted_price - current_price
        change_pct      = (change / current_price) * 100

        return jsonify({
            'status': 'success',
            'symbol': symbol,
            'model': model_type,
            'current_price': round(current_price, 2),
            'predicted_price': round(predicted_price, 2),
            'change': round(change, 2),
            'change_percent': round(change_pct, 2),
            'direction': 'UP 📈' if change > 0 else 'DOWN 📉'
        }), 200

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5000))
    app.run(debug=True, host='0.0.0.0', port=port)