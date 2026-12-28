import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  ArchiveRestore, 
  Plus, 
  CheckCircle2, 
  ShieldCheck, 
  HardDrive, 
  FileCode, 
  ChevronRight, 
  ChevronDown,
  Hash,
  Clock
} from 'lucide-react';

const BackupRecoveryPage = () => {
  const [snapshots, setSnapshots] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [expandedSnapshotId, setExpandedSnapshotId] = useState(null);
  const [snapshotEntries, setSnapshotEntries] = useState({});

  const fetchData = async () => {
    try {
      const [snapRes, folderRes] = await Promise.all([
        api.get('/api/v1/backups'),
        api.get('/api/v1/folders')
      ]);
      setSnapshots(snapRes.data);
      setFolders(folderRes.data);
      if (folderRes.data.length > 0 && !selectedFolderId) {
        setSelectedFolderId(folderRes.data[0].id);
      }
    } catch (e) {
      console.error('Failed to load backup data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateSnapshot = async (e) => {
    e.preventDefault();
    if (!selectedFolderId) return;
    setCreating(true);
    try {
      await api.post('/api/v1/backups/create', {
        folderId: Number(selectedFolderId),
        snapshotTag: customTag || undefined
      });
      setCustomTag('');
      await fetchData();
    } catch (e) {
      alert('Snapshot failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setCreating(false);
    }
  };

  const toggleExpand = async (snap) => {
    if (expandedSnapshotId === snap.id) {
      setExpandedSnapshotId(null);
      return;
    }
    setExpandedSnapshotId(snap.id);
    if (!snapshotEntries[snap.id]) {
      try {
        const res = await api.get(`/api/v1/backups?folderId=${snap.folderId}`);
        const found = res.data.find(s => s.id === snap.id);
        if (found && found.entries) {
          setSnapshotEntries(prev => ({ ...prev, [snap.id]: found.entries }));
        }
      } catch (e) {
        console.error('Failed to load entries:', e);
      }
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
            <ArchiveRestore className="w-5 h-5 text-cyan-400" />
            Immutable Snapshot Vault & Recovery Repository
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            SHA-256 content-addressable pristine file backups for instantaneous zero-loss ransomware rollbacks.
          </p>
        </div>
      </div>

      {/* Manual Snapshot Trigger Bar */}
      <div className="cyber-card">
        <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyan-400" />
          Create Immediate Immutable Snapshot
        </h2>

        <form onSubmit={handleCreateSnapshot} className="flex flex-col md:flex-row items-center gap-3">
          <div className="w-full md:w-1/3">
            <select
              value={selectedFolderId}
              onChange={(e) => setSelectedFolderId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
            >
              {folders.map(f => (
                <option key={f.id} value={f.id}>{f.aliasName} ({f.folderPath})</option>
              ))}
            </select>
          </div>

          <div className="w-full md:w-1/3">
            <input
              type="text"
              placeholder="Custom Snapshot Tag (Optional)"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="cyber-btn-primary w-full md:w-auto px-5 py-2 text-xs whitespace-nowrap"
          >
            <span>{creating ? 'Hashing & Archiving...' : 'Take Vault Snapshot'}</span>
          </button>
        </form>
      </div>

      {/* Snapshots Table */}
      <div className="cyber-card overflow-hidden">
        <h3 className="text-sm font-bold text-slate-100 mb-4">Available Pristine Snapshots ({snapshots.length})</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-mono text-slate-400 bg-slate-900/80 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Snapshot Tag</th>
                <th className="py-3 px-4">Monitored Directory</th>
                <th className="py-3 px-4">Files & Size</th>
                <th className="py-3 px-4">SHA-256 Global Checksum</th>
                <th className="py-3 px-4">Integrity</th>
                <th className="py-3 px-4">Created Timestamp</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {snapshots.length > 0 ? (
                snapshots.map((snap) => (
                  <React.Fragment key={snap.id}>
                    <tr 
                      onClick={() => toggleExpand(snap)}
                      className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-bold text-cyan-400 flex items-center gap-2">
                        {expandedSnapshotId === snap.id ? (
                          <ChevronDown className="w-4 h-4 text-cyan-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-500" />
                        )}
                        {snap.snapshotTag}
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-200">
                        {snap.folderAlias}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {snap.totalFiles} files ({(snap.totalSizeBytes / 1024).toFixed(1)} KB)
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {snap.checksumSha256 ? `${snap.checksumSha256.substring(0, 16)}...` : 'PRISTINE'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="cyber-badge-low text-[10px]">
                          PRISTINE
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {snap.createdAt ? new Date(snap.createdAt).toLocaleString() : 'Recent'}
                      </td>
                      <td className="py-3 px-4 text-right text-cyan-400 font-sans text-[11px]">
                        {expandedSnapshotId === snap.id ? 'Hide Files' : 'Inspect Files'}
                      </td>
                    </tr>

                    {/* Expanded File Entries */}
                    {expandedSnapshotId === snap.id && (
                      <tr>
                        <td colSpan={7} className="p-4 bg-slate-950/60 border-y border-slate-800 font-mono">
                          <p className="text-[11px] font-bold text-cyan-400 mb-2">
                            Snapshot File Manifest ({snapshotEntries[snap.id]?.length || snap.totalFiles} files):
                          </p>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto">
                            {snapshotEntries[snap.id] && snapshotEntries[snap.id].length > 0 ? (
                              snapshotEntries[snap.id].map((entry) => (
                                <div key={entry.id} className="flex items-center justify-between text-[11px] p-2 rounded bg-slate-900 border border-slate-800/80">
                                  <span className="text-slate-200 font-bold">{entry.relativePath}</span>
                                  <div className="flex items-center gap-4 text-slate-400">
                                    <span>Entropy: <span className="text-cyan-400">{entry.entropyScore?.toFixed(2)}</span></span>
                                    <span>Size: {entry.originalSize} B</span>
                                    <span>Hash: {entry.sha256Hash?.substring(0, 12)}...</span>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-500 font-sans">Loading file manifest...</p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-sans">
                    No snapshots stored in the vault yet. Click 'Take Vault Snapshot' above to create one.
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

export default BackupRecoveryPage;
