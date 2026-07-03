from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import pickle
import numpy as np
import pandas as pd
import re
import json
from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)
CORS(app)

DATA_BASE = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'daily')


def sanitize_symbol(symbol: str) -> str:
    return re.sub(r'[^A-Za-z0-9._-]+', '_', symbol.strip().upper())


def get_daily_file(symbol: str) -> str:
    safe_symbol = sanitize_symbol(symbol)
    return os.path.join(DATA_BASE, f"{safe_symbol}.json")


def update_manifest(symbol: str) -> None:
    manifest_path = os.path.join(DATA_BASE, '_manifest.json')
    symbols = []
    if os.path.exists(manifest_path):
        try:
            with open(manifest_path, 'r', encoding='utf-8') as fh:
                manifest = json.load(fh)
                symbols = manifest.get('symbols', []) if isinstance(manifest, dict) else []
        except Exception:
            symbols = []

    if symbol not in symbols:
        symbols.append(symbol)
        symbols = sorted(symbols)
        manifest = {'updatedAt': datetime.now().isoformat(), 'total': len(symbols), 'symbols': symbols}
        with open(manifest_path, 'w', encoding='utf-8') as fh:
            json.dump(manifest, fh, indent=2)


def load_daily_candles(symbol: str) -> list:
    filepath = get_daily_file(symbol)
    if not os.path.exists(filepath):
        return []
    with open(filepath, 'r', encoding='utf-8') as fh:
        return json.load(fh) or []


def save_daily_candles(symbol: str, candles: list) -> None:
    filepath = get_daily_file(symbol)
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    candles.sort(key=lambda c: c['time'])
    with open(filepath, 'w', encoding='utf-8') as fh:
        json.dump(candles, fh)


# Configuration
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
        print('Models loaded successfully!')
    except Exception as e:
        print(f'Error loading models: {e}')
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


MODEL_FEATURES = [
    'close',
    'MA_20',
    'MA_50',
    'EMA_10',
    'RSI',
    'MACD',
    'Close_lag_1',
    'Close_lag_2',
    'Close_lag_3',
    'volume',
]

PREDICTION_CACHE = {}


def prepare_training_features(df):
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


def load_prediction_history(symbol: str):
    csv_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'scraper', 'data', f'{symbol}.csv')
    if os.path.exists(csv_path):
        df = pd.read_csv(csv_path)
        if 'date' in df.columns:
            df['date'] = pd.to_datetime(df['date'], errors='coerce')
        else:
            df['date'] = pd.RangeIndex(start=0, stop=len(df), step=1)
        return df

    candles = load_daily_candles(symbol)
    if not candles:
        return None

    df = pd.DataFrame(candles)
    if df.empty or 'time' not in df.columns:
        return None

    df['date'] = pd.to_datetime(df['time'], unit='s', errors='coerce')
    return df


def get_prediction_artifacts(symbol: str):
    cache_key = sanitize_symbol(symbol)
    if cache_key in PREDICTION_CACHE:
        return PREDICTION_CACHE[cache_key]

    history = load_prediction_history(cache_key)
    if history is None or history.empty:
        return None

    if 'close' not in history.columns:
        return None

    if 'volume' not in history.columns:
        history['volume'] = 0

    history['close'] = pd.to_numeric(history['close'], errors='coerce')
    history['volume'] = pd.to_numeric(history['volume'], errors='coerce').fillna(0)
    history = history.sort_values('date').reset_index(drop=True)

    training_frame = prepare_training_features(history)
    inference_frame = prepare_features(history)
    if training_frame.empty or inference_frame.empty:
        return None

    from sklearn.ensemble import RandomForestRegressor
    from sklearn.linear_model import LinearRegression
    from sklearn.preprocessing import MinMaxScaler

    scaler = MinMaxScaler()
    X = training_frame[MODEL_FEATURES].values
    y = training_frame['Target'].values
    X_scaled = scaler.fit_transform(X)

    models_local = {
        'linear_regression': LinearRegression().fit(X_scaled, y),
        'random_forest': RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1).fit(X_scaled, y),
    }

    latest_features = inference_frame[MODEL_FEATURES].iloc[-1].values.reshape(1, -1)
    artifacts = {
        'models': models_local,
        'scaler': scaler,
        'latest_scaled': scaler.transform(latest_features),
        'current_price': float(inference_frame['close'].iloc[-1]),
        'records': len(training_frame),
    }
    PREDICTION_CACHE[cache_key] = artifacts
    return artifacts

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


