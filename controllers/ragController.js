const RagService = require('../services/ragService');

const queryResume = async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Please provide a question' });
    }

    const result = await RagService.answerQuestion(req.user.id, question);
    
    res.json(result);
  } catch (error) {
    console.error('Query Error:', error);
    res.status(500).json({ error: 'Failed to answer question' });
  }
};

module.exports = {
  queryResume
};
