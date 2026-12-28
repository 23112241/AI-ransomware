package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.MonitoredFolderDto.*;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import com.cyberarmor.ransomguard.exception.AppException;
import com.cyberarmor.ransomguard.exception.ResourceNotFoundException;
import com.cyberarmor.ransomguard.repository.CanaryTrapRepository;
import com.cyberarmor.ransomguard.repository.MonitoredFolderRepository;
import com.cyberarmor.ransomguard.service.AuditLogService;
import com.cyberarmor.ransomguard.service.CanaryTrapService;
import com.cyberarmor.ransomguard.service.FileWatcherService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/folders")
@RequiredArgsConstructor
@Tag(name = "Monitored Folders", description = "Management of monitored directories, recursive tree watches, and canary traps")
public class MonitoredFolderController {

    private final MonitoredFolderRepository folderRepository;
    private final CanaryTrapRepository canaryTrapRepository;
    private final FileWatcherService fileWatcherService;
    private final CanaryTrapService canaryTrapService;
    private final AuditLogService auditLogService;

    @GetMapping
    @Operation(summary = "Get list of all registered monitored folders")
    public ResponseEntity<List<Response>> getAllFolders() {
        List<Response> responses = folderRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Register a new folder for real-time monitoring")
    public ResponseEntity<Response> createFolder(@Valid @RequestBody CreateRequest request) {
        Path path = Paths.get(request.getFolderPath()).toAbsolutePath().normalize();
        String normalizedPath = path.toString();

        if (folderRepository.findByFolderPath(normalizedPath).isPresent()) {
            throw new AppException("Folder is already monitored: " + normalizedPath);
        }

        try {
            if (!Files.exists(path)) {
                Files.createDirectories(path);
            }
        } catch (Exception e) {
            throw new AppException("Failed to initialize directory on disk: " + e.getMessage());
        }

        MonitoredFolder folder = MonitoredFolder.builder()
                .folderPath(normalizedPath)
                .aliasName(request.getAliasName())
                .isActive(true)
                .isIsolated(false)
                .canaryEnabled(request.getCanaryEnabled() != null ? request.getCanaryEnabled() : true)
                .fileCount(0)
                .totalSizeBytes(0L)
                .lastScannedAt(ZonedDateTime.now())
                .build();

        MonitoredFolder saved = folderRepository.save(folder);
        fileWatcherService.startWatching(saved);

        auditLogService.logAction("ADMIN", "FOLDER_REGISTER", "CONFIG", 
                "Added monitored folder: " + saved.getAliasName() + " (" + normalizedPath + ")", "127.0.0.1");

        return ResponseEntity.ok(mapToResponse(saved));
    }

    @PutMapping("/{id}/toggle")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECOPS')")
    @Operation(summary = "Toggle active/pause state of file monitoring")
    public ResponseEntity<Response> toggleActiveState(@PathVariable Long id) {
        MonitoredFolder folder = folderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("MonitoredFolder", "id", id));

        boolean newState = !folder.getIsActive();
        folder.setIsActive(newState);
        MonitoredFolder saved = folderRepository.save(folder);

        if (newState) {
            fileWatcherService.startWatching(saved);
        } else {
            fileWatcherService.stopWatching(saved.getId());
        }

        auditLogService.logAction("ADMIN", "FOLDER_TOGGLE", "CONFIG", 
                "Toggled monitor state to " + newState + " for folder " + folder.getAliasName(), "127.0.0.1");

        return ResponseEntity.ok(mapToResponse(saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Remove folder from monitoring")
    public ResponseEntity<Void> deleteFolder(@PathVariable Long id) {
        MonitoredFolder folder = folderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("MonitoredFolder", "id", id));

        fileWatcherService.stopWatching(folder.getId());
        folderRepository.delete(folder);

        auditLogService.logAction("ADMIN", "FOLDER_DELETE", "CONFIG", 
                "Removed monitored folder: " + folder.getAliasName(), "127.0.0.1");

        return ResponseEntity.noContent().build();
    }

    private Response mapToResponse(MonitoredFolder folder) {
        int trippedCount = (int) canaryTrapRepository.findByFolder(folder).stream()
                .filter(c -> Boolean.TRUE.equals(c.getIsTripped()))
                .count();

        return Response.builder()
                .id(folder.getId())
                .folderPath(folder.getFolderPath())
                .aliasName(folder.getAliasName())
                .isActive(folder.getIsActive())
                .isIsolated(folder.getIsIsolated())
                .canaryEnabled(folder.getCanaryEnabled())
                .fileCount(folder.getFileCount())
                .totalSizeBytes(folder.getTotalSizeBytes())
                .lastScannedAt(folder.getLastScannedAt())
                .createdAt(folder.getCreatedAt())
                .canaryTrippedCount(trippedCount)
                .build();
    }
}
