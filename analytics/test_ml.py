import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from statsmodels.tsa.statespace.sarimax import SARIMAX
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error

def run_ml_demo():
    print("--- Starting StockSense ML Pipeline Demo ---")
    
    # 1. Generate Synthetic Data with Seasonality
    print("\n[1] Generating 90 days of synthetic demand data...")
    dates = pd.date_range(start='2025-01-01', periods=90)
    # Base demand + weekly seasonality + noise
    base_demand = 10
    seasonality = 5 * np.sin(2 * np.pi * dates.dayofweek / 7)
    noise = np.random.normal(0, 2, 90)
    demand = np.maximum(0, base_demand + seasonality + noise)
    
    df = pd.DataFrame({'demand': demand}, index=dates)
    
    # 2. Preprocessing (Outlier Capping)
    print("[2] Capping outliers using IQR method...")
    Q1 = df['demand'].quantile(0.25)
    Q3 = df['demand'].quantile(0.75)
    IQR = Q3 - Q1
    df['demand_capped'] = np.where(df['demand'] > Q3 + 1.5*IQR, Q3 + 1.5*IQR, df['demand'])
    
    # 3. Model Training: SARIMA
    print("[3] Training SARIMA(1,1,1)x(1,1,1,7) model...")
    train = df['demand_capped'].iloc[:-7]
    test = df['demand_capped'].iloc[-7:]
    
    sarima = SARIMAX(train, order=(1,1,1), seasonal_order=(1,1,1,7))
    sarima_fit = sarima.fit(disp=False)
    sarima_pred = sarima_fit.forecast(steps=7)
    
    # 4. Model Training: Random Forest
    print("[4] Training Random Forest with lag features...")
    df['lag_1'] = df['demand_capped'].shift(1)
    df['lag_7'] = df['demand_capped'].shift(7)
    df_feat = df.dropna()
    
    X = df_feat[['lag_1', 'lag_7']]
    y = df_feat['demand_capped']
    X_train, X_test = X.iloc[:-7], X.iloc[-7:]
    y_train, y_test = y.iloc[:-7], y.iloc[-7:]
    
    rf = RandomForestRegressor(n_estimators=100)
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)
    
    # 5. Evaluation
    mae_sarima = mean_absolute_error(test, sarima_pred)
    mae_rf = mean_absolute_error(y_test, rf_pred)
    
    print(f"\n[5] Model Evaluation (MAE):")
    print(f"    - SARIMA: {mae_sarima:.2f}")
    print(f"    - Random Forest: {mae_rf:.2f}")
    
    best_model = "SARIMA" if mae_sarima < mae_rf else "Random Forest"
    print(f"    - Winner: {best_model}")
    
    # 6. Inventory Logic (ROP)
    lead_time = 5
    avg_demand = np.mean(sarima_pred if best_model == "SARIMA" else rf_pred)
    sigma = np.std(df['demand_capped'])
    safety_stock = 1.65 * sigma * np.sqrt(lead_time)
    rop = (avg_demand * lead_time) + safety_stock
    
    print(f"\n[6] Inventory Optimization Results:")
    print(f"    - Forecasted Daily Demand: {avg_demand:.2f}")
    print(f"    - Calculated Safety Stock: {safety_stock:.2f}")
    print(f"    - Dynamic Reorder Point (ROP): {rop:.2f}")
    
    print("\n--- Demo Completed Successfully ---")

if __name__ == "__main__":
    run_ml_demo()
