package com.resumeiq.backend.service;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;
import org.springframework.cache.annotation.Cacheable;

@Service
@Primary
public class FallbackAiService implements AiService {

    private final GeminiService geminiService;
    private final GroqService groqService;
    private final OpenRouterService openRouterService;

    public FallbackAiService(GeminiService geminiService, GroqService groqService, OpenRouterService openRouterService) {
        this.geminiService = geminiService;
        this.groqService = groqService;
        this.openRouterService = openRouterService;
    }

    @Override
    @Cacheable(value = "atsReports", key = "{#resumeText.hashCode(), #targetRole, #jobDescription}")
    public String analyzeResume(String resumeText, String targetRole, String jobDescription) {
        long startTime = System.currentTimeMillis();
        System.out.println("[FALLBACK] Attempting Resume Analysis with Gemini...");
        try {
            String result = geminiService.analyzeResume(resumeText, targetRole, jobDescription);
            System.out.println("[FALLBACK] Gemini Resume Analysis succeeded in " + (System.currentTimeMillis() - startTime) + "ms");
            return result;
        } catch (Exception e) {
            System.err.println("[FALLBACK] Gemini Resume Analysis failed: " + e.getMessage());
            System.err.println("[FALLBACK] Falling back to Groq...");
            long groqStart = System.currentTimeMillis();
            try {
                String result = groqService.analyzeResume(resumeText, targetRole, jobDescription);
                System.out.println("[FALLBACK] Groq Resume Analysis succeeded in " + (System.currentTimeMillis() - groqStart) + "ms");
                return result;
            } catch (Exception ex) {
                System.err.println("[FALLBACK] Groq Resume Analysis failed: " + ex.getMessage());
                System.err.println("[FALLBACK] Falling back to OpenRouter...");
                long openRouterStart = System.currentTimeMillis();
                try {
                    String result = openRouterService.analyzeResume(resumeText, targetRole, jobDescription);
                    System.out.println("[FALLBACK] OpenRouter Resume Analysis succeeded in " + (System.currentTimeMillis() - openRouterStart) + "ms");
                    return result;
                } catch (Exception exc) {
                    System.err.println("[FALLBACK] OpenRouter Resume Analysis failed: " + exc.getMessage());
                    throw new RuntimeException("All AI providers (Gemini, Groq, OpenRouter) failed to analyze resume. Gemini error: " + e.getMessage() + "; Groq error: " + ex.getMessage() + "; OpenRouter error: " + exc.getMessage(), exc);
                }
            }
        }
    }

    @Override
    public String generateInterviewResponse(String targetRole, String chatHistory, String userMessage) {
        long startTime = System.currentTimeMillis();
        System.out.println("[FALLBACK] Attempting Interview Response with Gemini...");
        try {
            String result = geminiService.generateInterviewResponse(targetRole, chatHistory, userMessage);
            System.out.println("[FALLBACK] Gemini Interview Response succeeded in " + (System.currentTimeMillis() - startTime) + "ms");
            return result;
        } catch (Exception e) {
            System.err.println("[FALLBACK] Gemini Interview Response failed: " + e.getMessage());
            System.err.println("[FALLBACK] Falling back to Groq...");
            long groqStart = System.currentTimeMillis();
            try {
                String result = groqService.generateInterviewResponse(targetRole, chatHistory, userMessage);
                System.out.println("[FALLBACK] Groq Interview Response succeeded in " + (System.currentTimeMillis() - groqStart) + "ms");
                return result;
            } catch (Exception ex) {
                System.err.println("[FALLBACK] Groq Interview Response failed: " + ex.getMessage());
                System.err.println("[FALLBACK] Falling back to OpenRouter...");
                long openRouterStart = System.currentTimeMillis();
                try {
                    String result = openRouterService.generateInterviewResponse(targetRole, chatHistory, userMessage);
                    System.out.println("[FALLBACK] OpenRouter Interview Response succeeded in " + (System.currentTimeMillis() - openRouterStart) + "ms");
                    return result;
                } catch (Exception exc) {
                    System.err.println("[FALLBACK] OpenRouter Interview Response failed: " + exc.getMessage());
                    throw new RuntimeException("All AI providers (Gemini, Groq, OpenRouter) failed to generate interview response. Gemini error: " + e.getMessage() + "; Groq error: " + ex.getMessage() + "; OpenRouter error: " + exc.getMessage(), exc);
                }
            }
        }
    }

    @Override
    public String generateMockInterviewEvaluation(String targetRole, String resumeText, String chatHistory, String userMessage) {
        long startTime = System.currentTimeMillis();
        System.out.println("[FALLBACK] Attempting Mock Interview Evaluation with Gemini...");
        try {
            String result = geminiService.generateMockInterviewEvaluation(targetRole, resumeText, chatHistory, userMessage);
            System.out.println("[FALLBACK] Gemini Mock Interview Evaluation succeeded in " + (System.currentTimeMillis() - startTime) + "ms");
            return result;
        } catch (Exception e) {
            System.err.println("[FALLBACK] Gemini Mock Interview Evaluation failed: " + e.getMessage());
            System.err.println("[FALLBACK] Falling back to Groq...");
            long groqStart = System.currentTimeMillis();
            try {
                String result = groqService.generateMockInterviewEvaluation(targetRole, resumeText, chatHistory, userMessage);
                System.out.println("[FALLBACK] Groq Mock Interview Evaluation succeeded in " + (System.currentTimeMillis() - groqStart) + "ms");
                return result;
            } catch (Exception ex) {
                System.err.println("[FALLBACK] Groq Mock Interview Evaluation failed: " + ex.getMessage());
                System.err.println("[FALLBACK] Falling back to OpenRouter...");
                long openRouterStart = System.currentTimeMillis();
                try {
                    String result = openRouterService.generateMockInterviewEvaluation(targetRole, resumeText, chatHistory, userMessage);
                    System.out.println("[FALLBACK] OpenRouter Mock Interview Evaluation succeeded in " + (System.currentTimeMillis() - openRouterStart) + "ms");
                    return result;
                } catch (Exception exc) {
                    System.err.println("[FALLBACK] OpenRouter Mock Interview Evaluation failed: " + exc.getMessage());
                    throw new RuntimeException("All AI providers (Gemini, Groq, OpenRouter) failed to evaluate mock interview. Gemini error: " + e.getMessage() + "; Groq error: " + ex.getMessage() + "; OpenRouter error: " + exc.getMessage(), exc);
                }
            }
        }
    }
}
