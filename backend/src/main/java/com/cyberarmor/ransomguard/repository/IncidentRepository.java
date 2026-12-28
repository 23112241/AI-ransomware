package com.cyberarmor.ransomguard.repository;

import com.cyberarmor.ransomguard.entity.Incident;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface IncidentRepository extends JpaRepository<Incident, Long> {
    Optional<Incident> findByIncidentNumber(String incidentNumber);
    List<Incident> findByStatusOrderByContainmentTimestampDesc(String status);
    Page<Incident> findAllByOrderByContainmentTimestampDesc(Pageable pageable);
    long countByStatus(String status);
}
