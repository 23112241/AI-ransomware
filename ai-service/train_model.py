import os
import json
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, IsolationForest
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score, roc_auc_score, confusion_matrix
from sklearn.preprocessing import StandardScaler
import joblib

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

def generate_synthetic_ransomware_dataset(num_samples: int = 6000, random_state: int = 42) -> pd.DataFrame:
    """
    Generates a realistic, multi-scenario ransomware detection dataset.
    Includes benign profiles (Office work, Video Rendering, Software Compilation, Zip Extraction)
    and ransomware profiles (WannaCry, LockBit, Ryuk, Conti, Slow-Burn Encryption).
    """
    np.random.seed(random_state)
    records = []

    # 1. Benign: Normal Office / User Editing (30% of benign)
    n_office = int(num_samples * 0.25)
    for _ in range(n_office):
        records.append({
            "entropy_mean": np.random.normal(3.8, 0.4),
            "entropy_delta": np.random.normal(0.05, 0.1),
            "modification_rate": np.random.uniform(0.1, 2.5),
            "mass_rename_count": np.random.choice([0, 0, 0, 1, 2]),
            "suspicious_extension_ratio": 0.0,
            "canary_touched": 0,
            "file_type_diversity_drop": np.random.uniform(0.0, 0.1),
            "process_cpu_spike": np.random.uniform(2.0, 20.0),
            "traversal_depth_rate": np.random.uniform(0.1, 1.2),
            "label": 0, # Benign
            "scenario": "Office_User"
        })

    # 2. Benign: Software Compilation & Build (15%)
    n_build = int(num_samples * 0.15)
    for _ in range(n_build):
        records.append({
            "entropy_mean": np.random.normal(4.8, 0.5),
            "entropy_delta": np.random.normal(0.4, 0.3),
            "modification_rate": np.random.uniform(5.0, 30.0),
            "mass_rename_count": np.random.choice([0, 1, 3, 5]),
            "suspicious_extension_ratio": 0.0,
            "canary_touched": 0,
            "file_type_diversity_drop": np.random.uniform(0.0, 0.2),
            "process_cpu_spike": np.random.uniform(40.0, 85.0),
            "traversal_depth_rate": np.random.uniform(2.0, 8.0),
            "label": 0,
            "scenario": "Code_Build"
        })

    # 3. Benign: Zip Archiving / Video Rendering (10%)
    n_media = int(num_samples * 0.10)
    for _ in range(n_media):
        records.append({
            "entropy_mean": np.random.normal(7.2, 0.3),
            "entropy_delta": np.random.normal(1.2, 0.5),
            "modification_rate": np.random.uniform(8.0, 25.0),
            "mass_rename_count": np.random.choice([0, 0, 1]),
            "suspicious_extension_ratio": 0.0,
            "canary_touched": 0,
            "file_type_diversity_drop": np.random.uniform(0.0, 0.25),
            "process_cpu_spike": np.random.uniform(60.0, 95.0),
            "traversal_depth_rate": np.random.uniform(1.0, 4.0),
            "label": 0,
            "scenario": "Media_Compression"
        })

    # 4. Ransomware: Rapid Burst Mass Encryption (LockBit/WannaCry Style) (25%)
    n_rapid_rw = int(num_samples * 0.25)
    for _ in range(n_rapid_rw):
        records.append({
            "entropy_mean": np.random.uniform(7.85, 7.99),
            "entropy_delta": np.random.uniform(3.0, 5.2),
            "modification_rate": np.random.uniform(45.0, 250.0),
            "mass_rename_count": np.random.randint(15, 120),
            "suspicious_extension_ratio": np.random.uniform(0.6, 1.0),
            "canary_touched": np.random.choice([0, 1, 1, 1]), # High chance of canary trip
            "file_type_diversity_drop": np.random.uniform(0.7, 1.0),
            "process_cpu_spike": np.random.uniform(75.0, 99.0),
            "traversal_depth_rate": np.random.uniform(15.0, 60.0),
            "label": 1, # Ransomware
            "scenario": "Ransomware_Rapid_Burst"
        })

    # 5. Ransomware: Stealthy / Intermittent Encryption (Conti/Ryuk Style) (15%)
    n_stealth_rw = int(num_samples * 0.15)
    for _ in range(n_stealth_rw):
        records.append({
            "entropy_mean": np.random.uniform(7.70, 7.95),
            "entropy_delta": np.random.uniform(2.5, 4.5),
            "modification_rate": np.random.uniform(12.0, 40.0),
            "mass_rename_count": np.random.randint(5, 30),
            "suspicious_extension_ratio": np.random.uniform(0.4, 0.9),
            "canary_touched": np.random.choice([0, 1]),
            "file_type_diversity_drop": np.random.uniform(0.5, 0.9),
            "process_cpu_spike": np.random.uniform(45.0, 80.0),
            "traversal_depth_rate": np.random.uniform(4.0, 15.0),
            "label": 1,
            "scenario": "Ransomware_Stealthy"
        })

    # 6. Ransomware: Canary Tripwire Trigger Direct Strike (10%)
    n_canary_rw = int(num_samples * 0.10)
    for _ in range(n_canary_rw):
        records.append({
            "entropy_mean": np.random.uniform(7.5, 7.99),
            "entropy_delta": np.random.uniform(2.0, 4.8),
            "modification_rate": np.random.uniform(20.0, 100.0),
            "mass_rename_count": np.random.randint(8, 60),
            "suspicious_extension_ratio": np.random.uniform(0.5, 1.0),
            "canary_touched": 1, # Direct canary trigger
            "file_type_diversity_drop": np.random.uniform(0.6, 1.0),
            "process_cpu_spike": np.random.uniform(60.0, 95.0),
            "traversal_depth_rate": np.random.uniform(8.0, 35.0),
            "label": 1,
            "scenario": "Ransomware_Canary_Hit"
        })

    df = pd.DataFrame(records)
    # Clip values to realistic physics bounds
    df["entropy_mean"] = df["entropy_mean"].clip(0.0, 8.0)
    df["entropy_delta"] = df["entropy_delta"].clip(0.0, 8.0)
    df["modification_rate"] = df["modification_rate"].clip(0.0, 500.0)
    df["mass_rename_count"] = df["mass_rename_count"].clip(0, 500)
    df["suspicious_extension_ratio"] = df["suspicious_extension_ratio"].clip(0.0, 1.0)
    df["canary_touched"] = df["canary_touched"].astype(int)
    df["file_type_diversity_drop"] = df["file_type_diversity_drop"].clip(0.0, 1.0)
    df["process_cpu_spike"] = df["process_cpu_spike"].clip(0.0, 100.0)
    df["traversal_depth_rate"] = df["traversal_depth_rate"].clip(0.0, 100.0)

    # Shuffle dataset
    df = df.sample(frac=1.0, random_state=random_state).reset_index(drop=True)
    return df

