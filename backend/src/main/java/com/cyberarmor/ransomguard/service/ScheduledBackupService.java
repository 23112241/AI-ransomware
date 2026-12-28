package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScheduledBackupService {

    private final MonitoredFolderRepository folderRepository;
    private final BackupAndRecoveryService backupAndRecoveryService;
    private final CanaryTrapService canaryTrapService;

    /**
     * Scheduled automated snapshot backup for all active folders.
     */
    @Scheduled(cron = "${ransomguard.backup.auto-backup-cron:0 0 * * * ?}")
    public void executeScheduledBackups() {
        log.info("[CRON] Starting scheduled snapshot backup job...");
        List<MonitoredFolder> folders = folderRepository.findByIsActiveTrue();
        for (MonitoredFolder folder : folders) {
            try {
                backupAndRecoveryService.createSnapshot(folder.getId(), "AUTO_CRON_" + System.currentTimeMillis());
                log.info("[CRON] Snapshot completed for {}", folder.getAliasName());
            } catch (Exception e) {
                log.error("[CRON] Scheduled backup failed for {}: {}", folder.getAliasName(), e.getMessage());
            }
        }
    }

    /**
     * Periodic Canary Tripwire Audit (every 60 seconds).
     */
    @Scheduled(fixedDelay = 60000)
    public void auditCanaries() {
        List<MonitoredFolder> folders = folderRepository.findByIsActiveTrue();
        for (MonitoredFolder folder : folders) {
            try {
                boolean tampered = canaryTrapService.auditCanaries(folder);
                if (tampered) {
                    log.warn("[CANARY AUDIT] Tampering detected in folder: {}", folder.getAliasName());
                }
            } catch (Exception ignored) {}
        }
    }
}
