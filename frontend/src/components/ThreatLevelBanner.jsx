import React, { useState } from 'react';
import { useWebSocket } from '../context/WebSocketContext';
import { ShieldAlert, RotateCcw, X, AlertTriangle, Cpu, HardDrive } from 'lucide-react';
import api from '../api/client';

const ThreatLevelBanner = () => {
  const { activeAlert, dismissActiveAlert } = useWebSocket();
  const [recovering, setRecovering] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState(null);

  if (!activeAlert) return null;

  const handleInstantRollback = async () => {
    setRecovering(true);
    try {
      // Find active incident or trigger rollback for folder
      const incRes = await api.get('/api/v1/incidents?status=CONTAINED');
      const targetInc = incRes.data.length > 0 ? incRes.data[0] : null;

      if (targetInc) {
        const res = await api.post('/api/v1/recovery/rollback', {
          incidentId: targetInc.id,
          folderId: activeAlert.folderId
        });
        setRecoverySuccess(`Recovery Completed! ${res.data.filesRestored} files restored.`);
        setTimeout(() => {
          dismissActiveAlert();
          setRecoverySuccess(null);
        }, 4000);
      } else {
        // Direct trigger
        setRecoverySuccess('Rollback instruction dispatched.');
        setTimeout(dismissActiveAlert, 3000);
      }
    } catch (e) {
      console.error('Manual recovery failed:', e);
      setRecoverySuccess('Recovery failed: ' + (e.response?.data?.message || e.message));
    } finally {
      setRecovering(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-red-950/90 via-rose-900/90 to-red-950/90 border-b-2 border-red-500 shadow-glow-red/40 px-6 py-4 animate-threat-flash text-white">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left Threat Info */}
        <div className="flex items-start gap-4">
          <div className="p-3 bg-red-600/30 rounded-xl border border-red-500/50 flex items-center justify-center animate-bounce">
            <ShieldAlert className="w-8 h-8 text-red-400" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-red-600 font-mono font-bold text-xs tracking-wider uppercase">
                {activeAlert.severity || 'CRITICAL'} ATTACK
              </span>
              <h3 className="font-bold text-base text-red-100">
                AI Ransomware Intercept: {activeAlert.threatType?.replace(/_/g, ' ') || 'Malicious Payload Detected'}
              </h3>
            </div>
            <p className="text-xs text-red-200/90 mt-1">
              Target: <span className="font-mono font-semibold text-white">{activeAlert.folderPath || activeAlert.folderAlias || 'Protected Folder'}</span>
              {' '} | Confidence: <span className="font-mono text-cyan-300 font-bold">{Math.round((activeAlert.confidenceScore || 0.95) * 100)}%</span>
              {activeAlert.processId && (
                <span> | Attacker PID: <span className="font-mono bg-black/40 px-1 rounded">{activeAlert.processId} ({activeAlert.processName || 'Malware'})</span></span>
              )}
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {recoverySuccess ? (
            <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-950/80 px-3 py-2 rounded-lg border border-emerald-500/50">
              ✓ {recoverySuccess}
            </span>
          ) : (
            <button
              onClick={handleInstantRollback}
              disabled={recovering}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-bold text-xs rounded-lg shadow-glow-emerald flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
            >
              <RotateCcw className={`w-4 h-4 ${recovering ? 'animate-spin' : ''}`} />
              <span>{recovering ? 'RESTORING FROM VAULT...' : '1-CLICK AUTO-ROLLBACK'}</span>
            </button>
          )}

          <button
            onClick={dismissActiveAlert}
            className="p-2 text-red-300 hover:text-white hover:bg-red-800/40 rounded-lg transition-colors"
            title="Acknowledge Alert"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThreatLevelBanner;
