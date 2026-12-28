# RansomGuard AI — Production-Ready Ransomware Early Warning & Auto-Recovery System

An autonomous, enterprise-grade cybersecurity EDR platform engineered to monitor filesystem activity in real-time, detect zero-day ransomware bursts using Shannon Byte Entropy and Supervised/Unsupervised Machine Learning Ensembles, terminate malicious processes immediately, and seamlessly roll back encrypted files from immutable SHA-256 deduplicated snapshots.

---

## 🏛️ System Architecture

```
                                  +---------------------------------------+
                                  |      React + Tailwind SOC Console     |
                                  |  - Threat Matrix    - Attack Sandbox  |
                                  |  - Shannon Graph    - Explainable AI  |
                                  |  - Snapshot Vault   - Audit Logs      |
                                  +-------------------+-------------------+
                                                      |
                                           REST API / STOMP WebSocket
                                                      |
                                                      v
+---------------------------------------------------------------------------------------------------------+
|                                  Spring Boot 3 (Java 21) Backend Engine                                 |
|                                                                                                         |
|  +---------------------------+  +---------------------------+  +-------------------------------------+  |
|  |    File Watcher Service   |  |     Entropy Calculator    |  |          Canary Trap Engine         |  |
|  |  (Java NIO WatchService)  |  |  (Shannon H(X) 0.0 - 8.0) |  |   (Deploys honeypots & tripwires)   |  |
|  +-------------+-------------+  +-------------+-------------+  +------------------+------------------+  |
|                |                              |                                   |                     |
|                +------------------------------+-----------------------------------+                     |
|                                               |                                                         |
|                                               v (Sliding Window Behavioral Vector)                      |
|                                 +---------------------------+                                           |
|                                 |      AIServiceClient      +----------> [ Python FastAPI AI Service ]  |
|                                 +-------------+-------------+            - Random Forest + Grad Boost   |
|                                               |                          - Isolation Forest (Zero-Day)  |
|                                               v (Confidence > 0.65)      - SHAP Explainable AI (XAI)    |
|  +--------------------------------------------+------------------------------------------------------+  |
|  |                                                                                                   |  |
|  v                                            v                                                      v  |
|  [ Process Termination Engine ]     [ Folder Isolation ]                     [ Auto-Recovery Vault Engine ]   |
|  - ProcessHandle API                - Revoke write locks                     - SHA-256 Snapshot Restore     |
|  - OS Fallback (taskkill / kill -9) - Logical quarantine                     - Purge .locked & Ransom Notes |
+---------------------------------------------------------------------------------------------------------+
          | JPA Hibernate                               | Session / Rate Limit
          v                                             v
+------------------------------------+        +-----------------------------------+
|       PostgreSQL 16 Database       |        |          Redis 7 Cache            |
| - Users, Roles, Incidents, Alerts  |        | - Token Revocation, Rate Limits   |
| - Snapshots & Canary Trap State    |        | - Live Telemetry Broadcast Queue  |
+------------------------------------+        +-----------------------------------+
```

---

## 🚀 Key Features

1. **Real-Time Filesystem Watcher**:
   - Multi-threaded recursive monitoring of directories via Java `WatchService`.
   - Real-time aggregation of sliding-window metrics (file operations/sec, mass rename count, extension mutations).
2. **Shannon Byte Entropy Engine**:
   - Computes mathematical randomness on raw byte streams:
     $$H(X) = -\sum_{i=0}^{255} P(x_i) \log_2 P(x_i)$$
   - Identifies high-entropy cryptographic payloads ($H \ge 7.50$) versus normal documents ($H \approx 3.50$).
3. **Decoy Canary Honeypots**:
   - Plants disguised tripwires (`.canary_q4_financial_report.xlsx`, `.canary_passwords_vault.kdbx`).
   - Any tampering or modification triggers instant level-5 critical alarms.
4. **Machine Learning Early Warning Ensemble**:
   - Python FastAPI microservice running Random Forest, Gradient Boosting, and Isolation Forest.
   - 9-dimensional behavioral vector evaluated in milliseconds.
5. **Explainable AI (XAI)**:
   - Quantified feature attributions (SHAP-approximation) explaining why a pattern was flagged.
   - Natural language diagnostic report for SOC analysts.
6. **Automated Mitigation & Process Killer**:
   - Forcibly kills the attacking PID via Java `ProcessHandle` and OS CLI (`taskkill /F /PID` or `kill -9`).
   - Logically isolates the directory from network sockets and write operations.
7. **Immutable Snapshot Vault & Auto-Recovery**:
   - Content-addressable SHA-256 versioned snapshot vault in `.vault_store/`.
   - 1-click automatic rollback that detects encrypted files (`.locked`, `.crypto`, `.wnry`), purges ransom notes, and restores clean originals.
8. **Live Attack Sandbox Simulator**:
   - Safely launch realistic ransomware scenarios (Mass Burst, Canary Breach, Mass Rename, Benign Edit) directly from the UI or Python CLI to watch detection and recovery live.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend Engine** | Spring Boot 3.3.2, Java 21, Spring Security 6, Spring Data JPA, JJWT, WebSocket STOMP |
