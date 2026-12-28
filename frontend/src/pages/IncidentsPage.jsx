import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  ShieldAlert, 
  RotateCcw, 
  CheckCircle2, 
  Search, 
  Filter, 
  FileText, 
  AlertTriangle,
  Cpu,
  Lock,
  ExternalLink
} from 'lucide-react';

const IncidentsPage = ({ onNavigateTab }) => {
  const [incidents, setIncidents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [recoveringId, setRecoveringId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    try {
      const [incRes, alertRes] = await Promise.all([
        api.get('/api/v1/incidents'),
        api.get('/api/v1/alerts')
      ]);
      setIncidents(incRes.data);
      setAlerts(alertRes.data);
    } catch (e) {
      console.error('Failed to fetch incidents/alerts:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleRollback = async (incidentId) => {
    setRecoveringId(incidentId);
    try {
      const res = await api.post('/api/v1/recovery/rollback', { incidentId });
      alert(`Recovery Succeeded! ${res.data.filesRestored} files restored from safe snapshot.`);
      await fetchData();
    } catch (e) {
      alert('Recovery failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setRecoveringId(null);
    }
  };

  const filteredIncidents = incidents.filter(inc => {
    const matchesStatus = filterStatus === 'ALL' || inc.status === filterStatus;
    const matchesSearch = inc.incidentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (inc.attackVector && inc.attackVector.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-cyan-400" />
            Security Incidents & Forensic Rollback Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track contained ransomware breaches, verify killed malicious processes, and perform 1-click snapshot recovery.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Incident # or Vector..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-700/80 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 font-mono w-64"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONTAINED">CONTAINED</option>
            <option value="RECOVERING">RECOVERING</option>
            <option value="RECOVERED">RECOVERED</option>
          </select>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="cyber-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-mono text-slate-400 bg-slate-900/80 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Incident Number</th>
                <th className="py-3 px-4">Attack Vector</th>
                <th className="py-3 px-4">Process & PID</th>
                <th className="py-3 px-4">Files Affected / Recovered</th>
                <th className="py-3 px-4">Lifecycle Status</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Forensic Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredIncidents.length > 0 ? (
                filteredIncidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-cyan-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-red-400" />
                      {inc.incidentNumber}
                    </td>
                    <td className="py-3.5 px-4 font-sans text-slate-200 font-medium">
                      {inc.attackVector?.replace(/_/g, ' ') || 'Ransomware Attack'}
                    </td>
                    <td className="py-3.5 px-4">
                      {inc.processId ? (
                        <span className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded border border-red-500/30 font-bold">
                          PID {inc.processId} ({inc.processKilled ? 'TERMINATED' : 'BLOCKED'})
                        </span>
                      ) : (
                        <span className="text-slate-500">N/A</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-red-400 font-bold">{inc.totalFilesAffected} Affected</span>
                      {' / '}
                      <span className="text-emerald-400 font-bold">{inc.totalFilesRecovered} Restored</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={
                        inc.status === 'RECOVERED' ? 'cyber-badge-low' : 'cyber-badge-critical'
                      }>
                        {inc.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                      {inc.containmentTimestamp ? new Date(inc.containmentTimestamp).toLocaleString() : 'Recent'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      {inc.status !== 'RECOVERED' ? (
                        <button
                          onClick={() => handleRollback(inc.id)}
                          disabled={recoveringId === inc.id}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-sans font-bold text-[11px] rounded-lg transition-all active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-glow-emerald"
                        >
                          <RotateCcw className={`w-3.5 h-3.5 ${recoveringId === inc.id ? 'animate-spin' : ''}`} />
                          <span>{recoveringId === inc.id ? 'Restoring...' : 'Rollback Now'}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/30">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Restored</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-sans">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400/50 mx-auto mb-2" />
                    No incidents matching your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IncidentsPage;
