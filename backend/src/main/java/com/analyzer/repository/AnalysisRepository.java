package com.analyzer.repository;

import com.analyzer.entity.Analysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnalysisRepository extends JpaRepository<Analysis, String> {
    List<Analysis> findByUserIdOrderByAnalyzedAtDesc(String userId);
    List<Analysis> findByResumeIdOrderByAnalyzedAtDesc(String resumeId);
}
