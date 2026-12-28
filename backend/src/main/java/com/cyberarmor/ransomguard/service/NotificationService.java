package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.AlertDto;
import com.cyberarmor.ransomguard.dto.IncidentDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Broadcasts a critical threat alert over WebSocket.
     */
    public void broadcastThreatAlert(AlertDto alert) {
        try {
            messagingTemplate.convertAndSend("/topic/threats", alert);
            log.info("WebSocket threat alert dispatched: ID {}, Severity: {}, Type: {}", 
                    alert.getId(), alert.getSeverity(), alert.getThreatType());
        } catch (Exception e) {
            log.warn("Could not broadcast WebSocket threat alert: {}", e.getMessage());
        }
    }

    /**
     * Broadcasts incident lifecycle update (e.g. Process Killed, Recovered).
     */
    public void broadcastIncidentUpdate(IncidentDto incident) {
        try {
            messagingTemplate.convertAndSend("/topic/incidents", incident);
            log.info("WebSocket incident update dispatched: ID {}, Status: {}", 
                    incident.getIncidentNumber(), incident.getStatus());
        } catch (Exception e) {
            log.warn("Could not broadcast WebSocket incident update: {}", e.getMessage());
        }
    }

    /**
     * Broadcasts real-time telemetry / Shannon entropy readings.
     */
    public void broadcastTelemetry(Map<String, Object> telemetryData) {
        try {
            messagingTemplate.convertAndSend("/topic/telemetry", telemetryData);
        } catch (Exception e) {
            log.trace("Could not broadcast telemetry: {}", e.getMessage());
        }
    }

    /**
     * Dispatches simulated instant desktop and email notification.
     */
    @Async
    public void sendEmergencyNotification(String recipient, String subject, String messageBody) {
        log.warn("==================================================================");
        log.warn("🚨 [EMERGENCY NOTIFICATION DISPATCHED] 🚨");
        log.warn("To: {}", recipient != null ? recipient : "secops-team@cyberarmor.io");
        log.warn("Subject: {}", subject);
        log.warn("Body:\n{}", messageBody);
        log.warn("==================================================================");
    }
}
