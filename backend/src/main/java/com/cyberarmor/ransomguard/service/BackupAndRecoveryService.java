package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.BackupSnapshotDto.*;
import com.cyberarmor.ransomguard.entity.*;
import com.cyberarmor.ransomguard.exception.AppException;
import com.cyberarmor.ransomguard.exception.ResourceNotFoundException;
import com.cyberarmor.ransomguard.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.digest.DigestUtils;
import org.apache.commons.io.FileUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.io.InputStream;
import java.nio.file.*;
import java.time.ZonedDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class BackupAndRecoveryService {

    private final FileSnapshotRepository snapshotRepository;
    private final SnapshotFileEntryRepository fileEntryRepository;
    private final BackupJobRepository backupJobRepository;
    private final MonitoredFolderRepository folderRepository;
    private final IncidentRepository incidentRepository;
    private final EntropyCalculator entropyCalculator;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;

    @Value("${ransomguard.backup.vault-directory:./.vault_store}")
    private String vaultBaseDirectory;

    private static final Set<String> RANSOM_EXTENSIONS = Set.of(
            ".locked", ".crypto", ".enc", ".wnry", ".crypted", ".darkness", ".vault", ".aes", ".ransom"
    );

    private static final Set<String> RANSOM_NOTE_PATTERNS = Set.of(
            "how_to_decrypt", "readme_decrypt", "decrypt_files", "restore_files", "ransom_note"
    );

    /**
     * Creates an immutable snapshot of a monitored directory.
     */
    @Transactional
    public SnapshotResponse createSnapshot(Long folderId, String customTag) {
        MonitoredFolder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new ResourceNotFoundException("MonitoredFolder", "id", folderId));

        Path rootPath = Paths.get(folder.getFolderPath());
        if (!Files.exists(rootPath) || !Files.isDirectory(rootPath)) {
            throw new AppException("Folder does not exist on disk: " + folder.getFolderPath());
        }

        String tag = (customTag != null && !customTag.isBlank()) 
                ? customTag 
                : "SNAP_" + folder.getId() + "_" + System.currentTimeMillis();

        Path vaultPath = Paths.get(vaultBaseDirectory, "folder_" + folder.getId(), tag);
        try {
            Files.createDirectories(vaultPath);
        } catch (Exception e) {
            throw new AppException("Failed to initialize vault directory: " + e.getMessage());
        }

        BackupJob job = BackupJob.builder()
                .jobName("SNAPSHOT_" + tag)
                .folder(folder)
                .status("IN_PROGRESS")
                .filesBackedUp(0)
                .totalBytesProcessed(0L)
                .build();
        job = backupJobRepository.save(job);

        try {
            List<Path> fileList;
            try (Stream<Path> stream = Files.walk(rootPath)) {
                fileList = stream
                        .filter(Files::isRegularFile)
                        .filter(p -> !p.getFileName().toString().startsWith(".canary"))
                        .filter(p -> !p.getFileName().toString().startsWith(".quarantine"))
                        .collect(Collectors.toList());
            }

            long totalBytes = 0L;
            int fileCount = 0;
            StringBuilder combinedHashes = new StringBuilder();
            List<SnapshotFileEntry> entries = new ArrayList<>();

            FileSnapshot snapshot = FileSnapshot.builder()
                    .folder(folder)
                    .snapshotTag(tag)
                    .storageVaultPath(vaultPath.toAbsolutePath().toString())
                    .checksumSha256("TEMP")
                    .isPristine(true)
                    .build();
            snapshot = snapshotRepository.save(snapshot);

            for (Path file : fileList) {
                Path relative = rootPath.relativize(file);
                Path targetVaultFile = vaultPath.resolve(relative);
                Files.createDirectories(targetVaultFile.getParent());
                Files.copy(file, targetVaultFile, StandardCopyOption.REPLACE_EXISTING);

                long size = Files.size(file);
                totalBytes += size;
                fileCount++;

                String hash;
                try (InputStream is = Files.newInputStream(file)) {
                    hash = DigestUtils.sha256Hex(is);
                }
                combinedHashes.append(hash);

                double entropy = entropyCalculator.calculateFileEntropy(file);
                String mimeType = Files.probeContentType(file);

                SnapshotFileEntry entry = SnapshotFileEntry.builder()
                        .snapshot(snapshot)
                        .relativePath(relative.toString())
                        .originalSize(size)
                        .sha256Hash(hash)
                        .entropyScore(entropy)
                        .mimeType(mimeType != null ? mimeType : "application/octet-stream")
                        .build();
                entries.add(entry);
            }

            fileEntryRepository.saveAll(entries);

            String globalChecksum = DigestUtils.sha256Hex(combinedHashes.toString());
            snapshot.setTotalFiles(fileCount);
            snapshot.setTotalSizeBytes(totalBytes);
            snapshot.setChecksumSha256(globalChecksum);
            snapshot = snapshotRepository.save(snapshot);

            // Update folder stats
            folder.setFileCount(fileCount);
            folder.setTotalSizeBytes(totalBytes);
            folder.setLastScannedAt(ZonedDateTime.now());
            folderRepository.save(folder);

            job.setStatus("COMPLETED");
            job.setFilesBackedUp(fileCount);
            job.setTotalBytesProcessed(totalBytes);
            job.setCompletedAt(ZonedDateTime.now());
            job.setMessage("Snapshot created successfully.");
            backupJobRepository.save(job);

            auditLogService.logAction("SYSTEM", "SNAPSHOT_CREATE", "BACKUP", 
                    "Snapshot " + tag + " created for " + folder.getAliasName() + " (" + fileCount + " files)", "127.0.0.1");

            return mapToSnapshotResponse(snapshot, entries);
        } catch (Exception e) {
            log.error("Snapshot creation failed: {}", e.getMessage(), e);
            job.setStatus("FAILED");
            job.setMessage("Error: " + e.getMessage());
            job.setCompletedAt(ZonedDateTime.now());
            backupJobRepository.save(job);
            throw new AppException("Failed to create snapshot: " + e.getMessage());
        }
    }

    /**
     * Executes the automatic recovery and rollback pipeline for an infected folder/incident.
     */
    @Transactional
    public RecoveryResponse recoverFromRansomware(Long incidentId, Long targetSnapshotId) {
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new ResourceNotFoundException("Incident", "id", incidentId));

        SecurityAlert alert = incident.getAlert();
        MonitoredFolder folder = (alert != null && alert.getFolder() != null) 
                ? alert.getFolder() 
                : folderRepository.findAll().stream().findFirst().orElseThrow(() -> new AppException("No monitored folder found"));

        // Locate pristine snapshot
        FileSnapshot snapshot;
        if (targetSnapshotId != null) {
            snapshot = snapshotRepository.findById(targetSnapshotId)
                    .orElseThrow(() -> new ResourceNotFoundException("FileSnapshot", "id", targetSnapshotId));
        } else {
            snapshot = snapshotRepository.findTopByFolderAndIsPristineTrueOrderByCreatedAtDesc(folder)
                    .orElseThrow(() -> new AppException("No pristine backup snapshot available for folder: " + folder.getAliasName()));
        }

        Path targetRoot = Paths.get(folder.getFolderPath());
        Path vaultRoot = Paths.get(snapshot.getStorageVaultPath());

        if (!Files.exists(vaultRoot)) {
            throw new AppException("Snapshot vault path not found on disk: " + vaultRoot);
        }

        incident.setStatus("RECOVERING");
        incident.setRecoveryStatus("IN_PROGRESS");
        incidentRepository.save(incident);

        int quarantinedCount = 0;
        int restoredCount = 0;
        long bytesRestored = 0L;

        try {
            // 1. Scan and Quarantine/Purge encrypted files and ransom notes
            Path quarantineDir = targetRoot.resolve(".quarantine_" + System.currentTimeMillis());
            Files.createDirectories(quarantineDir);

            List<Path> currentFiles;
            try (Stream<Path> stream = Files.walk(targetRoot)) {
                currentFiles = stream
                        .filter(Files::isRegularFile)
                        .filter(p -> !p.startsWith(quarantineDir))
                        .filter(p -> !p.getFileName().toString().startsWith(".canary"))
                        .collect(Collectors.toList());
            }

            for (Path file : currentFiles) {
                String fileName = file.getFileName().toString().toLowerCase();
                boolean isRansomExt = RANSOM_EXTENSIONS.stream().anyMatch(fileName::endsWith);
                boolean isRansomNote = RANSOM_NOTE_PATTERNS.stream().anyMatch(fileName::contains);
                double entropy = entropyCalculator.calculateFileEntropy(file);

                if (isRansomExt || isRansomNote || entropy >= 7.6) {
                    Path dest = quarantineDir.resolve(file.getFileName().toString());
                    Files.move(file, dest, StandardCopyOption.REPLACE_EXISTING);
                    quarantinedCount++;
                    log.info("Quarantined compromised file: {}", file.getFileName());
                }
            }

            // 2. Restore pristine copies from Vault
            List<SnapshotFileEntry> entries = fileEntryRepository.findBySnapshot(snapshot);
            for (SnapshotFileEntry entry : entries) {
                Path sourceVaultFile = vaultRoot.resolve(entry.getRelativePath());
                Path destRealFile = targetRoot.resolve(entry.getRelativePath());

                if (Files.exists(sourceVaultFile)) {
                    Files.createDirectories(destRealFile.getParent());
                    Files.copy(sourceVaultFile, destRealFile, StandardCopyOption.REPLACE_EXISTING);
                    restoredCount++;
                    bytesRestored += Files.size(destRealFile);
                }
            }

            // 3. Lift folder isolation
            folder.setIsIsolated(false);
            folder.setLastScannedAt(ZonedDateTime.now());
            folderRepository.save(folder);

            // 4. Update Incident & Alert Status
            incident.setStatus("RECOVERED");
            incident.setRecoveryStatus("COMPLETED");
            incident.setTotalFilesRecovered(restoredCount);
            incident.setRecoveryTimestamp(ZonedDateTime.now());
            incidentRepository.save(incident);

            if (alert != null) {
                alert.setStatus("RESOLVED");
                alert.setResolvedAt(ZonedDateTime.now());
            }

            auditLogService.logAction("SYSTEM", "AUTO_RECOVERY", "RECOVERY",
                    String.format("Recovered incident %s: %d files restored, %d malicious files quarantined.",
                            incident.getIncidentNumber(), restoredCount, quarantinedCount), "127.0.0.1");

            IncidentDto incDto = mapToIncidentDto(incident);
            notificationService.broadcastIncidentUpdate(incDto);

            return RecoveryResponse.builder()
                    .status("SUCCESS")
                    .incidentId(incident.getId())
                    .filesRestored(restoredCount)
                    .filesQuarantined(quarantinedCount)
                    .bytesRestored(bytesRestored)
                    .message("All encrypted files successfully restored from snapshot " + snapshot.getSnapshotTag())
                    .recoveryTimestamp(ZonedDateTime.now())
                    .build();

        } catch (Exception e) {
            log.error("Recovery failed for incident {}: {}", incident.getIncidentNumber(), e.getMessage(), e);
            incident.setRecoveryStatus("FAILED");
            incidentRepository.save(incident);
            throw new AppException("Recovery execution failed: " + e.getMessage());
        }
    }

    public List<SnapshotResponse> getSnapshotsForFolder(Long folderId) {
        MonitoredFolder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new ResourceNotFoundException("MonitoredFolder", "id", folderId));
        return snapshotRepository.findByFolderOrderByCreatedAtDesc(folder).stream()
                .map(s -> mapToSnapshotResponse(s, fileEntryRepository.findBySnapshot(s)))
                .collect(Collectors.toList());
    }

    public List<SnapshotResponse> getAllSnapshots() {
        return snapshotRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(s -> mapToSnapshotResponse(s, null))
                .collect(Collectors.toList());
    }

    private SnapshotResponse mapToSnapshotResponse(FileSnapshot s, List<SnapshotFileEntry> entries) {
        List<SnapshotEntryDto> entryDtos = (entries != null) ? entries.stream()
                .map(e -> SnapshotEntryDto.builder()
                        .id(e.getId())
                        .relativePath(e.getRelativePath())
                        .originalSize(e.getOriginalSize())
                        .sha256Hash(e.getSha256Hash())
                        .entropyScore(e.getEntropyScore())
                        .mimeType(e.getMimeType())
                        .createdAt(e.getCreatedAt())
                        .build())
                .collect(Collectors.toList()) : Collections.emptyList();

        return SnapshotResponse.builder()
                .id(s.getId())
                .folderId(s.getFolder().getId())
                .folderAlias(s.getFolder().getAliasName())
                .folderPath(s.getFolder().getFolderPath())
                .snapshotTag(s.getSnapshotTag())
                .totalFiles(s.getTotalFiles())
                .totalSizeBytes(s.getTotalSizeBytes())
                .checksumSha256(s.getChecksumSha256())
                .isPristine(s.getIsPristine())
                .createdAt(s.getCreatedAt())
                .entries(entryDtos)
                .build();
    }

    private IncidentDto mapToIncidentDto(Incident inc) {
        return IncidentDto.builder()
                .id(inc.getId())
                .incidentNumber(inc.getIncidentNumber())
                .alertId(inc.getAlert() != null ? inc.getAlert().getId() : null)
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
