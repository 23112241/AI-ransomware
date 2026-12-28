package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;

@Entity
@Table(name = "backup_jobs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BackupJob {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "job_name", nullable = false, length = 100)
    private String jobName;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "folder_id", nullable = false)
    private MonitoredFolder folder;

    @Column(nullable = false, length = 30)
    private String status; // IN_PROGRESS, COMPLETED, FAILED

    @Column(name = "files_backed_up")
    @Builder.Default
    private Integer filesBackedUp = 0;

    @Column(name = "total_bytes_processed")
    @Builder.Default
    private Long totalBytesProcessed = 0L;

    @Column(columnDefinition = "TEXT")
    private String message;

    @CreationTimestamp
    @Column(name = "started_at", updatable = false)
    private ZonedDateTime startedAt;

    @Column(name = "completed_at")
    private ZonedDateTime completedAt;
}
