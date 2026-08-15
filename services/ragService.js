const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../config/db');
const EmbeddingService = require('./embeddingService');
const AIService = require('./aiService');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

class RagService {
  /**
   * Embeds the user question, searches the database for top-K chunks belonging to the user,
   * constructs the context, and generates an answer using Gemini.
   */
  static async answerQuestion(userId, question, topK = 5) {
    try {
      // 1. Generate embedding for the question
      const questionEmbedding = await EmbeddingService.generateEmbedding(question);
      const embeddingArrayStr = `[${questionEmbedding.join(',')}]`;

      // 2. Perform Vector Similarity Search (Cosine distance: <=>)
      // Only search chunks belonging to this specific user!
      const searchResult = await db.query(
        `SELECT chunk_text, metadata, 1 - (embedding <=> $1::vector) AS similarity
         FROM document_chunks
         WHERE user_id = $2
         ORDER BY embedding <=> $1::vector
         LIMIT $3`,
        [embeddingArrayStr, userId, topK]
      );

      const chunks = searchResult.rows;

      if (chunks.length === 0) {
        return {
          answer: "I couldn't find enough relevant information in your uploaded resumes to answer that question.",
          sources: []
        };
      }

      // 3. Construct the context
      let contextString = '';
      const sources = [];

      chunks.forEach((chunk, index) => {
        contextString += `[Chunk ${index + 1}]\n${chunk.chunk_text}\n\n`;
        const meta = chunk.metadata;
        if (meta.fileName && !sources.includes(meta.fileName)) {
          sources.push(meta.fileName);
        }
      });

      // 4. Construct Prompt
      const prompt = `
        SYSTEM:
        You are an AI assistant for a resume analysis platform.
        Use the provided retrieved context from the user's uploaded documents to answer their question.
        Do not invent facts that are not supported by the context.
        If the information is not present in the retrieved context, clearly state that the information was not found.
        Keep answers concise, professional, and relevant.

        RETRIEVED CONTEXT:
        ${contextString}

        USER QUESTION:
        ${question}
      `;

      // 5. Generate Answer
      const answer = await AIService.generateContent(prompt, false);

      return {
        answer,
        sources
      };
    } catch (error) {
      console.error('RAG Error:', error);
      throw new Error('Failed to process RAG query');
    }
  }
}

module.exports = RagService;
