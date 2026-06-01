with open('backend/ml_pipeline.py', 'r') as f:
    content = f.read()

old = '        # Predictions and evaluation\n        y_pred = model.predict(X_test, verbose=0).flatten()\n        y_test = y_test.flatten()'

new = '        # Predictions and evaluation\n        y_pred = model.predict(X_test, verbose=0).flatten()\n        y_test = y_test.flatten()\n        min_len = min(len(y_test), len(y_pred))\n        y_test = y_test[:min_len]\n        y_pred = y_pred[:min_len]'

if old in content:
    content = content.replace(old, new)
    with open('backend/ml_pipeline.py', 'w') as f:
        f.write(content)
    print('Fixed!')
else:
    # Try without y_test.flatten() line
    old2 = '        # Predictions and evaluation\n        y_pred = model.predict(X_test, verbose=0).flatten()'
    new2 = '        # Predictions and evaluation\n        y_pred = model.predict(X_test, verbose=0).flatten()\n        y_test = y_test.flatten()\n        min_len = min(len(y_test), len(y_pred))\n        y_test = y_test[:min_len]\n        y_pred = y_pred[:min_len]'
    if old2 in content:
        content = content.replace(old2, new2)
        with open('backend/ml_pipeline.py', 'w') as f:
            f.write(content)
        print('Fixed!')
    else:
        print('Pattern not found')