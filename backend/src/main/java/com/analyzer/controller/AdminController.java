package com.analyzer.controller;

import com.analyzer.entity.Analysis;
import com.analyzer.entity.Resume;
import com.analyzer.entity.User;
import com.analyzer.repository.AnalysisRepository;
import com.analyzer.repository.ResumeRepository;
import com.analyzer.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private AnalysisRepository analysisRepository;

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        try {
            List<User> users = userRepository.findAll();
            List<Resume> resumes = resumeRepository.findAll();
            List<Analysis> analyses = analysisRepository.findAll();

            long totalUsers = users.size();
            long totalResumes = resumes.size();
            long totalAnalyses = analyses.size();

            int averageAtsScore = 0;
            if (totalAnalyses > 0) {
                int sum = analyses.stream().mapToInt(Analysis::getAtsScore).sum();
                averageAtsScore = Math.round((float) sum / totalAnalyses);
            }

            Map<String, Integer> atsDistribution = new HashMap<>();
            atsDistribution.put("green", 0);
            atsDistribution.put("yellow", 0);
            atsDistribution.put("red", 0);

            for (Analysis a : analyses) {
                int s = a.getAtsScore();
                if (s >= 80) atsDistribution.put("green", atsDistribution.get("green") + 1);
                else if (s >= 50) atsDistribution.put("yellow", atsDistribution.get("yellow") + 1);
                else atsDistribution.put("red", atsDistribution.get("red") + 1);
            }

            // Extract missing skill frequency
            Map<String, Integer> skillCounts = new HashMap<>();
            Pattern skillPattern = Pattern.compile("\"([^\"]+)\"");

            for (Analysis a : analyses) {
                String missingSkillsJson = a.getMissingSkills();
                if (missingSkillsJson != null && !missingSkillsJson.isBlank()) {
                    Matcher m = skillPattern.matcher(missingSkillsJson);
                    while (m.find()) {
                        String skill = m.group(1);
                        // Skip punctuation/brackets
                        if (!skill.equals("[") && !skill.equals("]") && !skill.equals(",")) {
                            skillCounts.put(skill, skillCounts.getOrDefault(skill, 0) + 1);
                        }
                    }
                }
            }

            List<Map<String, Object>> skillFrequency = new ArrayList<>();
            skillCounts.entrySet().stream()
                    .sorted((e1, e2) -> e2.getValue().compareTo(e1.getValue()))
                    .limit(10)
                    .forEach(entry -> {
                        Map<String, Object> item = new HashMap<>();
                        item.put("name", entry.getKey());
                        item.put("count", entry.getValue());
                        skillFrequency.add(item);
                    });

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalUsers", totalUsers);
            stats.put("totalResumes", totalResumes);
            stats.put("totalAnalyses", totalAnalyses);
            stats.put("averageAtsScore", averageAtsScore);
            stats.put("atsDistribution", atsDistribution);
            stats.put("skillFrequency", skillFrequency);

            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to retrieve admin stats", "details", e.getMessage()));
        }
    }

    @GetMapping("/users")
    public ResponseEntity<?> getUsers() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> safeUsers = new ArrayList<>();

        for (User u : users) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("email", u.getEmail());
            map.put("name", u.getName());
            map.put("role", u.getRole());
            map.put("createdAt", u.getCreatedAt().toString());
            safeUsers.add(map);
        }

        return ResponseEntity.ok(safeUsers);
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable String id) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User u = userOpt.get();
        if (u.getRole().equals("admin")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Cannot delete an administrator account"));
        }

        userRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "User and all associated records deleted successfully"));
    }

    @GetMapping("/resumes")
    public ResponseEntity<?> getResumes() {
        List<Resume> resumes = resumeRepository.findAll();
        List<Map<String, Object>> list = new ArrayList<>();

        for (Resume r : resumes) {
            Optional<User> userOpt = userRepository.findById(r.getUserId());
            Map<String, Object> map = new HashMap<>();
            map.put("id", r.getId());
            map.put("fileName", r.getFileName());
            map.put("fileSize", r.getFileSize());
            map.put("uploadedAt", r.getUploadedAt().toString());
            map.put("ownerEmail", userOpt.isPresent() ? userOpt.get().getEmail() : "Unknown User");
            map.put("ownerName", userOpt.isPresent() ? userOpt.get().getName() : "Unknown User");
            list.add(map);
        }

        return ResponseEntity.ok(list);
    }
}
