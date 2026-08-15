const AIService = require('../services/aiService');
const db = require('../config/db');

const startInterview = async (req, res) => {
  try {
    // 1. Get the user's latest resume from document_chunks or Analysis table
    // Simplest is to get the latest analysis summary or we can just do a broad prompt
    const analysisResult = await db.query(
      `SELECT job_description FROM analyses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    
    let context = "";
    if (analysisResult.rows.length > 0 && analysisResult.rows[0].job_description) {
      context = `The user is applying for a job with this description: ${analysisResult.rows[0].job_description}`;
    }

    const prompt = `
      You are an expert technical interviewer conducting a mock interview.
      ${context}
      
      Start the interview by warmly welcoming the candidate and asking them the very first interview question (e.g., "Tell me about yourself" or a specific technical question).
      Do NOT provide any feedback yet, just ask the first question.
    `;

    const aiMessage = await AIService.generateContent(prompt, false);
    
    res.json({ message: aiMessage });
  } catch (error) {
    console.error('Error starting interview:', error);
    res.status(500).json({ error: 'Failed to start interview' });
  }
};

const replyInterview = async (req, res) => {
  try {
    const { history, answer } = req.body;
    
    // Construct the conversation history for the prompt
    let historyText = "CONVERSATION HISTORY:\\n";
    if (Array.isArray(history)) {
      history.forEach(msg => {
        historyText += `${msg.role.toUpperCase()}: ${msg.content}\\n`;
      });
    }

    const prompt = `
      You are an expert technical interviewer conducting a mock interview.
      
      ${historyText}
      
      CANDIDATE'S LATEST ANSWER:
      ${answer}
      
      INSTRUCTIONS:
      Evaluate the candidate's answer and provide structured feedback.
      Return a strict JSON object ONLY. 
      WARNING: You MUST use double quotes around all property names. Do NOT use single quotes.
      The JSON must contain exactly these keys:
      {
        "feedback": {
          "relevance": "<Score out of 10 and brief comment>",
          "communication": "<Score out of 10 and brief comment>",
          "proficiency": "<Score out of 10 and brief comment>"
        },
        "betterAnswer": "<A polished, ideal way to answer the previous question>",
        "nextQuestion": "<Your next follow-up interview question>"
      }
    `;

    let responseText = await AIService.generateContent(prompt, true);
    
    // Robust JSON extraction
    const firstBrace = responseText.indexOf('{');
    const lastBrace = responseText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      responseText = responseText.substring(firstBrace, lastBrace + 1);
    }
    
    const parsedMessage = JSON.parse(responseText);
    
    res.json({ message: parsedMessage });
  } catch (error) {
    console.error('Error replying to interview:', error);
    res.status(500).json({ error: 'Failed to process interview reply' });
  }
};

module.exports = {
  startInterview,
  replyInterview
};
