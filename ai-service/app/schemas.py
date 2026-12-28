from typing import List, Optional, Dict
from pydantic import BaseModel, Field
from datetime import datetime

class BehaviorTelemetryRequest(BaseModel):
    entropy_mean: float = Field(..., ge=0.0, le=8.0, description="Mean Shannon entropy of modified files (0.0 to 8.0)")
    entropy_delta: float = Field(0.0, ge=-8.0, le=8.0, description="Entropy increase compared to pre-modification state")
    modification_rate: float = Field(..., ge=0.0, description="File modifications / operations per second")
    mass_rename_count: int = Field(0, ge=0, description="Number of file renames in the rolling window")
    suspicious_extension_ratio: float = Field(0.0, ge=0.0, le=1.0, description="Ratio of suspicious/ransom extensions")
    canary_touched: int = Field(0, ge=0, le=1, description="1 if canary tripwire file was modified/deleted, else 0")
    file_type_diversity_drop: float = Field(0.0, ge=0.0, le=1.0, description="Drop in directory MIME type diversity")
    process_cpu_spike: float = Field(0.0, ge=0.0, le=100.0, description="CPU usage % of the suspicious process")
    traversal_depth_rate: float = Field(0.0, ge=0.0, description="Subfolder traversal operations per second")
    
    # Contextual metadata
    process_id: Optional[int] = Field(None, description="PID of the triggering process")
    process_name: Optional[str] = Field(None, description="Process executable name (e.g., cmd.exe, malware.exe)")
    folder_path: Optional[str] = Field(None, description="Path of the monitored folder under analysis")
    sample_files: Optional[List[str]] = Field(default_factory=list, description="Sample file names affected")

class FeatureWeight(BaseModel):
    feature_name: str
    observed_value: float
    benign_baseline: float
    importance_weight: float
    contribution_score: float # Positive increases ransomware risk, negative favors benign
    impact_level: str # HIGH_RISK, MEDIUM_RISK, LOW_RISK, BENIGN_INDICATOR
    explanation: str

class AIPredictionResponse(BaseModel):
    is_ransomware: bool
    threat_level: str # LOW, ELEVATED, HIGH, CRITICAL
    confidence_score: float # 0.0 - 1.0
    anomaly_score: float # 0.0 (normal) to 1.0 (extreme zero-day outlier)
    recommend_kill_process: bool
    recommend_isolate_folder: bool
    recommend_auto_recovery: bool
    primary_reasons: List[str]
    feature_weights: List[FeatureWeight]
    model_version: str
    evaluated_at: str

class ExplainRequest(BehaviorTelemetryRequest):
    pass

class ExplainResponse(BaseModel):
    is_ransomware: bool
    threat_level: str
    confidence_score: float
    natural_language_summary: str
    feature_breakdown: List[FeatureWeight]
    radar_chart_metrics: Dict[str, float]
    actionable_mitigation_steps: List[str]

class BatchTelemetryRequest(BaseModel):
    telemetries: List[BehaviorTelemetryRequest]

class BatchPredictionResponse(BaseModel):
    total_processed: int
    threats_detected: int
    results: List[AIPredictionResponse]

class ModelInfoResponse(BaseModel):
    model_version: str
    model_type: str
    accuracy: float
    roc_auc: float
    feature_names: List[str]
    feature_importances: Dict[str, float]
    status: str
