from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
import os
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

# Routes
@app.route('/', methods=['GET'])
def home():
    """Welcome endpoint"""
    return jsonify({
        'status': 'success',
        'message': 'Stock Price Predictor API is running!',
        'version': '1.0.0'
    }), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Stock Price Predictor Backend'
    }), 200

@app.route('/api/stocks', methods=['GET'])
def get_stocks():
    """Get list of available stocks - placeholder"""
    return jsonify({
        'status': 'success',
        'data': []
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
    """Predict stock price - placeholder"""
    data = request.get_json()
    return jsonify({
        'status': 'success',
        'prediction': None
    }), 200

if __name__ == '__main__':
    port = os.getenv('FLASK_PORT', 5000)
    app.run(debug=True, host='0.0.0.0', port=port)
