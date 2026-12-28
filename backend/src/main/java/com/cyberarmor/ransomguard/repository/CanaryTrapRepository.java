package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.CanaryTrap;
import com.cyberarmor.ransomguard.entity.MonitoredFolder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CanaryTrapRepository extends JpaRepository<CanaryTrap, Long> {
    List<CanaryTrap> findByFolder(MonitoredFolder folder);
    Optional<CanaryTrap> findByFolderAndRelativePath(MonitoredFolder folder, String relativePath);
    List<CanaryTrap> findByIsTrippedTrue();
}
