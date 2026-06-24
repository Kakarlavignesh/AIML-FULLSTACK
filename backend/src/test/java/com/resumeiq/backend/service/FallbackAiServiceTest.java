package com.resumeiq.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FallbackAiServiceTest {

    private GeminiService geminiService;
    private GroqService groqService;
    private OpenRouterService openRouterService;
    private FallbackAiService fallbackAiService;

    @BeforeEach
    void setUp() {
        geminiService = mock(GeminiService.class);
        groqService = mock(GroqService.class);
        openRouterService = mock(OpenRouterService.class);
        fallbackAiService = new FallbackAiService(geminiService, groqService, openRouterService);
    }

    @Test
    void testAnalyzeResume_GeminiSuccess() {
        // Arrange
        String resume = "Resume Content";
        String role = "Java Developer";
        String expectedResponse = "{\"rewriteSuggestions\": [\"Make it better\"]}";
        
        when(geminiService.analyzeResume(resume, role)).thenReturn(expectedResponse);

        // Act
        String response = fallbackAiService.analyzeResume(resume, role);

        // Assert
        assertEquals(expectedResponse, response);
        verify(geminiService, times(1)).analyzeResume(resume, role);
        verifyNoInteractions(groqService);
        verifyNoInteractions(openRouterService);
    }

    @Test
    void testAnalyzeResume_GeminiFail_GroqSuccess() {
        // Arrange
        String resume = "Resume Content";
        String role = "Java Developer";
        String expectedResponse = "{\"rewriteSuggestions\": [\"Groq suggestion\"]}";

        when(geminiService.analyzeResume(resume, role)).thenThrow(new RuntimeException("Gemini quota exceeded"));
        when(groqService.analyzeResume(resume, role)).thenReturn(expectedResponse);

        // Act
        String response = fallbackAiService.analyzeResume(resume, role);

        // Assert
        assertEquals(expectedResponse, response);
        verify(geminiService, times(1)).analyzeResume(resume, role);
        verify(groqService, times(1)).analyzeResume(resume, role);
        verifyNoInteractions(openRouterService);
    }

    @Test
    void testAnalyzeResume_GeminiAndGroqFail_OpenRouterSuccess() {
        // Arrange
        String resume = "Resume Content";
        String role = "Java Developer";
        String expectedResponse = "{\"rewriteSuggestions\": [\"OpenRouter suggestion\"]}";

        when(geminiService.analyzeResume(resume, role)).thenThrow(new RuntimeException("Gemini quota exceeded"));
        when(groqService.analyzeResume(resume, role)).thenThrow(new RuntimeException("Groq failure"));
        when(openRouterService.analyzeResume(resume, role)).thenReturn(expectedResponse);

        // Act
        String response = fallbackAiService.analyzeResume(resume, role);

        // Assert
        assertEquals(expectedResponse, response);
        verify(geminiService, times(1)).analyzeResume(resume, role);
        verify(groqService, times(1)).analyzeResume(resume, role);
        verify(openRouterService, times(1)).analyzeResume(resume, role);
    }

    @Test
    void testAnalyzeResume_AllFail() {
        // Arrange
        String resume = "Resume Content";
        String role = "Java Developer";

        when(geminiService.analyzeResume(resume, role)).thenThrow(new RuntimeException("Gemini failure"));
        when(groqService.analyzeResume(resume, role)).thenThrow(new RuntimeException("Groq failure"));
        when(openRouterService.analyzeResume(resume, role)).thenThrow(new RuntimeException("OpenRouter failure"));

        // Act & Assert
        Exception exception = assertThrows(RuntimeException.class, () -> {
            fallbackAiService.analyzeResume(resume, role);
        });

        assertTrue(exception.getMessage().contains("All AI providers (Gemini, Groq, OpenRouter) failed"));
        verify(geminiService, times(1)).analyzeResume(resume, role);
        verify(groqService, times(1)).analyzeResume(resume, role);
        verify(openRouterService, times(1)).analyzeResume(resume, role);
    }
}
