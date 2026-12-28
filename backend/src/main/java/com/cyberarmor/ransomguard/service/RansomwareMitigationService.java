package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.AIPredictionDto.PredictionResponse;
import com.cyberarmor.ransomguard.dto.AIPredictionDto.TelemetryPayload;
import com.cyberarmor.ransomguard.dto.AlertDto;
import com.cyberarmor.ransomguard.dto.IncidentDto;
import com.cyberarmor.ransomguard.entity.Incident;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.entity.SecurityAlert;
import com.cyberarmor.ransomguard.repository.IncidentRepository;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import com.cyberarmor.ransomguard.repository.SecurityAlertRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
public class RansomwareMitigationService {

    private final SecurityAlertRepository alertRepository;
    private final IncidentRepository incidentRepository;
    private final MonitoredFolderRepository folderRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final BackupAndRecoveryService backupAndRecoveryService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${ransomguard.auto-mitigation.auto-kill-process:true}")
    private boolean autoKillEnabled;

    @Value("${ransomguard.auto-mitigation.auto-isolate-folder:true}")
    private boolean autoIsolateEnabled;

    @Value("${ransomguard.auto-recovery.auto-rollback:true}")
    private boolean autoRollbackEnabled;

    public RansomwareMitigationService(
            SecurityAlertRepository alertRepository,
            IncidentRepository incidentRepository,
            MonitoredFolderRepository folderRepository,
            NotificationService notificationService,
            AuditLogService auditLogService,
            @Lazy BackupAndRecoveryService backupAndRecoveryService
    ) {
        this.alertRepository = alertRepository;
        this.incidentRepository = incidentRepository;
        this.folderRepository = folderRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
        this.backupAndRecoveryService = backupAndRecoveryService;
    }

    /**
     * Executes end-to-end containment, mitigation, and recovery upon AI threat detection.
     */
    @Transactional
    public Incident handleRansomwareDetection(MonitoredFolder folder, TelemetryPayload telemetry, PredictionResponse aiResult) {
        log.error("🚨 [RANSOMWARE ATTACK INTERCEPTED] Folder: {}, AI Confidence: {}%", 
                folder.getAliasName(), aiResult.getConfidenceScore() * 100);

        // 1. Create Security Alert Entity
        String detailsJson = "{}";
        try {
            detailsJson = objectMapper.writeValueAsString(aiResult);
        } catch (Exception ignored) {}

        String threatType = (telemetry.getCanaryTouched() != null && telemetry.getCanaryTouched() == 1)
                ? "CANARY_TRIPWIRE"
                : (telemetry.getEntropyMean() != null && telemetry.getEntropyMean() >= 7.5)
                ? "MASS_ENCRYPTION"
                : "RAPID_RENAME_BURST";

        SecurityAlert alert = SecurityAlert.builder()
                .folder(folder)
                .severity(aiResult.getThreatLevel())
                .threatLevel(aiResult.getThreatLevel())
                .threatType(threatType)
                .confidenceScore(aiResult.getConfidenceScore())
                .status("ACTIVE")
                .processId(telemetry.getProcessId())
                .processName(telemetry.getProcessName())
                .affectedFilesCount(telemetry.getSampleFiles() != null ? telemetry.getSampleFiles().size() : 1)
                .detailsJson(detailsJson)
                .build();
        alert = alertRepository.save(alert);

        // 2. Kill Malicious Process
        boolean processKilled = false;
        if (autoKillEnabled && telemetry.getProcessId() != null && telemetry.getProcessId() > 0) {
            processKilled = killSuspiciousProcess(telemetry.getProcessId(), telemetry.getProcessName());
        }

        // 3. Logically Isolate Monitored Folder
        boolean folderIsolated = false;
        if (autoIsolateEnabled) {
            folder.setIsIsolated(true);
            folderRepository.save(folder);
            folderIsolated = true;
            log.warn("Folder '{}' locked and logically isolated.", folder.getAliasName());
        }

        // 4. Create Incident Tracking Record
        String incidentNumber = "INC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Incident incident = Incident.builder()
                .incidentNumber(incidentNumber)
                .alert(alert)
                .status("CONTAINED")
                .totalFilesAffected(alert.getAffectedFilesCount())
                .totalFilesRecovered(0)
                .attackVector(threatType)
                .processId(telemetry.getProcessId())
                .processName(telemetry.getProcessName())
                .processKilled(processKilled)
                .isolationApplied(folderIsolated)
                .recoveryStatus("PENDING")
                .build();
        incident = incidentRepository.save(incident);

        // 5. Broadcast Realtime WebSocket Alert
        AlertDto alertDto = mapToAlertDto(alert);
        notificationService.broadcastThreatAlert(alertDto);
        notificationService.broadcastIncidentUpdate(mapToIncidentDto(incident));

        // 6. Send Emergency Dispatch
        notificationService.sendEmergencyNotification(
                "soc-alerts@cyberarmor.io",
                "CRITICAL: Ransomware Attack Blocked - " + incidentNumber,
                String.format("Attack Vector: %s\nTarget Folder: %s\nProcess ID: %d (%s)\nAI Confidence: %.1f%%\nStatus: %s",
                        threatType, folder.getFolderPath(), telemetry.getProcessId(), telemetry.getProcessName(),
                        aiResult.getConfidenceScore() * 100, incident.getStatus())
        );

        auditLogService.logAction("SYSTEM", "RANSOMWARE_CONTAINED", "MITIGATION",
                String.format("Incident %s created. Process PID %s terminated: %s. Folder isolated: %s.",
                        incidentNumber, telemetry.getProcessId(), processKilled, folderIsolated), "127.0.0.1");

        // 7. Auto-Recovery Pipeline
        if (autoRollbackEnabled && aiResult.getRecommendAutoRecovery()) {
            try {
                log.info("Triggering automated rollback pipeline for Incident {}", incidentNumber);
                backupAndRecoveryService.recoverFromRansomware(incident.getId(), null);
            } catch (Exception e) {
                log.error("Automatic recovery attempt failed: {}", e.getMessage());
            }
        }

        return incident;
    }

