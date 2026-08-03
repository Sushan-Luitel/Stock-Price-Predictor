import os
import unittest
from unittest.mock import patch, MagicMock

from backend import db


class PredictionPersistenceTests(unittest.TestCase):
    def test_save_prediction_uses_environment_connection_settings(self):
        with patch.dict(os.environ, {
            'DB_HOST': 'db.internal',
            'DB_NAME': 'stock_price_predictor',
            'DB_USER': 'postgres',
            'DB_PASSWORD': '1234',
            'DB_PORT': '5433',
        }, clear=False), patch('backend.db.psycopg2.connect') as connect_mock:
            connect_mock.return_value = MagicMock()

            db.get_connection()

            connect_mock.assert_called_once_with(
                host='db.internal',
                database='stock_price_predictor',
                user='postgres',
                password='1234',
                port='5433',
            )

    def test_save_prediction_creates_company_when_missing(self):
        company_cursor = MagicMock()
        company_cursor.fetchone.return_value = (7,)
        company_cursor.__iter__.return_value = iter([])

        prediction_cursor = MagicMock()

        conn = MagicMock()
        conn.cursor.side_effect = [company_cursor, prediction_cursor]

        with patch('backend.db.get_connection', return_value=conn), patch('backend.db.get_company_id', return_value=None):
            saved = db.save_prediction('NABIL', 123.45)

        self.assertTrue(saved)
        company_cursor.execute.assert_any_call(
            "INSERT INTO company (symbol, company_name) VALUES (%s, %s) RETURNING company_id",
            ('NABIL', 'Nabil'),
        )
        self.assertTrue(prediction_cursor.execute.called)
        prediction_args = prediction_cursor.execute.call_args.args[1]
        self.assertEqual(prediction_args[0], 7)
        self.assertEqual(prediction_args[1], db.datetime.now().date())
        self.assertIsInstance(prediction_args[2], db.datetime)
        self.assertEqual(prediction_args[3], 123.45)


if __name__ == '__main__':
    unittest.main()
