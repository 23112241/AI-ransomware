package com.cyberarmor.ransomguard.controller;

import com.cyberarmor.ransomguard.dto.AuthResponses.UserDto;
import com.cyberarmor.ransomguard.entity.SystemConfig;
import com.cyberarmor.ransomguard.entity.User;
import com.cyberarmor.ransomguard.repository.SystemConfigRepository;
import com.cyberarmor.ransomguard.service.AuthService;
import com.cyberarmor.ransomguard.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin Operations", description = "User administration, security parameters, and system governance")
public class AdminController {

    private final UserService userService;
    private final AuthService authService;
    private final SystemConfigRepository systemConfigRepository;

    @GetMapping("/users")
    @Operation(summary = "Get list of all users")
    public ResponseEntity<List<UserDto>> getAllUsers() {
        List<UserDto> users = userService.getAllUsers().stream()
                .map(authService::mapToDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(users);
    }

    @PutMapping("/users/{id}/status")
    @Operation(summary = "Activate or deactivate user account")
    public ResponseEntity<UserDto> updateUserStatus(@PathVariable Long id, @RequestParam Boolean active) {
        User updated = userService.updateUserStatus(id, active);
        return ResponseEntity.ok(authService.mapToDto(updated));
    }

    @PutMapping("/users/{id}/role")
    @Operation(summary = "Update user role (ROLE_ADMIN, ROLE_SECOPS, ROLE_USER)")
    public ResponseEntity<UserDto> updateUserRole(@PathVariable Long id, @RequestParam String role) {
        User updated = userService.updateUserRole(id, role);
        return ResponseEntity.ok(authService.mapToDto(updated));
    }

    @GetMapping("/config")
    @Operation(summary = "Get system security configuration parameters")
    public ResponseEntity<List<SystemConfig>> getConfigs() {
        return ResponseEntity.ok(systemConfigRepository.findAll());
    }

    @PutMapping("/config/{key}")
    @Operation(summary = "Update system security parameter")
    public ResponseEntity<SystemConfig> updateConfig(@PathVariable String key, @RequestParam String value) {
        SystemConfig config = systemConfigRepository.findByConfigKey(key)
                .orElse(SystemConfig.builder().configKey(key).build());
        config.setConfigValue(value);
        return ResponseEntity.ok(systemConfigRepository.save(config));
    }

    @GetMapping("/system-health")
    @Operation(summary = "Get detailed backend engine health & runtime diagnostics")
    public ResponseEntity<Map<String, Object>> getSystemHealth() {
        Runtime runtime = Runtime.getRuntime();
        Map<String, Object> health = new HashMap<>();
        health.put("status", "UP");
        health.put("javaVersion", System.getProperty("java.version"));
        health.put("osName", System.getProperty("os.name"));
        health.put("availableProcessors", runtime.availableProcessors());
        health.put("freeMemoryMB", runtime.freeMemory() / (1024 * 1024));
        health.put("totalMemoryMB", runtime.totalMemory() / (1024 * 1024));
        health.put("maxMemoryMB", runtime.maxMemory() / (1024 * 1024));
        return ResponseEntity.ok(health);
    }
}
