import axios from 'axios';

// Base Axios instance attempting actual backend connection
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 800,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ransomguard_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Initialize in-browser Demo Store if not present
const initDemoStorage = () => {
  if (!localStorage.getItem('rg_demo_initialized')) {
    const initialFolders = [
      {
        id: 1,
        aliasName: 'Enterprise Finance & Accounting',
        folderPath: 'C:\\Enterprise\\Finance_Records',
        isActive: true,
        isIsolated: false,
        canaryEnabled: true,
        canaryTrippedCount: 0,
        fileCount: 24,
        totalSizeBytes: 148576,
        lastScannedAt: new Date().toISOString()
      },
      {
        id: 2,
        aliasName: 'Confidential R&D Blueprints',
        folderPath: 'C:\\SecureStorage\\RD_Project_X',
        isActive: true,
        isIsolated: false,
        canaryEnabled: true,
        canaryTrippedCount: 0,
        fileCount: 42,
        totalSizeBytes: 524288,
        lastScannedAt: new Date().toISOString()
      }
    ];

    const initialSnapshots = [
      {
        id: 1,
        folderId: 1,
        folderAlias: 'Enterprise Finance & Accounting',
        snapshotTag: 'SNAP_VAULT_PRISTINE_BASE',
        totalFiles: 24,
        totalSizeBytes: 148576,
        checksumSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        isPristine: true,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        entries: [
          { id: 101, relativePath: 'Q4_Financial_Audit_2026.docx', originalSize: 18432, sha256Hash: 'a89f3b71c2...', entropyScore: 3.82, createdAt: new Date().toISOString() },
          { id: 102, relativePath: 'Employee_Payroll_Master.xlsx', originalSize: 32768, sha256Hash: '7c4e1d92a0...', entropyScore: 4.15, createdAt: new Date().toISOString() },
          { id: 103, relativePath: 'Executive_Board_Minutes.pdf', originalSize: 45056, sha256Hash: '3b9f8a11e4...', entropyScore: 5.12, createdAt: new Date().toISOString() },
          { id: 104, relativePath: 'Customer_Contracts_NDA.docx', originalSize: 22528, sha256Hash: '5e8a719c3b...', entropyScore: 3.94, createdAt: new Date().toISOString() }
        ]
      }
    ];

    const initialAlerts = [
      {
        id: 1,
        folderId: 1,
        folderAlias: 'Enterprise Finance & Accounting',
        folderPath: 'C:\\Enterprise\\Finance_Records',
        severity: 'LOW',
        threatLevel: 'LOW',
        threatType: 'ROUTINE_SCAN',
        confidenceScore: 0.05,
        status: 'RESOLVED',
        affectedFilesCount: 0,
        createdAt: new Date(Date.now() - 7200000).toISOString()
      }
    ];

    const initialLogs = [
      { id: 1, username: 'admin', action: 'SYSTEM_BOOT', category: 'CONFIG', details: 'RansomGuard AI Engine initialized. Watchers armed.', ipAddress: '127.0.0.1', createdAt: new Date(Date.now() - 86400000).toISOString() },
      { id: 2, username: 'admin', action: 'CANARY_DEPLOYED', category: 'DETECTION', details: 'Planted 3 canary honeypots in Enterprise Finance & Accounting.', ipAddress: '127.0.0.1', createdAt: new Date(Date.now() - 3600000).toISOString() }
    ];

    const initialConfigs = [
      { id: 1, configKey: 'ENTROPY_THRESHOLD', configValue: '7.20', description: 'Shannon entropy threshold above which files are flagged' },
      { id: 2, configKey: 'RATE_BURST_THRESHOLD', configValue: '25.0', description: 'Operations per second burst threshold' },
      { id: 3, configKey: 'AUTO_KILL_ENABLED', configValue: 'true', description: 'Automatically kill detected ransomware processes' },
      { id: 4, configKey: 'AUTO_ISOLATION_ENABLED', configValue: 'true', description: 'Automatically quarantine infected directory' },
      { id: 5, configKey: 'AUTO_RECOVERY_ENABLED', configValue: 'true', description: 'Automatically roll back encrypted files from snapshot' }
    ];

    localStorage.setItem('rg_folders', JSON.stringify(initialFolders));
    localStorage.setItem('rg_snapshots', JSON.stringify(initialSnapshots));
    localStorage.setItem('rg_incidents', JSON.stringify([]));
    localStorage.setItem('rg_alerts', JSON.stringify(initialAlerts));
    localStorage.setItem('rg_logs', JSON.stringify(initialLogs));
    localStorage.setItem('rg_configs', JSON.stringify(initialConfigs));
    localStorage.setItem('rg_active_threat', 'null');
    localStorage.setItem('rg_demo_initialized', 'true');
  }
};

