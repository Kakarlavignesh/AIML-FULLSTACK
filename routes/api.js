const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { analyzeResume } = require('../controllers/analyzeController');
const { queryResume } = require('../controllers/ragController');
const { startInterview, replyInterview } = require('../controllers/interviewController');
const Analysis = require('../models/Analysis');

// Middleware to protect routes
const ensureAuth = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized. Please log in.' });
};

// Multer configuration
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/jpg'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOCX, JPG, JPEG, and PNG are allowed.'), false);
  }
};

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// Routes
router.post('/analyze', ensureAuth, upload.single('resume'), analyzeResume);

router.get('/history', ensureAuth, async (req, res) => {
  try {
    const history = await Analysis.find({ userId: req.user.id });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

router.delete('/history/:id', ensureAuth, async (req, res) => {
  try {
    const analysis = await Analysis.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!analysis) return res.status(404).json({ error: 'Not found or unauthorized' });
    res.json({ message: 'Analysis deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete analysis' });
  }
});

router.post('/rag/query', ensureAuth, queryResume);

router.post('/interview/start', ensureAuth, startInterview);
router.post('/interview/reply', ensureAuth, replyInterview);

module.exports = router;
