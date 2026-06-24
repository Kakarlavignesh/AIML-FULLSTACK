package com.resumeiq.backend.service;

public interface AiService {
    String analyzeResume(String resumeText, String targetRole, String jobDescription);
    String generateInterviewResponse(String targetRole, String chatHistory, String userMessage);
    String generateMockInterviewEvaluation(String targetRole, String resumeText, String chatHistory, String userMessage);
}
