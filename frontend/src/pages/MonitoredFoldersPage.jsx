import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  FolderLock, 
  Plus, 
  Trash2, 
  Power, 
  ShieldCheck, 
  ShieldAlert, 
  HardDrive, 
  CheckCircle2,
  FolderOpen
} from 'lucide-react';

const MonitoredFoldersPage = () => {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [folderPath, setFolderPath] = useState('');
  const [aliasName, setAliasName] = useState('');
  const [canaryEnabled, setCanaryEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchFolders = async () => {
    try {
      const res = await api.get('/api/v1/folders');
      setFolders(res.data);
    } catch (e) {
      console.error('Failed to fetch folders:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/v1/folders', {
        folderPath,
        aliasName,
        canaryEnabled
      });
      setFolderPath('');
      setAliasName('');
      setShowAddModal(false);
      await fetchFolders();
    } catch (e) {
      alert('Failed to register folder: ' + (e.response?.data?.message || e.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.put(`/api/v1/folders/${id}/toggle`);
      await fetchFolders();
    } catch (e) {
      alert('Failed to toggle monitor state');
    }
  };

  const handleDelete = async (id, alias) => {
    if (!window.confirm(`Are you sure you want to stop monitoring '${alias}'?`)) return;
    try {
      await api.delete(`/api/v1/folders/${id}`);
      await fetchFolders();
    } catch (e) {
      alert('Failed to remove folder');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-cyan-400" />
            Monitored Directories & Honeypot Canary Traps
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time recursive Java WatchService directory monitoring with automated tripwire file seeding.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="cyber-btn-primary text-xs py-2 px-4"
        >
          <Plus className="w-4 h-4" />
          <span>Add Monitored Folder</span>
        </button>
      </div>

      {/* Folders List Table */}
      <div className="cyber-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-mono text-slate-400 bg-slate-900/80 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Directory Alias</th>
                <th className="py-3 px-4">Filesystem Absolute Path</th>
                <th className="py-3 px-4">Watch Status</th>
                <th className="py-3 px-4">Canary Traps</th>
                <th className="py-3 px-4">Protected Files</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {folders.length > 0 ? (
                folders.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-100 flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-cyan-400" />
                      {f.aliasName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 text-[11px]">
                      {f.folderPath}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={f.isActive ? 'cyber-badge-low' : 'cyber-badge-elevated'}>
                        {f.isActive ? 'ACTIVE WATCH' : 'PAUSED'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {f.canaryEnabled ? (
                        f.canaryTrippedCount > 0 ? (
                          <span className="cyber-badge-critical text-[10px]">
                            {f.canaryTrippedCount} TRIPPED
                          </span>
                        ) : (
                          <span className="cyber-badge-low text-[10px]">
                            ARMED (3 TRAPS)
                          </span>
                        )
                      ) : (
                        <span className="text-slate-500">DISABLED</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {f.fileCount || 0} Files ({(f.totalSizeBytes / 1024).toFixed(1)} KB)
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggle(f.id)}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          f.isActive 
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20' 
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                        }`}
                        title={f.isActive ? 'Pause Monitor' : 'Activate Monitor'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(f.id, f.aliasName)}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 transition-colors"
                        title="Remove Folder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-sans">
                    No folders currently registered. Click 'Add Monitored Folder' above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Folder Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="cyber-card max-w-md w-full p-6 border-slate-700">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <FolderLock className="w-4 h-4 text-cyan-400" />
              Register New Monitored Directory
            </h2>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Directory Alias / Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Accounting Shared Drive"
                  value={aliasName}
                  onChange={(e) => setAliasName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Filesystem Absolute Path</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. C:\Data\Finance or /var/data/finance"
                  value={folderPath}
                  onChange={(e) => setFolderPath(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="canaryCheck"
                  checked={canaryEnabled}
                  onChange={(e) => setCanaryEnabled(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
                <label htmlFor="canaryCheck" className="text-slate-300 font-medium">
                  Seed decoy honeypot canary files (.canary_*.xlsx)
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="cyber-btn-secondary py-2 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cyber-btn-primary py-2 px-4"
                >
                  <span>{submitting ? 'Registering...' : 'Start Monitoring'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonitoredFoldersPage;
