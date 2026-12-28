package com.cyberarmor.ransomguard.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.ZonedDateTime;

public class MonitoredFolderDto {

    @Data
    public static class CreateRequest {
        @NotBlank(message = "Folder path is required")
        private String folderPath;

        @NotBlank(message = "Alias name is required")
        private String aliasName;

        private Boolean canaryEnabled = true;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String folderPath;
        private String aliasName;
        private Boolean isActive;
        private Boolean isIsolated;
        private Boolean canaryEnabled;
        private Integer fileCount;
        private Long totalSizeBytes;
        private ZonedDateTime lastScannedAt;
        private ZonedDateTime createdAt;
        private Integer canaryTrippedCount;
    }
}
