import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { Shield, ShieldAlert, Wifi, WifiOff, Volume2, VolumeX, LogOut, User as UserIcon } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { connected, activeAlert, alarmSoundEnabled, setAlarmSoundEnabled } = useWebSocket();

  return (
    <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-cyber-border/80 px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-glow-cyan">
          <Shield className="w-6 h-6 text-black stroke-[2.5]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-wider text-base bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
              RANSOMGUARD
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              v1.0-AI
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono tracking-tight">AI Early Warning & Auto-Recovery EDR</p>
        </div>
      </div>

      {/* Center Status Indicators */}
      <div className="hidden md:flex items-center gap-4">
        {/* Threat State Pill */}
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${
          activeAlert 
            ? 'bg-red-500/10 text-red-400 border-red-500/40 animate-pulse' 
            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
        }`}>
          {activeAlert ? <ShieldAlert className="w-4 h-4 text-red-400" /> : <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
          <span>{activeAlert ? 'CRITICAL THREAT DETECTED' : 'DEFENSE SYSTEM ARMED & SECURE'}</span>
        </div>

        {/* WebSocket Connection Status */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-400">
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-sans text-[11px]">LIVE SOCKET</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-400 font-sans text-[11px]">CONNECTING</span>
            </>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Alarm Toggle */}
        <button
          onClick={() => setAlarmSoundEnabled(!alarmSoundEnabled)}
          title={alarmSoundEnabled ? 'Audio Alarms Enabled' : 'Audio Alarms Muted'}
          className={`p-2 rounded-lg border transition-all ${
            alarmSoundEnabled 
              ? 'bg-slate-900 border-slate-800 text-cyan-400 hover:border-cyan-500/50' 
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}
        >
          {alarmSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* User Profile */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 font-bold text-xs">
            {user?.username ? user.username.substring(0, 2).toUpperCase() : <UserIcon className="w-4 h-4" />}
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-xs font-semibold text-slate-200">{user?.username || 'Security Officer'}</p>
            <p className="text-[10px] text-cyan-400 font-mono">{user?.role || 'ROLE_USER'}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          title="Sign Out"
          className="p-2 rounded-lg bg-slate-900 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-800 hover:border-red-500/40 transition-all"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
