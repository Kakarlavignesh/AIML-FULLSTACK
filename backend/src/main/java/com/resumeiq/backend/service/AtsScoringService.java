package com.resumeiq.backend.service;

import org.springframework.stereotype.Service;
import java.util.Arrays;
import java.util.List;

@Service
public class AtsScoringService {

    public int calculateScore(String resumeText, String targetRole) {
        if (resumeText == null || resumeText.trim().isEmpty()) {
            return 0;
        }

        int score = 0;
        String lowerResume = resumeText.toLowerCase();

        // 1. Length Check (Max 20 points)
        int wordCount = resumeText.split("\\s+").length;
        if (wordCount > 300 && wordCount < 1000) {
            score += 20;
        } else if (wordCount >= 1000) {
            score += 10; // Too long
        } else {
            score += 10; // Too short
        }

        // 2. Standard Sections (Max 40 points)
        List<String> standardSections = Arrays.asList(
                "experience", "education", "skills", "projects"
        );
        int sectionsFound = 0;
        for (String section : standardSections) {
            if (lowerResume.contains(section)) {
                sectionsFound++;
            }
        }
        score += (sectionsFound * 10);

        // 3. Keyword Match based on Target Role (Max 40 points)
        if (targetRole != null && !targetRole.trim().isEmpty()) {
            String[] roleWords = targetRole.toLowerCase().split("\\s+");
            int keywordsFound = 0;
            for (String word : roleWords) {
                if (word.length() > 3 && lowerResume.contains(word)) {
                    keywordsFound++;
                }
            }
            
            // Give up to 40 points based on target role keywords
            int keywordPoints = Math.min(40, keywordsFound * 10);
            
            // If they didn't provide a good target role, default to giving them 20 points
            if (roleWords.length == 0 || keywordPoints == 0) {
                score += 20; 
            } else {
                score += keywordPoints;
            }
        } else {
            // No target role provided, assume average keyword match
            score += 25;
        }

        // Ensure score is capped at 100
        return Math.min(100, score);
    }
}
