package com.cyberarmor.ransomguard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsDto {
    private String systemThreatStatus; // SECURE, ELEVATED, CRITICAL_LOCKDOWN
    private Long activeAlertsCount;
    private Long criticalThreatsCount;
    private Long totalMonitoredFolders;
    private Long totalFilesProtected;
    private Long totalProtectedSizeBytes;
    private Long totalRecoveredFiles;
    private Double aiAverageConfidence;
    private List<AlertDto> recentAlerts;
    private List<IncidentDto> activeIncidents;
    private Map<String, Object> telemetrySummary;
    private List<EntropyTimelinePoint> entropyTimeline;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class EntropyTimelinePoint {
        private String timestamp;
        private Double entropy;
        private Double modificationRate;
        private Boolean isAnomaly;
    }
}
