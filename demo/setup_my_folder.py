#!/usr/bin/env python3
"""
RansomGuard Demo - Step 1: Setup My Protected Folder
Creates a real folder on your system with sample documents.
Run this FIRST before starting the watcher or attack.
"""

import os
import random
import string

PROTECTED_FOLDER = r"C:\MyProtectedFolder"

sample_files = {
    "Q4_Financial_Report_2026.docx": """CYBERARMOR CORP - Q4 FINANCIAL REPORT 2026
============================================
Revenue:        $45,800,000
Net Profit:     $12,300,000
Gross Margin:   78.4%
EPS:            $3.42

Regional Breakdown:
  North America:  $28.5M
  Europe:         $11.2M
  Asia Pacific:    $6.1M

CONFIDENTIAL - NOT FOR PUBLIC DISTRIBUTION
""",
    "Employee_Payroll_Master.csv": """EmployeeID,Name,Department,Salary,JoiningDate
E001,Alice Johnson,Cybersecurity,140000,2022-03-15
E002,Bob Martinez,Engineering,125000,2021-07-01
E003,Carol Smith,SecOps,135000,2020-11-20
E004,David Lee,Research,118000,2023-01-10
E005,Emma Wilson,Management,160000,2019-05-05
E006,Frank Brown,Engineering,122000,2022-08-12
E007,Grace Chen,Cybersecurity,138000,2021-03-22
""",
    "Customer_Contracts_NDA.txt": """NON-DISCLOSURE AGREEMENT
========================
Between: CyberArmor Corp ("Disclosing Party")
And:     Enterprise Client XYZ ("Receiving Party")

Effective Date: January 1, 2026
Duration: 3 Years

The Receiving Party agrees not to disclose, publish, or disseminate
any Confidential Information received from the Disclosing Party.

Signed: [Digital Signature Placeholder]
""",
    "Security_Architecture_Blueprint.txt": """ENTERPRISE SECURITY ARCHITECTURE v3.2
========================================
1. Perimeter Defense: Palo Alto NGFW + Cloudflare WAF
2. Endpoint Detection: RansomGuard AI (Real-time Entropy Monitoring)
3. Identity & Access: Zero-Trust Architecture with MFA
4. Data Loss Prevention: Shannon Entropy Baseline Monitoring
5. Incident Response: Automated Playbook (SOAR Integration)
6. Backup Strategy: Immutable SHA-256 Snapshot Vault
7. Recovery Time Objective (RTO): < 60 seconds
8. Recovery Point Objective (RPO): < 5 minutes
""",
    "Project_Roadmap_2026.md": """# CyberArmor Project Roadmap 2026

## Q1: AI Model Enhancement
- Upgrade RandomForest to 500 estimators
- Add LSTM time-series behavioral analysis
- Zero-day anomaly detection (IsolationForest v2)

## Q2: Platform Expansion
- Linux/macOS WatchService agents
- Cloud S3 bucket monitoring (AWS/GCP/Azure)
- Kubernetes pod filesystem protection

## Q3: Enterprise Integrations
- SIEM integration (Splunk, IBM QRadar)
- SOAR playbook connectors
- Microsoft Sentinel integration

## Q4: Global Rollout
- Multi-tenant SaaS platform
- ISO 27001 certification
- SOC 2 Type II audit completion
""",
    "IT_Asset_Inventory.csv": """AssetID,Type,Model,SerialNo,Location,Status
A001,Laptop,Dell XPS 15,SN-88421,HQ-Floor3,Active
A002,Server,Dell PowerEdge R750,SN-99103,DataCenter-Rack1,Active
A003,Router,Cisco ASR 1001,SN-77234,Network-Core,Active
A004,Firewall,Palo Alto PA-3260,SN-66718,DataCenter-Rack2,Active
A005,Switch,Cisco Catalyst 9300,SN-55901,HQ-Floor1,Active
A006,Workstation,HP Z4 G5,SN-44532,Lab-Room4,Active
""",
    "Meeting_Notes_BOD_2026.txt": """BOARD OF DIRECTORS MEETING - OCTOBER 2026
==========================================
Attendees: CEO, CFO, CTO, CISO, 3 Board Members

Agenda:
1. Q3 Financial Review - APPROVED
2. Cybersecurity Budget Increase (+$2.4M) - APPROVED
3. AI-Powered Ransomware Defense Deployment - APPROVED UNANIMOUS
4. Expansion into European Markets - DEFERRED to Q1 2027

Key Decisions:
- Deploy RansomGuard AI across all 14 offices globally
- Mandatory security awareness training for all 3,200 employees
- Zero-trust architecture implementation by March 2027

CONFIDENTIAL BOARD DOCUMENT
""",
    "Server_Access_Credentials.txt": """DATABASE CONNECTION STRINGS (ENCRYPTED IN PRODUCTION)
======================================================
[Development Environment Only - NOT FOR PRODUCTION]
PostgreSQL: jdbc:postgresql://dev-db:5432/ransomguard_dev
Redis:      redis://dev-redis:6379
AI Service: http://dev-ai:8000

Default Dev Credentials (Rotate Before Production!):
  DB User:    devuser
  DB Pass:    DevOnly@2026!
  Admin:      admin / ChangeMe@123

NOTE: Production credentials are stored in HashiCorp Vault.
""",
    "Annual_Leave_Policy.pdf.txt": """ANNUAL LEAVE POLICY v2.4 - HR DEPARTMENT
=========================================
Effective: January 1, 2026

Entitlements:
  Senior Staff (5+ years): 25 days/year
  Regular Staff (2-5 years): 20 days/year
  Junior Staff (0-2 years): 15 days/year

Rules:
  - Maximum 10 consecutive days without special approval
  - Leave requests must be submitted 2 weeks in advance
  - Unused leave (max 10 days) carries over to next year
  - Sick leave: 12 days/year (doctor's certificate required beyond 3 days)
""",
    "Incident_Response_Playbook.txt": """INCIDENT RESPONSE PLAYBOOK v3.0
================================
SEVERITY LEVELS:
  P1 (Critical): Active ransomware/data breach - Response: 15 minutes
  P2 (High):     Suspected intrusion - Response: 1 hour
  P3 (Medium):   Policy violation - Response: 4 hours
  P4 (Low):      Informational alert - Response: 24 hours

P1 RANSOMWARE RESPONSE STEPS:
  1. Activate RansomGuard AI Auto-Mitigation
  2. Isolate affected network segment
  3. Notify CISO and SOC Manager immediately
  4. Execute auto-recovery from immutable snapshot vault
  5. Preserve forensic logs for investigation
  6. Post-incident report within 24 hours
  7. Update threat intelligence database
"""
}

