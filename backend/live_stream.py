import asyncio
import os
import random
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set

import aiohttp
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware


def to_number(value: Any) -> Optional[float]:
    if isinstance(value, (int, float)):
        return float(value)

    if isinstance(value, str):
        cleaned = value.replace(',', '').strip()
        if not cleaned:
            return None
        try:
            return float(cleaned)
        except ValueError:
            return None

    return None


def normalize_stock(raw: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    symbol = str(raw.get('symbol') or raw.get('sym') or '').strip()
    name = str(raw.get('name') or raw.get('companyName') or symbol).strip()
    if not symbol and not name:
        return None

    return {
        'symbol': symbol or name,
        'name': name or symbol,
        'sector': str(raw.get('sector') or 'Unclassified'),
        'price': to_number(raw.get('price') or raw.get('ltp') or raw.get('lastTradedPrice')) or 0.0,
        'changePercent': to_number(raw.get('changePercent') or raw.get('percentChange') or raw.get('chg') or raw.get('change')) or 0.0,
        'volume': int(to_number(raw.get('volume') or raw.get('vol')) or 0),
        'open': to_number(raw.get('open')),
        'high': to_number(raw.get('high')),
        'low': to_number(raw.get('low')),
        'turnover': to_number(raw.get('turnover')),
        'marketCap': to_number(raw.get('marketCap')),
    }


DEFAULT_SAMPLE_DATA: List[Dict[str, Any]] = [
    {'symbol': 'NABIL', 'name': 'Nabil Bank Ltd.', 'sector': 'Commercial Bank', 'price': 1432.0, 'changePercent': 0.0, 'volume': 1200000},
    {'symbol': 'NTC', 'name': 'Nepal Telecom', 'sector': 'Telecom', 'price': 858.0, 'changePercent': 0.0, 'volume': 540000},
    {'symbol': 'HIDCL', 'name': 'HIDCL', 'sector': 'Hydropower', 'price': 224.0, 'changePercent': 0.0, 'volume': 2100000},
    {'symbol': 'UPPER', 'name': 'Upper Tamakoshi Hydropower', 'sector': 'Hydropower', 'price': 334.0, 'changePercent': 0.0, 'volume': 1500000},
]


class StreamState:
    def __init__(self) -> None:
        self.clients: Set[WebSocket] = set()
        self.stocks: List[Dict[str, Any]] = []
        self.updated_at: str = datetime.now(timezone.utc).isoformat()


app = FastAPI(title='NEPSE Live Stream API', version='1.0.0')
state = StreamState()

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


async def fetch_stocks_from_source(session: aiohttp.ClientSession, source_url: str) -> List[Dict[str, Any]]:
    try:
        async with session.get(source_url, timeout=10) as response:
            response.raise_for_status()
            payload = await response.json()
            rows = payload.get('data', payload)
            if not isinstance(rows, list):
                return []

            normalized = [normalize_stock(item) for item in rows if isinstance(item, dict)]
            return [item for item in normalized if item]
    except Exception:
        return []


def mutate_sample_data() -> List[Dict[str, Any]]:
    rows: List[Dict[str, Any]] = []
    for item in DEFAULT_SAMPLE_DATA:
        price = float(item['price'])
        change = random.uniform(-0.35, 0.35)
        next_price = round(max(1.0, price * (1 + change / 100)), 2)

        rows.append({
            **item,
            'price': next_price,
            'changePercent': round(change, 2),
            'high': max(item.get('high') or next_price, next_price),
            'low': min(item.get('low') or next_price, next_price),
        })

    return rows


async def broadcast_snapshot() -> None:
    if not state.clients:
        return

    message = {
        'type': 'stocks',
        'updatedAt': state.updated_at,
        'data': state.stocks,
    }

    stale_clients: List[WebSocket] = []
    for client in state.clients:
        try:
            await client.send_json(message)
        except Exception:
            stale_clients.append(client)

    for client in stale_clients:
        state.clients.discard(client)


async def collector_loop() -> None:
    source_url = os.getenv('STOCK_SOURCE_URL', 'http://localhost:3001/api/today-price')
    interval = float(os.getenv('STREAM_INTERVAL_SECONDS', '2'))
    use_sample_fallback = os.getenv('USE_SAMPLE_FALLBACK', 'true').lower() != 'false'

    async with aiohttp.ClientSession() as session:
        while True:
            stocks = await fetch_stocks_from_source(session, source_url)
            if not stocks and use_sample_fallback:
                stocks = mutate_sample_data()

            if stocks:
                state.stocks = stocks
                state.updated_at = datetime.now(timezone.utc).isoformat()
                await broadcast_snapshot()

            await asyncio.sleep(interval)


@app.on_event('startup')
async def startup_event() -> None:
    asyncio.create_task(collector_loop())


@app.get('/api/health')
async def health() -> Dict[str, Any]:
    return {
        'status': 'healthy',
        'service': 'NEPSE Live Stream API',
        'clients': len(state.clients),
        'updatedAt': state.updated_at,
    }


@app.get('/api/stocks')
async def get_stocks() -> Dict[str, Any]:
    return {
        'status': 'success',
        'updatedAt': state.updated_at,
        'data': state.stocks,
    }


@app.websocket('/ws/stocks')
async def stocks_websocket(websocket: WebSocket) -> None:
    await websocket.accept()
    state.clients.add(websocket)

    await websocket.send_json(
        {
            'type': 'stocks',
            'updatedAt': state.updated_at,
            'data': state.stocks,
        }
    )

    try:
        while True:
            # Keep the socket alive; clients can send pings if needed.
            await websocket.receive_text()
    except WebSocketDisconnect:
        state.clients.discard(websocket)
    except Exception:
        state.clients.discard(websocket)
