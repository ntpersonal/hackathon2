/**
 * VoiceCraft Routes
 * Text-to-speech audio generation endpoints
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  generateAudio,
  downloadAudio,
  deleteAudio,
  listAudio,
  healthCheck
} = require('../controllers/voicecraftController');

// Public routes
router.get('/health', healthCheck);

// Protected routes (require authentication)
router.post('/generate', protect, generateAudio);
router.get('/download/:audioId', protect, downloadAudio);
router.delete('/delete/:audioId', protect, deleteAudio);
router.get('/list', protect, listAudio);

module.exports = router;
