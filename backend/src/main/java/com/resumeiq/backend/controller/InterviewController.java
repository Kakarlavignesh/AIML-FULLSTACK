package com.resumeiq.backend.controller;

import com.resumeiq.backend.model.InterviewMessage;
import com.resumeiq.backend.model.InterviewSession;
import com.resumeiq.backend.model.User;
import com.resumeiq.backend.repository.InterviewMessageRepository;
import com.resumeiq.backend.repository.InterviewSessionRepository;
import com.resumeiq.backend.repository.UserRepository;
import com.resumeiq.backend.service.AiService;
import com.resumeiq.backend.model.Resume;
import com.resumeiq.backend.repository.ResumeRepository;
import com.resumeiq.backend.service.ResumeParserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/interview")
@CrossOrigin(origins = "*") // For local dev
public class InterviewController {

    private final AiService aiService;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewMessageRepository interviewMessageRepository;
    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeParserService resumeParserService;

    public InterviewController(
            AiService aiService,
            InterviewSessionRepository interviewSessionRepository,
            InterviewMessageRepository interviewMessageRepository,
            UserRepository userRepository,
            ResumeRepository resumeRepository,
            ResumeParserService resumeParserService) {
        this.aiService = aiService;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewMessageRepository = interviewMessageRepository;
        this.userRepository = userRepository;
        this.resumeRepository = resumeRepository;
        this.resumeParserService = resumeParserService;
    }

