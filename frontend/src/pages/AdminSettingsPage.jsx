import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  SlidersHorizontal, 
  Users, 
  ShieldCheck, 
  Cpu, 
  Save, 
  Power, 
  Activity, 
  Server,
  KeyRound
} from 'lucide-react';

const AdminSettingsPage = () => {
  const [users, setUsers] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [systemHealth, setSystemHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);

  const fetchData = async () => {
    try {
      const [userRes, confRes, healthRes] = await Promise.all([
        api.get('/api/v1/admin/users'),
        api.get('/api/v1/admin/config'),
        api.get('/api/v1/admin/system-health')
      ]);
      setUsers(userRes.data);
      setConfigs(confRes.data);
      setSystemHealth(healthRes.data);
    } catch (e) {
      console.error('Failed to load admin settings:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleUserStatus = async (id, currentStatus) => {
    try {
      await api.put(`/api/v1/admin/users/${id}/status?active=${!currentStatus}`);
      await fetchData();
    } catch (e) {
      alert('Failed to update user status');
    }
  };

  const handleChangeUserRole = async (id, newRole) => {
    try {
      await api.put(`/api/v1/admin/users/${id}/role?role=${newRole}`);
      await fetchData();
    } catch (e) {
      alert('Failed to change user role');
    }
  };

  const handleUpdateConfig = async (key, val) => {
    setSavingKey(key);
    try {
      await api.put(`/api/v1/admin/config/${key}?value=${encodeURIComponent(val)}`);
      await fetchData();
    } catch (e) {
      alert('Failed to save config');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-cyan-400" />
          System Administration & Governance
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure AI heuristic sensitivity, automated mitigation switches, security personnel credentials, and engine telemetry.
        </p>
      </div>

      {/* Health Diagnostics Row */}
      {systemHealth && (
        <div className="cyber-card grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Java 21 JVM</p>
              <p className="text-xs font-mono font-bold text-slate-200">v{systemHealth.javaVersion?.substring(0, 7)} ({systemHealth.osName})</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">JVM Memory Usage</p>
              <p className="text-xs font-mono font-bold text-slate-200">{systemHealth.freeMemoryMB} MB / {systemHealth.maxMemoryMB} MB</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">CPU Cores Allocated</p>
              <p className="text-xs font-mono font-bold text-slate-200">{systemHealth.availableProcessors} Hardware Threads</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Backend Health</p>
              <p className="text-xs font-mono font-bold text-emerald-400">100% OPERATIONAL</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User Management (7 Cols) */}
        <div className="lg:col-span-7 cyber-card space-y-4">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            Personnel Access & Role Management
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-mono text-slate-400 bg-slate-900/80 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-200">{u.username}</td>
                    <td className="py-3 px-3 text-slate-400">{u.email}</td>
                    <td className="py-3 px-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-[11px] text-cyan-400 font-mono"
                      >
                        <option value="ROLE_USER">ROLE_USER</option>
                        <option value="ROLE_SECOPS">ROLE_SECOPS</option>
                        <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                      </select>
                    </td>
                    <td className="py-3 px-3">
                      <span className={u.isActive ? 'cyber-badge-low' : 'cyber-badge-critical'}>
                        {u.isActive ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.isActive)}
                        className={`px-2.5 py-1 rounded text-[10px] font-sans font-bold transition-colors ${
                          u.isActive
                            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30'
                        }`}
                      >
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Security Parameters (5 Cols) */}
        <div className="lg:col-span-5 cyber-card space-y-4">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
            Core Security Heuristics
          </h2>

          <div className="space-y-3 text-xs">
            {configs.map((cfg) => (
              <div key={cfg.id} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-200">{cfg.configKey}</span>
                  <button
                    onClick={() => handleUpdateConfig(cfg.configKey, cfg.configValue)}
                    disabled={savingKey === cfg.configKey}
                    className="text-[10px] font-sans font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <Save className="w-3 h-3" />
                    <span>{savingKey === cfg.configKey ? 'Saving...' : 'Save'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={cfg.configValue}
                  onChange={(e) => {
                    const newVal = e.target.value;
                    setConfigs(prev => prev.map(c => c.id === cfg.id ? { ...c, configValue: newVal } : c));
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-cyan-400 font-mono focus:outline-none focus:border-cyan-500"
                />
                <p className="text-[10px] text-slate-500">{cfg.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
