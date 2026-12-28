import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ThreatLevelBanner from './components/ThreatLevelBanner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import IncidentsPage from './pages/IncidentsPage';
import AttackSimulatorPage from './pages/AttackSimulatorPage';
import ExplainableAIPage from './pages/ExplainableAIPage';
import BackupRecoveryPage from './pages/BackupRecoveryPage';
import MonitoredFoldersPage from './pages/MonitoredFoldersPage';
import AuditLogsPage from './pages/AuditLogsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';

const AppContent = () => {
  const { isAuthenticated, loading } = useAuth();
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'
  const [currentTab, setCurrentTab] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-cyber-bg flex items-center justify-center font-mono text-cyan-400 text-xs">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span>INITIALIZING RANSOMGUARD SOC ENGINE...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (authView === 'register') {
      return <RegisterPage onNavigateLogin={() => setAuthView('login')} />;
    }
    return <LoginPage onNavigateRegister={() => setAuthView('register')} />;
  }

  const renderActiveTab = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardPage onNavigateTab={setCurrentTab} />;
      case 'incidents':
        return <IncidentsPage onNavigateTab={setCurrentTab} />;
      case 'simulator':
        return <AttackSimulatorPage />;
      case 'explainable-ai':
        return <ExplainableAIPage />;
      case 'backup-recovery':
        return <BackupRecoveryPage />;
      case 'folders':
        return <MonitoredFoldersPage />;
      case 'audit-logs':
        return <AuditLogsPage />;
      case 'admin':
        return <AdminSettingsPage />;
      default:
        return <DashboardPage onNavigateTab={setCurrentTab} />;
    }
  };

  return (
    <WebSocketProvider>
      <div className="min-h-screen bg-cyber-bg flex flex-col">
        <Navbar />
        <ThreatLevelBanner />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} />
          <main className="flex-1 overflow-y-auto bg-[#0a0d14]/90 pb-12">
            {renderActiveTab()}
          </main>
        </div>
      </div>
    </WebSocketProvider>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
