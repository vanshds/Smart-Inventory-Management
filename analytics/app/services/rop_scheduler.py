from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.services.rop_engine import compute_rop
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

async def run_nightly_rop_update():
    """
    Iterates through all products and updates their ROP metrics.
    """
    mongo_uri = os.getenv("MONGO_URI", "mongodb://mongo:27017/stocksense")
    client = AsyncIOMotorClient(mongo_uri)
    db = client.get_default_database()
    
    logger.info("Starting nightly ROP update workflow...")
    
    try:
        # Fetch active products with lead_time_days
        products = await db.products.find(
            {"is_active": True}, {"_id": 1, "lead_time_days": 1}
        ).to_list(None)

        count = 0
        for product in products:
            try:
                # Use default lead time if not specified
                lead_time = product.get("lead_time_days", 7) or 7
                
                result = await compute_rop(
                    db=db,
                    product_id=str(product["_id"]),
                    lead_time_days=lead_time,
                )
                
                # Update product in MongoDB
                await db.products.update_one(
                    {"_id": product["_id"]},
                    {"$set": {
                        "avg_daily_sales":  result["avg_daily_sales"],
                        "safety_stock":     result["safety_stock"],
                        "reorder_point":    result["reorder_point"],
                        "days_to_stockout": result["days_to_stockout"],
                        "rop_updated_at":   result["rop_updated_at"],
                    }}
                )
                count += 1
            except Exception as e:
                logger.error(f"Failed to update ROP for product {product['_id']}: {str(e)}")
                
        logger.info(f"ROP engine completed. Updated {count} products.")
    finally:
        client.close()

def setup_scheduler():
    scheduler = AsyncIOScheduler()
    
    # 1. Scheduled Job: Every night at 2:00 AM
    scheduler.add_job(run_nightly_rop_update, 'cron', hour=2, minute=0)
    
    # 2. Immediate Job: Run once on startup to populate dashboard data
    scheduler.add_job(run_nightly_rop_update, 'date')
    
    return scheduler
