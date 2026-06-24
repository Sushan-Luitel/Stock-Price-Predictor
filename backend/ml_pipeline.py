"""
ML Pipeline - Training Script for Stock Price Prediction Models
This script handles data loading, preprocessing, model training, and evaluation
"""

import os
import pickle
import json
from datetime import datetime
import importlib
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor

class MLPipeline:
    """Main ML pipeline for training stock price prediction models"""
    
    def __init__(self, model_dir='ml-model'):
        self.model_dir = model_dir
        os.makedirs(model_dir, exist_ok=True)
        self.scaler = MinMaxScaler(feature_range=(0, 1))
        
    def generate_sample_data(self, n_samples=500):
        """Generate sample data for demonstration"""
        np.random.seed(42)
        dates = pd.date_range(end=datetime.now(), periods=n_samples)
        
        base_price = 100
        prices = [base_price]
        for _ in range(n_samples - 1):
            change = np.random.randn() * 2
            prices.append(prices[-1] + change)
        
        data = {
            'date': dates,
            'close': prices,
            'open': np.array(prices) * (1 + np.random.randn(n_samples) * 0.01),
            'high': np.array(prices) * (1 + abs(np.random.randn(n_samples) * 0.02)),
            'low': np.array(prices) * (1 - abs(np.random.randn(n_samples) * 0.02)),
            'volume': np.random.randint(1000000, 10000000, n_samples)
        }
        
        return pd.DataFrame(data)
    
    def prepare_features(self, df):
        """Prepare features for model training"""
        df = df.copy()
        
        # Calculate technical indicators
        df['MA_20'] = df['close'].rolling(window=20).mean()
        df['MA_50'] = df['close'].rolling(window=50).mean()
        
        # RSI calculation
        delta = df['close'].diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / loss
        df['RSI'] = 100 - (100 / (1 + rs))
        
        # MACD calculation
        exp1 = df['close'].ewm(span=12, adjust=False).mean()
        exp2 = df['close'].ewm(span=26, adjust=False).mean()
        df['MACD'] = exp1 - exp2
        df['MACD_signal'] = df['MACD'].ewm(span=9, adjust=False).mean()
        
        # Drop NaN values
        df = df.dropna()
        
        return df
    
    def create_sequences(self, data, seq_length=30):
        """Create sequences for LSTM"""
        X, y = [], []
        for i in range(len(data) - seq_length):
            X.append(data[i:(i + seq_length)])
            y.append(data[i + seq_length])
        return np.array(X), np.array(y)
    
    def train_linear_regression(self, X_train, X_test, y_train, y_test):
        """Train Linear Regression model"""
        print("\n" + "="*50)
        print("Training Linear Regression Model...")
        print("="*50)
        
        model = LinearRegression()
        model.fit(X_train, y_train)
        
        # Predictions and evaluation
        y_pred = model.predict(X_test)
        mse = mean_squared_error(y_test, y_pred)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        metrics = {
            'model': 'Linear Regression',
            'mse': float(mse),
            'rmse': float(rmse),
            'mae': float(mae),
            'r2_score': float(r2)
        }
        
        print(f"MSE: {mse:.4f}")
        print(f"RMSE: {rmse:.4f}")
        print(f"MAE: {mae:.4f}")
        print(f"R² Score: {r2:.4f}")
        
        # Save model
        model_path = os.path.join(self.model_dir, 'linear_regression.pkl')
        with open(model_path, 'wb') as f:
            pickle.dump(model, f)
        print(f"✓ Model saved: {model_path}")
        
        return model, metrics
    
    def train_random_forest(self, X_train, X_test, y_train, y_test):
        """Train Random Forest model"""
        print("\n" + "="*50)
        print("Training Random Forest Model...")
        print("="*50)
        
        model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
        model.fit(X_train, y_train)
        
        # Predictions and evaluation
        y_pred = model.predict(X_test)
        mse = mean_squared_error(y_test, y_pred)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        metrics = {
            'model': 'Random Forest',
            'mse': float(mse),
            'rmse': float(rmse),
            'mae': float(mae),
            'r2_score': float(r2)
        }
        
        print(f"MSE: {mse:.4f}")
        print(f"RMSE: {rmse:.4f}")
        print(f"MAE: {mae:.4f}")
        print(f"R² Score: {r2:.4f}")
        
        # Save model
        model_path = os.path.join(self.model_dir, 'random_forest.pkl')
        with open(model_path, 'wb') as f:
            pickle.dump(model, f)
        print(f"✓ Model saved: {model_path}")
        
        return model, metrics
    
    def train_lstm(self, X_train, X_test, y_train, y_test):
        """Train LSTM model"""
        print("\n" + "="*50)
        print("Training LSTM Model...")
        print("="*50)

        try:
            tensorflow = importlib.import_module('tensorflow')
        except ModuleNotFoundError as exc:
            raise RuntimeError(
                'TensorFlow is not installed in the active Python environment. '
                'Install it in a Python version supported by TensorFlow before training the LSTM model.'
            ) from exc

        Sequential = tensorflow.keras.models.Sequential
        LSTM = tensorflow.keras.layers.LSTM
        Dense = tensorflow.keras.layers.Dense
        Dropout = tensorflow.keras.layers.Dropout
        EarlyStopping = tensorflow.keras.callbacks.EarlyStopping
        
        model = Sequential([
            LSTM(50, activation='relu', input_shape=(X_train.shape[1], X_train.shape[2])),
            Dropout(0.2),
            Dense(25, activation='relu'),
            Dropout(0.2),
            Dense(1)
        ])
        
        model.compile(optimizer='adam', loss='mse', metrics=['mae'])
        
        # Train with early stopping
        early_stop = EarlyStopping(monitor='val_loss', patience=10)
        history = model.fit(
            X_train, y_train,
            epochs=50,
            batch_size=32,
            validation_split=0.2,
            callbacks=[early_stop],
            verbose=0
        )
        
        # Predictions and evaluation
        y_pred = model.predict(X_test, verbose=0).flatten()
        y_test = y_test.flatten()
        min_len = min(len(y_test), len(y_pred))
        y_test = y_test[:min_len]
        y_pred = y_pred[:min_len]
        mse = mean_squared_error(y_test, y_pred)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        metrics = {
            'model': 'LSTM',
            'mse': float(mse),
            'rmse': float(rmse),
            'mae': float(mae),
            'r2_score': float(r2)
        }
        
        print(f"MSE: {mse:.4f}")
        print(f"RMSE: {rmse:.4f}")
        print(f"MAE: {mae:.4f}")
        print(f"R² Score: {r2:.4f}")
        
        # Save model
        model_path = os.path.join(self.model_dir, 'lstm_model.h5')
        model.save(model_path)
        print(f"✓ Model saved: {model_path}")
        
        return model, metrics
    
    def run_pipeline(self):
        """Execute complete ML pipeline"""
        print("\n" + "="*70)
        print("STOCK PRICE PREDICTOR - ML PIPELINE")
        print("="*70)
        
        # Generate sample data
        print("\n📊 Generating sample training data...")
        df = self.generate_sample_data(n_samples=500)
        
        # Prepare features
        print("🔧 Preparing features and technical indicators...")
        df = self.prepare_features(df)
        
        # Prepare data for models
        features = ['close', 'MA_20', 'MA_50', 'RSI', 'MACD']
        X = df[features].values
        y = df['close'].values
        
        # Normalize data
        X_scaled = self.scaler.fit_transform(X)
        
        # Train-test split for regular models
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42
        )
        
        print(f"\n✓ Data preparation complete")
        print(f"  - Training samples: {len(X_train)}")
        print(f"  - Test samples: {len(X_test)}")
        
        # Train models
        all_metrics = []
        
        # 1. Linear Regression
        lr_model, lr_metrics = self.train_linear_regression(X_train, X_test, y_train, y_test)
        all_metrics.append(lr_metrics)
        
        # 2. Random Forest
        rf_model, rf_metrics = self.train_random_forest(X_train, X_test, y_train, y_test)
        all_metrics.append(rf_metrics)
        
        # 3. LSTM (requires 3D input)
        print("\n🔄 Preparing sequences for LSTM...")
        X_train_lstm, y_train_lstm = self.create_sequences(X_scaled[:len(X_train)], seq_length=30)
        X_test_lstm, y_test_lstm = self.create_sequences(X_scaled[len(X_train):], seq_length=30)

        # Fix: trim to same length
        min_len = min(len(X_test_lstm), len(y_test_lstm))
        X_test_lstm = X_test_lstm[:min_len]
        y_test_lstm = y_test_lstm[:min_len]

        lstm_model, lstm_metrics = self.train_lstm(X_train_lstm, X_test_lstm, y_train_lstm, y_test_lstm)
        all_metrics.append(lstm_metrics)

        # Save scaler
        scaler_path = os.path.join(self.model_dir, 'scaler.pkl')

        with open(scaler_path, 'wb') as f:
            pickle.dump(self.scaler, f)
        print(f"✓ Scaler saved: {scaler_path}")
        
        # Summary report
        print("\n" + "="*70)
        print("MODEL PERFORMANCE SUMMARY")
        print("="*70)
        
        for metrics in all_metrics:
            print(f"\n{metrics['model']}:")
            print(f"  - RMSE: {metrics['rmse']:.4f}")
            print(f"  - MAE: {metrics['mae']:.4f}")
            print(f"  - R² Score: {metrics['r2_score']:.4f}")
        
        # Save metrics
        metrics_path = os.path.join(self.model_dir, 'model_metrics.json')
        with open(metrics_path, 'w') as f:
            json.dump(all_metrics, f, indent=2)
        print(f"\n✓ Metrics saved: {metrics_path}")
        
        print("\n" + "="*70)
        print("✅ PIPELINE EXECUTION COMPLETE")
        print("="*70)
        print("\nModels are ready for deployment!")
        print("Location: ml-model/")

if __name__ == '__main__':
    pipeline = MLPipeline()
    pipeline.run_pipeline()
