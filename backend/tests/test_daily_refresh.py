import calendar
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from backend.app import build_daily_candle_from_stock, merge_daily_candles


class DailyRefreshTests(unittest.TestCase):
    def test_build_daily_candle_from_stock_parses_nepali_paisa_date_string(self):
        stock = {
            'stockSymbol': 'EBL',
            'openingPrice': 100,
            'maxPrice': 102,
            'minPrice': 98,
            'closingPrice': 101,
            'volume': 1000,
        }

        candle = build_daily_candle_from_stock(stock, 'As of Fri, 10 Jul 2026 | 03:00:00 PM')

        self.assertIsNotNone(candle)
        self.assertEqual(candle['time'], calendar.timegm((2026, 7, 10, 0, 0, 0, 0, 0, 0)))
        self.assertEqual(candle['close'], 101)

    def test_merge_daily_candles_skips_invalid_times(self):
        existing = [
            {'time': 1, 'open': 1, 'high': 1, 'low': 1, 'close': 1, 'volume': 10},
            {'time': None, 'open': 1, 'high': 1, 'low': 1, 'close': 1, 'volume': 10},
        ]
        fresh = [
            {'time': 2, 'open': 2, 'high': 2, 'low': 2, 'close': 2, 'volume': 20},
        ]

        merged = merge_daily_candles(existing, fresh)

        self.assertEqual([candle['time'] for candle in merged], [1, 2])


if __name__ == '__main__':
    unittest.main()