def train_and_export_models(output_dir: str = "."):
    os.makedirs(output_dir, exist_ok=True)
    dataset_dir = os.path.join(output_dir, "dataset")
    os.makedirs(dataset_dir, exist_ok=True)

    print("[1/5] Generating multi-scenario ransomware behavioral dataset...")
    df = generate_synthetic_ransomware_dataset(num_samples=8000)
    dataset_path = os.path.join(dataset_dir, "ransomware_features_dataset.csv")
    df.to_csv(dataset_path, index=False)
    print(f"      Saved dataset ({len(df)} records) to {dataset_path}")

    X = df[FEATURE_NAMES]
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("[2/5] Fitting Feature Scaler...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    print("[3/5] Training Supervised Ensemble (Random Forest + Gradient Boosting)...")
    rf_model = RandomForestClassifier(
        n_estimators=150,
        max_depth=12,
        min_samples_split=4,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train)

    gb_model = GradientBoostingClassifier(
        n_estimators=120,
        learning_rate=0.08,
        max_depth=5,
        random_state=42
    )
    gb_model.fit(X_train, y_train)

    print("[4/5] Training Unsupervised Isolation Forest for Zero-Day Anomaly Detection...")
    # Train Isolation Forest on benign baseline samples
    X_benign_train = X_train[y_train == 0]
    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.01,
        random_state=42,
        n_jobs=-1
    )
    iso_forest.fit(X_benign_train)

    # Evaluation
    y_pred_rf = rf_model.predict(X_test)
    y_proba_rf = rf_model.predict_proba(X_test)[:, 1]
    accuracy = accuracy_score(y_test, y_pred_rf)
    roc_auc = roc_auc_score(y_test, y_proba_rf)
    cm = confusion_matrix(y_test, y_pred_rf)

    print("\n" + "="*50)
    print("           MODEL EVALUATION REPORT")
    print("="*50)
    print(f"Accuracy:  {accuracy * 100:.2f}%")
    print(f"ROC-AUC:   {roc_auc:.4f}")
    print(f"Confusion Matrix:\n{cm}")
    print("\nClassification Report:\n", classification_report(y_test, y_pred_rf, target_names=["Benign", "Ransomware"]))
    print("="*50)

    # Feature Importance
    importances = rf_model.feature_importances_
    feat_imp = sorted(zip(FEATURE_NAMES, importances), key=lambda x: x[1], reverse=True)
    print("\nFeature Importances:")
    for feat, imp in feat_imp:
        print(f"  - {feat:30s}: {imp * 100:.2f}%")

    print("\n[5/5] Serializing artifacts...")
    artifacts = {
        "rf_model.joblib": rf_model,
        "gb_model.joblib": gb_model,
        "iso_forest.joblib": iso_forest,
        "scaler.joblib": scaler
    }

    for filename, obj in artifacts.items():
        joblib_path = os.path.join(output_dir, filename)
        joblib.dump(obj, joblib_path)
        print(f"      Saved {filename} to {joblib_path}")

    metadata = {
        "model_version": "1.0.0-PROD",
        "model_type": "Supervised Ensemble (RandomForest + GradientBoosting) & IsolationForest",
        "accuracy": round(float(accuracy), 4),
        "roc_auc": round(float(roc_auc), 4),
        "feature_names": FEATURE_NAMES,
        "feature_importances": {feat: round(float(imp), 4) for feat, imp in feat_imp},
        "benign_baseline_means": {col: float(X_benign_train[col].mean()) for col in FEATURE_NAMES},
        "benign_baseline_stds": {col: float(X_benign_train[col].std()) for col in FEATURE_NAMES}
    }

    metadata_path = os.path.join(output_dir, "metadata.json")
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"      Saved metadata to {metadata_path}")
    print("\n[SUCCESS] Model training and artifact serialization complete.")

if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    train_and_export_models(output_dir=script_dir)
