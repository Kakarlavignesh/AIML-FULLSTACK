package com.resumeiq.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ats_reports")
public class AtsReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id", nullable = false)
    private Resume resume;

    @Column(name = "overall_score", nullable = false)
    private int overallScore;

    @Column(nullable = false)
    private String grade;

    // Section Scores
    @Column(name = "contact_score", nullable = false)
    private int contactScore;

    @Column(name = "education_score", nullable = false)
    private int educationScore;

    @Column(name = "skills_score", nullable = false)
    private int skillsScore;

    @Column(name = "projects_score", nullable = false)
    private int projectsScore;

    @Column(name = "experience_score", nullable = false)
    private int experienceScore;

    @Column(name = "certifications_score", nullable = false)
    private int certificationsScore;

    @Column(name = "formatting_score", nullable = false)
    private int formattingScore;

    @Column(name = "compatibility_score", nullable = false)
    private int compatibilityScore;

    @Column(name = "interview_readiness_score", nullable = false)
    private int interviewReadinessScore;

    @Column(name = "skill_match_percentage")
    private double skillMatchPercentage;

    @Column(name = "target_role")
    private String targetRole;

    @Column(name = "job_description", columnDefinition = "TEXT")
    private String jobDescription;

    @Column(name = "matched_skills", columnDefinition = "TEXT")
    private String matchedSkills;

    @Column(name = "missing_skills", columnDefinition = "TEXT")
    private String missingSkills;

    @Column(name = "raw_ai_response", columnDefinition = "TEXT")
    private String rawAiResponse;

    @Column(name = "analyzed_at", nullable = false)
    private LocalDateTime analyzedAt;

    public AtsReport() {}

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Resume getResume() { return resume; }
    public void setResume(Resume resume) { this.resume = resume; }

    public int getOverallScore() { return overallScore; }
    public void setOverallScore(int overallScore) { this.overallScore = overallScore; }

    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }

    public int getContactScore() { return contactScore; }
    public void setContactScore(int contactScore) { this.contactScore = contactScore; }

    public int getEducationScore() { return educationScore; }
    public void setEducationScore(int educationScore) { this.educationScore = educationScore; }

    public int getSkillsScore() { return skillsScore; }
    public void setSkillsScore(int skillsScore) { this.skillsScore = skillsScore; }

    public int getProjectsScore() { return projectsScore; }
    public void setProjectsScore(int projectsScore) { this.projectsScore = projectsScore; }

    public int getExperienceScore() { return experienceScore; }
    public void setExperienceScore(int experienceScore) { this.experienceScore = experienceScore; }

    public int getCertificationsScore() { return certificationsScore; }
    public void setCertificationsScore(int certificationsScore) { this.certificationsScore = certificationsScore; }

    public int getFormattingScore() { return formattingScore; }
    public void setFormattingScore(int formattingScore) { this.formattingScore = formattingScore; }

    public int getCompatibilityScore() { return compatibilityScore; }
    public void setCompatibilityScore(int compatibilityScore) { this.compatibilityScore = compatibilityScore; }

    public int getInterviewReadinessScore() { return interviewReadinessScore; }
    public void setInterviewReadinessScore(int interviewReadinessScore) { this.interviewReadinessScore = interviewReadinessScore; }

    public double getSkillMatchPercentage() { return skillMatchPercentage; }
    public void setSkillMatchPercentage(double skillMatchPercentage) { this.skillMatchPercentage = skillMatchPercentage; }

    public String getTargetRole() { return targetRole; }
    public void setTargetRole(String targetRole) { this.targetRole = targetRole; }

    public String getJobDescription() { return jobDescription; }
    public void setJobDescription(String jobDescription) { this.jobDescription = jobDescription; }

    public String getMatchedSkills() { return matchedSkills; }
    public void setMatchedSkills(String matchedSkills) { this.matchedSkills = matchedSkills; }

    public String getMissingSkills() { return missingSkills; }
    public void setMissingSkills(String missingSkills) { this.missingSkills = missingSkills; }

    public String getRawAiResponse() { return rawAiResponse; }
    public void setRawAiResponse(String rawAiResponse) { this.rawAiResponse = rawAiResponse; }

    public LocalDateTime getAnalyzedAt() { return analyzedAt; }
    public void setAnalyzedAt(LocalDateTime analyzedAt) { this.analyzedAt = analyzedAt; }
}