@app.route('/api/daily-candles', methods=['GET'])
def get_daily_candles():
    """Serve daily candles from data/daily/{symbol}.json."""
    symbol = request.args.get('symbol', '').strip().upper()
    if not symbol:
        return jsonify({'status': 'error', 'message': 'symbol query parameter required'}), 400

    filepath = get_daily_file(symbol)
    if not os.path.exists(filepath):
        return jsonify({'status': 'error', 'message': f'No data file for symbol {symbol}'}), 404

    try:
        with open(filepath, 'r', encoding='utf-8') as fh:
            payload = json.load(fh)
            return jsonify({'status': 'success', 'data': payload}), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.route('/api/daily-candles', methods=['POST'])
def post_daily_candle():
    """Append or update an end-of-day candle in data/daily/{symbol}.json."""
    payload = request.get_json() or {}
    symbol = (payload.get('symbol') or '').strip().upper()
    candle = payload.get('data') or payload.get('candle')

    if not symbol or not isinstance(candle, dict):
        return jsonify({'status': 'error', 'message': 'symbol and candle object required'}), 400

    required_keys = {'time', 'open', 'high', 'low', 'close', 'volume'}
    if not required_keys.issubset(candle.keys()):
        return jsonify({'status': 'error', 'message': f'candle must include {sorted(required_keys)}'}), 400

    try:
        updated_candle = {
            'time': int(candle['time']),
            'open': float(candle['open']),
            'high': float(candle['high']),
            'low': float(candle['low']),
            'close': float(candle['close']),
            'volume': float(candle['volume']),
        }
    except (TypeError, ValueError) as exc:
        return jsonify({'status': 'error', 'message': f'Invalid candle values: {exc}'}), 400

    candles = load_daily_candles(symbol)
    existing = next((c for c in candles if c.get('time') == updated_candle['time']), None)
    if existing is not None:
        candles = [updated_candle if c.get('time') == updated_candle['time'] else c for c in candles]
        action = 'updated'
    else:
        candles.append(updated_candle)
        action = 'added'

    save_daily_candles(symbol, candles)
    update_manifest(symbol)

    return jsonify({'status': 'success', 'action': action, 'symbol': symbol, 'time': updated_candle['time']}), 200


@app.route('/api/symbols', methods=['GET'])
def get_symbols():
    """Return list of backfilled symbols from data/daily/_manifest.json."""
    manifest_path = os.path.join(DATA_BASE, '_manifest.json')
    if not os.path.exists(manifest_path):
        return jsonify({'status': 'error', 'message': 'Run backfill first'}), 404

    try:
        with open(manifest_path, 'r', encoding='utf-8') as fh:
            manifest = json.load(fh)
            return jsonify({'status': 'success', 'data': manifest}), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500


# Register DB API blueprint if available
try:
    from .db_api import bp as db_bp
    app.register_blueprint(db_bp)
except Exception:
    # ignore if SQLAlchemy not available or import fails
    pass

@app.route('/api/predict', methods=['POST'])
def predict_stock():
    try:
        data = request.get_json()
        symbol = (data.get('symbol') or 'NABIL').strip().upper()
        model_type = data.get('model', 'random_forest')

        artifacts = get_prediction_artifacts(symbol)
        if artifacts is None:
            return jsonify({'status': 'error', 'message': f'No data for {symbol}'}), 404

        model = artifacts['models'].get(model_type)
        if model is None:
            return jsonify({'status': 'error', 'message': 'Model not found'}), 400

        predicted_price = float(model.predict(artifacts['latest_scaled'])[0])
        current_price   = float(artifacts['current_price'])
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