import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "HEALTHY"
    assert "model_version" in data

def test_model_info():
    response = client.get("/api/v1/model/info")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ONLINE"
    assert len(data["feature_names"]) == 9
    assert data["accuracy"] > 0.90

def test_predict_benign_workload():
    payload = {
        "entropy_mean": 3.75,
        "entropy_delta": 0.05,
        "modification_rate": 1.2,
        "mass_rename_count": 0,
        "suspicious_extension_ratio": 0.0,
        "canary_touched": 0,
        "file_type_diversity_drop": 0.05,
        "process_cpu_spike": 12.0,
        "traversal_depth_rate": 0.5,
        "process_id": 1042,
        "process_name": "notepad.exe",
        "folder_path": "/home/user/documents"
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["is_ransomware"] is False
    assert data["threat_level"] in ["LOW", "ELEVATED"]
    assert data["recommend_kill_process"] is False
    assert len(data["feature_weights"]) == 9

def test_predict_ransomware_attack():
    payload = {
        "entropy_mean": 7.96,
        "entropy_delta": 4.2,
        "modification_rate": 95.0,
        "mass_rename_count": 45,
        "suspicious_extension_ratio": 0.9,
        "canary_touched": 1,
        "file_type_diversity_drop": 0.85,
        "process_cpu_spike": 88.0,
        "traversal_depth_rate": 22.0,
        "process_id": 9921,
        "process_name": "svchost_updater.exe",
        "folder_path": "/var/data/finance"
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["is_ransomware"] is True
    assert data["threat_level"] == "CRITICAL"
    assert data["confidence_score"] >= 0.85
    assert data["recommend_kill_process"] is True
    assert data["recommend_isolate_folder"] is True
    assert data["recommend_auto_recovery"] is True

def test_explain_endpoint():
    payload = {
        "entropy_mean": 7.92,
        "entropy_delta": 3.8,
        "modification_rate": 80.0,
        "mass_rename_count": 30,
        "suspicious_extension_ratio": 0.8,
        "canary_touched": 1,
        "file_type_diversity_drop": 0.8,
        "process_cpu_spike": 80.0,
        "traversal_depth_rate": 18.0,
        "process_id": 4321,
        "process_name": "crypto_lock.exe"
    }
    response = client.post("/api/v1/explain", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["is_ransomware"] is True
    assert "ALERT" in data["natural_language_summary"]
    assert "radar_chart_metrics" in data
    assert len(data["actionable_mitigation_steps"]) >= 2

def test_batch_predict():
    payload = {
        "telemetries": [
            {
                "entropy_mean": 3.5,
                "entropy_delta": 0.0,
                "modification_rate": 0.8,
                "mass_rename_count": 0,
                "suspicious_extension_ratio": 0.0,
                "canary_touched": 0,
                "file_type_diversity_drop": 0.0,
                "process_cpu_spike": 5.0,
                "traversal_depth_rate": 0.2
            },
            {
                "entropy_mean": 7.95,
                "entropy_delta": 4.5,
                "modification_rate": 120.0,
                "mass_rename_count": 60,
                "suspicious_extension_ratio": 1.0,
                "canary_touched": 1,
                "file_type_diversity_drop": 0.95,
                "process_cpu_spike": 92.0,
                "traversal_depth_rate": 30.0
            }
        ]
    }
    response = client.post("/api/v1/batch-predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_processed"] == 2
    assert data["threats_detected"] == 1
