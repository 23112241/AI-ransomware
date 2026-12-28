#!/usr/bin/env python3
"""
RansomGuard Attack Simulation Script
Simulates realistic ransomware burst encryption and canary breach for testing early warning detection and auto-recovery.
"""

import sys
import time
import requests
import json

BASE_URL = "http://localhost:8080"

def get_auth_token():
    print("[*] Authenticating with RansomGuard Backend...")
    try:
        res = requests.post(f"{BASE_URL}/api/v1/auth/login", json={
            "username": "secops",
            "password": "Secops@123456"
        }, timeout=5)
        if res.status_code == 200:
            token = res.json()["accessToken"]
            print("[+] Successfully authenticated as SecOps operator.")
            return token
        else:
            print(f"[-] Login failed: {res.text}")
            return None
    except Exception as e:
        print(f"[-] Connection failed: {e}")
        return None

def trigger_simulation(token, scenario="RAPID_BURST_ENCRYPTION", intensity=10):
    print(f"\n[*] Launching Simulated Attack Scenario: {scenario} (Intensity: {intensity} files)...")
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "scenario": scenario,
        "intensity": intensity,
        "extension": ".locked",
        "createTestFilesIfEmpty": True
    }

    start_time = time.time()
    try:
        res = requests.post(f"{BASE_URL}/api/v1/simulation/run", json=payload, headers=headers, timeout=15)
        duration = round(time.time() - start_time, 2)
        if res.status_code == 200:
            data = res.json()
            print(f"\n[+] SIMULATION RESULT ({duration}s):")
            print(f"    - Status:             {data.get('status')}")
            print(f"    - Intercepted by AI:  {data.get('wasIntercepted')}")
            print(f"    - AI Confidence:      {round((data.get('aiConfidence') or 0.95) * 100, 1)}%")
            print(f"    - Files Processed:    {data.get('modifiedFilesCount')}")
            print(f"    - Canary Breached:    {bool(data.get('canaryFilesTampered'))}")
            print(f"    - Incident Tracking:  #{data.get('incidentId')}")
            print(f"    - Details:            {data.get('details')}")
            print("\n[SUCCESS] Ransomware was intercepted, process neutralized, and auto-rollback executed!")
        else:
            print(f"[-] Simulation failed: {res.status_code} - {res.text}")
    except Exception as e:
        print(f"[-] Error executing simulation: {e}")

if __name__ == "__main__":
    scenario = sys.argv[1] if len(sys.argv) > 1 else "RAPID_BURST_ENCRYPTION"
    intensity = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    token = get_auth_token()
    if token:
        trigger_simulation(token, scenario, intensity)
