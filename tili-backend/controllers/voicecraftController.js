/**
 * Google Text-to-Speech Controller
 * Handles text-to-speech generation using gTTS Python microservice
 */

const axios = require('axios');
const { Log } = require('../models');

// TTS service URL
const VOICECRAFT_SERVICE_URL = process.env.TTS_SERVICE_URL || 'http://localhost:5001';

/**
 * @desc    Generate audio from text using Google TTS
 * @route   POST /api/tts/generate
 * @access  Private
 */
const generateAudio = async (req, res) => {
  try {
    const { text, lang, slow } = req.body;

    console.log('🎤 TTS Request received:', {
      textLength: text?.length,
      lang: lang || 'en',
      slow: slow || false,
      user: req.user?.id
    });

    // Validation
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      console.error('❌ Validation failed: Empty text');
      return res.status(400).json({
        success: false,
        message: 'Text field is required and cannot be empty'
      });
    }

    if (text.length > 5000) {
      console.error('❌ Validation failed: Text too long');
      return res.status(400).json({
        success: false,
        message: 'Text is too long. Maximum 5000 characters allowed.'
      });
    }

    console.log('✅ Validation passed, calling Python service at:', VOICECRAFT_SERVICE_URL);

    // Log the request
    await Log.create({
      action: 'GENERATE_AUDIO',
      description: `Audio generation requested for text: ${text.substring(0, 50)}...`,
      entityType: 'tts',
      entityId: req.user?.id || 0, // Use user ID as entity ID
      oldValue: null,
      newValue: { text_length: text.length, lang: lang || 'en', slow: slow || false },
      performedBy: req.user?.id || null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    // Call Python microservice
    const response = await axios.post(
      `${VOICECRAFT_SERVICE_URL}/generate_audio`,
      {
        text: text.trim(),
        lang: lang || 'en',
        slow: slow || false
      },
      {
        timeout: 60000, // 60 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    // Return success response
    res.status(200).json({
      success: true,
      message: 'Audio generated successfully',
      data: {
        audio_id: response.data.audio_id,
        filename: response.data.filename,
        download_url: `/api/tts/download/${response.data.audio_id}`,
        text_length: response.data.text_length,
        language: response.data.language
      }
    });

  } catch (error) {
    console.error('❌ Error generating audio:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data
    });

    // Handle axios errors
    if (error.response) {
      // Python service returned an error
      return res.status(error.response.status).json({
        success: false,
        message: error.response.data.error || 'Failed to generate audio',
        error: process.env.NODE_ENV === 'development' ? error.response.data : undefined
      });
    } else if (error.code === 'ECONNREFUSED') {
      // Python service is not running
      console.error('❌ Python TTS service is not running on', VOICECRAFT_SERVICE_URL);
      console.error('💡 Start it with: cd voicecraft-service && start.bat');
      return res.status(503).json({
        success: false,
        message: 'Text-to-Speech service is not available. Please ensure the Python service is running on port 5001.'
      });
    } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      // Request timeout
      return res.status(504).json({
        success: false,
        message: 'Audio generation timed out. Please try with shorter text.'
      });
    }

    // Generic error
    res.status(500).json({
      success: false,
      message: 'An error occurred while generating audio',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Download generated audio file
 * @route   GET /api/tts/download/:audioId
 * @access  Private
 */
const downloadAudio = async (req, res) => {
  try {
    const { audioId } = req.params;
    const { delete: deleteAfter } = req.query;

    // Validate audioId format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(audioId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audio ID format'
      });
    }

    // Build URL with query parameters
    let url = `${VOICECRAFT_SERVICE_URL}/download_audio/${audioId}`;
    if (deleteAfter === 'true') {
      url += '?delete=true';
    }

    // Stream audio file from Python service
    const response = await axios.get(url, {
      responseType: 'stream',
      timeout: 30000
    });

    // Set headers
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', `attachment; filename="audio_${audioId}.mp3"`);

    // Pipe the stream
    response.data.pipe(res);

    // Log the download
    await Log.create({
      action: 'DOWNLOAD_AUDIO',
      description: `Audio file downloaded: ${audioId}`,
      entityType: 'voicecraft',
      entityId: audioId,
      oldValue: null,
      newValue: { delete_after: deleteAfter === 'true' },
      performedBy: req.user?.id || null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Error downloading audio:', error);

    if (error.response && error.response.status === 404) {
      return res.status(404).json({
        success: false,
        message: 'Audio file not found. It may have been deleted.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to download audio file',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Delete audio file
 * @route   DELETE /api/tts/delete/:audioId
 * @access  Private
 */
const deleteAudio = async (req, res) => {
  try {
    const { audioId } = req.params;

    // Validate audioId format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(audioId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audio ID format'
      });
    }

    // Call Python service to delete
    await axios.delete(`${VOICECRAFT_SERVICE_URL}/delete_audio/${audioId}`, {
      timeout: 10000
    });

    // Log the deletion
    await Log.create({
      action: 'DELETE_AUDIO',
      description: `Audio file deleted: ${audioId}`,
      entityType: 'voicecraft',
      entityId: audioId,
      oldValue: null,
      newValue: null,
      performedBy: req.user?.id || null,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Audio file deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting audio:', error);

    if (error.response && error.response.status === 404) {
      return res.status(404).json({
        success: false,
        message: 'Audio file not found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to delete audio file',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    List all generated audio files
 * @route   GET /api/tts/list
 * @access  Private (Admin only)
 */
const listAudio = async (req, res) => {
  try {
    // Call Python service
    const response = await axios.get(`${VOICECRAFT_SERVICE_URL}/list_audio`, {
      timeout: 10000
    });

    res.status(200).json({
      success: true,
      data: response.data
    });

  } catch (error) {
    console.error('Error listing audio files:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to list audio files',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * @desc    Check TTS service health
 * @route   GET /api/tts/health
 * @access  Public
 */
const healthCheck = async (req, res) => {
  try {
    const response = await axios.get(`${VOICECRAFT_SERVICE_URL}/health`, {
      timeout: 5000
    });

    res.status(200).json({
      success: true,
      service: 'Google Text-to-Speech',
      ...response.data
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      service: 'Google Text-to-Speech',
      status: 'unavailable',
      message: 'Text-to-Speech service is not responding'
    });
  }
};

module.exports = {
  generateAudio,
  downloadAudio,
  deleteAudio,
  listAudio,
  healthCheck
};
