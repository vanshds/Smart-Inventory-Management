import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

async def trigger_stockout_alert(product_name: str, sku: str, rop: int, current_stock: int, forecast_days: int):
    """
    Simulates sending an alert (Email/Slack) to the procurement team 
    when the ML engine predicts a stockout within the lead time.
    """
    alert_msg = f"""
    ⚠️ [ML ALERT]: STOCKOUT PREDICTED
    ---------------------------------
    Product: {product_name} ({sku})
    Current Stock: {current_stock}
    ML-Calculated ROP: {rop}
    Timeline: Predicted stockout in {forecast_days} days.
    
    ACTION REQUIRED: Reorder Quantity (RQ) of 50 units suggested.
    ---------------------------------
    Timestamp: {datetime.now(timezone.utc)}
    """
    
    # In production, this would use SendGrid or an SMTP client
    logger.warning(f"Simulating Alert Dispatch for SKU {sku}")
    print(alert_msg)
    
    # We could also write this to a 'notifications' collection in MongoDB
    return True
