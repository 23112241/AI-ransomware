package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;

@Entity
@Table(name = "incidents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Incident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "incident_number", nullable = false, unique = true, length = 50)
    private String incidentNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "alert_id")
    private SecurityAlert alert;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "CONTAINED"; // CONTAINED, RECOVERING, RECOVERED, CLOSED

    @Column(name = "total_files_affected")
    @Builder.Default
    private Integer totalFilesAffected = 0;

    @Column(name = "total_files_recovered")
    @Builder.Default
    private Integer totalFilesRecovered = 0;

    @Column(name = "attack_vector", length = 100)
    private String attackVector;

    @Column(name = "process_id")
    private Integer processId;

    @Column(name = "process_name", length = 255)
    private String processName;

    @Column(name = "process_killed")
    @Builder.Default
    private Boolean processKilled = false;

    @Column(name = "isolation_applied")
    @Builder.Default
    private Boolean isolationApplied = false;

    @Column(name = "recovery_status", length = 30)
    @Builder.Default
    private String recoveryStatus = "PENDING"; // PENDING, IN_PROGRESS, COMPLETED, FAILED

    @CreationTimestamp
    @Column(name = "containment_timestamp", updatable = false)
    private ZonedDateTime containmentTimestamp;

    @Column(name = "recovery_timestamp")
    private ZonedDateTime recoveryTimestamp;
}
