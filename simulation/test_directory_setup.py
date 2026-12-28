#!/usr/bin/env python3
"""
Test Directory Setup Utility
Generates mock documents in a local sandbox directory to test Java WatchService file monitoring and snapshot backups.
"""

import os
import sys

def setup_test_directory(dir_path="sandbox_test_dir", num_files=10):
    os.makedirs(dir_path, exist_ok=True)
    print(f"[*] Seeding test files into '{dir_path}'...")

    sample_contents = {
        "financial_audit_2026.docx": "CyberArmor Enterprise Financial Statement. Revenue: $45M, Gross Margin: 78%. Confidential.",
        "employee_payroll.xlsx": "EmployeeID, Name, Salary, Department\n101, Alice Smith, 140000, SecOps\n102, Bob Jones, 125000, Engineering",
        "system_architecture.pdf": "%PDF-1.4 Mock binary stream representing architectural blueprints for enterprise systems.",
        "customer_contracts.txt": "Customer SLA Agreements. Mutual NDA signed between CyberArmor and Enterprise Clients.",
        "quarterly_goals.md": "# Q3 Cyber Security OKRs\n- Implement AI Early Warning\n- Deploy zero-loss immutable snapshots\n- Train ML behavioral ensemble."
    }

    for name, content in sample_contents.items():
        p = os.path.join(dir_path, name)
        with open(p, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"  + Created {name}")

    for i in range(1, num_files + 1):
        p = os.path.join(dir_path, f"document_record_{i}.docx")
        with open(p, "w", encoding="utf-8") as f:
            f.write(f"Record #{i} - Transaction logs and ledger entries for verified customer #{1000 + i}.")
        print(f"  + Created document_record_{i}.docx")

    print(f"\n[+] Created {len(sample_contents) + num_files} documents in '{dir_path}'. Ready for monitoring.")

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "sandbox_test_dir"
    setup_test_directory(target)
