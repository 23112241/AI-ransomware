package com.cyberarmor.ransomguard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.ZonedDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertDto {
    private Long id;
    private Long folderId;
    private String folderPath;
    private String folderAlias;
    private String severity;
    private String threatLevel;
    private String threatType;
    private Double confidenceScore;
    private String status;
    private Integer processId;
    private String processName;
    private Integer affectedFilesCount;
    private String detailsJson;
    private ZonedDateTime createdAt;
    private ZonedDateTime resolvedAt;
}
