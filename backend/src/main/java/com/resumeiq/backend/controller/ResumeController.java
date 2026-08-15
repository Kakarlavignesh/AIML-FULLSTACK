package com.resumeiq.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumeiq.backend.model.AtsReport;
import com.resumeiq.backend.model.Resume;
import com.resumeiq.backend.model.User;
import com.resumeiq.backend.repository.AtsReportRepository;
import com.resumeiq.backend.repository.ResumeRepository;
import com.resumeiq.backend.repository.UserRepository;
import com.resumeiq.backend.service.AiService;
import com.resumeiq.backend.service.AtsScoringService;
import com.resumeiq.backend.service.ResumeParserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/resume")
@CrossOrigin(origins = "*") // For local dev
public class ResumeController {

    private final ResumeParserService resumeParserService;
    private final AiService aiService;
    private final AtsScoringService atsScoringService;
    private final ResumeRepository resumeRepository;
    private final AtsReportRepository atsReportRepository;
    private final UserRepository userRepository;

    public ResumeController(
            ResumeParserService resumeParserService, 
            AiService aiService, 
            AtsScoringService atsScoringService,
            ResumeRepository resumeRepository,
            AtsReportRepository atsReportRepository,
            UserRepository userRepository) {
        this.resumeParserService = resumeParserService;
        this.aiService = aiService;
        this.atsScoringService = atsScoringService;
        this.resumeRepository = resumeRepository;
        this.atsReportRepository = atsReportRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/analyze")
    public ResponseEntity<?> analyzeResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam("targetRole") String targetRole,
            @RequestParam(value = "jobDescription", required = false) String jobDescription,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        
        long totalStart = System.currentTimeMillis();
        try {
            System.out.println("========== PERFORMANCE LOG ==========");
            
            // 0. Retrieve or create user based on X-User-Email
            if (userEmail == null || userEmail.trim().isEmpty()) {
                userEmail = "guest@resumeiq.com";
            }
            String finalEmail = userEmail;
            User user = null;
            try {
                user = userRepository.findByUsername(finalEmail)
                        .orElseGet(() -> userRepository.save(new User(finalEmail, "password", "USER")));
            } catch (Exception dbEx) {
                System.err.println("[DATABASE ERROR] Failed to retrieve or save user: " + dbEx.getMessage());
                dbEx.printStackTrace();
                user = new User(finalEmail, "password", "USER");
            }

            // 1. Extract text from PDF or DOCX
            long pdfStart = System.currentTimeMillis();
            String resumeText = resumeParserService.extractText(file);
            long pdfEnd = System.currentTimeMillis();
            System.out.println("1. PDF Extraction Time: " + (pdfEnd - pdfStart) + "ms");
            
            // 2. Save raw resume to database
            Resume resumeEntity = null;
            try {
                resumeEntity = new Resume(user, file.getOriginalFilename(), file.getContentType(), file.getBytes());
                resumeEntity = resumeRepository.save(resumeEntity);
            } catch (Exception dbEx) {
                System.err.println("[DATABASE ERROR] Failed to save raw resume: " + dbEx.getMessage());
                dbEx.printStackTrace();
            }
            
            // 3. Calculate local ATS Score (keep for logging & diagnostic purposes)
            int calculatedScore = atsScoringService.calculateScore(resumeText, targetRole);
            System.out.println("2. Local ATS Score calculation: " + calculatedScore);
            
            // 4. Call Fallback AI Service with Job Description
            long aiStart = System.currentTimeMillis();
            String aiAnalysisJson = aiService.analyzeResume(resumeText, targetRole, jobDescription);
            long aiEnd = System.currentTimeMillis();
            System.out.println("3. Fallback AI Request Time: " + (aiEnd - aiStart) + "ms");
            
            long totalEnd = System.currentTimeMillis();
            System.out.println("4. Total Request Time (Controller): " + (totalEnd - totalStart) + "ms");
            System.out.println("=====================================");
            
            // 5. Parse JSON response defensively to save metrics
            int overallScore = 70;
            String grade = "B";
            int contactScore = 70, educationScore = 70, skillsScore = 70, projectsScore = 70;
            int experienceScore = 70, certificationsScore = 70, formattingScore = 70, compatibilityScore = 70;
            int readinessScore = 70;
            double skillMatchPercentage = 0.0;
            String matchedSkillsJson = "[]";
            String missingSkillsJson = "[]";
            
            ObjectMapper mapper = new ObjectMapper();
            try {
                JsonNode root = mapper.readTree(aiAnalysisJson);
                if (root.has("overallScore")) overallScore = root.path("overallScore").asInt();
                if (root.has("grade")) grade = root.path("grade").asText();
                
                JsonNode sections = root.path("sectionScores");
                if (sections.isObject()) {
                    if (sections.has("contactInfo")) contactScore = sections.path("contactInfo").asInt();
                    if (sections.has("education")) educationScore = sections.path("education").asInt();
                    if (sections.has("skills")) skillsScore = sections.path("skills").asInt();
                    if (sections.has("projects")) projectsScore = sections.path("projects").asInt();
                    if (sections.has("experience")) experienceScore = sections.path("experience").asInt();
                    if (sections.has("certifications")) certificationsScore = sections.path("certifications").asInt();
                    if (sections.has("formatting")) formattingScore = sections.path("formatting").asInt();
                    if (sections.has("atsCompatibility")) compatibilityScore = sections.path("atsCompatibility").asInt();
                }
                
                JsonNode prep = root.path("interviewPrep");
                if (prep.isObject() && prep.has("readinessScore")) {
                    readinessScore = prep.path("readinessScore").asInt();
                }
                
                JsonNode keywords = root.path("keywordAnalysis");
                if (keywords.isObject()) {
                    if (keywords.has("skillMatchPercentage")) {
                        skillMatchPercentage = keywords.path("skillMatchPercentage").asDouble();
                    }
                    if (keywords.has("matchedSkills")) {
                        matchedSkillsJson = mapper.writeValueAsString(keywords.path("matchedSkills"));
                    }
                    if (keywords.has("missingSkills")) {
                        missingSkillsJson = mapper.writeValueAsString(keywords.path("missingSkills"));
                    }
                }
            } catch (Exception parseEx) {
                System.err.println("Failed to parse JSON defensively: " + parseEx.getMessage());
            }

            // 6. Save ATS Report to database
            if (resumeEntity != null) {
                try {
                    AtsReport report = new AtsReport();
                    report.setResume(resumeEntity);
                    report.setOverallScore(overallScore);
                    report.setGrade(grade);
                    report.setContactScore(contactScore);
                    report.setEducationScore(educationScore);
                    report.setSkillsScore(skillsScore);
                    report.setProjectsScore(projectsScore);
                    report.setExperienceScore(experienceScore);
                    report.setCertificationsScore(certificationsScore);
                    report.setFormattingScore(formattingScore);
                    report.setCompatibilityScore(compatibilityScore);
                    report.setInterviewReadinessScore(readinessScore);
                    report.setSkillMatchPercentage(skillMatchPercentage);
                    report.setTargetRole(targetRole);
                    report.setJobDescription(jobDescription);
                    report.setMatchedSkills(matchedSkillsJson);
                    report.setMissingSkills(missingSkillsJson);
                    report.setRawAiResponse(aiAnalysisJson);
                    report.setAnalyzedAt(LocalDateTime.now());
                    
                    atsReportRepository.save(report);
                } catch (Exception dbEx) {
                    System.err.println("[DATABASE ERROR] Failed to save ATS Report: " + dbEx.getMessage());
                    dbEx.printStackTrace();
                }
            } else {
                System.err.println("[DATABASE WARNING] Skipping ATS Report save because Resume entity is null due to database error.");
            }
            
            // Return full AI structured JSON directly
            return ResponseEntity.ok(aiAnalysisJson);
            
        } catch (Exception e) {
            long totalEnd = System.currentTimeMillis();
            System.out.println("Total Request Time (Failed): " + (totalEnd - totalStart) + "ms");
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
