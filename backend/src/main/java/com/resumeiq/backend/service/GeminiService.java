package com.resumeiq.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public GeminiService() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    public String analyzeResume(String resumeText, String targetRole) {
        String prompt = "You are an expert ATS (Applicant Tracking System) and technical recruiter. " +
                "Analyze the following resume against the target role of '" + targetRole + "'. " +
                "Provide ONLY a RAW JSON response (no markdown blocks, no formatting, just pure JSON) containing exactly these fields: " +
                "1. 'atsScore' (integer between 0-100) " +
                "2. 'grade' (string, e.g., 'A', 'B+', 'C') " +
                "3. 'sectionScores' (object with integer keys 'experience', 'skills', 'education', 'formatting', each 0-100) " +
                "4. 'missingSkills' (array of strings) " +
                "5. 'strongSkills' (array of strings) " +
                "6. 'atsRisks' (array of strings describing formatting or parsing issues) " +
                "7. 'rewriteSuggestions' (array of strings giving ready-to-use rewrite recommendations). " +
                "Resume Text: \n" + resumeText;

        String geminiResponse = callGemini(prompt);
        return extractTextFromGeminiResponse(geminiResponse);
    }

    public String generateInterviewResponse(String targetRole, String chatHistory, String userMessage) {
        String prompt = "You are an expert AI Technical Recruiter conducting an interview for the role of '" + targetRole + "'. " +
                "Here is the chat history so far: \n" + chatHistory + "\n\n" +
                "The candidate just said: \"" + userMessage + "\"\n\n" +
                "Evaluate their response briefly, justify if it's good or missing something, and then ask the next relevant technical or behavioral question. " +
                "Keep your response under 3-4 sentences. Speak directly to the candidate.";

        String geminiResponse = callGemini(prompt);
        return extractTextFromGeminiResponse(geminiResponse);
    }

    private String callGemini(String promptText) {
        String url = apiUrl + "?key=" + apiKey;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> part = new HashMap<>();
        part.put("text", promptText);

        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(content));

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);
            return response.getBody();
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }

    private String extractTextFromGeminiResponse(String responseBody) {
        if (responseBody == null) return "{\"error\": \"Failed to connect to AI\"}";
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode candidates = root.path("candidates");
            if (candidates.isArray() && candidates.size() > 0) {
                JsonNode parts = candidates.get(0).path("content").path("parts");
                if (parts.isArray() && parts.size() > 0) {
                    String rawText = parts.get(0).path("text").asText();
                    // Clean up potential markdown wrapper from Gemini
                    if (rawText.startsWith("```json")) {
                        rawText = rawText.substring(7);
                    }
                    if (rawText.startsWith("```")) {
                        rawText = rawText.substring(3);
                    }
                    if (rawText.endsWith("```")) {
                        rawText = rawText.substring(0, rawText.length() - 3);
                    }
                    return rawText.trim();
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return "{\"error\": \"Failed to parse AI response\"}";
    }
}
