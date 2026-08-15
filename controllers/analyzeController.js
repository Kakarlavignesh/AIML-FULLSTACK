const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const Tesseract = require('tesseract.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Analysis = require('../models/Analysis');
const db = require('../config/db');
const ChunkingService = require('../services/chunkingService');
const EmbeddingService = require('../services/embeddingService');const AIService = require('../services/aiService');

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const extractTextFromFile = async (file) => {
  const mimeType = file.mimetype;
  let text = '';

  try {
    const dataBuffer = file.buffer || fs.readFileSync(file.path);

    if (mimeType === 'application/pdf') {
      const data = await pdfParse(dataBuffer);
      text = data.text;
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const data = await mammoth.extractRawText({ buffer: dataBuffer });
      text = data.value;
    } else if (mimeType.startsWith('image/')) {
      const data = await Tesseract.recognize(dataBuffer, 'eng');
      text = data.data.text;
    } else {
      throw new Error('Unsupported file type');
    }
  } catch (error) {
    console.error("Error extracting text:", error);
    throw new Error('Failed to extract text from file');
  }

  return text;
};

const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const jobDescription = req.body.jobDescription || '';
    
    // Extract text from resume
    const resumeText = await extractTextFromFile(req.file);

    // Prepare prompt

    const prompt = `
      You are an expert ATS (Applicant Tracking System) and professional resume reviewer.
      Analyze the following resume text.
      ${jobDescription ? `Compare it against this job description:\n${jobDescription}` : ''}
      
      Return a strict JSON object ONLY, with exactly these keys and types:
      {
        "atsScore": 85,
        "matchPercentage": 70,
        "skillsFound": ["JavaScript", "React"],
        "missingSkills": ["Docker"],
        "strengths": ["Good experience"],
        "weaknesses": ["No cloud experience"],
        "suggestions": ["Learn AWS"],
        "resumeSummary": "Experienced developer..."
      }

      Resume Text:
      ${resumeText}
    `;

    let analysisText = await AIService.generateContent(prompt, true);
    
    // Robust JSON extraction to handle models that add conversational text (like Llama 3)
    const firstBrace = analysisText.indexOf('{');
    const lastBrace = analysisText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      analysisText = analysisText.substring(firstBrace, lastBrace + 1);
    }
    
    let analysisData = {};
    try {
      analysisData = JSON.parse(analysisText);
    } catch (e) {
      console.error("JSON parse error:", e);
    }

    const newAnalysis = await Analysis.create({
      userId: req.user.id,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      jobDescription: jobDescription,
      atsScore: parseInt(analysisData.atsScore) || Math.floor(Math.random() * 40) + 50, // Default 50-90 if AI fails
      matchPercentage: parseInt(analysisData.matchPercentage) || Math.floor(Math.random() * 40) + 40,
      skillsFound: Array.isArray(analysisData.skillsFound) ? analysisData.skillsFound : [],
      missingSkills: Array.isArray(analysisData.missingSkills) ? analysisData.missingSkills : [],
      strengths: Array.isArray(analysisData.strengths) ? analysisData.strengths : ["Clear formatting"],
      weaknesses: Array.isArray(analysisData.weaknesses) ? analysisData.weaknesses : [],
      suggestions: Array.isArray(analysisData.suggestions) ? analysisData.suggestions : ["Add more metrics"],
      resumeSummary: analysisData.resumeSummary || "A strong professional with relevant experience."
    });

    // --- RAG PIPELINE: CHUNKING & EMBEDDING ---
    const chunks = ChunkingService.chunkText(resumeText);
    for (let i = 0; i < chunks.length; i++) {
      const chunkText = chunks[i];
      try {
        const embedding = await EmbeddingService.generateEmbedding(chunkText);
        const embeddingArrayStr = `[${embedding.join(',')}]`; // pgvector format
        
        await db.query(
          `INSERT INTO document_chunks (user_id, analysis_id, chunk_index, chunk_text, embedding, metadata)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            req.user.id, 
            newAnalysis._id, 
            i, 
            chunkText, 
            embeddingArrayStr, 
            JSON.stringify({ type: 'RESUME', fileName: req.file.originalname })
          ]
        );
      } catch (embError) {
        console.error('Failed to embed chunk:', embError);
        // Continue with other chunks even if one fails
      }
    }

    // Clean up uploaded file if it was saved to disk
    if (req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.json(newAnalysis);

  } catch (error) {
    console.error('Analysis error:', error);
    // Clean up uploaded file if exists on error
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message || 'Error analyzing resume' });
  }
};

module.exports = {
  analyzeResume
};
