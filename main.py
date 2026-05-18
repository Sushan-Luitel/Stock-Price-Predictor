import pandas as pd

# Load and clean the data
data = pd.read_csv("data/nepse_data.csv")

# Clean columns
data["Percent Change"] = data["Percent Change"].str.replace("%", "").astype(float)
data["Volume"] = data["Volume"].str.replace(",", "").astype(float)
data["Date"] = pd.to_datetime(data["Date"])
data = data.drop(columns=["Turn Over"])

# Create a new column for tomorrow's close
data["Tomorrow_Close"] = data["Close"].shift(-1)

# Drop the last row (no tomorrow value available)
data = data.dropna()

# Define features and new target
X = data[["Open", "High", "Low", "Volume", "Percent Change"]]
y = data["Tomorrow_Close"]

# Split into training (80%) and testing (20%)
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, shuffle=False)

# Train the Random Forest model
from sklearn.ensemble import RandomForestRegressor
model = RandomForestRegressor(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Predict on test data
y_pred = model.predict(X_test)

# Evaluate accuracy
from sklearn.metrics import mean_absolute_error, r2_score
mae = mean_absolute_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print("Mean Absolute Error:", mae)
print("R² Score:", r2)



# --- Predict Next Day Close (interactive) ---
print("\n--- Predict Next Day Close ---")
open_val = float(input("Enter previous day's Open: "))
high_val = float(input("Enter previous day's High: "))
low_val = float(input("Enter previous day's Low: "))
volume_val = float(input("Enter previous day's Volume: ").replace(",", ""))
percent_change_val = float(input("Enter previous day's Percent Change (%): "))

input_data = pd.DataFrame([[open_val, high_val, low_val, volume_val, percent_change_val]],
                          columns=["Open", "High", "Low", "Volume", "Percent Change"])

predicted_close = model.predict(input_data)
print("Predicted Closing Value for next day:", predicted_close[0])

# --- Plot actual vs predicted 
import matplotlib.pyplot as plt
plt.figure(figsize=(12,6))
plt.plot(y_test.values, label="Actual Tomorrow Close", color="blue")
plt.plot(y_pred, label="Predicted Tomorrow Close", color="red", linestyle="--")
plt.title("NEPSE Tomorrow's Closing Price Prediction vs Actual")
plt.xlabel("Days (Test Set)")
plt.ylabel("Closing Price")
plt.legend()
plt.show()

