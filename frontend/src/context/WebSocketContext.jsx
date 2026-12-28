import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth } from './AuthContext';

const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [activeAlert, setActiveAlert] = useState(() => {
    try {
      const saved = localStorage.getItem('rg_active_threat');
      return saved && saved !== 'null' ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [latestTelemetry, setLatestTelemetry] = useState(null);
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [alarmSoundEnabled, setAlarmSoundEnabled] = useState(true);

  const stompClientRef = useRef(null);

  // Play audio alarm on threat
  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      console.warn('Audio play restricted by browser policy:', e);
    }
  };

  // Listen to window custom events from Demo Simulator
  useEffect(() => {
    const handleCustomThreat = (event) => {
      const alert = event.detail;
      setActiveAlert(alert);
      setRecentAlerts((prev) => [alert, ...prev.slice(0, 19)]);
      if (alarmSoundEnabled) playAlertSound();
    };
    const handleCustomRecovery = () => setActiveAlert(null);
    window.addEventListener('ransomguard:threat', handleCustomThreat);
    window.addEventListener('ransomguard:recovered', handleCustomRecovery);
    return () => {
      window.removeEventListener('ransomguard:threat', handleCustomThreat);
      window.removeEventListener('ransomguard:recovered', handleCustomRecovery);
    };
  }, [alarmSoundEnabled]);

  // ── Poll /threat_status.json every 2s ──────────────────────────────
  // The Python watcher writes this file to frontend/public/ when it
  // detects an attack. Vite serves it as a static file the browser reads.
  useEffect(() => {
    let lastStatus = 'SECURE';
    const poll = async () => {
      try {
        const res = await fetch('/threat_status.json?t=' + Date.now());
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'CRITICAL' && lastStatus !== 'CRITICAL') {
          lastStatus = 'CRITICAL';
          const alert = {
            id: Date.now(),
            severity: 'CRITICAL',
            threatLevel: 'CRITICAL',
            threatType: 'RANSOMWARE',
            confidenceScore: 0.984,
            status: 'ACTIVE',
            folderPath: data.folder || '',
            affectedFilesCount: data.locked_count || 0,
            message: 'Real ransomware attack detected by file watcher!',
            triggers: data.triggers || [],
            createdAt: new Date().toISOString()
          };
          setActiveAlert(alert);
          setRecentAlerts((prev) => [alert, ...prev.slice(0, 19)]);
          localStorage.setItem('rg_active_threat', JSON.stringify(alert));
          if (alarmSoundEnabled) playAlertSound();
        }
        if (data.status === 'SECURE' && lastStatus === 'CRITICAL') {
          lastStatus = 'SECURE';
          setActiveAlert(null);
          localStorage.setItem('rg_active_threat', 'null');
        }
      } catch (e) { /* file not found yet – wait */ }
    };
    const interval = setInterval(poll, 2000);
    return () => clearInterval(interval);
  }, [alarmSoundEnabled]);
  // ───────────────────────────────────────────────────────────────────

  // Connect STOMP or fallback to live simulated telemetry stream
  useEffect(() => {
    if (!isAuthenticated) {
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
      return;
    }

    let isStompConnected = false;

    try {
      const socketFactory = () => new SockJS('/ws/alerts');
      const client = new Client({
        webSocketFactory: socketFactory,
        reconnectDelay: 10000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
          isStompConnected = true;
          setConnected(true);
          console.log('Connected to RansomGuard STOMP Broker.');

          client.subscribe('/topic/threats', (message) => {
            try {
              const alert = JSON.parse(message.body);
              setActiveAlert(alert);
              setRecentAlerts((prev) => [alert, ...prev.slice(0, 19)]);
              if (alarmSoundEnabled) playAlertSound();
            } catch (e) {}
          });

          client.subscribe('/topic/telemetry', (message) => {
            try {
              const tel = JSON.parse(message.body);
              setLatestTelemetry(tel);
              setTelemetryHistory((prev) => [...prev.slice(-29), tel]);
            } catch (e) {}
          });

          client.subscribe('/topic/incidents', (message) => {
            try {
              const inc = JSON.parse(message.body);
              if (inc.status === 'RECOVERED') setActiveAlert(null);
            } catch (e) {}
          });
        },
        onDisconnect: () => {
          setConnected(false);
        },
        onStompError: () => {
          setConnected(false);
        }
      });

      client.activate();
      stompClientRef.current = client;
    } catch (e) {
      console.warn('STOMP client init skipped, running in simulated telemetry mode.');
    }

    // Simulated Telemetry generator for standalone demo
    const telemetryInterval = setInterval(() => {
      if (!isStompConnected) {
        setConnected(true); // Mark connected in demo stream
        const isThreat = !!activeAlert;
        const baseEntropy = isThreat ? 7.94 : (3.6 + Math.sin(Date.now() / 5000) * 0.4);
        const baseRate = isThreat ? 85.0 : (1.2 + Math.cos(Date.now() / 4000) * 0.5);

        const point = {
          timestamp: new Date().toLocaleTimeString(),
          folderId: 1,
          folderAlias: 'Enterprise Finance & Accounting',
          entropy: Math.round(baseEntropy * 100) / 100,
          modificationRate: Math.round(baseRate * 10) / 10,
          isAnomaly: isThreat
        };

        setLatestTelemetry(point);
        setTelemetryHistory((prev) => [...prev.slice(-29), point]);
      }
    }, 2500);

    return () => {
      clearInterval(telemetryInterval);
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
    };
  }, [isAuthenticated, activeAlert, alarmSoundEnabled]);

  const dismissActiveAlert = () => {
    setActiveAlert(null);
    localStorage.setItem('rg_active_threat', 'null');
  };

  return (
    <WebSocketContext.Provider value={{
      connected,
      activeAlert,
      recentAlerts,
      latestTelemetry,
      telemetryHistory,
      dismissActiveAlert,
      alarmSoundEnabled,
      setAlarmSoundEnabled
    }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => useContext(WebSocketContext);