    /**
     * Forcibly terminates a malicious process using Java ProcessHandle API & OS Fallbacks.
     */
    public boolean killSuspiciousProcess(int pid, String processName) {
        log.warn("Attempting forced process termination on PID: {} ({})", pid, processName);
        boolean success = false;

        // Try Java 9+ ProcessHandle API
        try {
            Optional<ProcessHandle> handle = ProcessHandle.of(pid);
            if (handle.isPresent()) {
                success = handle.get().destroyForcibly();
                if (success) {
                    log.info("Process PID {} destroyed via ProcessHandle API.", pid);
                    return true;
                }
            }
        } catch (Exception e) {
            log.warn("ProcessHandle kill failed: {}", e.getMessage());
        }

        // OS Command Line Fallback
        String os = System.getProperty("os.name").toLowerCase();
        try {
            Process process;
            if (os.contains("win")) {
                process = Runtime.getRuntime().exec(new String[]{"taskkill", "/F", "/PID", String.valueOf(pid)});
            } else {
                process = Runtime.getRuntime().exec(new String[]{"kill", "-9", String.valueOf(pid)});
            }
            int exitCode = process.waitFor();
            success = (exitCode == 0);
            log.info("OS CLI taskkill for PID {} exited with code {}", pid, exitCode);
        } catch (Exception e) {
            log.error("Failed to execute OS process kill command for PID {}: {}", pid, e.getMessage());
        }

        return success;
    }

    public AlertDto mapToAlertDto(SecurityAlert alert) {
        return AlertDto.builder()
                .id(alert.getId())
                .folderId(alert.getFolder() != null ? alert.getFolder().getId() : null)
                .folderPath(alert.getFolder() != null ? alert.getFolder().getFolderPath() : null)
                .folderAlias(alert.getFolder() != null ? alert.getFolder().getAliasName() : "Unknown")
                .severity(alert.getSeverity())
                .threatLevel(alert.getThreatLevel())
                .threatType(alert.getThreatType())
                .confidenceScore(alert.getConfidenceScore())
                .status(alert.getStatus())
                .processId(alert.getProcessId())
                .processName(alert.getProcessName())
                .affectedFilesCount(alert.getAffectedFilesCount())
                .detailsJson(alert.getDetailsJson())
                .createdAt(alert.getCreatedAt())
                .resolvedAt(alert.getResolvedAt())
                .build();
    }

    public IncidentDto mapToIncidentDto(Incident inc) {
        return IncidentDto.builder()
                .id(inc.getId())
                .incidentNumber(inc.getIncidentNumber())
                .alertId(inc.getAlert() != null ? inc.getAlert().getId() : null)
                .alertThreatType(inc.getAlert() != null ? inc.getAlert().getThreatType() : null)
                .status(inc.getStatus())
                .totalFilesAffected(inc.getTotalFilesAffected())
                .totalFilesRecovered(inc.getTotalFilesRecovered())
                .attackVector(inc.getAttackVector())
                .processId(inc.getProcessId())
                .processName(inc.getProcessName())
                .processKilled(inc.getProcessKilled())
                .isolationApplied(inc.getIsolationApplied())
                .recoveryStatus(inc.getRecoveryStatus())
                .containmentTimestamp(inc.getContainmentTimestamp())
                .recoveryTimestamp(inc.getRecoveryTimestamp())
                .build();
    }
}
