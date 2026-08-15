const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

class AIService {
  static async generateContent(prompt, requireJson = false) {
    const promises = [];

    // 1. Gemini Promise
    promises.push((async () => {
      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        generationConfig: requireJson ? { responseMimeType: "application/json" } : {}
      });
      const result = await model.generateContent(prompt);
      return result.response.text();
    })());

    // 2. Groq Promise
    if (process.env.GROQ_API_KEY) {
      promises.push((async () => {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [{ role: "user", content: prompt }],
            ...(requireJson && { response_format: { type: "json_object" } })
          })
        });
        if (!response.ok) throw new Error(await response.text());
        const data = await response.json();
        return data.choices[0].message.content;
      })());
    }

    // 3. OpenRouter Promise
    if (process.env.OPENROUTER_API_KEY) {
      promises.push((async () => {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "meta-llama/llama-3.1-8b-instruct",
            messages: [{ role: "user", content: prompt }],
            ...(requireJson && { response_format: { type: "json_object" } })
          })
        });
        if (!response.ok) throw new Error(await response.text());
        const data = await response.json();
        return data.choices[0].message.content;
      })());
    }

    try {
      // Race all available APIs. The first one to successfully resolve wins!
      return await Promise.any(promises);
    } catch (error) {
      console.error("All AI providers failed:", error);
      throw new Error("All AI providers are currently unavailable. Please try again later.");
    }
  }
}

module.exports = AIService;
