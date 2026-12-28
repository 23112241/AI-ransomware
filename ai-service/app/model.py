import os
import json
import logging
from datetime import datetime
import numpy as np
import pandas as pd
import joblib

from .schemas import (
    BehaviorTelemetryRequest,
    AIPredictionResponse,
    FeatureWeight,
    ExplainResponse,
    ModelInfoResponse
)

logger = logging.getLogger("ai_service.model")

FEATURE_NAMES = [
    "entropy_mean",
    "entropy_delta",
    "modification_rate",
    "mass_rename_count",
    "suspicious_extension_ratio",
    "canary_touched",
    "file_type_diversity_drop",
    "process_cpu_spike",
    "traversal_depth_rate"
]

FEATURE_EXPLANATION_TEMPLATES = {
    "entropy_mean": {
        "high": "Mean Shannon entropy ({val:.2f}/8.00) indicates high cryptographic randomness typical of ciphertexts.",
        "low": "Mean Shannon entropy ({val:.2f}/8.00) is consistent with plain text, source code, or normal documents."
    },
    "entropy_delta": {
        "high": "Entropy surged by +{val:.2f} bits during file overwrites, signifying bulk encryption.",
        "low": "Entropy delta (+{val:.2f}) is within normal editing variances."
    },
    "modification_rate": {
        "high": "Rapid file modification burst ({val:.1f} ops/sec) exceeds normal human and standard batch thresholds.",
        "low": "File modification rate ({val:.1f} ops/sec) is within standard user interaction ranges."
    },
    "mass_rename_count": {
        "high": "Mass file rename event ({val} files in 5s window) detected; characteristic of ransomware appending extensions.",
        "low": "File rename count ({val}) is normal."
    },
    "suspicious_extension_ratio": {
        "high": "{val:.0%} of modified files were assigned known or suspicious ransomware extensions (.locked, .crypto, etc.).",
        "low": "File extensions match standard operating system types."
    },
    "canary_touched": {
        "high": "CRITICAL: Deployed decoy canary tripwire file was directly accessed or modified by the suspicious process!",
        "low": "Canary tripwire files remain intact and untouched."
    },
    "file_type_diversity_drop": {
        "high": "Significant drop ({val:.0%}) in directory MIME-type diversity, indicating homogeneous encrypted output.",
        "low": "MIME-type diversity remains stable."
    },
    "process_cpu_spike": {
        "high": "CPU usage spike ({val:.1f}%) observed during file I/O operations, typical of cryptographic loop execution.",
        "low": "CPU consumption ({val:.1f}%) is within expected non-cryptographic bounds."
    },
    "traversal_depth_rate": {
        "high": "Aggressive recursive directory tree traversal ({val:.1f} dirs/sec) observed.",
        "low": "Directory access pattern is localized."
    }
}

