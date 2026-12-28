package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;

@Entity
@Table(name = "security_alerts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SecurityAlert {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "folder_id")
    private MonitoredFolder folder;

    @Column(nullable = false, length = 20)
    private String severity; // LOW, ELEVATED, HIGH, CRITICAL

    @Column(name = "threat_level", nullable = false, length = 20)
    private String threatLevel;

    @Column(name = "threat_type", nullable = false, length = 50)
    private String threatType; // MASS_ENCRYPTION, CANARY_TAMPERING, RAPID_RENAME, ENTROPY_SPIKE

    @Column(name = "confidence_score", nullable = false)
    private Double confidenceScore;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "ACTIVE"; // ACTIVE, MITIGATED, RESOLVED, FALSE_POSITIVE

    @Column(name = "process_id")
    private Integer processId;

    @Column(name = "process_name", length = 255)
    private String processName;

    @Column(name = "affected_files_count")
    @Builder.Default
    private Integer affectedFilesCount = 0;

    @Column(name = "details_json", columnDefinition = "TEXT")
    private String detailsJson;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @Column(name = "resolved_at")
    private ZonedDateTime resolvedAt;
}
