from db import get_connection

conn = get_connection()
cur = conn.cursor()

cur.execute("""
INSERT INTO company(symbol, company_name)
VALUES (%s, %s)
""", ("NICA", "NIC Asia Bank"))

conn.commit()

print("✅ Company inserted.")

cur.close()
conn.close()