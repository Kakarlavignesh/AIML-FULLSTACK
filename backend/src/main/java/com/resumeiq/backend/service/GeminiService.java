package com.resumeiq.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService implements AiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final ObjectMapper objectMapper;

    public GeminiService() {
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String analyzeResume(String resumeText, String targetRole, String jobDescription) {
        long promptStart = System.currentTimeMillis();
        System.out.println("[STEP 1a] Target Role: " + targetRole);
        System.out.println("[STEP 1b] Extracted Resume Text Length: " + (resumeText != null ? resumeText.length() : 0) + " characters");

        String prompt = "Act as a professional ATS (Applicant Tracking System) parser and evaluator.\n" +
                "Analyze the following resume text against the target role and optionally the job description.\n" +
                "Return ONLY a valid JSON string (no markdown wrapper, no extra text, no HTML).\n\n" +
                "Here is the exact JSON structure you must return:\n" +
                "{\n" +
                "  \"overallScore\": 85,\n" +
                "  \"grade\": \"A\",\n" +
                "  \"sectionScores\": {\n" +
                "    \"contactInfo\": 90,\n" +
                "    \"education\": 80,\n" +
                "    \"skills\": 85,\n" +
                "    \"projects\": 75,\n" +
                "    \"experience\": 90,\n" +
                "    \"certifications\": 60,\n" +
                "    \"formatting\": 85,\n" +
                "    \"atsCompatibility\": 80\n" +
                "  },\n" +
                "  \"strengths\": {\n" +
                "    \"technical\": \"Concise sentence highlighting technical strength\",\n" +
                "    \"project\": \"Concise sentence highlighting project achievements\",\n" +
                "    \"communication\": \"Concise sentence highlighting communication style\",\n" +
                "    \"leadership\": \"Concise sentence highlighting leadership or initiative\"\n" +
                "  },\n" +
                "  \"improvements\": {\n" +
                "    \"highPriority\": [\"High priority suggestion 1\"],\n" +
                "    \"mediumPriority\": [\"Medium priority suggestion 1\"],\n" +
                "    \"lowPriority\": [\"Low priority suggestion 1\"]\n" +
                "  },\n" +
                "  \"keywordAnalysis\": {\n" +
                "    \"matchedSkills\": [\"Skill A\", \"Skill B\"],\n" +
                "    \"missingSkills\": [\"Skill C\"],\n" +
                "    \"skillMatchPercentage\": 75.0\n" +
                "  },\n" +
                "  \"rewriteSuggestions\": [\"Actionable rewrite suggestion 1\", \"Actionable rewrite suggestion 2\"],\n" +
                "  \"interviewPrep\": {\n" +
                "    \"readinessScore\": 80,\n" +
                "    \"suggestedQuestions\": [\"Expected interview question 1\"],\n" +
                "    \"recommendedLearning\": [\"Recommended learning topic 1\"]\n" +
                "  }\n" +
                "}\n\n" +
                "Inputs:\n" +
                "Target Role: " + (targetRole != null ? targetRole : "Not specified") + "\n" +
                "Job Description: " + (jobDescription != null ? jobDescription : "Not specified") + "\n" +
                "Resume: " + resumeText;
                
        long promptEnd = System.currentTimeMillis();
        System.out.println("2. Prompt Generation Time: " + (promptEnd - promptStart) + "ms");
        System.out.println("   Final Prompt Length: " + prompt.length() + " characters");

        String geminiResponse = callGemini(prompt);
        System.out.println("[STEP 4] Raw Response Received. Passing to extractor.");
        return extractTextFromGeminiResponse(geminiResponse);
    }

    public String generateInterviewResponse(String targetRole, String chatHistory, String userMessage) {
        String prompt = "You are an expert AI Interview Coach and Recruiter for the role of '" + targetRole + "'. " +
                "You are here to help the candidate prepare for their interview. " +
                "The candidate can ask you anything—whether they want mock interview questions, explanations of technical concepts, feedback on their answers, or general interview prep advice. " +
                "Respond helpfully, accurately, and concisely (under 4-5 sentences, or use bullet points if explaining code/steps). Speak directly to the candidate.\n\n" +
                "Here is the chat history so far: \n" + chatHistory + "\n\n" +
                "The candidate just said: \"" + userMessage + "\"";

        String geminiResponse = callGemini(prompt);
        return extractTextFromGeminiResponse(geminiResponse);
    }

    @Override
    public String generateMockInterviewEvaluation(String targetRole, String resumeText, String chatHistory, String userMessage) {
        String prompt = "You are an expert AI Interviewer conducting a professional, structured mock interview for the role of '" + targetRole + "' based on the candidate's resume.\n\n" +
                "Candidate's Resume:\n" + resumeText + "\n\n" +
                "Instructions:\n" +
                "1. If the interview hasn't started yet (the candidate is responding to the welcome greeting 'Are you ready to take the mock interview?'):\n" +
                "   - Check if they agree to start (e.g. they say 'yes', 'ready', 'sure', 'start', 'ok', etc.).\n" +
                "   - If they agree to start, set 'status' to 'evaluating', and generate the FIRST interview question tailored to their resume and target role. Place it in 'nextQuestion'. Set 'interviewScore' and all category scores to -1. Set text fields (feedback, betterAnswer, strengths, improvements, hiringRecommendation) to empty or short explanations.\n" +
                "   - If they do not agree or say something else, set 'status' to 'not_ready', set 'nextQuestion' to a polite message asking if they are ready now to practice, and set 'interviewScore' and all category scores to -1.\n" +
                "2. If the interview is already active (they are answering a previous interview question):\n" +
                "   - Evaluate their response ('" + userMessage + "') to the previous question in the context of the resume and target role.\n" +
                "   - Set 'status' to 'evaluating'.\n" +
                "   - Grade the response (an integer out of 100 for overall interviewScore, and integers out of 10 for category scores):\n" +
                "     - 'interviewScore' (overall score: e.g., 82)\n" +
                "     - 'communication' (0-10)\n" +
                "     - 'technicalKnowledge' (0-10)\n" +
                "     - 'contentQuality' (0-10)\n" +
                "     - 'problemSolving' (0-10)\n" +
                "     - 'resumeKnowledge' (0-10)\n" +
                "     - 'confidence' (0-10)\n" +
                "     - 'professionalism' (0-10)\n" +
                "   - Provide the following text evaluations (be professional, critical but constructive):\n" +
                "     - 'feedback' (AI Feedback on their response)\n" +
                "     - 'betterAnswer' (A much better version of the answer they could have given)\n" +
                "     - 'strengths' (What was good about their answer)\n" +
                "     - 'improvements' (Areas of improvement for their answer)\n" +
                "     - 'hiringRecommendation' (e.g. 'Strong Hire', 'Hire', 'Leaning Hire', or 'No Hire')\n" +
                "   - Generate the NEXT interview question and place it in 'nextQuestion'.\n\n" +
                "You MUST return ONLY a valid JSON string (no markdown block wrapper like ```json, no extra text, no HTML). " +
                "The JSON MUST follow this exact structure:\n" +
                "{\n" +
                "  \"status\": \"evaluating\",\n" +
                "  \"interviewScore\": 82,\n" +
                "  \"communication\": 8,\n" +
                "  \"technicalKnowledge\": 7,\n" +
                "  \"contentQuality\": 8,\n" +
                "  \"problemSolving\": 7,\n" +
                "  \"resumeKnowledge\": 9,\n" +
                "  \"confidence\": 8,\n" +
                "  \"professionalism\": 9,\n" +
                "  \"feedback\": \"Your answer covers...\",\n" +
                "  \"betterAnswer\": \"A better answer would be...\",\n" +
                "  \"strengths\": \"Strong technical mention of...\",\n" +
                "  \"improvements\": \"Needs more specifics on...\",\n" +
                "  \"hiringRecommendation\": \"Hire\",\n" +
                "  \"nextQuestion\": \"Can you describe a time when...\"\n" +
                "}\n\n" +
                "Chat History so far:\n" + chatHistory + "\n\n" +
                "Candidate's latest input: \"" + userMessage + "\"";

        String geminiResponse = callGemini(prompt);
        return extractTextFromGeminiResponse(geminiResponse);
    }

    private String callGemini(String promptText) {
        long cgStart = System.currentTimeMillis();
        String url = apiUrl + "?key=" + apiKey;
        System.out.println("[STEP 2] Preparing API request to: " + apiUrl);

        Map<String, Object> part = new HashMap<>();
        part.put("text", promptText);

        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(part));

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(content));

        try {
            long objMapStart = System.currentTimeMillis();
            String jsonBody = objectMapper.writeValueAsString(requestBody);
            long objMapEnd = System.currentTimeMillis();
            System.out.println("   -> ObjectMapper writeValueAsString took: " + (objMapEnd - objMapStart) + "ms");
            System.out.println("=== EXACT JSON BODY BEING SENT ===");
            System.out.println(jsonBody);
            System.out.println("==================================");
            
            System.out.println("[STEP 3] Payload generated successfully. Sending request via HttpURLConnection (Timeout: 90s)...");
            
            long apiStart = System.currentTimeMillis();
            System.out.println("3. Gemini API Request Start Time: " + apiStart);

            java.net.URL urlObj = new java.net.URL(url);
            long openConnStart = System.currentTimeMillis();
            java.net.HttpURLConnection con = (java.net.HttpURLConnection) urlObj.openConnection();
            long openConnEnd = System.currentTimeMillis();
            System.out.println("   -> URL.openConnection took: " + (openConnEnd - openConnStart) + "ms");
            con.setRequestMethod("POST");
            con.setRequestProperty("Content-Type", "application/json");
            con.setRequestProperty("Accept", "application/json");
            con.setDoOutput(true);
            con.setConnectTimeout(15000); // 15 seconds to connect
            con.setReadTimeout(90000);    // 90 seconds to read
            
            // Explicitly write body
            try (java.io.OutputStream os = con.getOutputStream()) {
                byte[] input = jsonBody.getBytes("utf-8");
                os.write(input, 0, input.length);
            }
            
            long apiEnd = System.currentTimeMillis();
            System.out.println("4. Gemini API Response Time: " + (apiEnd - apiStart) + "ms");
            
            int status = con.getResponseCode();
            System.out.println("[STEP 3b] HTTP Status Code: " + status);
            
            long readStart = System.currentTimeMillis();
            java.io.InputStream is = (status >= 200 && status < 300) ? con.getInputStream() : con.getErrorStream();
            java.util.Scanner s = new java.util.Scanner(is, "UTF-8").useDelimiter("\\A");
            String responseStr = s.hasNext() ? s.next() : "";
            long readEnd = System.currentTimeMillis();
            if (status < 200 || status >= 300) {
                throw new RuntimeException("Gemini API returned HTTP status " + status + ". Response: " + responseStr);
            }
            
            long cgEnd = System.currentTimeMillis();
            System.out.println("   -> TOTAL callGemini() execution took: " + (cgEnd - cgStart) + "ms");
            
            return responseStr;
            
        } catch (java.net.SocketTimeoutException e) {
            long apiEnd = System.currentTimeMillis();
            System.out.println("4. Gemini API Response Time (Failed/Timeout): " + e.getMessage());
            System.err.println("API Request Timed Out: " + e.getMessage());
            throw new RuntimeException("Gemini API Request Timed Out: " + e.getMessage(), e);
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            System.err.println("API Request Failed: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to connect to Gemini API: " + e.getMessage(), e);
        }
    }

    private String extractTextFromGeminiResponse(String responseBody) {
        if (responseBody == null) {
            throw new RuntimeException("Failed to connect to AI (response was null)");
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            
            // Handle our own internal timeout/connection errors injected by callGemini
            if (root.has("internal_error")) {
                String errMsg = root.path("internal_error").asText();
                System.err.println("[STEP 5] Injected Internal Error found: " + errMsg);
                throw new RuntimeException(errMsg);
            }
            
            // Handle Google API's official error schema
            if (root.has("error")) {
                JsonNode errNode = root.path("error");
                String errMsg = errNode.isObject() ? errNode.path("message").asText() : errNode.asText();
                System.err.println("[STEP 5] Google API Error found: " + errMsg);
                throw new RuntimeException("Gemini API Error: " + errMsg);
            }
            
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
                    System.out.println("[STEP 5] Successfully parsed JSON from AI. Returning payload.");
                    return rawText.trim();
                }
            }
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            System.err.println("[STEP 5] JSON Parsing Exception: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to parse Gemini response: " + e.getMessage(), e);
        }
        System.err.println("[STEP 5] Failed to parse AI response. Raw body: " + responseBody);
        throw new RuntimeException("Failed to parse AI response. See backend logs.");
    }
}