class RansomwareDetector:
    def __init__(self, model_dir: str = None):
        if model_dir is None:
            self.model_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        else:
            self.model_dir = model_dir
        
        self.rf_model = None
        self.gb_model = None
        self.iso_forest = None
        self.scaler = None
        self.metadata = None
        self.load_or_train_models()

    def load_or_train_models(self):
        rf_path = os.path.join(self.model_dir, "rf_model.joblib")
        gb_path = os.path.join(self.model_dir, "gb_model.joblib")
        iso_path = os.path.join(self.model_dir, "iso_forest.joblib")
        scaler_path = os.path.join(self.model_dir, "scaler.joblib")
        metadata_path = os.path.join(self.model_dir, "metadata.json")

        if not (os.path.exists(rf_path) and os.path.exists(scaler_path) and os.path.exists(metadata_path)):
            logger.info("Model artifacts missing. Triggering training pipeline...")
            from train_model import train_and_export_models
            train_and_export_models(self.model_dir)

        try:
            self.rf_model = joblib.load(rf_path)
            self.gb_model = joblib.load(gb_path) if os.path.exists(gb_path) else None
            self.iso_forest = joblib.load(iso_path) if os.path.exists(iso_path) else None
            self.scaler = joblib.load(scaler_path)
            with open(metadata_path, "r") as f:
                self.metadata = json.load(f)
            logger.info(f"Successfully loaded models (v{self.metadata.get('model_version')})")
        except Exception as e:
            logger.error(f"Error loading models: {e}. Retraining...")
            from train_model import train_and_export_models
            train_and_export_models(self.model_dir)
            self.rf_model = joblib.load(rf_path)
            self.gb_model = joblib.load(gb_path) if os.path.exists(gb_path) else None
            self.iso_forest = joblib.load(iso_path) if os.path.exists(iso_path) else None
            self.scaler = joblib.load(scaler_path)
            with open(metadata_path, "r") as f:
                self.metadata = json.load(f)

    def _extract_feature_vector(self, req: BehaviorTelemetryRequest) -> np.ndarray:
        return np.array([[
            req.entropy_mean,
            req.entropy_delta,
            req.modification_rate,
            float(req.mass_rename_count),
            req.suspicious_extension_ratio,
            float(req.canary_touched),
            req.file_type_diversity_drop,
            req.process_cpu_spike,
            req.traversal_depth_rate
        ]], dtype=np.float64)

    def compute_feature_weights(self, req: BehaviorTelemetryRequest) -> list[FeatureWeight]:
        weights = []
        vec = self._extract_feature_vector(req)[0]
        
        feature_importances = self.metadata.get("feature_importances", {})
        baseline_means = self.metadata.get("benign_baseline_means", {})
        baseline_stds = self.metadata.get("benign_baseline_stds", {})

        for idx, feat in enumerate(FEATURE_NAMES):
            val = float(vec[idx])
            mean = baseline_means.get(feat, 0.0)
            std = baseline_stds.get(feat, 1.0)
            importance = feature_importances.get(feat, 0.1)

            # Calculate normalized deviation z-score from benign baseline
            z_score = (val - mean) / (std if std > 0.001 else 1.0)
            
            # Contribution score between -1.0 and +1.0
            contrib = float(np.tanh(z_score * 0.5) * (importance / max(feature_importances.values() or [1.0])))
            
            # Hard Canary Override
            if feat == "canary_touched" and val > 0:
                contrib = 1.0
                impact = "CRITICAL_TRIPWIRE"
            elif contrib > 0.4:
                impact = "HIGH_RISK"
            elif contrib > 0.15:
                impact = "MEDIUM_RISK"
            elif contrib > 0.0:
                impact = "LOW_RISK"
            else:
                impact = "BENIGN_INDICATOR"

            # Formulate clear human-friendly explanation
            is_high = val > (mean + 1.2 * std) or (feat == "canary_touched" and val > 0)
            explanation_tpl = FEATURE_EXPLANATION_TEMPLATES.get(feat, {}).get("high" if is_high else "low", "")
            explanation = explanation_tpl.format(val=val)

            weights.append(FeatureWeight(
                feature_name=feat,
                observed_value=round(val, 3),
                benign_baseline=round(mean, 3),
                importance_weight=round(importance, 4),
                contribution_score=round(contrib, 4),
                impact_level=impact,
                explanation=explanation
            ))

        # Sort features by contribution (highest risk first)
        weights.sort(key=lambda w: w.contribution_score, reverse=True)
        return weights

    def predict(self, req: BehaviorTelemetryRequest) -> AIPredictionResponse:
        X = self._extract_feature_vector(req)
        X_df = pd.DataFrame(X, columns=FEATURE_NAMES)

        # Supervised RF probability
        rf_proba = self.rf_model.predict_proba(X_df)[0][1]
        
        # Supervised GB probability
        if self.gb_model is not None:
            gb_proba = self.gb_model.predict_proba(X_df)[0][1]
            confidence = (0.65 * rf_proba) + (0.35 * gb_proba)
        else:
            confidence = rf_proba

        # Unsupervised Isolation Forest Anomaly Score
        anomaly_score = 0.0
        if self.iso_forest is not None:
            # score_samples gives negative anomaly score (lower is more anomalous)
            raw_score = self.iso_forest.score_samples(X_df)[0]
            # Normalize to 0 (normal) to 1 (extreme anomaly)
            anomaly_score = float(np.clip((0.2 - raw_score) / 0.8, 0.0, 1.0))

        # Hard Canary Rule: If decoy canary was breached, confidence is immediately pushed to max
        if req.canary_touched == 1:
            confidence = max(confidence, 0.99)

        # Classify Threat Level
        if confidence >= 0.80 or req.canary_touched == 1:
            threat_level = "CRITICAL"
            is_ransomware = True
        elif confidence >= 0.60:
            threat_level = "HIGH"
            is_ransomware = True
        elif confidence >= 0.35 or anomaly_score >= 0.70:
            threat_level = "ELEVATED"
            is_ransomware = False
        else:
            threat_level = "LOW"
            is_ransomware = False

        feature_weights = self.compute_feature_weights(req)
        primary_reasons = [w.explanation for w in feature_weights if w.contribution_score > 0.2][:3]
        if not primary_reasons:
            primary_reasons = ["Behavior aligns with normal baseline operating metrics."]

        recommend_kill = is_ransomware and (confidence >= 0.65 or req.canary_touched == 1)
        recommend_isolate = is_ransomware and (confidence >= 0.75 or req.canary_touched == 1)
        recommend_recovery = is_ransomware and (confidence >= 0.60)

        return AIPredictionResponse(
            is_ransomware=is_ransomware,
            threat_level=threat_level,
            confidence_score=round(float(confidence), 4),
            anomaly_score=round(float(anomaly_score), 4),
            recommend_kill_process=recommend_kill,
            recommend_isolate_folder=recommend_isolate,
            recommend_auto_recovery=recommend_recovery,
            primary_reasons=primary_reasons,
            feature_weights=feature_weights,
            model_version=self.metadata.get("model_version", "1.0.0"),
            evaluated_at=datetime.utcnow().isoformat() + "Z"
        )

    def explain(self, req: BehaviorTelemetryRequest) -> ExplainResponse:
        pred = self.predict(req)
        feature_weights = pred.feature_weights

        # Formulate comprehensive SOC natural language summary
        if pred.is_ransomware:
            high_contribs = [w.feature_name.replace("_", " ").title() for w in feature_weights if w.contribution_score > 0.25]
            summary = (
                f"ALERT: Malicious ransomware activity detected with {pred.confidence_score * 100:.1f}% confidence. "
                f"Primary indicators driving this classification: {', '.join(high_contribs) if high_contribs else 'High anomaly index'}. "
                f"Entropy jumped to {req.entropy_mean:.2f} at a modification rate of {req.modification_rate:.1f} files/sec."
            )
            if req.canary_touched:
                summary += " CRITICAL: Honeypot canary file was compromised."
        else:
            summary = (
                f"System activity classified as BENIGN (Confidence: {(1.0 - pred.confidence_score) * 100:.1f}%). "
                f"Observed metrics align with typical user, compilation, or media operations."
            )

        radar_metrics = {
            "Entropy Level": min(req.entropy_mean / 8.0 * 100, 100.0),
            "Burst Velocity": min(req.modification_rate / 100.0 * 100, 100.0),
            "Rename Anomaly": min(req.mass_rename_count / 30.0 * 100, 100.0),
            "Extension Threat": req.suspicious_extension_ratio * 100.0,
            "Canary Breach": req.canary_touched * 100.0,
            "CPU Cryptographic Load": req.process_cpu_spike,
            "Tree Traversal Rate": min(req.traversal_depth_rate / 25.0 * 100, 100.0)
        }

        mitigation_steps = []
        if pred.recommend_kill_process:
            mitigation_steps.append(f"Execute immediate process termination on PID {req.process_id or 'UNKNOWN'} ({req.process_name or 'unidentified'})")
        if pred.recommend_isolate_folder:
            mitigation_steps.append(f"Impose logical write-lock / quarantine on '{req.folder_path or 'affected directory'}'")
        if pred.recommend_auto_recovery:
            mitigation_steps.append("Trigger automated snapshot rollback pipeline to restore original files and purge ransom artifacts.")

        if not mitigation_steps:
            mitigation_steps.append("No active mitigation required. Continue passive heuristic monitoring.")

        return ExplainResponse(
            is_ransomware=pred.is_ransomware,
            threat_level=pred.threat_level,
            confidence_score=pred.confidence_score,
            natural_language_summary=summary,
            feature_breakdown=feature_weights,
            radar_chart_metrics={k: round(v, 2) for k, v in radar_metrics.items()},
            actionable_mitigation_steps=mitigation_steps
        )

    def get_info(self) -> ModelInfoResponse:
        return ModelInfoResponse(
            model_version=self.metadata.get("model_version", "1.0.0"),
            model_type=self.metadata.get("model_type", "RandomForest + IsolationForest"),
            accuracy=self.metadata.get("accuracy", 0.99),
            roc_auc=self.metadata.get("roc_auc", 0.99),
            feature_names=FEATURE_NAMES,
            feature_importances=self.metadata.get("feature_importances", {}),
            status="ONLINE"
        )

detector = RansomwareDetector()
