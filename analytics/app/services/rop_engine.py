import math
import statistics
import os
from datetime import datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
import logging

logger = logging.getLogger(__name__)

async def compute_rop(
    db: AsyncIOMotorDatabase,
    product_id: str,
    lead_time_days: int,
    window_days: int = 30,
    service_level_z: float = 1.65,
) -> dict:
    """
    Computes Reorder Point using the formula:
    ROP = (avg_daily_sales * lead_time_days) + (Z * sigma_demand * sqrt(lead_time_days))
    """
    
    # Step 1 — fetch daily sales buckets from StockMovement
    # Note: StockMovement model uses 'createdAt' as defined in Node.js schema
    since = datetime.now(timezone.utc) - timedelta(days=window_days)
    pipeline = [
        {"$match": {
            "product_id": ObjectId(product_id),
            "type": "sale",
            "createdAt": {"$gte": since}
        }},
        {"$group": {
            "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}},
            "qty": {"$sum": "$quantity"}
        }}
    ]
    
    cursor = db.stock_movements.aggregate(pipeline)
    buckets = await cursor.to_list(None)

    # Step 2 — fill missing days as 0 to ensure accurate stdev and mean
    daily_sales = {b["_id"]: b["qty"] for b in buckets}
    all_days = []
    now = datetime.now(timezone.utc)
    for i in range(window_days):
        day = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        all_days.append(daily_sales.get(day, 0))

    # Step 3 — compute statistics
    avg_daily = sum(all_days) / len(all_days)
    sigma = statistics.stdev(all_days) if len(all_days) > 1 else 0

    # Step 3.5 — (NEW) Attempt ML Forecasting for better precision
    forecast_model = "statistical_average"
    try:
        from app.services.forecasting_engine import DemandForecaster
        forecaster = DemandForecaster(db, product_id)
        forecast_result = await forecaster.get_forecast()
        if forecast_result:
            avg_daily = forecast_result["avg_forecasted_demand"]
            forecast_model = forecast_result["model_used"]
            logger.info(f"Using {forecast_model} forecast for product {product_id}: {avg_daily:.2f}/day")
    except Exception as e:
        logger.warning(f"Forecasting engine failed, falling back to mean: {str(e)}")

    # Step 4 — ROP formula
    safety_stock = math.ceil(service_level_z * sigma * math.sqrt(lead_time_days))
    rop = math.ceil(avg_daily * lead_time_days + safety_stock)

    # Step 5 — compute days to stockout
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    current_stock = product.get("current_stock", 0) if product else 0
    days_to_stockout = round(current_stock / avg_daily, 1) if avg_daily > 0 else None

    # Step 6 — (NEW) Automated Alerting
    if current_stock <= rop:
        try:
            from app.services.notification_service import trigger_stockout_alert
            await trigger_stockout_alert(
                product_name=product.get("name", "Unknown"),
                sku=product.get("sku", "N/A"),
                rop=rop,
                current_stock=current_stock,
                forecast_days=days_to_stockout if days_to_stockout is not None else lead_time_days
            )
        except Exception as e:
            logger.error(f"Alert service failed: {str(e)}")

    return {
        "product_id": product_id,
        "avg_daily_sales": round(avg_daily, 2),
        "sigma_demand": round(sigma, 2),
        "safety_stock": safety_stock,
        "reorder_point": rop,
        "days_to_stockout": days_to_stockout,
        "rop_updated_at": datetime.now(timezone.utc),
        "window_days": window_days,
        "service_level_z": service_level_z,
    }
