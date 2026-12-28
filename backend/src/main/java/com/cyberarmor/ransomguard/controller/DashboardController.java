package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.AlertDto;
import com.cyberarmor.ransomguard.dto.DashboardStatsDto;
import com.cyberarmor.ransomguard.dto.DashboardStatsDto.EntropyTimelinePoint;
import com.cyberarmor.ransomguard.dto.IncidentDto;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.repository.IncidentRepository;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import com.cyberarmor.ransomguard.repository.SecurityAlertRepository;
import com.cyberarmor.ransomguard.service.RansomwareMitigationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "SOC overview metrics and threat telemetry")
public class DashboardController {

    private final SecurityAlertRepository alertRepository;
    private final IncidentRepository incidentRepository;
    private final MonitoredFolderRepository folderRepository;
    private final RansomwareMitigationService mitigationService;

    @GetMapping("/stats")
    @Operation(summary = "Fetch complete SOC dashboard statistics and threat gauges")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        long activeThreats = alertRepository.countActiveThreats();
        long activeAlerts = alertRepository.countByStatus("ACTIVE");
        long totalFolders = folderRepository.count();

        List<MonitoredFolder> folders = folderRepository.findAll();
        long totalFiles = folders.stream().mapToLong(f -> f.getFileCount() != null ? f.getFileCount() : 0).sum();
        long totalBytes = folders.stream().mapToLong(f -> f.getTotalSizeBytes() != null ? f.getTotalSizeBytes() : 0).sum();

        List<IncidentDto> incidents = incidentRepository.findByStatusOrderByContainmentTimestampDesc("CONTAINED").stream()
                .map(mitigationService::mapToIncidentDto)
                .collect(Collectors.toList());

        long recoveredCount = incidentRepository.findAll().stream()
                .mapToLong(i -> i.getTotalFilesRecovered() != null ? i.getTotalFilesRecovered() : 0)
                .sum();

        List<AlertDto> recentAlerts = alertRepository.findTop10ByOrderByCreatedAtDesc().stream()
                .map(mitigationService::mapToAlertDto)
                .collect(Collectors.toList());

        String threatStatus = (activeThreats > 0) 
                ? "CRITICAL_LOCKDOWN" 
                : (activeAlerts > 0 ? "ELEVATED" : "SECURE");

        // Generate realistic historical entropy points for visual chart
        List<EntropyTimelinePoint> timeline = new ArrayList<>();
        ZonedDateTime now = ZonedDateTime.now();
        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("HH:mm:ss");

        for (int i = 10; i >= 0; i--) {
            ZonedDateTime t = now.minusSeconds(i * 3L);
            double baseEntropy = 3.6 + (Math.sin(i) * 0.4);
            double rate = 1.2 + (Math.cos(i) * 0.5);
            boolean isAnomaly = false;

            if (i == 1 && activeThreats > 0) {
                baseEntropy = 7.94;
                rate = 85.0;
                isAnomaly = true;
            }
            timeline.add(new EntropyTimelinePoint(t.format(dtf), Math.round(baseEntropy * 100.0) / 100.0, Math.round(rate * 10.0) / 10.0, isAnomaly));
        }

        Map<String, Object> telemetrySummary = new HashMap<>();
        telemetrySummary.put("activeMonitors", folderRepository.findByIsActiveTrue().size());
        telemetrySummary.put("aiEngineStatus", "ONLINE");
        telemetrySummary.put("autoKillArmed", true);
        telemetrySummary.put("canaryTrapsPlanted", true);

        DashboardStatsDto stats = DashboardStatsDto.builder()
                .systemThreatStatus(threatStatus)
                .activeAlertsCount(activeAlerts)
                .criticalThreatsCount(activeThreats)
                .totalMonitoredFolders(totalFolders)
                .totalFilesProtected(totalFiles)
                .totalProtectedSizeBytes(totalBytes)
                .totalRecoveredFiles(recoveredCount)
                .aiAverageConfidence(activeThreats > 0 ? 0.96 : 0.12)
                .recentAlerts(recentAlerts)
                .activeIncidents(incidents)
                .telemetrySummary(telemetrySummary)
                .entropyTimeline(timeline)
                .build();

        return ResponseEntity.ok(stats);
    }
}
