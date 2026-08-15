const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

class EmbeddingService {
  /**
   * Generates a 768-dimensional embedding vector for the given text using Gemini.
   */
  static async generateEmbedding(text) {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-embedding-2" });
      const result = await model.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw new Error('Failed to generate embedding');
    }
  }

  /**
   * Generates embeddings for an array of texts.
   */
  static async generateEmbeddingsBatch(texts) {
    // text-embedding-004 supports batch embedding, but for simplicity we map
    const embeddings = [];
    for (const text of texts) {
      const embedding = await this.generateEmbedding(text);
      embeddings.push(embedding);
    }
    return embeddings;
  }
}

module.exports = EmbeddingService;
