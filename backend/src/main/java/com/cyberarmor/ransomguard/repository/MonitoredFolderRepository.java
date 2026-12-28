package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonitoredFolderRepository extends JpaRepository<MonitoredFolder, Long> {
    Optional<MonitoredFolder> findByFolderPath(String folderPath);
    List<MonitoredFolder> findByIsActiveTrue();
}
