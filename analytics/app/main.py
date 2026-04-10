from fastapi import FastAPI, BackgroundTasks
from app.services.rop_scheduler import setup_scheduler, run_nightly_rop_update
import logging
from contextlib import asynccontextmanager

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize Scheduler
    logger.info("Initializing Analytics Scheduler...")
    scheduler = setup_scheduler()
    scheduler.start()
    app.state.scheduler = scheduler
    
    yield
    
    # Cleanup
    logger.info("Shutting down Analytics Scheduler...")
    scheduler.shutdown()

app = FastAPI(
    title="StockSense Analytics Engine",
    description="Python-based ROP and Inventory Optimization Service",
    version="1.0.0",
    lifespan=lifespan
)

@app.get("/")
async def health():
    return {
        "status": "healthy",
        "service": "analytics-engine",
        "description": "StockSense Reorder Point Calculation Service"
    }

@app.post("/api/v1/analytics/trigger")
async def manual_trigger(background_tasks: BackgroundTasks):
    """
    Manually trigger ROP calculation for all products.
    """
    background_tasks.add_task(run_nightly_rop_update)
    return {"message": "Background ROP update triggered successfully"}
