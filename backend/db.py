import psycopg2
import pandas as pd

def get_connection():
    return psycopg2.connect(
        host="localhost",
        database="stock_price_predictor",
        user="postgres",
        password="**************",
        port="5432"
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

    query = """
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
    """

    df = pd.read_sql(query, conn, params=(company_id,))

    conn.close()

    return df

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

from datetime import datetime

def save_prediction(symbol, predicted_price):
    company_id = get_company_id(symbol)

    if company_id is None:
        return

    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO prediction
        (company_id, prediction_date, prediction_time, predicted_price)
        VALUES (%s, %s, %s, %s)
    """, (
        company_id,
        datetime.now().date(),
        datetime.now(),
        float(predicted_price)
    ))

    conn.commit()

    cur.close()
    conn.close()
# -------------------------
# Test
# -------------------------
if __name__ == "__main__":
    print(get_all_symbols())