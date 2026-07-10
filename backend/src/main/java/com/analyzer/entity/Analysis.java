package com.analyzer.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "analyses")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Analysis {

    @Id
    private String id;

    @Column(nullable = false, name = "resumeId")
    private String resumeId;

    @Column(nullable = false, name = "userId")
    private String userId;

    @Column(nullable = false, name = "atsScore")
    private Integer atsScore;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String strengths;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String weaknesses;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String missingSkills;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String grammarSuggestions;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String projectSuggestions;

    @Column(nullable = false, columnDefinition = "TEXT") // Serialized JSON array
    private String recommendedJobs;

    @Column(columnDefinition = "TEXT", name = "improvedSummary")
    private String improvedSummary;

    @Column(columnDefinition = "TEXT", name = "improvedProjects")
    private String improvedProjects;

    @Column(columnDefinition = "TEXT", name = "improvedSkills")
    private String improvedSkills;

    @Column(columnDefinition = "TEXT", name = "improvedAchievements")
    private String improvedAchievements;

    @Column(columnDefinition = "TEXT", name = "improvedStrengths")
    private String improvedStrengths;

    @Column(columnDefinition = "TEXT", name = "overallFeedback")
    private String overallFeedback;

    @Column(nullable = false, name = "analyzedAt")
    private LocalDateTime analyzedAt;
}
