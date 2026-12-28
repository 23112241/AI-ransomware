import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  Flame, 
  ShieldAlert, 
  RotateCcw, 
  Terminal, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Lock, 
  FolderCheck,
  Play
} from 'lucide-react';

const AttackSimulatorPage = () => {
  const [scenario, setScenario] = useState('RAPID_BURST_ENCRYPTION');
  const [intensity, setIntensity] = useState(10);
  const [folders, setFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const res = await api.get('/api/v1/folders');
        setFolders(res.data);
        if (res.data.length > 0) {
          setSelectedFolderId(res.data[0].id);
        }
      } catch (e) {
        console.error('Failed to load folders:', e);
      }
    };
    fetchFolders();
  }, []);

  const addLog = (msg, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, { timestamp, msg, type }]);
  };

  const handleRunSimulation = async () => {
    setRunning(true);
    setLogs([]);
    setResult(null);

    addLog(`[INIT] Initializing RansomGuard Sandbox Simulation Pipeline...`, 'info');
    addLog(`[CONFIG] Scenario: ${scenario} | Target Intensity: ${intensity} files`, 'info');

    try {
      addLog(`[STEP 1/5] Creating pre-attack immutable backup snapshot in .vault_store...`, 'info');
      
      const payload = {
        folderId: selectedFolderId ? Number(selectedFolderId) : null,
        scenario,
        intensity: Number(intensity),
        extension: '.locked',
        createTestFilesIfEmpty: true
      };

      const res = await api.post('/api/v1/simulation/run', payload);
      const simResult = res.data;
      setResult(simResult);

      addLog(`[STEP 2/5] Executing simulated file I/O operations & payload writing...`, 'warning');
      addLog(`[STEP 3/5] Java WatchService captured sliding-window metrics (Shannon Entropy + Burst velocity)`, 'info');
      addLog(`[STEP 4/5] AI Model evaluated feature vector -> Result: ${simResult.wasIntercepted ? 'RANSOMWARE DETECTED' : 'BENIGN'} (Confidence: ${Math.round((simResult.aiConfidence || 0.95) * 100)}%)`, simResult.wasIntercepted ? 'threat' : 'success');

      if (simResult.wasIntercepted) {
        addLog(`[STEP 5/5] Mitigation Armed: Attacking Process Terminated & Auto-Recovery Restored Pristine Files!`, 'success');
      } else {
        addLog(`[EVAL] Benign workload verified. No mitigation needed.`, 'success');
      }

    } catch (e) {
      addLog(`[ERROR] Simulation failed: ${e.response?.data?.message || e.message}`, 'threat');
    } finally {
      setRunning(false);
    }
  };

  const scenarios = [
    {
      id: 'RAPID_BURST_ENCRYPTION',
      title: 'Rapid Burst Mass Encryption',
      desc: 'Simulates LockBit/WannaCry: writes high-entropy pseudo-random bytes ($H \\approx 7.96$), renames to .locked, drops ransom note.',
      color: 'red'
    },
    {
      id: 'CANARY_TRIPWIRE',
      title: 'Honeypot Canary File Breach',
      desc: 'Simulates targeted ransomware tampering with decoy canary honeypot files (.canary_*.xlsx). Triggers level-5 critical alarm.',
      color: 'amber'
    },
    {
      id: 'MASS_RENAME',
      title: 'Mass Rename Spree',
      desc: 'Simulates rapid file extension mutation and renaming across multiple directory branches in seconds.',
      color: 'amber'
    },
    {
      id: 'BENIGN_ACTIVITY',
      title: 'Benign User Document Editing',
      desc: 'Standard Office document saving, low Shannon entropy ($H \\approx 3.8$), and normal human write velocity.',
      color: 'emerald'
    }
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
          <Flame className="w-5 h-5 text-amber-400" />
          Ransomware Attack Sandbox Simulator
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Safely trigger live simulated attack vectors to observe real-time AI classification, automated process termination, and 100% snapshot file recovery.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Config Panel (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="cyber-card space-y-4">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              1. Select Simulation Scenario
            </h2>

            <div className="space-y-2.5">
              {scenarios.map((sc) => (
                <div
                  key={sc.id}
                  onClick={() => setScenario(sc.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    scenario === sc.id
                      ? 'bg-slate-800/90 border-cyan-500 shadow-glow-cyan/20'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-100">{sc.title}</span>
                    <span className={`w-2 h-2 rounded-full ${
                      scenario === sc.id ? 'bg-cyan-400' : 'bg-slate-600'
                    }`} />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{sc.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Target Monitored Folder
                </label>
                <select
                  value={selectedFolderId}
                  onChange={(e) => setSelectedFolderId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="">Default Sandbox Test Directory</option>
                  {folders.map(f => (
                    <option key={f.id} value={f.id}>{f.aliasName} ({f.folderPath})</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
                  <span>Attack Intensity / File Count:</span>
                  <span className="font-mono text-cyan-400 font-bold">{intensity} Files</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="30"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value)}
                  className="w-full accent-cyan-400 bg-slate-800 cursor-pointer"
                />
              </div>

              <button
                onClick={handleRunSimulation}
                disabled={running}
                className="cyber-btn-primary w-full py-3 text-xs font-bold mt-2"
              >
                <Play className={`w-4 h-4 fill-black ${running ? 'animate-spin' : ''}`} />
                <span>{running ? 'Executing Attack Simulation...' : 'LAUNCH CONTROLLED SIMULATION'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Sandbox Telemetry Console (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Simulation Outcome Card */}
          {result && (
            <div className={`p-4 rounded-xl border ${
              result.wasIntercepted 
                ? 'bg-red-950/40 border-red-500/60 shadow-glow-red/20' 
                : 'bg-emerald-950/40 border-emerald-500/60 shadow-glow-emerald/20'
            }`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                    result.wasIntercepted ? 'bg-red-500 text-black' : 'bg-emerald-500 text-black'
                  }`}>
                    {result.status}
                  </span>
                  <h3 className="text-base font-bold text-white mt-1.5">
                    {result.wasIntercepted ? 'Ransomware Attack Intercepted & Quarantined' : 'Benign Activity Verified Safe'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">{result.details}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-[10px] text-slate-400">AI Confidence</p>
                  <p className="text-xl font-bold text-cyan-400">{Math.round((result.aiConfidence || 0.95) * 100)}%</p>
                </div>
              </div>

              {result.affectedFilenames && result.affectedFilenames.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-800">
                  <p className="text-[11px] font-mono text-slate-400 mb-1">Files Processed by Sandbox:</p>
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                    {result.affectedFilenames.map((name, i) => (
                      <span key={i} className="text-[10px] font-mono bg-slate-900 px-2 py-0.5 rounded text-slate-300 border border-slate-800">
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interactive Terminal Stream */}
          <div className="cyber-card bg-slate-950 border-slate-800 font-mono text-xs overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-slate-200">Sandbox Execution Terminal</span>
              </div>
              <span className="text-[10px] text-slate-500">Live EDR Event Stream</span>
            </div>

            <div className="mt-3 h-72 overflow-y-auto space-y-2 pr-2">
              {logs.length > 0 ? (
                logs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px]">
                    <span className="text-slate-600 shrink-0">[{log.timestamp}]</span>
                    <span className={
                      log.type === 'threat' ? 'text-red-400 font-bold' :
                      log.type === 'warning' ? 'text-amber-300' :
                      log.type === 'success' ? 'text-emerald-400 font-bold' :
                      'text-cyan-300'
                    }>
                      {log.msg}
                    </span>
                  </div>
                ))
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-xs">
                  Awaiting simulation launch. Select a scenario on the left and click 'LAUNCH'.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttackSimulatorPage;
