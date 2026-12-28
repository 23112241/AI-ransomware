package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.entity.CanaryTrap;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.repository.CanaryTrapRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class CanaryTrapService {

    private final CanaryTrapRepository canaryTrapRepository;

    @Value("${ransomguard.canary.decoy-filenames:.canary_q4_financial_report.xlsx,.canary_passwords_vault.kdbx,.canary_employee_records.docx}")
    private List<String> defaultCanaryNames;

    /**
     * Deploys decoy canary files into a monitored directory.
     */
    @Transactional
    public void deployCanaries(MonitoredFolder folder) {
        if (!folder.getCanaryEnabled()) {
            return;
        }

        Path rootPath = Paths.get(folder.getFolderPath());
        if (!Files.exists(rootPath) || !Files.isDirectory(rootPath)) {
            log.warn("Monitored folder {} does not exist on disk, skipping canary deployment.", folder.getFolderPath());
            return;
        }

        for (String canaryName : defaultCanaryNames) {
            try {
                Path canaryPath = rootPath.resolve(canaryName);
                String initialContent = "CANARY_DECOY_HONEYPOT_TAG:" + folder.getId() + ":" + canaryName + ":" + System.currentTimeMillis();
                
                if (!Files.exists(canaryPath)) {
                    Files.writeString(canaryPath, initialContent, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
                }

                String fileHash;
                try (InputStream is = Files.newInputStream(canaryPath)) {
                    fileHash = DigestUtils.sha256Hex(is);
                }

                Optional<CanaryTrap> existingTrap = canaryTrapRepository.findByFolderAndRelativePath(folder, canaryName);
                if (existingTrap.isEmpty()) {
                    CanaryTrap trap = CanaryTrap.builder()
                            .folder(folder)
                            .relativePath(canaryName)
                            .fileHash(fileHash)
                            .isTripped(false)
                            .build();
                    canaryTrapRepository.save(trap);
                    log.info("Planted canary decoy '{}' in folder {}", canaryName, folder.getAliasName());
                }
            } catch (Exception e) {
                log.error("Failed to plant canary decoy {} in folder {}: {}", canaryName, folder.getFolderPath(), e.getMessage());
            }
        }
    }

    /**
     * Checks if a modified/deleted file path corresponds to a planted canary trap.
     */
    public boolean isCanaryFile(String fileName) {
        if (fileName == null) return false;
        String lower = fileName.toLowerCase();
        return lower.contains(".canary") || lower.contains("canary_") || lower.endsWith(".canary");
    }

    /**
     * Triggers the tripwire for a specific canary file.
     */
    @Transactional
    public void tripCanary(MonitoredFolder folder, String fileName, String processName) {
        List<CanaryTrap> traps = canaryTrapRepository.findByFolder(folder);
        for (CanaryTrap trap : traps) {
            if (trap.getRelativePath().equalsIgnoreCase(fileName) || fileName.contains(trap.getRelativePath())) {
                trap.setIsTripped(true);
                trap.setTrippedAt(ZonedDateTime.now());
                trap.setTrippedByProcess(processName);
                canaryTrapRepository.save(trap);
                log.warn("CANARY TRIPPED! Decoy '{}' in folder '{}' breached by process '{}'!", 
                        trap.getRelativePath(), folder.getAliasName(), processName);
            }
        }
    }

    /**
     * Inspects all active canaries on disk for silent integrity tampering.
     */
    @Transactional
    public boolean auditCanaries(MonitoredFolder folder) {
        Path rootPath = Paths.get(folder.getFolderPath());
        List<CanaryTrap> traps = canaryTrapRepository.findByFolder(folder);
        boolean anyTampered = false;

        for (CanaryTrap trap : traps) {
            Path canaryPath = rootPath.resolve(trap.getRelativePath());
            if (!Files.exists(canaryPath)) {
                // File deleted by ransomware
                if (!trap.getIsTripped()) {
                    trap.setIsTripped(true);
                    trap.setTrippedAt(ZonedDateTime.now());
                    trap.setTrippedByProcess("DELETION_EVENT");
                    canaryTrapRepository.save(trap);
                }
                anyTampered = true;
            } else {
                try (InputStream is = Files.newInputStream(canaryPath)) {
                    String currentHash = DigestUtils.sha256Hex(is);
                    if (!currentHash.equals(trap.getFileHash())) {
                        if (!trap.getIsTripped()) {
                            trap.setIsTripped(true);
                            trap.setTrippedAt(ZonedDateTime.now());
                            trap.setTrippedByProcess("HASH_MUTATION");
                            canaryTrapRepository.save(trap);
                        }
                        anyTampered = true;
                    }
                } catch (Exception e) {
                    log.warn("Could not read canary {} for audit: {}", canaryPath, e.getMessage());
                }
            }
        }
        return anyTampered;
    }
}
