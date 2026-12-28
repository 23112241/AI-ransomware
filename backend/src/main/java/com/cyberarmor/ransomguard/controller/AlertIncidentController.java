package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.AlertDto;
import com.cyberarmor.ransomguard.dto.IncidentDto;
import com.cyberarmor.ransomguard.entity.Incident;
import com.cyberarmor.ransomguard.entity.SecurityAlert;
import com.cyberarmor.ransomguard.exception.ResourceNotFoundException;
import com.cyberarmor.ransomguard.repository.IncidentRepository;
import com.cyberarmor.ransomguard.repository.SecurityAlertRepository;
import com.cyberarmor.ransomguard.service.AuditLogService;
import com.cyberarmor.ransomguard.service.RansomwareMitigationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Alerts & Incidents", description = "Real-time threat alerts, incident lifecycle tracking, and forensic investigation")
public class AlertIncidentController {

    private final SecurityAlertRepository alertRepository;
    private final IncidentRepository incidentRepository;
    private final RansomwareMitigationService mitigationService;
    private final AuditLogService auditLogService;

    @GetMapping("/alerts")
    @Operation(summary = "Get list of security alerts")
    public ResponseEntity<List<AlertDto>> getAllAlerts(
            @RequestParam(required = false) String status
    ) {
        List<SecurityAlert> alerts;
        if (status != null && !status.isBlank()) {
            alerts = alertRepository.findByStatusOrderByCreatedAtDesc(status);
        } else {
            alerts = alertRepository.findAllByOrderByCreatedAtDesc(Pageable.unpaged()).getContent();
        }
        return ResponseEntity.ok(alerts.stream().map(mitigationService::mapToAlertDto).collect(Collectors.toList()));
    }

    @PutMapping("/alerts/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Mark a security alert as resolved or false positive")
    public ResponseEntity<AlertDto> resolveAlert(@PathVariable Long id, @RequestParam(defaultValue = "RESOLVED") String status) {
        SecurityAlert alert = alertRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SecurityAlert", "id", id));
        alert.setStatus(status);
        alert.setResolvedAt(ZonedDateTime.now());
        SecurityAlert saved = alertRepository.save(alert);

        auditLogService.logAction("SECOPS", "ALERT_RESOLVE", "DETECTION",
                "Alert ID " + id + " updated to status " + status, "127.0.0.1");

        return ResponseEntity.ok(mitigationService::mapToAlertDto.apply(saved));
    }

    @GetMapping("/incidents")
    @Operation(summary = "Get list of security incidents")
    public ResponseEntity<List<IncidentDto>> getAllIncidents(
            @RequestParam(required = false) String status
    ) {
        List<Incident> incidents;
        if (status != null && !status.isBlank()) {
            incidents = incidentRepository.findByStatusOrderByContainmentTimestampDesc(status);
        } else {
            incidents = incidentRepository.findAllByOrderByContainmentTimestampDesc(Pageable.unpaged()).getContent();
        }
        return ResponseEntity.ok(incidents.stream().map(mitigationService::mapToIncidentDto).collect(Collectors.toList()));
    }

    @GetMapping("/incidents/{id}")
    @Operation(summary = "Get details of a specific incident")
    public ResponseEntity<IncidentDto> getIncidentById(@PathVariable Long id) {
        Incident incident = incidentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incident", "id", id));
        return ResponseEntity.ok(mitigationService.mapToIncidentDto(incident));
    }
}
