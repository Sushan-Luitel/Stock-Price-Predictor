"""
SQLAlchemy models and helper functions for Postgres/TimescaleDB daily candles.

Usage: set DATABASE_URL env var (e.g., postgres://user:pass@host:5432/dbname)
"""
import os
from datetime import date
from typing import List, Dict, Any

from sqlalchemy import (Column, Date, Integer, Numeric, String, Table, MetaData,
                        create_engine)
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv('DATABASE_URL') or 'postgresql://postgres:postgres@localhost:5432/stockdb'

engine = create_engine(DATABASE_URL, echo=False)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()


class DailyCandle(Base):
    __tablename__ = 'daily_candles'
    symbol = Column(String, primary_key=True)
    trade_date = Column(Date, primary_key=True)
    open = Column(Numeric, nullable=False)
    high = Column(Numeric, nullable=False)
    low = Column(Numeric, nullable=False)
    close = Column(Numeric, nullable=False)
    volume = Column(Integer, nullable=True)
    source = Column(String, nullable=True)


def create_tables():
    Base.metadata.create_all(bind=engine)


def bulk_upsert_daily_candles(rows: List[Dict[str, Any]]):
    """Perform bulk upsert of daily candle rows.

    Each row must have: symbol (str), time/trade_date (YYYY-MM-DD), open, high, low, close, volume?
    """
    if not rows:
        return 0

    conn = engine.connect()
    metadata = MetaData()
    table = Table('daily_candles', metadata, autoload_with=engine)
    # Normalize rows
    to_insert = []
    for r in rows:
        to_insert.append({
            'symbol': r.get('symbol'),
            'trade_date': r.get('time') if isinstance(r.get('time'), date) else r.get('time'),
            'open': r.get('open'),
            'high': r.get('high'),
            'low': r.get('low'),
            'close': r.get('close'),
            'volume': r.get('volume'),
            'source': r.get('source'),
        })

    stmt = insert(table).values(to_insert)
    update_cols = {c.name: stmt.excluded[c.name] for c in table.c if c.name not in ('symbol', 'trade_date')}
    stmt = stmt.on_conflict_do_update(index_elements=['symbol', 'trade_date'], set_=update_cols)
    result = conn.execute(stmt)
    conn.commit()
    return result.rowcount
