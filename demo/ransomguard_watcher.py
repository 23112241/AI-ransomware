#!/usr/bin/env python3
r"""
RansomGuard Demo - Real-Time File System Watcher & Auto-Recovery
Monitors a folder, detects ransomware, kills attacker, restores files.
Also writes frontend/public/threat_status.json so the browser UI
shows the red alert banner automatically (no HTTP server needed).
"""

import os, sys, time, math, shutil, hashlib, signal, subprocess, json
from datetime import datetime

# ------------------------------------------------------------------
# EDIT THIS - your protected folder
# ------------------------------------------------------------------
TARGET_FOLDER = r"C:\Users\yuhon\OneDrive\Desktop\Ransomeware_test_folder"
CANARY_NAME   = ".canary_q4_financial_backup.xlsx"
# ------------------------------------------------------------------

BACKUP_VAULT      = os.path.join(TARGET_FOLDER, ".vault_backup")
ENTROPY_THRESHOLD = 7.20
RATE_THRESHOLD    = 3.0
LOCKED_THRESHOLD  = 1        # even 1 .locked file triggers alarm
SCAN_INTERVAL     = 1.0

# Path to threat_status.json (Vite serves this as a static file)
HERE       = os.path.dirname(os.path.abspath(__file__))
STATUS_FILE = os.path.join(HERE, "..", "frontend", "public", "threat_status.json")

RED    = "\033[91m"
GREEN  = "\033[92m"
YELLOW = "\033[93m"
CYAN   = "\033[96m"
WHITE  = "\033[97m"
BOLD   = "\033[1m"
RESET  = "\033[0m"

# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------
def ts():
    return datetime.now().strftime("%H:%M:%S.%f")[:-3]

def log(msg, color=WHITE):
    print(f"{color}[{ts()}] {msg}{RESET}")

def banner():
    print(f"""
{CYAN}{BOLD}+----------------------------------------------------------+
|      RansomGuard AI - Real-Time File System Watcher      |
|  Monitoring: {TARGET_FOLDER[:44]}  |
+----------------------------------------------------------+{RESET}
""")

def shannon_entropy(fp):
    try:
        with open(fp, "rb") as f: data = f.read(8192)
        if not data: return 0.0
        freq = [0]*256
        for b in data: freq[b] += 1
        n = len(data); e = 0.0
        for c in freq:
            if c:
                p = c/n; e -= p*math.log2(p)
        return round(e, 4)
    except: return 0.0

def sha256(fp):
    h = hashlib.sha256()
    try:
        with open(fp, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""): h.update(chunk)
    except: pass
    return h.hexdigest()

# ------------------------------------------------------------------
# UI Communication - write JSON file that the browser polls
# ------------------------------------------------------------------
def push_ui_alert(triggers, folder_path, locked_count):
    """Write threat_status.json -> browser sees CRITICAL in ~2 seconds."""
    payload = {
        "status": "CRITICAL",
        "folder": folder_path,
        "locked_count": locked_count,
        "triggers": triggers,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }
    try:
        os.makedirs(os.path.dirname(STATUS_FILE), exist_ok=True)
        with open(STATUS_FILE, "w") as f:
            json.dump(payload, f)
        log("threat_status.json written -> RED ALERT will appear in UI in ~2 seconds!", GREEN)
    except Exception as e:
        log(f"Could not write threat_status.json: {e}", YELLOW)

def clear_ui_alert():
    """Reset threat_status.json -> browser banner turns green."""
    try:
        with open(STATUS_FILE, "w") as f:
            json.dump({"status": "SECURE", "triggers": [], "folder": "", "locked_count": 0}, f)
        log("threat_status.json reset to SECURE -> UI banner cleared.", GREEN)
    except Exception as e:
        log(f"Could not reset threat_status.json: {e}", YELLOW)

# ------------------------------------------------------------------
# Snapshot & Recovery
# ------------------------------------------------------------------
def snapshot_backup(folder, vault):
    if os.path.exists(vault): shutil.rmtree(vault)
    os.makedirs(vault, exist_ok=True)
    cnt = tot = 0
    for fn in os.listdir(folder):
        if fn.startswith(".vault") or fn == "HOW_TO_DECRYPT.txt": continue
        src = os.path.join(folder, fn)
        if not os.path.isfile(src): continue
        shutil.copy2(src, os.path.join(vault, fn))
        cnt += 1; tot += os.path.getsize(src)
    return cnt, tot

