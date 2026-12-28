package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.FileSnapshot;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FileSnapshotRepository extends JpaRepository<FileSnapshot, Long> {
    List<FileSnapshot> findByFolderOrderByCreatedAtDesc(MonitoredFolder folder);
    Optional<FileSnapshot> findTopByFolderAndIsPristineTrueOrderByCreatedAtDesc(MonitoredFolder folder);
    List<FileSnapshot> findAllByOrderByCreatedAtDesc();
}
