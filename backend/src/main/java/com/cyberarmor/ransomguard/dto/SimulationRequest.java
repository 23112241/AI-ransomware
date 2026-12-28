package com.cyberarmor.ransomguard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

public class SimulationRequest {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttackSimulateRequest {
        private Long folderId;
        private String scenario; // RAPID_BURST_ENCRYPTION, CANARY_TRIPWIRE, MASS_RENAME, BENIGN_ACTIVITY
        private Integer intensity; // Number of test files to target (e.g. 5, 20, 50)
        private String extension; // e.g. .locked, .wnry
        private Boolean createTestFilesIfEmpty;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SimulationResult {
        private String scenario;
        private String status; // SUCCESS, INTERCEPTED_BY_AI, CONTAINED, PROCESS_KILLED
        private Integer targetFilesCount;
        private Integer modifiedFilesCount;
        private Integer canaryFilesTampered;
        private Boolean wasIntercepted;
        private Long incidentId;
        private Long alertId;
        private Double aiConfidence;
        private String details;
        private List<String> affectedFilenames;
    }
}
