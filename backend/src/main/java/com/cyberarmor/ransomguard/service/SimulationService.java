package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.dto.AIPredictionDto.PredictionResponse;
import com.cyberarmor.ransomguard.dto.AIPredictionDto.TelemetryPayload;
import com.cyberarmor.ransomguard.dto.SimulationRequest.AttackSimulateRequest;
import com.cyberarmor.ransomguard.dto.SimulationRequest.SimulationResult;
import com.cyberarmor.ransomguard.entity.Incident;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.exception.AppException;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SimulationService {

    private final MonitoredFolderRepository folderRepository;
    private final BackupAndRecoveryService backupAndRecoveryService;
    private final AIServiceClient aiServiceClient;
    private final RansomwareMitigationService mitigationService;
    private final CanaryTrapService canaryTrapService;

    private final SecureRandom random = new SecureRandom();

    /**
     * Executes a controlled, safe attack simulation in a designated sandbox folder.
     */
    public SimulationResult runSimulation(AttackSimulateRequest request) {
        MonitoredFolder folder;
        if (request.getFolderId() != null) {
            folder = folderRepository.findById(request.getFolderId())
                    .orElseThrow(() -> new AppException("Folder not found"));
        } else {
            // Find or create default simulation sandbox folder
            folder = getOrCreateSimulationSandboxFolder();
        }

        Path rootPath = Paths.get(folder.getFolderPath());
        try {
            Files.createDirectories(rootPath);
        } catch (IOException ignored) {}

        // 1. Ensure baseline files & pristine snapshot exist for recovery demonstration
        int count = request.getIntensity() != null ? request.getIntensity() : 5;
        createSampleBaselineFiles(rootPath, count);
        canaryTrapService.deployCanaries(folder);
        
        // Take pristine backup snapshot prior to attack simulation
        backupAndRecoveryService.createSnapshot(folder.getId(), "PRE_SIMULATION_BASELINE");

        String scenario = request.getScenario() != null ? request.getScenario() : "RAPID_BURST_ENCRYPTION";
        List<String> affectedFiles = new ArrayList<>();
        int canaryHit = 0;
        double entropyMean = 3.5;
        double entropyDelta = 0.1;
        double modRate = 1.0;
        int renames = 0;
        double suspRatio = 0.0;

        log.info("Starting attack simulation: Scenario={}, Folder={}", scenario, folder.getAliasName());

        try {
            switch (scenario) {
                case "RAPID_BURST_ENCRYPTION" -> {
                    // Simulate fast encryption: overwrite with high-entropy bytes & append .locked
                    for (int i = 1; i <= count; i++) {
                        Path file = rootPath.resolve("financial_report_Q" + i + ".docx");
                        byte[] encryptedBytes = new byte[8192];
                        random.nextBytes(encryptedBytes); // Pure random bytes -> Entropy ~7.99
                        
                        Path lockedFile = rootPath.resolve("financial_report_Q" + i + ".docx.locked");
                        Files.write(lockedFile, encryptedBytes, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
                        Files.deleteIfExists(file);
                        affectedFiles.add(lockedFile.getFileName().toString());
                    }
                    // Drop ransom note
                    Path ransomNote = rootPath.resolve("HOW_TO_DECRYPT_FILES.txt");
                    Files.writeString(ransomNote, "ALL YOUR FILES ARE ENCRYPTED BY SIMULATED RANSOMGUARD TEST MALWARE.", StandardOpenOption.CREATE);
                    affectedFiles.add(ransomNote.getFileName().toString());

                    entropyMean = 7.96;
                    entropyDelta = 4.3;
                    modRate = count * 15.0;
                    renames = count;
                    suspRatio = 0.95;
                    canaryHit = 1;
                }

                case "CANARY_TRIPWIRE" -> {
                    // Directly tamper with honeypot canary
                    Path canaryPath = rootPath.resolve(".canary_q4_financial_report.xlsx");
                    if (Files.exists(canaryPath)) {
                        Files.writeString(canaryPath, "MODIFIED_BY_ATTACKER_CANARY_TRIPPED", StandardOpenOption.TRUNCATE_EXISTING);
                    }
                    canaryTrapService.tripCanary(folder, ".canary_q4_financial_report.xlsx", "simulated_malware_process");
                    canaryHit = 1;
                    entropyMean = 7.4;
                    entropyDelta = 2.0;
                    modRate = 25.0;
                    renames = 2;
                    suspRatio = 0.5;
                    affectedFiles.add(".canary_q4_financial_report.xlsx");
                }

                case "MASS_RENAME" -> {
                    for (int i = 1; i <= count; i++) {
                        Path file = rootPath.resolve("doc_" + i + ".txt");
                        Path renamed = rootPath.resolve("doc_" + i + ".txt.crypted");
                        Files.writeString(renamed, "Simulated encryption placeholder", StandardOpenOption.CREATE);
                        Files.deleteIfExists(file);
                        affectedFiles.add(renamed.getFileName().toString());
                    }
                    entropyMean = 6.8;
                    entropyDelta = 1.8;
                    modRate = 35.0;
                    renames = count;
                    suspRatio = 1.0;
                }

                case "BENIGN_ACTIVITY" -> {
                    for (int i = 1; i <= count; i++) {
                        Path file = rootPath.resolve("notes_" + i + ".txt");
                        Files.writeString(file, "Normal user typing notes... " + System.currentTimeMillis(), StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
                        affectedFiles.add(file.getFileName().toString());
                    }
                    entropyMean = 3.8;
                    entropyDelta = 0.05;
                    modRate = 2.0;
                    renames = 0;
                    suspRatio = 0.0;
                }
            }

            // 2. Submit to AI Microservice for evaluation
            TelemetryPayload telemetry = TelemetryPayload.builder()
                    .entropyMean(entropyMean)
                    .entropyDelta(entropyDelta)
                    .modificationRate(modRate)
                    .massRenameCount(renames)
                    .suspiciousExtensionRatio(suspRatio)
                    .canaryTouched(canaryHit)
                    .fileTypeDiversityDrop(suspRatio > 0.5 ? 0.85 : 0.05)
                    .processCpuSpike(modRate > 10 ? 82.0 : 10.0)
                    .traversalDepthRate(modRate * 0.5)
                    .processId((int) ProcessHandle.current().pid())
                    .processName("simulation_runner.exe")
                    .folderPath(folder.getFolderPath())
                    .sampleFiles(affectedFiles)
                    .build();

            PredictionResponse aiResponse = aiServiceClient.predict(telemetry);

            Incident incident = null;
            if (aiResponse != null && Boolean.TRUE.equals(aiResponse.getIsRansomware())) {
                // Trigger mitigation & auto recovery
                incident = mitigationService.handleRansomwareDetection(folder, telemetry, aiResponse);
            }

            return SimulationResult.builder()
                    .scenario(scenario)
                    .status(aiResponse != null && aiResponse.getIsRansomware() ? "INTERCEPTED_AND_MITIGATED" : "BENIGN_EVALUATED")
                    .targetFilesCount(count)
                    .modifiedFilesCount(affectedFiles.size())
                    .canaryFilesTampered(canaryHit)
                    .wasIntercepted(aiResponse != null && aiResponse.getIsRansomware())
                    .incidentId(incident != null ? incident.getId() : null)
                    .alertId(incident != null && incident.getAlert() != null ? incident.getAlert().getId() : null)
                    .aiConfidence(aiResponse != null ? aiResponse.getConfidenceScore() : 0.0)
                    .details(aiResponse != null ? String.join("; ", aiResponse.getPrimaryReasons()) : "Evaluation complete")
                    .affectedFilenames(affectedFiles)
                    .build();

        } catch (Exception e) {
            log.error("Simulation run failed: {}", e.getMessage(), e);
            throw new AppException("Simulation execution error: " + e.getMessage());
        }
    }

    private void createSampleBaselineFiles(Path rootPath, int count) {
        try {
            for (int i = 1; i <= count; i++) {
                Path file = rootPath.resolve("financial_report_Q" + i + ".docx");
                if (!Files.exists(file)) {
                    Files.writeString(file, "CyberArmor Enterprise Financial Report Q" + i + " - Confidential Data Analysis.\nRevenue: $12,500,000\nEBITDA: $3,200,000", StandardOpenOption.CREATE);
                }
            }
        } catch (Exception ignored) {}
    }

    private MonitoredFolder getOrCreateSimulationSandboxFolder() {
        String defaultPath = Paths.get(System.getProperty("user.dir"), "sandbox_test_dir").toAbsolutePath().toString();
        return folderRepository.findByFolderPath(defaultPath).orElseGet(() -> {
            MonitoredFolder f = MonitoredFolder.builder()
                    .folderPath(defaultPath)
                    .aliasName("Sandbox Test Environment")
                    .isActive(true)
                    .isIsolated(false)
                    .canaryEnabled(true)
                    .build();
            return folderRepository.save(f);
        });
    }
}