    // Keep existing endpoint for backward compatibility (so we do not remove existing functionality)
    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @RequestBody Map<String, String> request) {
        try {
            String targetRole = request.getOrDefault("targetRole", "General Applicant");
            String chatHistory = request.getOrDefault("chatHistory", "");
            String userMessage = request.getOrDefault("userMessage", "");
            
            String aiResponse = aiService.generateInterviewResponse(targetRole, chatHistory, userMessage);
            return ResponseEntity.ok(Map.of("response", aiResponse));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // 1. Create a new persistent session
    @PostMapping("/session")
    public ResponseEntity<?> createSession(
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        try {
            if (userEmail == null || userEmail.trim().isEmpty()) {
                userEmail = "guest@resumeiq.com";
            }
            String finalEmail = userEmail;
            User user = userRepository.findByUsername(finalEmail)
                    .orElseGet(() -> userRepository.save(new User(finalEmail, "password", "USER")));

            String targetRole = body.getOrDefault("targetRole", "General Professional");
            InterviewSession session = new InterviewSession(user, targetRole);
            session = interviewSessionRepository.save(session);

            // Add the initial welcome message from AI Coach
            String initialText = "Hello! I am your AI Interview Coach. Ask me anything about preparing for your interview, practicing mock questions, explaining concepts, or improving your answers!";
            InterviewMessage welcomeMsg = new InterviewMessage(session, "ai", initialText);
            interviewMessageRepository.save(welcomeMsg);

            return ResponseEntity.ok(session);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // 2. Fetch list of previous sessions
    @GetMapping("/sessions")
    public ResponseEntity<?> getSessions(
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        try {
            if (userEmail == null || userEmail.trim().isEmpty()) {
                userEmail = "guest@resumeiq.com";
            }
            String finalEmail = userEmail;
            User user = userRepository.findByUsername(finalEmail)
                    .orElseGet(() -> userRepository.save(new User(finalEmail, "password", "USER")));

            List<InterviewSession> sessions = interviewSessionRepository.findByUserOrderByCreatedAtDesc(user);
            return ResponseEntity.ok(sessions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // 3. Fetch messages for a session
    @GetMapping("/session/{id}/messages")
    public ResponseEntity<?> getSessionMessages(@PathVariable("id") Long sessionId) {
        try {
            InterviewSession session = interviewSessionRepository.findById(sessionId)
                    .orElseThrow(() -> new RuntimeException("Session not found"));
            List<InterviewMessage> messages = interviewMessageRepository.findBySessionOrderBySentAtAsc(session);
            return ResponseEntity.ok(messages);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // 4. Send message inside a persistent session
    @PostMapping("/session/{id}/chat")
    public ResponseEntity<?> chatInSession(
            @PathVariable("id") Long sessionId,
            @RequestBody Map<String, String> body) {
        try {
            InterviewSession session = interviewSessionRepository.findById(sessionId)
                    .orElseThrow(() -> new RuntimeException("Session not found"));

            String userMessageText = body.get("userMessage");
            if (userMessageText == null || userMessageText.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "userMessage cannot be empty"));
            }

            // Save user message
            InterviewMessage userMsg = new InterviewMessage(session, "user", userMessageText);
            interviewMessageRepository.save(userMsg);

            // Fetch complete chat history for this session to construct prompt context
            List<InterviewMessage> history = interviewMessageRepository.findBySessionOrderBySentAtAsc(session);
            StringBuilder historyBuilder = new StringBuilder();
            for (InterviewMessage msg : history) {
                historyBuilder.append(msg.getSender().equals("ai") ? "AI Coach" : "Candidate")
                        .append(": ")
                        .append(msg.getMessageText())
                        .append("\n");
            }

            // Call Fallback AI
            String aiResponseText = aiService.generateInterviewResponse(
                    session.getTargetRole(), 
                    historyBuilder.toString(), 
                    userMessageText
            );

            // Save AI response
            InterviewMessage aiMsg = new InterviewMessage(session, "ai", aiResponseText);
            interviewMessageRepository.save(aiMsg);

            return ResponseEntity.ok(Map.of("response", aiResponseText));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/session/{id}/mock-evaluate")
    public ResponseEntity<?> mockEvaluate(
            @PathVariable("id") Long sessionId,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        try {
            InterviewSession session = interviewSessionRepository.findById(sessionId)
                    .orElseThrow(() -> new RuntimeException("Session not found"));

            String userMessageText = body.get("userMessage");
            if (userMessageText == null || userMessageText.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "userMessage cannot be empty"));
            }

            // Save user message
            InterviewMessage userMsg = new InterviewMessage(session, "user", userMessageText);
            interviewMessageRepository.save(userMsg);

            // Fetch candidate's email (from session owner or header)
            if (userEmail == null || userEmail.trim().isEmpty()) {
                userEmail = session.getUser() != null ? session.getUser().getUsername() : "guest@resumeiq.com";
            }
            User user = userRepository.findByUsername(userEmail)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Get latest resume of this user
            List<Resume> resumes = resumeRepository.findByUserOrderByUploadedAtDesc(user);
            String resumeText = "";
            if (!resumes.isEmpty()) {
                Resume latestResume = resumes.get(0);
                try {
                    resumeText = resumeParserService.extractTextFromBytes(latestResume.getFileData(), latestResume.getFilename());
                } catch (Exception parseEx) {
                    System.err.println("[MOCK INTERVIEW] Failed to extract text from latest resume: " + parseEx.getMessage());
                }
            }

            // Fetch complete chat history for this session to construct prompt context
            List<InterviewMessage> history = interviewMessageRepository.findBySessionOrderBySentAtAsc(session);
            StringBuilder historyBuilder = new StringBuilder();
            for (InterviewMessage msg : history) {
                historyBuilder.append(msg.getSender().equals("ai") ? "AI Coach" : "Candidate")
                        .append(": ")
                        .append(msg.getMessageText())
                        .append("\n");
            }

            // Call Fallback AI mock evaluation method
            String aiResponseText = aiService.generateMockInterviewEvaluation(
                    session.getTargetRole(),
                    resumeText,
                    historyBuilder.toString(),
                    userMessageText
            );

            // Save AI response
            InterviewMessage aiMsg = new InterviewMessage(session, "ai", aiResponseText);
            interviewMessageRepository.save(aiMsg);

            // Return the raw JSON returned from AI
            return ResponseEntity.ok(Map.of("response", aiResponseText));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
