package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.SecurityAlert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SecurityAlertRepository extends JpaRepository<SecurityAlert, Long> {
    List<SecurityAlert> findByStatusOrderByCreatedAtDesc(String status);
    List<SecurityAlert> findTop10ByOrderByCreatedAtDesc();
    Page<SecurityAlert> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByStatus(String status);
    long countBySeverity(String severity);

    @Query("SELECT COUNT(a) FROM SecurityAlert a WHERE a.threatLevel IN ('HIGH', 'CRITICAL') AND a.status = 'ACTIVE'")
    long countActiveThreats();
}
