from datetime import datetime, timedelta, date, UTC
from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import pickle
import threading
import numpy as np
import pandas as pd
import re
import json
import calendar
import requests
from dotenv import load_dotenv
load_dotenv(override=True)
from db import (
    load_historical_data,
    save_prediction,
)

app = Flask(__name__)
CORS(app)

DATA_BASE = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'daily')
NEPALI_PAISA_LIVE_URL = 'https://nepalipaisa.com/api/GetStockLive'
NEPAL_OFFSET = timedelta(hours=5, minutes=45)

_daily_refresh_lock = threading.Lock()
_last_daily_refresh_date: str | None = None
_daily_refresh_running = False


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

    if symbol and symbol not in symbols:
        symbols.append(symbol)

    symbols = sorted(set(symbols))
    manifest = {'updatedAt': datetime.now().isoformat(), 'total': len(symbols), 'symbols': symbols}
    with open(manifest_path, 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, indent=2)


def get_nepal_now() -> datetime:
    return datetime.now(UTC) + NEPAL_OFFSET


def is_after_market_close(reference: datetime | None = None) -> bool:
    nepal_now = reference or get_nepal_now()
    return nepal_now.weekday() < 5 and (nepal_now.hour > 15 or (nepal_now.hour == 15 and nepal_now.minute >= 15))


def get_latest_completed_trading_day(reference: datetime | None = None) -> date:
    nepal_now = reference or get_nepal_now()
    target_day = nepal_now.date()
    if not is_after_market_close(nepal_now):
        target_day -= timedelta(days=1)
    while target_day.weekday() >= 5:
        target_day -= timedelta(days=1)
    return target_day


def load_manifest_symbols() -> list[str]:
    manifest_path = os.path.join(DATA_BASE, '_manifest.json')
    if not os.path.exists(manifest_path):
        return []

    try:
        with open(manifest_path, 'r', encoding='utf-8') as fh:
            manifest = json.load(fh)
            symbols = manifest.get('symbols', []) if isinstance(manifest, dict) else []
            return [str(symbol).strip().upper() for symbol in symbols if str(symbol).strip()]
    except Exception:
        return []


def load_latest_candle_time(candles: list) -> int | None:
    latest_time = None
    for candle in candles or []:
        try:
            time_raw = candle.get('time')
            if time_raw is None:
                continue
            time_value = int(time_raw)
        except Exception:
            continue
        if latest_time is None or time_value > latest_time:
            latest_time = time_value
    return latest_time


def normalize_daily_candle(candle: dict) -> dict | None:
    try:
        time_value = int(candle['time'])
        open_value = float(candle['open'])
        high_value = float(candle['high'])
        low_value = float(candle['low'])
        close_value = float(candle['close'])
        volume_value = float(candle.get('volume', 0) or 0)
    except (TypeError, ValueError, KeyError):
        return None

    return {
        'time': time_value,
        'open': open_value,
        'high': high_value,
        'low': low_value,
        'close': close_value,
        'volume': volume_value,
    }


def merge_daily_candles(existing: list, fresh: list) -> list:
    merged = {}
    for candle in existing:
        if not isinstance(candle, dict):
            continue
        time_raw = candle.get('time')
        if time_raw is None:
            continue
        try:
            merged[int(time_raw)] = candle
        except (TypeError, ValueError):
            continue
    for candle in fresh:
        if isinstance(candle, dict) and 'time' in candle:
            try:
                merged[int(candle['time'])] = candle
            except (TypeError, ValueError):
                continue
    return [merged[key] for key in sorted(merged)]


def parse_date_value(date_string) -> date | None:
    if isinstance(date_string, datetime):
        return date_string.date()
    if isinstance(date_string, date):
        return date_string
    if isinstance(date_string, (int, float)):
        try:
            return datetime.fromtimestamp(int(date_string)).date()
        except (OverflowError, OSError, ValueError):
            return None

    if not isinstance(date_string, str):
        return None

    text = date_string.strip()
    if not text:
        return None

    cleaned = text.replace('As of ', '', 1).replace('as of ', '', 1)
    if '|' in cleaned:
        cleaned = cleaned.split('|', 1)[0].strip()

    for fmt in (
        '%Y-%m-%d',
        '%Y/%m/%d',
        '%d-%m-%Y',
        '%d/%m/%Y',
        '%d %b %Y',
        '%d %B %Y',
        '%a, %d %b %Y',
        '%a, %d %B %Y',
        '%A, %d %b %Y',
        '%A, %d %B %Y',
        '%Y-%m-%d %H:%M:%S',
        '%Y-%m-%d %H:%M:%S.%f',
        '%a, %d %b %Y | %I:%M:%S %p',
        '%a, %d %b %Y %I:%M:%S %p',
    ):
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue

    for pattern in (
        r'(\d{4})-(\d{2})-(\d{2})',
        r'(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})',
        r'([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{4})',
    ):
        match = re.search(pattern, cleaned)
        if not match:
            continue
        try:
            if pattern.startswith(r'(\d{4})'):
                return date(int(match.group(1)), int(match.group(2)), int(match.group(3)))
            if pattern.startswith(r'(\d{1,2})'):
                return datetime.strptime(f"{match.group(1)} {match.group(2)} {match.group(3)}", '%d %b %Y').date()
            return datetime.strptime(f"{match.group(2)} {match.group(1)} {match.group(3)}", '%d %b %Y').date()
        except ValueError:
            continue

    return None


