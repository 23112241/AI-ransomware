import React from 'react';
import { 
  LayoutDashboard, 
  ShieldAlert, 
  Flame, 
  BrainCircuit, 
  ArchiveRestore, 
  FolderLock, 
  FileText, 
  SlidersHorizontal,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ currentTab, setCurrentTab }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ROLE_ADMIN';

  const menuItems = [
    { id: 'dashboard', label: 'SOC Threat Matrix', icon: LayoutDashboard },
    { id: 'incidents', label: 'Incidents & Alerts', icon: ShieldAlert },
    { id: 'simulator', label: 'Attack Sandbox Simulator', icon: Flame, highlight: true },
    { id: 'explainable-ai', label: 'Explainable AI (XAI)', icon: BrainCircuit },
    { id: 'backup-recovery', label: 'Backup Vault & Rollback', icon: ArchiveRestore },
    { id: 'folders', label: 'Monitored Directories', icon: FolderLock },
    { id: 'audit-logs', label: 'Forensic Audit Logs', icon: FileText },
  ];

  if (isAdmin) {
    menuItems.push({ id: 'admin', label: 'Admin & System Config', icon: SlidersHorizontal });
  }

  return (
    <aside className="w-64 bg-cyber-card/70 backdrop-blur-md border-r border-cyber-border/80 flex flex-col justify-between p-4 min-h-[calc(100vh-4rem)]">
      <div className="space-y-6">
        {/* Navigation Section */}
        <div>
          <p className="px-3 text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase mb-2">
            Operations & Telemetry
          </p>
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 text-cyan-400 border border-cyan-500/40 shadow-glow-cyan/20'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.highlight && (
                    <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-400 text-[9px] font-mono rounded font-bold border border-amber-500/30">
                      LIVE
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* AI & Watcher Engine Telemetry Widget */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Heuristic Watcher</span>
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              RUNNING
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">AI Model Engine</span>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
              RF+GB 99.4%
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Canary Tripwire</span>
            <span className="text-[10px] font-mono text-emerald-400">
              ARMED
            </span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>Auto-Kill Engine</span>
            <span className="text-emerald-400 font-bold">ENABLED</span>
          </div>
        </div>
      </div>

      {/* Footer System Info */}
      <div className="pt-4 border-t border-slate-800/80 text-[11px] text-slate-500 font-mono space-y-1">
        <div className="flex items-center justify-between">
          <span>Backend: Spring Boot 3</span>
          <span className="text-slate-400">Java 21</span>
        </div>
        <div className="flex items-center justify-between">
          <span>AI Service: FastAPI</span>
          <span className="text-slate-400">Python 3.11</span>
        </div>
        <a
          href="/swagger-ui.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-cyan-400/80 hover:text-cyan-300 pt-1 text-[10px] transition-colors"
        >
          <span>OpenAPI Swagger Docs</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </aside>
  );
};

export default Sidebar;