def setup_folder():
    print("=" * 55)
    print("  RansomGuard Demo - Protected Folder Setup")
    print("=" * 55)

    os.makedirs(PROTECTED_FOLDER, exist_ok=True)
    print(f"\n[+] Created protected folder: {PROTECTED_FOLDER}\n")

    for filename, content in sample_files.items():
        filepath = os.path.join(PROTECTED_FOLDER, filename)
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(content)
        size = os.path.getsize(filepath)
        print(f"    [FILE] {filename} ({size} bytes)")

    # Plant a canary decoy file (RansomGuard tripwire)
    canary_path = os.path.join(PROTECTED_FOLDER, ".canary_q4_financial_backup.xlsx")
    with open(canary_path, "w") as f:
        f.write("CANARY_TRIPWIRE_DO_NOT_MODIFY_7f3a9c2b1e4d")
    print(f"\n    [CANARY] .canary_q4_financial_backup.xlsx  <- honeypot tripwire file")

    print(f"\n[+] Setup complete! {len(sample_files)} documents + 1 canary honeypot.")
    print(f"[+] Folder path: {PROTECTED_FOLDER}")
    print(f"\n{'=' * 55}")
    print("  NEXT STEPS:")
    print(f"  1. Run: python ransomguard_watcher.py    (Terminal 1)")
    print(f"  2. Run: python attack_my_folder.py       (Terminal 2)")
    print(f"{'=' * 55}\n")

if __name__ == "__main__":
    setup_folder()