def build_daily_candle_from_stock(stock: dict, date_string: str) -> dict | None:
    try:
        open_value = float(stock.get('openingPrice') or stock.get('openPrice') or stock.get('open') or stock.get('closingPrice') or stock.get('lastTradedPrice'))
        high_value = float(stock.get('maxPrice') or stock.get('highPrice') or stock.get('high') or open_value)
        low_value = float(stock.get('minPrice') or stock.get('lowPrice') or stock.get('low') or open_value)
        close_value = float(stock.get('closingPrice') or stock.get('lastTradedPrice') or stock.get('close') or open_value)
        volume_value = float(stock.get('volume') or stock.get('tradedQuantity') or stock.get('traded_quantity') or 0)
    except (TypeError, ValueError):
        return None

    if not all(map(lambda value: value is not None, [open_value, high_value, low_value, close_value])):
        return None

    date_obj = parse_date_value(date_string)
    if date_obj is None:
        return None

    return {
        'time': calendar.timegm((date_obj.year, date_obj.month, date_obj.day, 0, 0, 0, 0, 0, 0)),
        'open': open_value,
        'high': high_value,
        'low': low_value,
        'close': close_value,
        'volume': volume_value,
    }


def fetch_live_stock_snapshot() -> dict | None:
    response = requests.get(
        NEPALI_PAISA_LIVE_URL,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json',
        },
        timeout=30,
    )
    response.raise_for_status()
    payload = response.json()
    stocks = payload.get('result', {}).get('stocks', []) if isinstance(payload, dict) else []
    if not isinstance(stocks, list) or not stocks:
        return None

    return {
        'stocks': stocks,
        'dateString': payload.get('result', {}).get('stocks', [{}])[0].get('asOfDateString') if isinstance(payload, dict) else None,
    }


def get_live_stock_for_symbol(symbol: str) -> dict | None:
    try:
        snapshot = fetch_live_stock_snapshot()
    except Exception as exc:
        print(f'Live snapshot unavailable for {symbol}: {exc}')
        return None

    if not snapshot:
        return None

    normalized_symbol = sanitize_symbol(symbol)
    return next(
        (
            item
            for item in snapshot['stocks']
            if str(item.get('stockSymbol') or item.get('symbol') or '').strip().upper() == normalized_symbol
        ),
        None,
    )


def build_live_adjusted_history(history, live_stock: dict | None):
    if history is None or history.empty or not live_stock:
        return history, None

    live_date = get_nepal_now().date()
    live_candle = build_daily_candle_from_stock(live_stock, live_date.isoformat())
    if live_candle is None:
        return history, None

    adjusted = history.copy()
    adjusted['date'] = pd.to_datetime(adjusted['date'], errors='coerce')
    adjusted = adjusted.dropna(subset=['date']).sort_values('date').reset_index(drop=True)

    live_row = pd.DataFrame([
        {
            'date': pd.Timestamp(live_date),
            'open': live_candle['open'],
            'high': live_candle['high'],
            'low': live_candle['low'],
            'close': live_candle['close'],
            'volume': live_candle['volume'],
        }
    ])

    if not adjusted.empty and adjusted.iloc[-1]['date'].date() == live_date:
        adjusted = adjusted.iloc[:-1].copy()

    adjusted = pd.concat([adjusted, live_row], ignore_index=True)
    return adjusted, live_candle


