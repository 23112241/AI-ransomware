package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.FileSnapshot;
import com.cyberarmor.ransomguard.entity.SnapshotFileEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SnapshotFileEntryRepository extends JpaRepository<SnapshotFileEntry, Long> {
    List<SnapshotFileEntry> findBySnapshot(FileSnapshot snapshot);
}
