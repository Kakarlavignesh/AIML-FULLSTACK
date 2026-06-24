package com.resumeiq.backend.repository;

import com.resumeiq.backend.model.AtsReport;
import com.resumeiq.backend.model.Resume;
import com.resumeiq.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AtsReportRepository extends JpaRepository<AtsReport, Long> {
    Optional<AtsReport> findByResume(Resume resume);
    
    @Query("SELECT r FROM AtsReport r WHERE r.resume.user = :user ORDER BY r.analyzedAt DESC")
    List<AtsReport> findByUserOrderByAnalyzedAtDesc(@Param("user") User user);
}
