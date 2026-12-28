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
public class IncidentDto {
    private Long id;
    private String incidentNumber;
    private Long alertId;
    private String alertThreatType;
    private String status;
    private Integer totalFilesAffected;
    private Integer totalFilesRecovered;
    private String attackVector;
    private Integer processId;
    private String processName;
    private Boolean processKilled;
    private Boolean isolationApplied;
    private String recoveryStatus;
    private ZonedDateTime containmentTimestamp;
    private ZonedDateTime recoveryTimestamp;
}