def refresh_daily_symbol(symbol: str, target_day=None) -> bool:
    target_day = target_day or get_latest_completed_trading_day()

    try:
        snapshot = fetch_live_stock_snapshot()
    except Exception as exc:
        print(f'Failed to refresh {symbol}: {exc}')
        return False

    if not snapshot:
        return False

    date_string = target_day.isoformat()
    stock = next((item for item in snapshot['stocks'] if str(item.get('stockSymbol') or item.get('symbol') or '').strip().upper() == symbol), None)
    if not stock:
        return False

    candle = build_daily_candle_from_stock(stock, date_string)
    if candle is None:
        return False

    existing = load_daily_candles(symbol)
    latest_existing_time = load_latest_candle_time(existing)
    merged = merge_daily_candles(existing, [candle])
    if latest_existing_time is None or int(candle['time']) >= int(latest_existing_time):
        save_daily_candles(symbol, merged)
        update_manifest(symbol)
    return True


def refresh_all_daily_symbols(target_day=None) -> int:
    global _last_daily_refresh_date, _daily_refresh_running

    target_day = target_day or get_latest_completed_trading_day()
    target_key = target_day.isoformat()

    with _daily_refresh_lock:
        if _daily_refresh_running or _last_daily_refresh_date == target_key:
            return 0
        _daily_refresh_running = True

    try:
        snapshot = fetch_live_stock_snapshot()
        if not snapshot:
            return 0

        refreshed = 0
        date_string = target_key
        symbols_to_refresh = set(load_manifest_symbols())
        symbols_to_refresh.update(
            str(item.get('stockSymbol') or item.get('symbol') or '').strip().upper()
            for item in snapshot['stocks']
            if isinstance(item, dict)
        )

        for raw_symbol in sorted(symbols_to_refresh):
            if not raw_symbol:
                continue

            stock = next((item for item in snapshot['stocks'] if str(item.get('stockSymbol') or item.get('symbol') or '').strip().upper() == raw_symbol), None)
            if not stock:
                continue

            candle = build_daily_candle_from_stock(stock, date_string)
            if candle is None:
                continue

            existing = load_daily_candles(raw_symbol)
            merged = merge_daily_candles(existing, [candle])
            save_daily_candles(raw_symbol, merged)
            update_manifest(raw_symbol)
            refreshed += 1

        with _daily_refresh_lock:
            _last_daily_refresh_date = target_key

        return refreshed
    finally:
        with _daily_refresh_lock:
            _daily_refresh_running = False


def ensure_daily_data_current(symbol: str) -> None:
    target_day = get_latest_completed_trading_day()
    candles = load_daily_candles(symbol)
    latest_time = load_latest_candle_time(candles)

    needs_refresh = True
    if latest_time is not None:
        latest_day = datetime.utcfromtimestamp(latest_time).date()
        needs_refresh = latest_day < target_day

    if needs_refresh:
        refresh_daily_symbol(symbol, target_day)

    target_key = target_day.isoformat()
    with _daily_refresh_lock:
        should_refresh_all = _last_daily_refresh_date != target_key and not _daily_refresh_running

    if should_refresh_all:
        threading.Thread(target=refresh_all_daily_symbols, args=(target_day,), daemon=True).start()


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

# # ── Load models ─────────────────────────────────────────────
# MODEL_DIR = 'ml-model'

# def load_models():
#     models = {}
#     try:
#         with open(f'{MODEL_DIR}/linear_regression.pkl', 'rb') as f:
#             models['linear_regression'] = pickle.load(f)
#         with open(f'{MODEL_DIR}/random_forest.pkl', 'rb') as f:
#             models['random_forest'] = pickle.load(f)
#         with open(f'{MODEL_DIR}/scaler.pkl', 'rb') as f:
#             models['scaler'] = pickle.load(f)
#         print('Models loaded successfully!')
#     except Exception as e:
#         print(f'Error loading models: {e}')
#     return models

# models = load_models()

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
MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml-model')

def load_symbol_models(symbol):
    symbol = sanitize_symbol(symbol)

    model_path = os.path.join(MODEL_DIR, symbol)

    if not os.path.exists(model_path):
        return None

    try:
        with open(os.path.join(model_path, "linear_regression.pkl"), "rb") as f:
            linear_model = pickle.load(f)

        with open(os.path.join(model_path, "random_forest.pkl"), "rb") as f:
            random_forest = pickle.load(f)

        with open(os.path.join(model_path, "scaler.pkl"), "rb") as f:
            scaler = pickle.load(f)

        return {
            "linear_regression": linear_model,
            "random_forest": random_forest,
            "scaler": scaler,
        }

    except Exception as e:
        print(e)
        return None
MODEL_CACHE = {}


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


