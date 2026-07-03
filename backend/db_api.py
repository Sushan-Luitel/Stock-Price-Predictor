from flask import Blueprint, request, jsonify
from datetime import datetime
from .sql_models import SessionLocal, DailyCandle, create_tables, bulk_upsert_daily_candles

bp = Blueprint('db_api', __name__)


@bp.route('/api/db/create-tables', methods=['POST'])
def create_tables_route():
    try:
        create_tables()
        return jsonify({'status': 'success', 'message': 'tables created'}), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500


@bp.route('/api/db/daily-candles', methods=['GET'])
def get_daily_candles():
    symbol = request.args.get('symbol', '').strip().upper()
    start = request.args.get('start')
    end = request.args.get('end')
    if not symbol:
        return jsonify({'status': 'error', 'message': 'symbol required'}), 400

    db = SessionLocal()
    q = db.query(DailyCandle).filter(DailyCandle.symbol == symbol)
    if start:
        q = q.filter(DailyCandle.trade_date >= datetime.fromisoformat(start).date())
    if end:
        q = q.filter(DailyCandle.trade_date <= datetime.fromisoformat(end).date())
    rows = q.order_by(DailyCandle.trade_date.asc()).all()
    db.close()
    data = [
        {
            'time': r.trade_date.isoformat(),
            'open': float(r.open),
            'high': float(r.high),
            'low': float(r.low),
            'close': float(r.close),
            'volume': int(r.volume) if r.volume is not None else None,
        }
        for r in rows
    ]
    return jsonify({'status': 'success', 'data': data}), 200


@bp.route('/api/db/daily-candles', methods=['POST'])
def post_daily_candles():
    payload = request.get_json() or {}
    symbol = (payload.get('symbol') or '').strip().upper()
    rows = payload.get('data') or []
    if not symbol or not rows:
        return jsonify({'status': 'error', 'message': 'symbol and data required'}), 400

    # Attach symbol to each row
    for r in rows:
        r['symbol'] = symbol

    try:
        count = bulk_upsert_daily_candles(rows)
        return jsonify({'status': 'success', 'upserted': count}), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500
