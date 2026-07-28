"""Train models for any symbols that don't have model files yet.

Usage: python backend/train_missing.py
"""
import os
import sys

# Make sure backend and scripts directories are on sys.path so imports resolve
SCRIPTS_DIR = os.path.dirname(__file__)
BACKEND_DIR = os.path.dirname(SCRIPTS_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

from db import get_all_symbols
from train_one import train_symbol

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml-model')
required = ['linear_regression.pkl', 'random_forest.pkl', 'scaler.pkl']

symbols = get_all_symbols()
print(f"Found {len(symbols)} symbols in DB")

to_train = []
for s in symbols:
    s_up = s.strip().upper()
    dirp = os.path.join(MODEL_DIR, s_up)
    has = all(os.path.exists(os.path.join(dirp, f)) for f in required)
    if not has:
        to_train.append(s_up)

print(f"Symbols missing models: {len(to_train)} -> {to_train}")

results = {}
for sym in to_train:
    try:
        print('\n' + '='*60)
        print(f"Training: {sym}")
        code = train_symbol(sym)
        results[sym] = 'ok' if code == 0 else f'failed(code={code})'
    except Exception as e:
        results[sym] = f'exception: {e}'

print('\n' + '='*60)
print('Summary:')
for k,v in results.items():
    print(f"  {k}: {v}")

# print any that still missing
still_missing = [s for s in symbols if not all(os.path.exists(os.path.join(MODEL_DIR, s.strip().upper(), f)) for f in required)]
print(f"\nStill missing models: {len(still_missing)} -> {still_missing}")
