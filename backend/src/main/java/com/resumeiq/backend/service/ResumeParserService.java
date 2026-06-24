package com.resumeiq.backend.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Service
public class ResumeParserService {

    public String extractText(MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename();
        if (filename == null) return "";
        
        String lowerCaseName = filename.toLowerCase();
        if (lowerCaseName.endsWith(".pdf")) {
            return extractTextFromPDF(file);
        } else if (lowerCaseName.endsWith(".docx")) {
            return extractTextFromDocx(file);
        } else if (lowerCaseName.endsWith(".doc")) {
            return extractTextFromDoc(file);
        }
        throw new IllegalArgumentException("Plzz upload in these 3 formats only: pdf, docx, doc.");
    }

    public String extractTextFromBytes(byte[] fileData, String filename) throws IOException {
        if (filename == null) return "";
        String lowerCaseName = filename.toLowerCase();
        
        java.io.ByteArrayInputStream bis = new java.io.ByteArrayInputStream(fileData);
        if (lowerCaseName.endsWith(".pdf")) {
            try (PDDocument document = PDDocument.load(bis)) {
                PDFTextStripper stripper = new PDFTextStripper();
                return stripper.getText(document);
            }
        } else if (lowerCaseName.endsWith(".docx")) {
            try (XWPFDocument doc = new XWPFDocument(bis);
                 XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
                return extractor.getText();
            }
        } else if (lowerCaseName.endsWith(".doc")) {
            try (HWPFDocument doc = new HWPFDocument(bis);
                 WordExtractor extractor = new WordExtractor(doc)) {
                return extractor.getText();
            }
        }
        throw new IllegalArgumentException("Plzz upload in these 3 formats only: pdf, docx, doc.");
    }

    private String extractTextFromPDF(MultipartFile file) throws IOException {
        try (PDDocument document = PDDocument.load(file.getInputStream())) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        }
    }

    private String extractTextFromDocx(MultipartFile file) throws IOException {
        try (XWPFDocument doc = new XWPFDocument(file.getInputStream());
             XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
            return extractor.getText();
        }
    }

    private String extractTextFromDoc(MultipartFile file) throws IOException {
        try (HWPFDocument doc = new HWPFDocument(file.getInputStream());
             WordExtractor extractor = new WordExtractor(doc)) {
            return extractor.getText();
        }
    }
}