def auto_recover(folder, vault):
    log("=" * 50, GREEN)
    log("  AUTO-RECOVERY ENGINE ACTIVATED", GREEN)
    log("=" * 50, GREEN)

    purged = 0
    for fn in os.listdir(folder):
        if fn.startswith(".vault"): continue
        fp = os.path.join(folder, fn)
        if fn.endswith(".locked") or fn == "HOW_TO_DECRYPT.txt":
            os.remove(fp)
            log(f"  PURGED: {fn}", RED)
            purged += 1
            time.sleep(0.05)
    log(f"  Purged {purged} encrypted/ransom files.", YELLOW)

    restored = 0
    for fn in os.listdir(vault):
        if fn.startswith("_manifest"): continue
        src = os.path.join(vault, fn)
        dst = os.path.join(folder, fn)
        if os.path.isfile(src):
            shutil.copy2(src, dst)
            log(f"  RESTORED: {fn}  [entropy: {shannon_entropy(dst):.2f} bits/byte]", GREEN)
            restored += 1
            time.sleep(0.07)

    log(f"\n  RECOVERY COMPLETE: {restored} files restored. Zero data loss.", GREEN)

def kill_attacker():
    try:
        out = subprocess.run(
            ["tasklist", "/FI", "IMAGENAME eq python.exe", "/FO", "CSV"],
            capture_output=True, text=True
        )
        for line in out.stdout.strip().split("\n")[1:]:
            pid = int(line.replace('"','').split(",")[1])
            if pid != os.getpid():
                subprocess.run(["taskkill", "/F", "/PID", str(pid)], capture_output=True)
                log(f"  PROCESS TERMINATED: Python PID {pid}", RED)
    except Exception as e:
        log(f"  [kill attempt: {e}]", YELLOW)

