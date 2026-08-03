import os
from datetime import datetime
from dotenv import load_dotenv
load_dotenv(override=True)

import pandas as pd
import psycopg2


def get_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", os.getenv("POSTGRES_HOST", "localhost")),
        database=os.getenv("DB_NAME", os.getenv("POSTGRES_DB", "stock_price_predictor")),
        user=os.getenv("DB_USER", os.getenv("POSTGRES_USER", "postgres")),
        password=os.getenv("DB_PASSWORD", os.getenv("POSTGRES_PASSWORD", "postgres")),
        port=os.getenv("DB_PORT", os.getenv("POSTGRES_PORT", "5432")),
    )


def get_company_id(symbol):
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        "SELECT company_id FROM company WHERE symbol = %s",
        (symbol,)
    )

    result = cur.fetchone()

    cur.close()
    conn.close()

    if result:
        return result[0]
    return None


def create_company(symbol):
    conn = get_connection()
    cur = conn.cursor()

    try:
        cur.execute(
            "INSERT INTO company (symbol, company_name) VALUES (%s, %s) RETURNING company_id",
            (symbol.upper(), symbol.title()),
        )
        result = cur.fetchone()
        conn.commit()
        return result[0] if result else None
    finally:
        cur.close()
        conn.close()


def save_historical_data(df, symbol):
    company_id = get_company_id(symbol)

    if company_id is None:
        print(f"❌ Company '{symbol}' not found in database.")
        return

    conn = get_connection()
    cur = conn.cursor()

    for _, row in df.iterrows():
        cur.execute("""
            INSERT INTO historical_data
            (company_id, trade_date, open, high, low, close, volume)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (company_id, trade_date)
            DO NOTHING;
        """, (
            company_id,
            row["date"].date(),
            float(row["open"]),
            float(row["high"]),
            float(row["low"]),
            float(row["close"]),
            int(row["volume"])
        ))

    conn.commit()
    cur.close()
    conn.close()

    print(f"✅ Saved {len(df)} records for {symbol}")

def load_historical_data(symbol):
    company_id = get_company_id(symbol)

    if company_id is None:
        print(f"❌ Company '{symbol}' not found.")
        return pd.DataFrame()

    conn = get_connection()
    cur = conn.cursor()

    try:
        cur.execute(
            """
            SELECT
                trade_date AS date,
                open,
                high,
                low,
                close,
                volume
            FROM historical_data
            WHERE company_id = %s
            ORDER BY trade_date;
            """,
            (company_id,),
        )
        rows = cur.fetchall()
        columns = [desc[0] for desc in cur.description]
        return pd.DataFrame(rows, columns=columns)
    finally:
        cur.close()
        conn.close()

def get_all_symbols():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT symbol
        FROM company
        ORDER BY symbol;
    """)

    symbols = [row[0] for row in cur.fetchall()]

    cur.close()
    conn.close()

    return symbols

def save_prediction(symbol, predicted_price):
    company_id = get_company_id(symbol)

    if company_id is None:
        company_id = create_company(symbol)

    if company_id is None:
        return None

    conn = get_connection()
    cur = conn.cursor()
    prediction_time = datetime.now()

    try:
        cur.execute("""
            INSERT INTO prediction
            (company_id, prediction_date, prediction_time, predicted_price)
            VALUES (%s, %s, %s, %s)
        """, (
            company_id,
            prediction_time.date(),
            prediction_time,
            float(predicted_price)
        ))
        conn.commit()
        return True
    finally:
        cur.close()
        conn.close()
# -------------------------
# Test
# -------------------------
if __name__ == "__main__":
    print(get_all_symbols())