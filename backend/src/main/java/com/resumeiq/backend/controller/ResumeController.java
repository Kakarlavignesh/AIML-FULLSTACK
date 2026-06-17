package com.resumeiq.backend.controller;

import com.resumeiq.backend.service.GeminiService;
import com.resumeiq.backend.service.ResumeParserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/resume")
@CrossOrigin(origins = "*") // For local dev
public class ResumeController {

    private final ResumeParserService resumeParserService;
    private final GeminiService geminiService;

    public ResumeController(ResumeParserService resumeParserService, GeminiService geminiService) {
        this.resumeParserService = resumeParserService;
        this.geminiService = geminiService;
    }

    @PostMapping("/analyze")
    public ResponseEntity<?> analyzeResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam("targetRole") String targetRole) {
        
        try {
            // 1. Extract text from PDF or DOCX
            String resumeText = resumeParserService.extractText(file);
            
            // 2. Call Gemini AI for analysis
            String aiAnalysisJson = geminiService.analyzeResume(resumeText, targetRole);
            
            // 3. Return the JSON response to the frontend
            return ResponseEntity.ok(aiAnalysisJson);
            
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
