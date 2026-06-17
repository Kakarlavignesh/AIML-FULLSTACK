package com.resumeiq.backend.controller;

import com.resumeiq.backend.service.GeminiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/interview")
@CrossOrigin(origins = "*") // For local dev
public class InterviewController {

    private final GeminiService geminiService;

    public InterviewController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @RequestBody Map<String, String> request) {
        
        try {
            String targetRole = request.getOrDefault("targetRole", "General Applicant");
            String chatHistory = request.getOrDefault("chatHistory", "");
            String userMessage = request.getOrDefault("userMessage", "");
            
            String aiResponse = geminiService.generateInterviewResponse(targetRole, chatHistory, userMessage);
            
            return ResponseEntity.ok(Map.of("response", aiResponse));
            
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
