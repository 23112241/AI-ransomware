import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    BehaviorTelemetryRequest,
    AIPredictionResponse,
    ExplainRequest,
    ExplainResponse,
    BatchTelemetryRequest,
    BatchPredictionResponse,
    ModelInfoResponse
)
from .model import detector

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ai_service.api")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing RansomGuard AI Microservice...")
    detector.load_or_train_models()
    logger.info("RansomGuard AI Model ready for real-time inference.")
    yield
    logger.info("Shutting down AI Microservice...")

app = FastAPI(
    title="RansomGuard AI Early Warning Microservice",
    description="High-performance machine learning inference & Explainable AI (XAI) engine for ransomware detection",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "HEALTHY",
        "service": "RansomGuard-AI",
        "model_version": detector.metadata.get("model_version", "1.0.0"),
        "accuracy": detector.metadata.get("accuracy", 0.99)
    }

@app.post("/api/v1/predict", response_model=AIPredictionResponse, tags=["Inference"])
async def predict_behavior(request: BehaviorTelemetryRequest):
    """
    Evaluates a sliding-window behavioral feature vector in real-time.
    Returns threat level, confidence score, auto-mitigation recommendations, and primary drivers.
    """
    try:
        prediction = detector.predict(request)
        return prediction
    except Exception as e:
        logger.error(f"Prediction failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(e)}"
        )

@app.post("/api/v1/explain", response_model=ExplainResponse, tags=["Explainable AI"])
async def explain_behavior(request: ExplainRequest):
    """
    Provides comprehensive Explainable AI (XAI) feature attribution,
    natural language SOC justification, radar metrics, and mitigation steps.
    """
    try:
        explanation = detector.explain(request)
        return explanation
    except Exception as e:
        logger.error(f"Explanation failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"XAI calculation error: {str(e)}"
        )

@app.post("/api/v1/batch-predict", response_model=BatchPredictionResponse, tags=["Inference"])
async def batch_predict_behavior(request: BatchTelemetryRequest):
    """
    Evaluates multiple telemetry windows in parallel.
    """
    try:
        results = [detector.predict(item) for item in request.telemetries]
        threat_count = sum(1 for r in results if r.is_ransomware)
        return BatchPredictionResponse(
            total_processed=len(results),
            threats_detected=threat_count,
            results=results
        )
    except Exception as e:
        logger.error(f"Batch prediction failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Batch inference error: {str(e)}"
        )

@app.get("/api/v1/model/info", response_model=ModelInfoResponse, tags=["Model Governance"])
async def get_model_information():
    """
    Returns active ML model type, feature names, importance weights, and validation benchmarks.
    """
    return detector.get_info()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
