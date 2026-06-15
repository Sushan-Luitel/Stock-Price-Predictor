import pg from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const db = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     Number(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'nepse_data',
});

const DATA_DIR = path.join(process.cwd(), 'data', 'intraday');

async function migrate() {
  try {
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
    console.log(`Found ${files.length} files to migrate...`);

    for (const file of files) {
      const symbol = path.basename(file, '.json').replace(/-\d+$/, '').toUpperCase();
      let raw;
      try {
        raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8') || '[]');
      } catch {
        console.warn(`  ⚠ Skipping ${file} (parse error)`);
        continue;
      }
      if (!raw.length) continue;

      // Bucket raw samples {ts, price, volume} into minute candles
      const buckets = new Map();
      for (const s of raw) {
        const tsSec = s.ts > 1e10 ? Math.floor(s.ts / 1000) : Number(s.ts);
        if (!tsSec || !s.price) continue;
        const bucket = Math.floor(tsSec / 60) * 60;
        const e = buckets.get(bucket);
        if (!e) {
          buckets.set(bucket, { open: s.price, high: s.price, low: s.price, close: s.price, volume: s.volume || 0 });
        } else {
          e.high   = Math.max(e.high, s.price);
          e.low    = Math.min(e.low, s.price);
          e.close  = s.price;
          e.volume += s.volume || 0;
        }
      }

      let inserted = 0;
      for (const [t, c] of buckets) {
        try {
          await db.query(`
            INSERT INTO intraday_candles (symbol, candle_time, open, high, low, close, volume)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (symbol, candle_time) DO NOTHING
          `, [symbol, t, c.open, c.high, c.low, c.close, c.volume]);
          inserted++;
        } catch (err) {
          console.error(`  Row error ${symbol} @ ${t}:`, err.message);
        }
      }
      console.log(`✅ ${symbol}: ${inserted} candles from ${file}`);
    }

    console.log('✅ Migration complete.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await db.end();
  }
}

migrate();
