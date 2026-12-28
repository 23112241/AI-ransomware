package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.BackupJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BackupJobRepository extends JpaRepository<BackupJob, Long> {
    List<BackupJob> findAllByOrderByStartedAtDesc();
}