def build_fallback_prediction(history):
    if history is None or history.empty:
        return None

    close_series = pd.to_numeric(history["close"], errors="coerce").dropna()
    if close_series.empty:
        return None

    if len(close_series) == 1:
        return float(close_series.iloc[-1])

    recent = close_series.tail(min(10, len(close_series)))
    try:
        x = np.arange(len(recent))
        slope, intercept = np.polyfit(x, recent.to_numpy(), 1)
        return float(np.polyval([slope, intercept], len(recent)))
    except Exception:
        returns = recent.pct_change().dropna()
        if returns.empty:
            return float(recent.iloc[-1])
        avg_return = float(returns.mean())
        return float(recent.iloc[-1] * (1 + avg_return))


def load_prediction_history_frame(symbol: str):
    cache_key = sanitize_symbol(symbol)

    try:
        history = load_historical_data(cache_key)
    except Exception as exc:
        print(f"DB history unavailable for {cache_key}: {exc}")
        history = None

    if history is not None and not history.empty:
        history = history.copy()
        if "date" in history.columns:
            history["date"] = pd.to_datetime(history["date"], errors="coerce")
        else:
            history["date"] = pd.to_datetime(history.index, errors="coerce")
        for col in ["open", "high", "low", "close", "volume"]:
            if col in history.columns:
                history[col] = pd.to_numeric(history[col], errors="coerce")
        history = history.dropna(subset=["date"]).sort_values("date").reset_index(drop=True)
        return history

    # Keep local JSON up to date before using it as a fallback when DB is unavailable.
    try:
        ensure_daily_data_current(cache_key)
    except Exception as exc:
        print(f"Daily refresh skipped for {cache_key}: {exc}")

    local_path = get_daily_file(cache_key)
    if os.path.exists(local_path):
        try:
            with open(local_path, 'r', encoding='utf-8') as fh:
                payload = json.load(fh)
            if isinstance(payload, list):
                rows = []
                for item in payload:
                    if not isinstance(item, dict):
                        continue
                    try:
                        time_value = item.get("time")
                        date_value = item.get("date")
                        parsed_date = (
                            pd.to_datetime(time_value, unit="s", errors="coerce")
                            if time_value is not None else pd.NaT
                        )
                        if pd.isna(parsed_date):
                            parsed_date = pd.to_datetime(date_value, errors="coerce")

                        open_value = pd.to_numeric(item.get("open"), errors="coerce")
                        high_value = pd.to_numeric(item.get("high"), errors="coerce")
                        low_value = pd.to_numeric(item.get("low"), errors="coerce")
                        close_value = pd.to_numeric(item.get("close"), errors="coerce")
                        volume_value = pd.to_numeric(item.get("volume", 0), errors="coerce")

                        if pd.isna(parsed_date) or pd.isna(close_value):
                            continue

                        rows.append({
                            "date": parsed_date,
                            "open": float(open_value) if not pd.isna(open_value) else float(close_value),
                            "high": float(high_value) if not pd.isna(high_value) else float(close_value),
                            "low": float(low_value) if not pd.isna(low_value) else float(close_value),
                            "close": float(close_value),
                            "volume": float(volume_value) if not pd.isna(volume_value) else 0.0,
                        })
                    except Exception:
                        continue
                if rows:
                    history = pd.DataFrame(rows)
                    for col in ["open", "high", "low", "close", "volume"]:
                        if col in history.columns:
                            history[col] = pd.to_numeric(history[col], errors="coerce")
                    history = history.dropna(subset=["date"]).sort_values("date").reset_index(drop=True)
                    return history
        except Exception as exc:
            print(f"Local history unavailable for {cache_key}: {exc}")

    return None


