package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.BackupSnapshotDto.*;
import com.cyberarmor.ransomguard.service.BackupAndRecoveryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Backup & Recovery", description = "Immutable snapshot vault, versioned rollback, and auto-recovery operations")
public class BackupRecoveryController {

    private final BackupAndRecoveryService backupAndRecoveryService;

    @PostMapping("/backups/create")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Manually trigger an immutable snapshot backup")
    public ResponseEntity<SnapshotResponse> createSnapshot(@RequestBody TriggerRequest request) {
        return ResponseEntity.ok(backupAndRecoveryService.createSnapshot(request.getFolderId(), request.getSnapshotTag()));
    }

    @GetMapping("/backups")
    @Operation(summary = "Get all backup snapshots")
    public ResponseEntity<List<SnapshotResponse>> getAllSnapshots(@RequestParam(required = false) Long folderId) {
        if (folderId != null) {
            return ResponseEntity.ok(backupAndRecoveryService.getSnapshotsForFolder(folderId));
        }
        return ResponseEntity.ok(backupAndRecoveryService.getAllSnapshots());
    }

    @PostMapping("/recovery/rollback")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Execute automated recovery and rollback for an incident")
    public ResponseEntity<RecoveryResponse> triggerRollback(@RequestBody RecoveryRequest request) {
        return ResponseEntity.ok(backupAndRecoveryService.recoverFromRansomware(request.getIncidentId(), request.getTargetSnapshotId()));
    }
}
