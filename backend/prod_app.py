import os
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@db:5432/stockdb')

# Create SQLAlchemy engine
engine = create_engine(DATABASE_URL, pool_size=10, max_overflow=20)

app = Flask(__name__)
CORS(app)
app.config['JSON_SORT_KEYS'] = False


@app.route('/api/health', methods=['GET'])
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text('SELECT 1'))
        return jsonify({'status': 'ok', 'db': True}), 200
    except SQLAlchemyError:
        return jsonify({'status': 'ok', 'db': False}), 200


@app.route('/api/daily-candles', methods=['GET'])
def get_daily_candles():
    """Return daily candles for a symbol.

    Query params:
      symbol (required) - stock symbol (case-insensitive)
      start (optional) - YYYY-MM-DD
      end (optional) - YYYY-MM-DD
      limit (optional) - integer (default 5000, max 10000)
    """
    symbol = (request.args.get('symbol') or '').strip().upper()
    if not symbol:
        return jsonify({'status': 'error', 'message': 'symbol query parameter is required'}), 400

    start = request.args.get('start')
    end = request.args.get('end')
    try:
        limit = int(request.args.get('limit') or 5000)
    except ValueError:
        limit = 5000
    limit = max(1, min(limit, 10000))

    sql = "SELECT trade_date, open, high, low, close, volume FROM daily_candles WHERE symbol = :symbol"
    params = {'symbol': symbol}
    if start:
        sql += " AND trade_date >= :start"
        params['start'] = start
    if end:
        sql += " AND trade_date <= :end"
        params['end'] = end
    sql += " ORDER BY trade_date ASC LIMIT :limit"
    params['limit'] = limit

    try:
        with engine.connect() as conn:
            rows = conn.execute(text(sql), params).fetchall()
    except SQLAlchemyError as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

    data = []
    for r in rows:
        dt = r[0]
        if isinstance(dt, datetime):
            time_str = dt.date().isoformat()
        else:
            # assume date
            time_str = dt.isoformat()
        data.append({
            'time': time_str,
            'open': float(r[1]),
            'high': float(r[2]),
            'low': float(r[3]),
            'close': float(r[4]),
            'volume': int(r[5]) if r[5] is not None else None,
        })

    return jsonify({'status': 'success', 'data': data}), 200


if __name__ == '__main__':
    # simple dev server fallback
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', '8000')))
