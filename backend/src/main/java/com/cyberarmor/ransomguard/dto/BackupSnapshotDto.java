package com.cyberarmor.ransomguard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.ZonedDateTime;
import java.util.List;

public class BackupSnapshotDto {

    @Data
    public static class TriggerRequest {
        private Long folderId;
        private String snapshotTag;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SnapshotResponse {
        private Long id;
        private Long folderId;
        private String folderAlias;
        private String folderPath;
        private String snapshotTag;
        private Integer totalFiles;
        private Long totalSizeBytes;
        private String checksumSha256;
        private Boolean isPristine;
        private ZonedDateTime createdAt;
        private List<SnapshotEntryDto> entries;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SnapshotEntryDto {
        private Long id;
        private String relativePath;
        private Long originalSize;
        private String sha256Hash;
        private Double entropyScore;
        private String mimeType;
        private ZonedDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecoveryRequest {
        private Long incidentId;
        private Long folderId;
        private Long targetSnapshotId; // Optional, defaults to latest pristine snapshot
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecoveryResponse {
        private String status;
        private Long incidentId;
        private Integer filesRestored;
        private Integer filesQuarantined;
        private Long bytesRestored;
        private String message;
        private ZonedDateTime recoveryTimestamp;
    }
}