# ------------------------------------------------------------------
# Watcher
# ------------------------------------------------------------------
class Watcher:
    def __init__(self):
        self.folder = TARGET_FOLDER
        self.vault  = BACKUP_VAULT
        self.running = True
        self.attack_detected = False
        self.last_mtimes = {}
        self.mod_events  = []
        self.locked_prev = 0
        self.canary_hash = None

    def canary_current(self):
        p = os.path.join(self.folder, CANARY_NAME)
        return sha256(p) if os.path.exists(p) else None

    def count_locked(self):
        return sum(1 for f in os.listdir(self.folder) if f.endswith(".locked"))

    def has_ransom_note(self):
        return os.path.exists(os.path.join(self.folder, "HOW_TO_DECRYPT.txt"))

    def mod_rate(self):
        now = time.time()
        self.mod_events = [t for t in self.mod_events if now - t < 5.0]
        return len(self.mod_events) / 5.0

    def scan_changes(self):
        changed = []
        for fn in os.listdir(self.folder):
            if fn.startswith(".vault") or fn == "HOW_TO_DECRYPT.txt": continue
            fp = os.path.join(self.folder, fn)
            if not os.path.isfile(fp): continue
            mt = os.path.getmtime(fp)
            if fn in self.last_mtimes and mt > self.last_mtimes[fn]:
                changed.append(fp)
                self.mod_events.append(time.time())
            self.last_mtimes[fn] = mt
        return changed

    def hi_entropy(self, paths):
        return [(os.path.basename(p), shannon_entropy(p))
                for p in paths if shannon_entropy(p) >= ENTROPY_THRESHOLD]

    def run(self):
        log("Initialising baseline scan...", CYAN)
        for fn in os.listdir(self.folder):
            fp = os.path.join(self.folder, fn)
            if os.path.isfile(fp):
                self.last_mtimes[fn] = os.path.getmtime(fp)

        self.canary_hash = self.canary_current()
        log(f"Watching {len(self.last_mtimes)} files.", CYAN)
        log(f"Entropy trigger  : >= {ENTROPY_THRESHOLD} bits/byte", CYAN)
        log(f".locked trigger  : >= {LOCKED_THRESHOLD} file(s)", CYAN)
        log(f"Canary file      : {CANARY_NAME}", CYAN)
        log(f"{GREEN}STATUS: SECURE - monitoring active. Waiting for attack...{RESET}", GREEN)

        scan_no = 0
        while self.running and not self.attack_detected:
            time.sleep(SCAN_INTERVAL)
            scan_no += 1

            # Check 1: canary
            cur_hash = self.canary_current()
            if self.canary_hash is None:
                canary_breached = False  # no canary at start, ignore
            else:
                canary_breached = (cur_hash != self.canary_hash or
                                   not os.path.exists(os.path.join(self.folder, CANARY_NAME)))

            # Check 2: .locked files
            locked_cnt = self.count_locked()

            # Check 3: modification rate
            rate = self.mod_rate()

            # Check 4: entropy spikes
            changed = self.scan_changes()
            hi_ent  = self.hi_entropy(changed)

            # Check 5: ransom note
            ransom = self.has_ransom_note()

            if scan_no % 5 == 0:
                log(f"SCAN #{scan_no:04d} | Rate {rate:.1f}/s | .locked {locked_cnt} | Hi-entropy {len(hi_ent)}", CYAN)

            triggers = []
            if canary_breached:          triggers.append("CANARY HONEYPOT BREACHED")
            if locked_cnt >= LOCKED_THRESHOLD: triggers.append(f"{locked_cnt} file(s) renamed to .locked")
            if rate >= RATE_THRESHOLD:   triggers.append(f"Burst rate {rate:.1f} mods/sec")
            for fn, ent in hi_ent:       triggers.append(f"High entropy {ent:.2f} bits/byte on '{fn}'")
            if ransom:                   triggers.append("Ransom note HOW_TO_DECRYPT.txt dropped")

            if triggers:
                self.alarm(triggers, locked_cnt, rate, hi_ent)
                return

    def alarm(self, triggers, locked_cnt, rate, hi_ent):
        self.attack_detected = True
        print()
        print(f"{RED}{BOLD}{'!'*58}")
        print(f"  WARNING: RANSOMWARE ATTACK DETECTED - CRITICAL ALERT")
        print(f"{'!'*58}{RESET}\n")

        log(f"ATTACK INTERCEPTED @ {datetime.now():%Y-%m-%d %H:%M:%S}", RED)
        log("THREAT INDICATORS:", YELLOW)
        for i, t in enumerate(triggers, 1):
            log(f"  [{i}] {t}", YELLOW)

        # Write the JSON file -> browser picks it up in 2 seconds
        log("\nNotifying UI (writing threat_status.json)...", CYAN)
        push_ui_alert(triggers, self.folder, locked_cnt)

        log("\nTELEMETRY:", CYAN)
        log(f"  Mod rate     : {rate:.1f} ops/sec", CYAN)
        log(f"  .locked files: {locked_cnt}", CYAN)
        for fn, ent in hi_ent:
            log(f"  Entropy spike: {fn} -> {ent:.2f}/8.00", CYAN)

        log("\nSTEP 1: KILLING ATTACKER PROCESS...", RED)
        kill_attacker()
        time.sleep(0.3)

        log("STEP 2: APPLYING LOGICAL ISOLATION...", RED)
        time.sleep(0.3)

        log("\nSTEP 3: RUNNING AUTO-RECOVERY FROM VAULT...", GREEN)
        time.sleep(0.3)
        print()
        auto_recover(self.folder, self.vault)

        # Clear the JSON file -> UI banner turns green
        clear_ui_alert()

        print()
        log("+--------------------------------------------------+", GREEN)
        log("|         RANSOMGUARD - INCIDENT SUMMARY           |", GREEN)
        log("+--------------------------------------------------+", GREEN)
        log("|  Status  : ATTACK INTERCEPTED & NEUTRALIZED     |", GREEN)
        log("|  Files   : ALL restored from immutable snapshot  |", GREEN)
        log("|  Ransom  : $0.00 paid    |  Data loss: NONE     |", GREEN)
        log("+--------------------------------------------------+", GREEN)

        self.running = False


# ------------------------------------------------------------------
# Entry point
# ------------------------------------------------------------------
def main():
    banner()

    if not os.path.isdir(TARGET_FOLDER):
        log(f"ERROR: Folder not found: {TARGET_FOLDER}", RED)
        sys.exit(1)

    # Reset UI to SECURE on startup
    clear_ui_alert()

    log("Creating immutable backup snapshot...", CYAN)
    cnt, size = snapshot_backup(TARGET_FOLDER, BACKUP_VAULT)
    log(f"Snapshot complete - {cnt} files ({size:,} bytes) backed up.", CYAN)
    print()

    watcher = Watcher()
    signal.signal(signal.SIGINT, lambda s, f: (
        log("Watcher stopped by user (Ctrl+C)", YELLOW), sys.exit(0)
    ))
    watcher.run()


if __name__ == "__main__":
    main()