| **AI Microservice** | Python 3.11, FastAPI, Scikit-learn (RandomForest, IsolationForest), Pandas, NumPy, Joblib |
| **Frontend Console** | React 18, Vite, Tailwind CSS, Recharts, Lucide Icons, SockJS / STOMP |
| **Database & Cache** | PostgreSQL 16, Redis 7 |
| **Orchestration** | Docker, Docker Compose, Multi-stage Dockerfiles, Nginx |

---

## 📦 Directory Structure

```
Ransomware/
├── docker-compose.yml
├── README.md
├── simulation/
│   ├── simulate_attack.py           # CLI attack simulation runner
│   └── test_directory_setup.py      # Test documents generator
├── ai-service/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── train_model.py               # Dataset generator & ML trainer
│   ├── dataset/
│   │   └── ransomware_features_dataset.csv
│   └── app/
│       ├── main.py                  # FastAPI REST API
│       ├── model.py                 # ML inference & XAI attribution engine
│       ├── schemas.py               # Pydantic v2 schemas
│       └── tests/
│           └── test_ai_service.py   # Pytest automated test suite
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/cyberarmor/ransomguard/
│       │   │   ├── RansomGuardApplication.java
│       │   │   ├── config/          # Security, JWT, Redis, STOMP, Swagger
│       │   │   ├── controller/      # Auth, Dashboard, Folders, Incidents, Recovery, XAI, Admin
│       │   │   ├── dto/             # Request/Response DTOs & Validation
│       │   │   ├── entity/          # JPA Entities (Alerts, Incidents, Snapshots, Canaries)
│       │   │   ├── repository/      # Spring Data JPA Repositories
│       │   │   └── service/         # WatchService, Entropy, Canaries, Mitigation, Recovery
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-docker.yml
│       │       ├── schema.sql
│       │       └── data.sql
│       └── test/                    # JUnit 5 & Mockito test suites
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── components/              # Navbar, Sidebar, ThreatBanner, MetricCards, EntropyChart
        ├── context/                 # AuthContext, WebSocketContext
        └── pages/                   # Dashboard, Incidents, AttackSimulator, XAI, Vault, Folders, Audit
```

---

## ⚡ Quickstart Deployment

### Option 1: Complete Launch via Docker Compose (Recommended)

Run the entire cluster (PostgreSQL, Redis, AI Service, Spring Boot Backend, React Frontend) with a single command:

```bash
docker compose up --build -d
```

Once running, access the services:
- **SOC Security Dashboard**: `http://localhost:3000`
- **Spring Boot Backend**: `http://localhost:8080`
- **Swagger / OpenAPI Documentation**: `http://localhost:8080/swagger-ui.html`
- **Python AI Microservice Docs**: `http://localhost:8000/docs`

---

### Option 2: Running Locally from Source

#### 1. Start AI Microservice
```bash
cd ai-service
pip install -r requirements.txt
python train_model.py
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Start Spring Boot Backend
Ensure PostgreSQL and Redis are running locally (or use Docker for DBs: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgrespassword postgres:16-alpine && docker run -d -p 6379:6379 redis:7-alpine`).

```bash
cd backend
mvn clean spring-boot:run
```

#### 3. Start Frontend Dashboard
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🔑 Pre-Configured Demo Credentials

| Role | Username | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Enterprise Admin** | `admin` | `Admin@123456` | Full Control, User Management, AI Tuning |
| **SecOps Responder** | `secops` | `Secops@123456` | Threat Response, Sandbox Simulator, Auto-Rollback |
| **Security Analyst** | `analyst` | `Analyst@123456` | Telemetry Monitoring, Forensic Logs |

*(Quick-Fill buttons are conveniently built into the login screen).*

---

## 🎯 Running a Live Attack Simulation

1. Log into the Dashboard at `http://localhost:3000`.
2. Navigate to **Attack Sandbox Simulator** from the sidebar.
3. Select **Rapid Burst Mass Encryption** (or Canary Tripwire / Mass Rename).
4. Click **Launch Controlled Simulation**.
5. **Watch the live sequence in real-time**:
   - Pre-attack pristine snapshot is saved in `.vault_store/`.
   - Simulated encryption runs, writing high-entropy randomized bytes.
   - Shannon Byte Entropy spikes to `7.96` and Java WatchService alerts the system.
   - Python AI Engine flags ransomware with **98%+ confidence**.
   - Process is killed and crimson **Threat Banner** sounds the alert.
   - Auto-Recovery pipeline purges `.locked` files and restores originals with 100% integrity.

Alternatively, execute the CLI simulation script:
```bash
python simulation/simulate_attack.py RAPID_BURST_ENCRYPTION 10
```

---

## 🧪 Testing & Validation

- **Backend Tests**:
  ```bash
  cd backend
  mvn test
  ```
  *(Tests Shannon Entropy computation, Canary trip detection, and Application context).*

- **AI Microservice Tests**:
  ```bash
  cd ai-service
  pytest app/tests/test_ai_service.py -v
  ```
  *(Tests inference accuracy, XAI attribution, and batch predictions).*

---

## 📄 License
Released under the Apache 2.0 License. Built for enterprise cybersecurity resilience.