initDemoStorage();

// Mock Handler for Standalone Demo Mode
const handleMockRequest = (method, url, data) => {
  const folders = JSON.parse(localStorage.getItem('rg_folders') || '[]');
  const snapshots = JSON.parse(localStorage.getItem('rg_snapshots') || '[]');
  const incidents = JSON.parse(localStorage.getItem('rg_incidents') || '[]');
  const alerts = JSON.parse(localStorage.getItem('rg_alerts') || '[]');
  const logs = JSON.parse(localStorage.getItem('rg_logs') || '[]');
  const configs = JSON.parse(localStorage.getItem('rg_configs') || '[]');
  const activeThreat = JSON.parse(localStorage.getItem('rg_active_threat') || 'null');

  // Auth: Login
  if (url.includes('/api/v1/auth/login')) {
    const role = data.username.toLowerCase().includes('admin') ? 'ROLE_ADMIN' :
                 data.username.toLowerCase().includes('secops') ? 'ROLE_SECOPS' : 'ROLE_USER';
    return {
      accessToken: 'demo_jwt_token_' + Date.now(),
      refreshToken: 'demo_refresh_token',
      tokenType: 'Bearer',
      expiresInMs: 86400000,
      user: {
        id: 1,
        username: data.username,
        email: `${data.username}@cyberarmor.io`,
        role: role,
        isActive: true,
        createdAt: new Date().toISOString()
      }
    };
  }

  // Auth: Register
  if (url.includes('/api/v1/auth/register')) {
    return {
      accessToken: 'demo_jwt_token_' + Date.now(),
      refreshToken: 'demo_refresh_token',
      tokenType: 'Bearer',
      expiresInMs: 86400000,
      user: {
        id: 99,
        username: data.username,
        email: data.email,
        role: data.role || 'ROLE_USER',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    };
  }

  // Auth: Me
  if (url.includes('/api/v1/auth/me')) {
    const saved = localStorage.getItem('ransomguard_user');
    return saved ? JSON.parse(saved) : { id: 1, username: 'admin', role: 'ROLE_ADMIN', isActive: true };
  }

  // Dashboard Stats
  if (url.includes('/api/v1/dashboard/stats')) {
    const openIncidents = incidents.filter(i => i.status === 'CONTAINED');
    const totalFiles = folders.reduce((sum, f) => sum + (f.fileCount || 0), 0);
    const totalBytes = folders.reduce((sum, f) => sum + (f.totalSizeBytes || 0), 0);
    const totalRecovered = incidents.reduce((sum, i) => sum + (i.totalFilesRecovered || 0), 0);
    const isCritical = activeThreat !== null || openIncidents.length > 0;

    const timeline = [];
    const now = new Date();
    for (let i = 10; i >= 0; i--) {
      const t = new Date(now.getTime() - i * 3000);
      let entropy = 3.6 + Math.sin(i) * 0.4;
      let rate = 1.2 + Math.cos(i) * 0.5;
      let isAnomaly = false;
      if (i === 1 && isCritical) {
        entropy = 7.94;
        rate = 85.0;
        isAnomaly = true;
      }
      timeline.push({
        timestamp: t.toLocaleTimeString(),
        entropy: Math.round(entropy * 100) / 100,
        modificationRate: Math.round(rate * 10) / 10,
        isAnomaly
      });
    }

    return {
      systemThreatStatus: isCritical ? 'CRITICAL_LOCKDOWN' : (alerts.length > 3 ? 'ELEVATED' : 'SECURE'),
      activeAlertsCount: isCritical ? 1 : 0,
      criticalThreatsCount: isCritical ? 1 : 0,
      totalMonitoredFolders: folders.length,
      totalFilesProtected: totalFiles,
      totalProtectedSizeBytes: totalBytes,
      totalRecoveredFiles: totalRecovered,
      aiAverageConfidence: isCritical ? 0.984 : 0.08,
      recentAlerts: alerts.slice(0, 5),
      activeIncidents: openIncidents,
      telemetrySummary: { activeMonitors: folders.length, aiEngineStatus: 'ONLINE', autoKillArmed: true },
      entropyTimeline: timeline
    };
  }

  // Folders: GET
  if (url === '/api/v1/folders' && method === 'get') {
    return folders;
  }

  // Folders: POST
  if (url === '/api/v1/folders' && method === 'post') {
    const newFolder = {
      id: Date.now(),
      aliasName: data.aliasName,
      folderPath: data.folderPath,
      isActive: true,
      isIsolated: false,
      canaryEnabled: data.canaryEnabled !== false,
      canaryTrippedCount: 0,
      fileCount: 15,
      totalSizeBytes: 75000,
      createdAt: new Date().toISOString()
    };
    folders.push(newFolder);
    localStorage.setItem('rg_folders', JSON.stringify(folders));
    return newFolder;
  }

  // Folders: Toggle
  if (url.includes('/api/v1/folders/') && url.includes('/toggle')) {
    const id = Number(url.split('/')[4]);
    const f = folders.find(x => x.id === id);
    if (f) f.isActive = !f.isActive;
    localStorage.setItem('rg_folders', JSON.stringify(folders));
    return f;
  }

  // Folders: DELETE
  if (url.includes('/api/v1/folders/') && method === 'delete') {
    const id = Number(url.split('/')[4]);
    const updated = folders.filter(x => x.id !== id);
    localStorage.setItem('rg_folders', JSON.stringify(updated));
    return {};
  }

  // Incidents: GET
  if (url.includes('/api/v1/incidents')) {
    return incidents;
  }

  // Alerts: GET
  if (url.includes('/api/v1/alerts') && method === 'get') {
    return alerts;
  }

  // Alerts: POST (called by the Python watcher when it detects ransomware)
  // This is what triggers the RED BANNER on the UI
  if (url.includes('/api/v1/alerts') && method === 'post') {
    const newAlert = {
      id: Date.now(),
      folderId: data.folderId || 1,
      folderAlias: data.folderAlias || 'Demo Folder',
      folderPath: data.folderPath || '',
      severity: data.severity || 'CRITICAL',
      threatLevel: data.threatLevel || 'CRITICAL',
      threatType: data.threatType || 'RANSOMWARE',
      confidenceScore: data.confidenceScore ?? 0.984,
      status: 'ACTIVE',
      affectedFilesCount: data.affectedFilesCount ?? 0,
      message: data.message || 'Ransomware activity detected',
      triggers: data.triggers || [],
      processName: 'run_attack.py',
      createdAt: data.createdAt || new Date().toISOString()
    };

    // Save alert to list
    alerts.unshift(newAlert);
    localStorage.setItem('rg_alerts', JSON.stringify(alerts));

    // 🚨 THIS is what makes the red banner appear on the UI
    localStorage.setItem('rg_active_threat', JSON.stringify(newAlert));

    // Fire the custom DOM event so WebSocketContext picks it up immediately
    window.dispatchEvent(new CustomEvent('ransomguard:threat', { detail: newAlert }));

    // Also add an audit log entry
    const logsNow = JSON.parse(localStorage.getItem('rg_logs') || '[]');
    logsNow.unshift({
      id: Date.now(),
      username: 'WATCHER',
      action: 'RANSOMWARE_DETECTED',
      category: 'DETECTION',
      details: `Real attack detected in ${data.folderPath}. Triggers: ${(data.triggers || []).join(', ')}`,
      ipAddress: '127.0.0.1',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('rg_logs', JSON.stringify(logsNow));

    return newAlert;
  }

  // Backups: GET
  if (url.includes('/api/v1/backups') && method === 'get') {
    return snapshots;
  }

  // Backups: POST create
  if (url.includes('/api/v1/backups/create')) {
    const targetFolder = folders.find(f => f.id === data.folderId) || folders[0];
    const newSnap = {
      id: Date.now(),
      folderId: targetFolder.id,
      folderAlias: targetFolder.aliasName,
      snapshotTag: data.snapshotTag || `SNAP_MANUAL_${Date.now()}`,
      totalFiles: targetFolder.fileCount || 10,
      totalSizeBytes: targetFolder.totalSizeBytes || 50000,
      checksumSha256: '9f837782013aafbc' + Math.random().toString(16).substring(2, 10),
      isPristine: true,
      createdAt: new Date().toISOString(),
      entries: [
        { id: Date.now() + 1, relativePath: 'Document_Alpha.docx', originalSize: 12400, sha256Hash: 'a12bc4f...', entropyScore: 3.8, createdAt: new Date().toISOString() },
        { id: Date.now() + 2, relativePath: 'Financial_Ledger.xlsx', originalSize: 34000, sha256Hash: 'f4567ac...', entropyScore: 4.1, createdAt: new Date().toISOString() }
      ]
    };
    snapshots.unshift(newSnap);
    localStorage.setItem('rg_snapshots', JSON.stringify(snapshots));
    return newSnap;
  }

  // Attack Simulator: Run Simulation
  if (url.includes('/api/v1/simulation/run')) {
    const targetFolder = folders.find(f => f.id === data.folderId) || folders[0];
    const isThreat = data.scenario !== 'BENIGN_ACTIVITY';
    const incidentNum = 'INC-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const count = data.intensity || 8;

    let confidence = 0.984;
    let details = 'Rapid burst encryption intercepted: Shannon entropy 7.96 bits, 85 ops/sec.';

    if (data.scenario === 'CANARY_TRIPWIRE') {
      confidence = 0.999;
      details = 'Decoy honeypot canary touched (.canary_q4_financial_report.xlsx). Immediate level-5 alarm.';
    } else if (data.scenario === 'MASS_RENAME') {
      confidence = 0.885;
      details = 'Mass file extension mutation detected across multiple files in 3s window.';
    } else if (data.scenario === 'BENIGN_ACTIVITY') {
      confidence = 0.08;
      details = 'Normal user document editing verified (Entropy 3.82 bits, normal typing velocity).';
    }

    const affectedFiles = [];
    for (let i = 1; i <= count; i++) {
      affectedFiles.push(
        data.scenario === 'RAPID_BURST_ENCRYPTION' ? `financial_report_Q${i}.docx.locked` :
        data.scenario === 'CANARY_TRIPWIRE' ? `.canary_q4_financial_report.xlsx` :
        data.scenario === 'MASS_RENAME' ? `document_${i}.txt.crypted` :
        `notes_${i}.txt`
      );
    }

    if (isThreat) {
      const newAlert = {
        id: Date.now(),
        folderId: targetFolder.id,
        folderAlias: targetFolder.aliasName,
        folderPath: targetFolder.folderPath,
        severity: 'CRITICAL',
        threatLevel: 'CRITICAL',
        threatType: data.scenario,
        confidenceScore: confidence,
        status: 'ACTIVE',
        processId: Math.floor(Math.random() * 8000) + 1000,
        processName: 'crypto_payload.exe',
        affectedFilesCount: count,
        createdAt: new Date().toISOString()
      };

      const newInc = {
        id: Date.now(),
        incidentNumber: incidentNum,
        alert: newAlert,
        status: 'CONTAINED',
        totalFilesAffected: count,
        totalFilesRecovered: 0,
        attackVector: data.scenario,
        processId: newAlert.processId,
        processName: newAlert.processName,
        processKilled: true,
        isolationApplied: true,
        recoveryStatus: 'PENDING',
        containmentTimestamp: new Date().toISOString()
      };

      alerts.unshift(newAlert);
      incidents.unshift(newInc);
      localStorage.setItem('rg_alerts', JSON.stringify(alerts));
      localStorage.setItem('rg_incidents', JSON.stringify(incidents));
      localStorage.setItem('rg_active_threat', JSON.stringify(newAlert));

      // Dispatch event to UI
      window.dispatchEvent(new CustomEvent('ransomguard:threat', { detail: newAlert }));

      // Append Audit Log
      logs.unshift({
        id: Date.now(),
        username: 'SECOPS',
        action: 'ATTACK_CONTAINED',
        category: 'MITIGATION',
        details: `Incident ${incidentNum} intercepted: Process PID ${newAlert.processId} terminated. Directory write-lock applied.`,
        ipAddress: '127.0.0.1',
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('rg_logs', JSON.stringify(logs));

      return {
        scenario: data.scenario,
        status: 'INTERCEPTED_AND_MITIGATED',
        targetFilesCount: count,
        modifiedFilesCount: count,
        canaryFilesTampered: data.scenario === 'CANARY_TRIPWIRE' ? 1 : 0,
        wasIntercepted: true,
        incidentId: newInc.id,
        alertId: newAlert.id,
        aiConfidence: confidence,
        details: details,
        affectedFilenames: affectedFiles
      };
    } else {
      return {
        scenario: data.scenario,
        status: 'BENIGN_EVALUATED',
        targetFilesCount: count,
        modifiedFilesCount: count,
        canaryFilesTampered: 0,
        wasIntercepted: false,
        aiConfidence: confidence,
        details: details,
        affectedFilenames: affectedFiles
      };
    }
  }

  // Recovery: Rollback
  if (url.includes('/api/v1/recovery/rollback')) {
    const inc = incidents.find(i => i.id === data.incidentId) || incidents[0];
    if (inc) {
      inc.status = 'RECOVERED';
      inc.recoveryStatus = 'COMPLETED';
      inc.totalFilesRecovered = inc.totalFilesAffected || 10;
      inc.recoveryTimestamp = new Date().toISOString();
    }
    localStorage.setItem('rg_incidents', JSON.stringify(incidents));
    localStorage.setItem('rg_active_threat', 'null');

    // Dispatch clear event
    window.dispatchEvent(new CustomEvent('ransomguard:recovered', { detail: inc }));

    logs.unshift({
      id: Date.now(),
      username: 'SYSTEM',
      action: 'AUTO_RECOVERY',
      category: 'RECOVERY',
      details: `Incident ${inc?.incidentNumber || 'ACTIVE'} restored from SNAP_VAULT_PRISTINE_BASE. Corrupted files wiped.`,
      ipAddress: '127.0.0.1',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('rg_logs', JSON.stringify(logs));

    return {
      status: 'SUCCESS',
      incidentId: inc?.id,
      filesRestored: inc?.totalFilesAffected || 10,
      filesQuarantined: inc?.totalFilesAffected || 10,
      bytesRestored: 65536,
      message: 'All encrypted files successfully restored from snapshot vault.',
      recoveryTimestamp: new Date().toISOString()
    };
  }

  // Explainable AI: Explain
  if (url.includes('/api/v1/xai/explain') || url.includes('/api/v1/xai/predict')) {
    const entropy = data.entropy_mean || 7.94;
    const rate = data.modification_rate || 85.0;
    const canary = data.canary_touched === 1;
    const renames = data.mass_rename_count || 0;

    let isRansomware = entropy >= 7.2 || canary || (rate >= 30.0 && renames >= 5);
    let confidence = canary ? 0.999 : (entropy >= 7.8 ? 0.984 : (isRansomware ? 0.85 : 0.08));

    const featureBreakdown = [
      {
        feature_name: 'canary_touched',
        observed_value: canary ? 1.0 : 0.0,
        benign_baseline: 0.0,
        importance_weight: 0.28,
        contribution_score: canary ? 1.0 : -0.2,
        impact_level: canary ? 'CRITICAL_TRIPWIRE' : 'BENIGN_INDICATOR',
        explanation: canary ? 'CRITICAL: Decoy honeypot canary file was breached!' : 'Canary files intact.'
      },
      {
        feature_name: 'entropy_mean',
        observed_value: entropy,
        benign_baseline: 3.8,
        importance_weight: 0.35,
        contribution_score: entropy >= 7.5 ? 0.85 : -0.4,
        impact_level: entropy >= 7.5 ? 'HIGH_RISK' : 'BENIGN_INDICATOR',
        explanation: entropy >= 7.5
          ? `Mean Shannon entropy (${entropy.toFixed(2)}/8.00) indicates high cryptographic randomness typical of ciphertexts.`
          : `Mean Shannon entropy (${entropy.toFixed(2)}/8.00) is consistent with plain text or code.`
      },
      {
        feature_name: 'modification_rate',
        observed_value: rate,
        benign_baseline: 1.5,
        importance_weight: 0.22,
        contribution_score: rate >= 25 ? 0.65 : -0.3,
        impact_level: rate >= 25 ? 'HIGH_RISK' : 'BENIGN_INDICATOR',
        explanation: rate >= 25
          ? `Rapid file modification burst (${rate.toFixed(1)} ops/sec) exceeds normal human thresholds.`
          : `File modification rate (${rate.toFixed(1)} ops/sec) is within standard user interaction ranges.`
      },
      {
        feature_name: 'mass_rename_count',
        observed_value: renames,
        benign_baseline: 0.5,
        importance_weight: 0.15,
        contribution_score: renames >= 5 ? 0.55 : -0.1,
        impact_level: renames >= 5 ? 'MEDIUM_RISK' : 'BENIGN_INDICATOR',
        explanation: renames >= 5
          ? `Mass file rename count (${renames} files in 5s) detected; characteristic of ransomware extension changes.`
          : 'File rename count is normal.'
      }
    ];

    return {
      is_ransomware: isRansomware,
      threat_level: isRansomware ? (confidence >= 0.9 ? 'CRITICAL' : 'HIGH') : 'LOW',
      confidence_score: confidence,
      natural_language_summary: isRansomware
        ? `ALERT: Malicious ransomware activity detected with ${(confidence * 100).toFixed(1)}% confidence. Primary indicators: High Shannon byte entropy (${entropy.toFixed(2)}), high write velocity (${rate.toFixed(1)} ops/sec)${canary ? ', and canary honeypot breach' : ''}.`
        : `System activity classified as BENIGN (Confidence: ${((1 - confidence) * 100).toFixed(1)}%). Observed metrics align with standard user interaction.`,
      feature_breakdown: featureBreakdown,
      actionable_mitigation_steps: isRansomware
        ? ['Execute immediate process termination', 'Impose directory write-lock isolation', 'Trigger automated rollback to restore pristine files']
        : ['No active mitigation required. Continue passive monitoring.']
    };
  }

  // Audit Logs: GET
  if (url.includes('/api/v1/audit-logs')) {
    return { content: logs, totalElements: logs.length };
  }

  // Admin: Users
  if (url.includes('/api/v1/admin/users')) {
    return [
      { id: 1, username: 'admin', email: 'admin@cyberarmor.io', role: 'ROLE_ADMIN', isActive: true },
      { id: 2, username: 'secops', email: 'secops@cyberarmor.io', role: 'ROLE_SECOPS', isActive: true },
      { id: 3, username: 'analyst', email: 'analyst@cyberarmor.io', role: 'ROLE_USER', isActive: true }
    ];
  }

  // Admin: Configs
  if (url.includes('/api/v1/admin/config')) {
    return configs;
  }

  // Admin: System Health
  if (url.includes('/api/v1/admin/system-health')) {
    return {
      status: 'UP',
      javaVersion: '25.0.2',
      osName: 'Windows 11 (64-bit)',
      availableProcessors: 16,
      freeMemoryMB: 2048,
      totalMemoryMB: 4096,
      maxMemoryMB: 8192
    };
  }

  return {};
};

// Interceptor: If real backend is offline or network fails, gracefully provide rich mock response
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error.config || {};
    console.warn(`[RansomGuard Demo Fallback] Backend offline or returned error (${error.message}). Serving demo response for: ${config?.method?.toUpperCase() || 'GET'} ${config?.url || ''}`);
    let reqData = {};
    try {
      reqData = typeof config?.data === 'string' ? JSON.parse(config.data) : (config?.data || {});
    } catch (e) {}

    const mockData = handleMockRequest(config?.method?.toLowerCase() || 'get', config?.url || '', reqData);
    return Promise.resolve({ data: mockData, status: 200, statusText: 'OK', headers: {}, config });
  }
);

export default api;
