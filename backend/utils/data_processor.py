"""Data processing utilities"""
import pandas as pd
import numpy as np
from ta import trend, momentum, volatility

class DataProcessor:
    """Handle data processing and technical indicators"""
    
    @staticmethod
    def normalize_data(data, feature_range=(0, 1)):
        """Normalize data to a specific range"""
        min_val = data.min()
        max_val = data.max()
        normalized = (data - min_val) / (max_val - min_val)
        return normalized * (feature_range[1] - feature_range[0]) + feature_range[0]
    
    @staticmethod
    def calculate_moving_average(data, window=20):
        """Calculate moving average"""
        return data.rolling(window=window).mean()
    
    @staticmethod
    def calculate_rsi(data, window=14):
        """Calculate Relative Strength Index"""
        return momentum.rsi(data, window=window)
    
    @staticmethod
    def calculate_macd(data, window_fast=12, window_slow=26, window_sign=9):
        """Calculate MACD"""
        return trend.macd(data, window_fast=window_fast, window_slow=window_slow, window_sign=window_sign)
    
    @staticmethod
    def prepare_features(df, technical_indicators=True):
        """Prepare features for model training"""
        if technical_indicators:
            df['MA_20'] = DataProcessor.calculate_moving_average(df['close'], 20)
            df['RSI'] = DataProcessor.calculate_rsi(df['close'], 14)
            df['MACD'] = DataProcessor.calculate_macd(df['close'])
        
        return df.dropna()
