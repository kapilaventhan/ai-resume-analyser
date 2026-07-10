package com.analyzer.controller;

import com.analyzer.dto.AnalysisRequest;
import com.analyzer.dto.UploadRequest;
import com.analyzer.entity.Analysis;
import com.analyzer.entity.Resume;
import com.analyzer.repository.AnalysisRepository;
import com.analyzer.repository.ResumeRepository;
import com.analyzer.service.GeminiService;
import com.analyzer.service.PdfService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api")
public class ResumeController {

    @Autowired
    private PdfService pdfService;

    @Autowired
    private GeminiService geminiService;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private AnalysisRepository analysisRepository;

    @PostMapping("/upload")
    public ResponseEntity<?> uploadResume(@Valid @RequestBody UploadRequest request, HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized access"));
        }

        try {
            String extractedText = "";
            if (request.getFileData() != null && !request.getFileData().isBlank()) {
                String mime = request.getFileType() != null ? request.getFileType() : "application/pdf";
                extractedText = pdfService.extractText(request.getFileData(), request.getFileName(), mime);
            } else if (request.getText() != null && !request.getText().isBlank()) {
                extractedText = request.getText();
            } else {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Either fileData (Base64) or pre-extracted text is required"));
            }

            Resume newResume = Resume.builder()
                    .id("resume-" + UUID.randomUUID().toString())
                    .userId(userId)
                    .fileName(request.getFileName())
                    .fileType(request.getFileType() != null ? request.getFileType() : "text/plain")
                    .fileSize(request.getFileSize() != null ? request.getFileSize() : extractedText.getBytes().length)
                    .text(extractedText)
                    .uploadedAt(LocalDateTime.now())
                    .build();

            resumeRepository.save(newResume);
            return ResponseEntity.status(HttpStatus.CREATED).body(newResume);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "System failed to process resume upload: " + e.getMessage()));
        }
    }

    @PostMapping("/analyze")
    public ResponseEntity<?> analyzeResume(@Valid @RequestBody AnalysisRequest request, HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized access"));
        }

        Optional<Resume> resumeOpt = resumeRepository.findById(request.getResumeId());
        if (resumeOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Associated resume not found"));
        }

        Resume resume = resumeOpt.get();
        if (!resume.getUserId().equals(userId) && !httpRequest.getAttribute("userRole").equals("admin")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied: Unauthorized to analyze this resume"));
        }

        try {
            String aiJson = geminiService.analyzeResume(request.getText());
            
            // Extract attributes from JSON for JPA saving
            int score = extractInt(aiJson, "atsScore", 70);
            String summary = extractString(aiJson, "summary", "Resume analyzed successfully.");
            String strengths = extractJsonArray(aiJson, "strengths");
            String weaknesses = extractJsonArray(aiJson, "weaknesses");
            String missingSkills = extractJsonArray(aiJson, "missingSkills");
            String grammar = extractJsonArray(aiJson, "grammarSuggestions");
            String projects = extractJsonArray(aiJson, "projectSuggestions");
            String jobs = extractJsonArray(aiJson, "recommendedJobs");
            
            String improvedSummary = extractString(aiJson, "improvedSummary", "");
            String improvedProjects = extractString(aiJson, "improvedProjects", "");
            String improvedSkills = extractString(aiJson, "improvedSkills", "");
            String improvedAchievements = extractString(aiJson, "improvedAchievements", "");
            String improvedStrengths = extractString(aiJson, "improvedStrengths", "");
            String overallFeedback = extractString(aiJson, "overallFeedback", "");

            Analysis analysis = Analysis.builder()
                    .id("analysis-" + UUID.randomUUID().toString())
                    .resumeId(resume.getId())
                    .userId(userId)
                    .atsScore(score)
                    .summary(summary)
                    .strengths(strengths)
                    .weaknesses(weaknesses)
                    .missingSkills(missingSkills)
                    .grammarSuggestions(grammar)
                    .projectSuggestions(projects)
                    .recommendedJobs(jobs)
                    .improvedSummary(improvedSummary)
                    .improvedProjects(improvedProjects)
                    .improvedSkills(improvedSkills)
                    .improvedAchievements(improvedAchievements)
                    .improvedStrengths(improvedStrengths)
                    .overallFeedback(overallFeedback)
                    .analyzedAt(LocalDateTime.now())
                    .build();

            analysisRepository.save(analysis);
            return ResponseEntity.ok(analysis);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "ATS core processing failed: " + e.getMessage()));
        }
    }

    @GetMapping("/resume/{id}")
    public ResponseEntity<?> getResumeById(@PathVariable String id, HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        Optional<Resume> resumeOpt = resumeRepository.findById(id);
        
        if (resumeOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Resume not found"));
        }

        Resume r = resumeOpt.get();
        if (!r.getUserId().equals(userId) && !httpRequest.getAttribute("userRole").equals("admin")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied: Unauthorized to view this resume"));
        }

        return ResponseEntity.ok(r);
    }

    @GetMapping("/analysis/{id}")
    public ResponseEntity<?> getAnalysisById(@PathVariable String id, HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        Optional<Analysis> analysisOpt = analysisRepository.findById(id);
        
        if (analysisOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Analysis report not found"));
        }

        Analysis a = analysisOpt.get();
        if (!a.getUserId().equals(userId) && !httpRequest.getAttribute("userRole").equals("admin")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied: Unauthorized to view this analysis"));
        }

        return ResponseEntity.ok(a);
    }

    @GetMapping("/history")
    public ResponseEntity<?> getHistory(HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized access"));
        }

        List<Analysis> analyses = analysisRepository.findByUserIdOrderByAnalyzedAtDesc(userId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Analysis a : analyses) {
            Optional<Resume> resumeOpt = resumeRepository.findById(a.getResumeId());
            Map<String, Object> map = new HashMap<>();
            map.put("id", a.getId());
            map.put("resumeId", a.getResumeId());
            map.put("fileName", resumeOpt.isPresent() ? resumeOpt.get().getFileName() : "Deleted Resume");
            map.put("atsScore", a.getAtsScore());
            map.put("analyzedAt", a.getAnalyzedAt().toString());
            result.add(map);
        }

        return ResponseEntity.ok(result);
    }

    @GetMapping("/jobs")
    public ResponseEntity<?> getJobRecommendations(HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized access"));
        }

        List<Analysis> analyses = analysisRepository.findByUserIdOrderByAnalyzedAtDesc(userId);
        if (analyses.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        // Return recommended jobs from latest analysis
        return ResponseEntity.ok(analyses.get(0).getRecommendedJobs());
    }

    @DeleteMapping("/history/{id}")
    public ResponseEntity<?> deleteHistory(@PathVariable String id, HttpServletRequest httpRequest) {
        String userId = (String) httpRequest.getAttribute("userId");
        String role = (String) httpRequest.getAttribute("userRole");

        // Try deleting by analysis ID
        Optional<Analysis> analysisOpt = analysisRepository.findById(id);
        if (analysisOpt.isPresent()) {
            Analysis a = analysisOpt.get();
            if (!a.getUserId().equals(userId) && !role.equals("admin")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unauthorized deletion attempt"));
            }
            resumeRepository.deleteById(a.getResumeId()); // Deletes resume, cascades to analysis via database setup
            return ResponseEntity.ok(Map.of("message", "Analysis and resume history deleted successfully"));
        }

        // Try deleting by resume ID directly
        Optional<Resume> resumeOpt = resumeRepository.findById(id);
        if (resumeOpt.isPresent()) {
            Resume r = resumeOpt.get();
            if (!r.getUserId().equals(userId) && !role.equals("admin")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unauthorized deletion attempt"));
            }
            resumeRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Resume history deleted successfully"));
        }

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Record history item not found with provided ID"));
    }

    /* ==========================================================================
       ROBUST REGEX JSON PARSING UTILITIES
       ========================================================================== */

    private int extractInt(String json, String key, int def) {
        Pattern pattern = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)");
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? Integer.parseInt(matcher.group(1)) : def;
    }

    private String extractString(String json, String key, String def) {
        Pattern pattern = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"");
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? matcher.group(1) : def;
    }

    private String extractJsonArray(String json, String key) {
        // Matches the array start [ to end ] for the specified key
        Pattern pattern = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\[[^\\]]*\\])");
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? matcher.group(1) : "[]";
    }
}
