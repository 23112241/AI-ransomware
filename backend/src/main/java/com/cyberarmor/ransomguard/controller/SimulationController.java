package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.SimulationRequest.*;
import com.cyberarmor.ransomguard.service.AuditLogService;
import com.cyberarmor.ransomguard.service.SimulationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/simulation")
@RequiredArgsConstructor
@Tag(name = "Attack Sandbox Simulator", description = "Execute controlled ransomware and benign activity simulations for live demonstration")
public class SimulationController {

    private final SimulationService simulationService;
    private final AuditLogService auditLogService;

    @PostMapping("/run")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Run a live ransomware attack simulation in a test sandbox")
    public ResponseEntity<SimulationResult> executeSimulation(@RequestBody AttackSimulateRequest request) {
        SimulationResult result = simulationService.runSimulation(request);
        auditLogService.logAction("SECOPS", "ATTACK_SIMULATION", "DETECTION",
                "Simulated scenario: " + request.getScenario() + " with result: " + result.getStatus(), "127.0.0.1");
        return ResponseEntity.ok(result);
    }
}
