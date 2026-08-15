package com.resumeiq.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URL;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class GroqService implements AiService {

    @Value("${groq.api.key}")
    private String apiKey;

    @Value("${groq.api.url}")
    private String apiUrl;

    @Value("${groq.api.model}")
    private String modelName;

    private final ObjectMapper objectMapper;

    public GroqService() {
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String analyzeResume(String resumeText, String targetRole, String jobDescription) {
        long promptStart = System.currentTimeMillis();
        System.out.println("[GROQ] Target Role: " + targetRole);
        System.out.println("[GROQ] Resume Text Length: " + (resumeText != null ? resumeText.length() : 0) + " characters");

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
        System.out.println("[GROQ] Prompt Generation Time: " + (promptEnd - promptStart) + "ms");

        String groqResponse = callGroq(prompt);
        return extractTextFromGroqResponse(groqResponse);
    }

    @Override
    public String generateInterviewResponse(String targetRole, String chatHistory, String userMessage) {
        String prompt = "You are an expert AI Interview Coach and Recruiter for the role of '" + targetRole + "'. " +
                "You are here to help the candidate prepare for their interview. " +
                "The candidate can ask you anything—whether they want mock interview questions, explanations of technical concepts, feedback on their answers, or general interview prep advice. " +
                "Respond helpfully, accurately, and concisely (under 4-5 sentences, or use bullet points if explaining code/steps). Speak directly to the candidate.\n\n" +
                "Here is the chat history so far: \n" + chatHistory + "\n\n" +
                "The candidate just said: \"" + userMessage + "\"";

        String groqResponse = callGroq(prompt);
        return extractTextFromGroqResponse(groqResponse);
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

        String groqResponse = callGroq(prompt);
        return extractTextFromGroqResponse(groqResponse);
    }

    private String callGroq(String promptText) {
        long cgStart = System.currentTimeMillis();
        System.out.println("[GROQ] Preparing API request to: " + apiUrl);

        Map<String, Object> message = new HashMap<>();
        message.put("role", "user");
        message.put("content", promptText);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", modelName);
        requestBody.put("messages", List.of(message));

        try {
            String jsonBody = objectMapper.writeValueAsString(requestBody);

            long apiStart = System.currentTimeMillis();
            URL urlObj = new URL(apiUrl);
            java.net.HttpURLConnection con = (java.net.HttpURLConnection) urlObj.openConnection();
            con.setRequestMethod("POST");
            con.setRequestProperty("Content-Type", "application/json");
            con.setRequestProperty("Accept", "application/json");
            con.setRequestProperty("Authorization", "Bearer " + apiKey);
            con.setDoOutput(true);
            con.setConnectTimeout(15000); // 15 seconds connection timeout
            con.setReadTimeout(90000);    // 90 seconds read timeout

            try (java.io.OutputStream os = con.getOutputStream()) {
                byte[] input = jsonBody.getBytes("utf-8");
                os.write(input, 0, input.length);
            }

            int status = con.getResponseCode();
            System.out.println("[GROQ] HTTP Status Code: " + status);

            long readStart = System.currentTimeMillis();
            java.io.InputStream is = (status >= 200 && status < 300) ? con.getInputStream() : con.getErrorStream();
            java.util.Scanner s = new java.util.Scanner(is, "UTF-8").useDelimiter("\\A");
            String responseStr = s.hasNext() ? s.next() : "";
            long readEnd = System.currentTimeMillis();
            System.out.println("[GROQ] Stream reading took: " + (readEnd - readStart) + "ms");

            if (status < 200 || status >= 300) {
                throw new RuntimeException("Groq API returned HTTP status " + status + ". Response: " + responseStr);
            }

            long cgEnd = System.currentTimeMillis();
            System.out.println("[GROQ] TOTAL callGroq() execution took: " + (cgEnd - cgStart) + "ms");

            return responseStr;

        } catch (java.net.SocketTimeoutException e) {
            System.err.println("[GROQ] API Request Timed Out: " + e.getMessage());
            throw new RuntimeException("Groq API Request Timed Out: " + e.getMessage(), e);
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            System.err.println("[GROQ] API Request Failed: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to connect to Groq API: " + e.getMessage(), e);
        }
    }

    private String extractTextFromGroqResponse(String responseBody) {
        if (responseBody == null) {
            throw new RuntimeException("Failed to connect to Groq (response was null)");
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);

            if (root.has("error")) {
                JsonNode errNode = root.path("error");
                String errMsg = errNode.isObject() ? errNode.path("message").asText() : errNode.asText();
                System.err.println("[GROQ] API Error found: " + errMsg);
                throw new RuntimeException("Groq API Error: " + errMsg);
            }

            JsonNode choices = root.path("choices");
            if (choices.isArray() && choices.size() > 0) {
                JsonNode messageNode = choices.get(0).path("message");
                if (messageNode.has("content")) {
                    String rawText = messageNode.path("content").asText();
                    // Clean up potential markdown wrappers
                    if (rawText.startsWith("```json")) {
                        rawText = rawText.substring(7);
                    }
                    if (rawText.startsWith("```")) {
                        rawText = rawText.substring(3);
                    }
                    if (rawText.endsWith("```")) {
                        rawText = rawText.substring(0, rawText.length() - 3);
                    }
                    System.out.println("[GROQ] Successfully parsed text response.");
                    return rawText.trim();
                }
            }
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            System.err.println("[GROQ] JSON Parsing Exception: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to parse Groq response: " + e.getMessage(), e);
        }
        System.err.println("[GROQ] Failed to parse response body. Raw body: " + responseBody);
        throw new RuntimeException("Failed to parse Groq response. See backend logs.");
    }
}
