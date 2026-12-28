package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;

@Entity
@Table(name = "monitored_folders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonitoredFolder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "folder_path", nullable = false, unique = true, length = 500)
    private String folderPath;

    @Column(name = "alias_name", nullable = false, length = 100)
    private String aliasName;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "is_isolated", nullable = false)
    @Builder.Default
    private Boolean isIsolated = false;

    @Column(name = "canary_enabled", nullable = false)
    @Builder.Default
    private Boolean canaryEnabled = true;

    @Column(name = "file_count")
    @Builder.Default
    private Integer fileCount = 0;

    @Column(name = "total_size_bytes")
    @Builder.Default
    private Long totalSizeBytes = 0L;

    @Column(name = "last_scanned_at")
    private ZonedDateTime lastScannedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;
}