def get_prediction_artifacts(symbol: str):
    cache_key = sanitize_symbol(symbol)

    # Detect if required model files exist on disk for this symbol
    model_files = ["linear_regression.pkl", "random_forest.pkl", "scaler.pkl"]
    try:
        model_folder = os.path.join(MODEL_DIR, cache_key)
        has_model_files = all(os.path.exists(os.path.join(model_folder, f)) for f in model_files)
    except Exception:
        has_model_files = False

    history = load_prediction_history_frame(cache_key)
    if history is None or history.empty or "close" not in history.columns:
        # Return artifacts with has_model_bundle flag derived from model files presence
        artifacts = {
            "models": {},
            "latest_scaled": None,
            "current_price": None,
            "records": 0,
            "history": history,
            "fallback_prediction": None,
            "has_model_bundle": has_model_files,
        }
        return artifacts

    history = history.sort_values("date").reset_index(drop=True)
    live_stock = get_live_stock_for_symbol(cache_key)
    adjusted_history, live_candle = build_live_adjusted_history(history, live_stock)
    source_history = adjusted_history if adjusted_history is not None and not adjusted_history.empty else history
    for col in ["open", "high", "low", "close", "volume"]:
        if col in source_history.columns:
            source_history[col] = pd.to_numeric(source_history[col], errors="coerce")
    source_history = source_history.dropna(subset=["close"]).reset_index(drop=True)

    if source_history.empty:
        artifacts = {
            "models": {},
            "latest_scaled": None,
            "current_price": None,
            "records": len(history),
            "history": source_history,
            "fallback_prediction": None,
            "has_model_bundle": has_model_files,
        }
        return artifacts

    current_price_source = source_history
    current_price = float(pd.to_numeric(current_price_source["close"], errors="coerce").dropna().iloc[-1])
    fallback_prediction = build_fallback_prediction(source_history)

    inference_frame = prepare_features(source_history)
    artifacts = {
        "models": {},
        "latest_scaled": None,
        "current_price": current_price,
        "records": len(history),
        "history": source_history,
        "fallback_prediction": fallback_prediction,
        "has_model_bundle": has_model_files,
    }

    if inference_frame.empty:
        return artifacts

    model_bundle = MODEL_CACHE.get(cache_key)
    if model_bundle is None:
        model_bundle = load_symbol_models(cache_key)
        MODEL_CACHE[cache_key] = model_bundle

    artifacts['has_model_bundle'] = model_bundle is not None
    if model_bundle is None:
        return artifacts

    scaler = model_bundle["scaler"]
    latest_features = (
        inference_frame[MODEL_FEATURES]
        .iloc[-1]
        .values
        .reshape(1, -1)
    )
    latest_scaled = scaler.transform(latest_features)

    artifacts["models"] = {
        "linear_regression": model_bundle["linear_regression"],
        "random_forest": model_bundle["random_forest"],
    }
    artifacts["latest_scaled"] = latest_scaled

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
        'service': 'Stock Price Predictor Backend'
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

    ensure_daily_data_current(symbol)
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


@app.route('/api/refresh-daily-candles', methods=['POST'])
def refresh_daily_candles():
    """Refresh all daily candle JSON files up to the latest completed trading day."""
    target_day = get_latest_completed_trading_day()
    refreshed = refresh_all_daily_symbols(target_day)
    return jsonify({
        'status': 'success',
        'date': target_day.isoformat(),
        'refreshed': refreshed,
    }), 200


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

        # Debug info: help diagnose missing model detection
        try:
            cache_key = sanitize_symbol(symbol)
            model_path = os.path.join(MODEL_DIR, cache_key)
            model_dir_exists = os.path.exists(MODEL_DIR)
            model_folder_exists = os.path.exists(model_path)
            listing = os.listdir(MODEL_DIR) if model_dir_exists else []
            print(f"[DEBUG] predict called for {symbol=} {cache_key=} MODEL_DIR={MODEL_DIR} model_dir_exists={model_dir_exists} model_folder_exists={model_folder_exists} model_dir_listing={listing}")
            print(f"[DEBUG] artifacts keys={list(artifacts.keys())} has_model_bundle={artifacts.get('has_model_bundle')}")
        except Exception as _:
            pass

        # If no trained model bundle exists for this symbol, return explicit error
        if not artifacts.get('has_model_bundle', False):
            return jsonify({'status': 'error', 'message': f'No ML model trained for {symbol}'}), 404

        model = artifacts['models'].get(model_type)
        if model is not None and artifacts.get('latest_scaled') is not None:
            predicted_price = float(model.predict(artifacts['latest_scaled'])[0])
            used_fallback = False
        else:
            predicted_price = float(artifacts.get('fallback_prediction') or artifacts['current_price'])
            used_fallback = True

        current_price = float(artifacts['current_price'])
        try:
            save_prediction(symbol, predicted_price)
        except Exception as exc:
            print(f'Prediction persistence skipped for {symbol}: {exc}')

        change = predicted_price - current_price
        change_pct = (change / current_price) * 100 if current_price else 0.0

        return jsonify({
            'status': 'success',
            'symbol': symbol,
            'model': model_type,
            'current_price': round(current_price, 2),
            'predicted_price': round(predicted_price, 2),
            'change': round(change, 2),
            'change_percent': round(change_pct, 2),
            'direction': 'UP 📈' if change > 0 else 'DOWN 📉',
            'used_fallback': used_fallback,
        }), 200

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5000))
    app.run(debug=True, host='0.0.0.0', port=port)