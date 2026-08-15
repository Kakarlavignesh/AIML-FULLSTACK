package com.resumeiq.backend.controller;

import com.resumeiq.backend.model.AtsReport;
import com.resumeiq.backend.model.User;
import com.resumeiq.backend.repository.AtsReportRepository;
import com.resumeiq.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "*") // For local dev
public class DashboardController {

    private final AtsReportRepository atsReportRepository;
    private final UserRepository userRepository;

    public DashboardController(AtsReportRepository atsReportRepository, UserRepository userRepository) {
        this.atsReportRepository = atsReportRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/history")
    public ResponseEntity<?> getHistory(
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        try {
            if (userEmail == null || userEmail.trim().isEmpty()) {
                userEmail = "guest@resumeiq.com";
            }
            String finalEmail = userEmail;
            User user = userRepository.findByUsername(finalEmail)
                    .orElseGet(() -> userRepository.save(new User(finalEmail, "password", "USER")));

            List<AtsReport> reports = atsReportRepository.findByUserOrderByAnalyzedAtDesc(user);

            List<Map<String, Object>> resultList = new ArrayList<>();
            for (AtsReport r : reports) {
                Map<String, Object> map = new HashMap<>();
                map.put("id", r.getId());
                map.put("filename", r.getResume().getFilename());
                map.put("targetRole", r.getTargetRole() != null ? r.getTargetRole() : "General Professional");
                map.put("overallScore", r.getOverallScore());
                map.put("grade", r.getGrade());
                map.put("analyzedAt", r.getAnalyzedAt().toString());
                map.put("rawAiResponse", r.getRawAiResponse());
                resultList.add(map);
            }

            return ResponseEntity.ok(resultList);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
