import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useWebSocket } from '../context/WebSocketContext';
import MetricCard from '../components/MetricCard';
import EntropyChart from '../components/EntropyChart';
import { 
  ShieldCheck, 
  ShieldAlert, 
  HardDrive, 
  RotateCcw, 
  Activity, 
  Flame, 
  CheckCircle2, 
  Clock, 
  Cpu,
  Layers,
  ArrowUpRight
} from 'lucide-react';

const DashboardPage = ({ onNavigateTab }) => {
  const { telemetryHistory, activeAlert } = useWebSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recoveringId, setRecoveringId] = useState(null);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/v1/dashboard/stats');
      setStats(res.data);
    } catch (e) {
      console.error('Failed to fetch dashboard stats:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRollback = async (incidentId, folderId) => {
    setRecoveringId(incidentId);
    try {
      await api.post('/api/v1/recovery/rollback', { incidentId, folderId });
      await fetchStats();
    } catch (e) {
      alert('Recovery failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setRecoveringId(null);
    }
  };

  // Merge live telemetry points with historical baseline
  const chartData = (telemetryHistory.length > 0)
    ? telemetryHistory.map((t, idx) => ({
        timestamp: t.timestamp ? new Date(t.timestamp).toLocaleTimeString() : `+${idx * 3}s`,
        entropy: Math.round((t.entropy || 3.5) * 100) / 100,
        modificationRate: Math.round((t.modificationRate || 1.0) * 10) / 10,
        isAnomaly: t.isAnomaly || false
      }))
    : (stats?.entropyTimeline || []);

  const threatStatus = activeAlert ? 'CRITICAL_LOCKDOWN' : (stats?.systemThreatStatus || 'SECURE');

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Welcome & Threat Status Gauge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2.5">
            <span>SOC Defense & Early Warning Matrix</span>
            <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded-full font-bold">
              AI REAL-TIME ENGINE
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Continuous file system behavioral anomaly monitoring, Shannon byte entropy heuristics, and automated immutable snapshot rollbacks.
          </p>
        </div>

        {/* Threat Level Badge */}
        <div className="flex items-center gap-3">
          <div className={`px-4 py-2 rounded-xl border flex items-center gap-2.5 ${
            threatStatus === 'CRITICAL_LOCKDOWN'
              ? 'bg-red-500/20 text-red-300 border-red-500/50 shadow-glow-red'
              : threatStatus === 'ELEVATED'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 shadow-glow-emerald'
          }`}>
            {threatStatus === 'CRITICAL_LOCKDOWN' ? (
              <ShieldAlert className="w-5 h-5 text-red-400 animate-bounce" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            )}
            <div>
              <p className="text-[10px] font-mono text-slate-400 uppercase font-bold">Defcon Status</p>
              <p className="text-xs font-mono font-bold tracking-wider">{threatStatus.replace(/_/g, ' ')}</p>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('simulator')}
            className="cyber-btn-primary text-xs py-2.5 px-3.5"
          >
            <Flame className="w-4 h-4 text-black" />
            <span>Launch Attack Sandbox</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Monitored Folders & Vaults"
          value={stats?.totalMonitoredFolders ?? '...'}
          subtitle={`${stats?.totalFilesProtected ?? 0} Protected Files`}
          icon={HardDrive}
          badge="CANARY ACTIVE"
          color="cyan"
        />

        <MetricCard
          title="Active Intercepted Threats"
          value={stats?.criticalThreatsCount ?? '0'}
          subtitle="Auto-Process Kill Armed"
          icon={ShieldAlert}
          badge={stats?.criticalThreatsCount > 0 ? "ACTION REQUIRED" : "ZERO COMPROMISE"}
          color={stats?.criticalThreatsCount > 0 ? "red" : "emerald"}
        />

        <MetricCard
          title="AI Classification Confidence"
          value={`${Math.round((stats?.aiAverageConfidence || 0.98) * 100)}%`}
          subtitle="Supervised RF + Isolation Forest"
          icon={Activity}
          badge="v1.0-PROD"
          color="cyan"
        />

        <MetricCard
          title="Auto-Recovered Files"
          value={stats?.totalRecoveredFiles ?? '0'}
          subtitle="Restored from Vault Snapshots"
          icon={RotateCcw}
          badge="100% INTEGRITY"
          color="emerald"
        />
      </div>

      {/* Real-time Shannon Entropy Graph */}
      <EntropyChart data={chartData} threshold={7.20} />

      {/* Active Incidents and Alerts Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Incidents & Rollback (2 Cols) */}
        <div className="lg:col-span-2 cyber-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>Active Ransomware Incidents & Containment</span>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-800 text-slate-300">
                  {stats?.activeIncidents?.length || 0} Open
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Process kill execution and file recovery operations</p>
            </div>
            <button
              onClick={() => onNavigateTab('incidents')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-mono text-slate-400 bg-slate-900/80 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Incident #</th>
                  <th className="py-2.5 px-3">Attack Vector</th>
                  <th className="py-2.5 px-3">Process PID</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Auto-Rollback Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {stats?.activeIncidents && stats.activeIncidents.length > 0 ? (
                  stats.activeIncidents.map((inc) => (
                    <tr key={inc.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-3 font-bold text-cyan-400">{inc.incidentNumber}</td>
                      <td className="py-3 px-3">
                        <span className="text-slate-200 font-sans">{inc.attackVector?.replace(/_/g, ' ') || 'Ransomware'}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        {inc.processId ? (
                          <span className="bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded border border-red-500/30">
                            PID {inc.processId} ({inc.processKilled ? 'KILLED' : 'BLOCKED'})
                          </span>
                        ) : 'SYSTEM'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="cyber-badge-critical font-mono text-[10px]">
                          {inc.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleRollback(inc.id, null)}
                          disabled={recoveringId === inc.id}
                          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-black font-sans font-bold text-[11px] rounded transition-all active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className={`w-3.5 h-3.5 ${recoveringId === inc.id ? 'animate-spin' : ''}`} />
                          <span>{recoveringId === inc.id ? 'Restoring...' : 'Rollback Files'}</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 font-sans">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400/50 mx-auto mb-2" />
                      No active ransomware incidents. All systems protected and stable.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Threat Alert Log (1 Col) */}
        <div className="cyber-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100">Live Alert Telemetry</h3>
              <p className="text-[11px] text-slate-400">Early warning triggers</p>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Top 5</span>
          </div>

          <div className="space-y-3">
            {stats?.recentAlerts && stats.recentAlerts.length > 0 ? (
              stats.recentAlerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      alert.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border-red-500/40' : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}>
                      {alert.threatType?.replace(/_/g, ' ') || 'ALERT'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {alert.createdAt ? new Date(alert.createdAt).toLocaleTimeString() : 'Recent'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-medium">
                    Folder: <span className="font-mono text-slate-400">{alert.folderAlias || 'Monitored Directory'}</span>
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                    <span>AI Confidence:</span>
                    <span className="font-mono font-bold text-cyan-400">{Math.round((alert.confidenceScore || 0.95) * 100)}%</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs">
                No recent security alerts logged.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
