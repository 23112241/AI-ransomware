package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;

@Entity
@Table(name = "canary_traps")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CanaryTrap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "folder_id", nullable = false)
    private MonitoredFolder folder;

    @Column(name = "relative_path", nullable = false, length = 500)
    private String relativePath;

    @Column(name = "file_hash", nullable = false, length = 64)
    private String fileHash;

    @Column(name = "is_tripped", nullable = false)
    @Builder.Default
    private Boolean isTripped = false;

    @Column(name = "tripped_at")
    private ZonedDateTime trippedAt;

    @Column(name = "tripped_by_process", length = 255)
    private String trippedByProcess;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;
}
