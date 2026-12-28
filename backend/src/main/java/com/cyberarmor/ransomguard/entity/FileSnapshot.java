package com.cyberarmor.ransomguard.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "file_snapshots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FileSnapshot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "folder_id", nullable = false)
    private MonitoredFolder folder;

    @Column(name = "snapshot_tag", nullable = false, length = 100)
    private String snapshotTag;

    @Column(name = "total_files", nullable = false)
    @Builder.Default
    private Integer totalFiles = 0;

    @Column(name = "total_size_bytes", nullable = false)
    @Builder.Default
    private Long totalSizeBytes = 0L;

    @Column(name = "storage_vault_path", nullable = false, length = 500)
    private String storageVaultPath;

    @Column(name = "checksum_sha256", nullable = false, length = 64)
    private String checksumSha256;

    @Column(name = "is_pristine", nullable = false)
    @Builder.Default
    private Boolean isPristine = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @OneToMany(mappedBy = "snapshot", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<SnapshotFileEntry> fileEntries = new ArrayList<>();
}
