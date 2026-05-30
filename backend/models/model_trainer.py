"""Machine Learning Model Training"""
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout

class ModelTrainer:
    """Handle model training and evaluation"""
    
    @staticmethod
    def train_linear_regression(X, y):
        """Train Linear Regression model"""
        model = LinearRegression()
        model.fit(X, y)
        return model
    
    @staticmethod
    def train_random_forest(X, y, n_estimators=100, random_state=42):
        """Train Random Forest model"""
        model = RandomForestRegressor(n_estimators=n_estimators, random_state=random_state)
        model.fit(X, y)
        return model
    
    @staticmethod
    def train_lstm(X, y, epochs=50, batch_size=32, validation_split=0.2):
        """Train LSTM model"""
        model = Sequential([
            LSTM(50, activation='relu', input_shape=(X.shape[1], X.shape[2])),
            Dropout(0.2),
            Dense(25, activation='relu'),
            Dense(1)
        ])
        
        model.compile(optimizer='adam', loss='mse', metrics=['mae'])
        model.fit(X, y, epochs=epochs, batch_size=batch_size, validation_split=validation_split)
        
        return model
    
    @staticmethod
    def evaluate_model(model, X_test, y_test):
        """Evaluate model performance"""
        predictions = model.predict(X_test)
        
        if isinstance(predictions, np.ndarray):
            predictions = predictions.flatten()
        
        mse = mean_squared_error(y_test, predictions)
        mae = mean_absolute_error(y_test, predictions)
        r2 = r2_score(y_test, predictions)
        rmse = np.sqrt(mse)
        
        return {
            'mse': mse,
            'rmse': rmse,
            'mae': mae,
            'r2_score': r2
        }
