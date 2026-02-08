const express = require('express');
const router = express.Router();
const {
  uploadDocument,
  getAllDocuments,
  getDocumentById,
  downloadDocument,
  updateDocument,
  deleteDocument,
  getProjectDocuments,
  generateDocumentSummary,
  searchDocuments,
  getDocumentStats
} = require('../controllers/documentController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

/**
 * @route   GET /api/documents/search
 * @desc    Rechercher des documents
 * @access  Private
 */
router.get('/search', protect, searchDocuments);

/**
 * @route   GET /api/documents/stats
 * @desc    Récupérer les statistiques des documents
 * @access  Private (Admin ou Lead)
 */
router.get('/stats', protect, authorize('admin', 'lead'), getDocumentStats);

/**
 * @route   GET /api/documents
 * @desc    Récupérer tous les documents
 * @access  Private
 */
router.get('/', protect, getAllDocuments);

/**
 * @route   GET /api/documents/:id
 * @desc    Récupérer un document par ID
 * @access  Private
 */
router.get('/:id', protect, getDocumentById);

/**
 * @route   POST /api/documents
 * @desc    Upload un document
 * @access  Private
 */
router.post('/', protect, upload.single('file'), uploadDocument);

/**
 * @route   GET /api/documents/project/:projectId
 * @desc    Récupérer tous les documents d'un projet
 * @access  Private
 */
router.get('/project/:projectId', protect, getProjectDocuments);

/**
 * @route   GET /api/documents/:id/download
 * @desc    Télécharger un document
 * @access  Private
 */
router.get('/:id/download', protect, downloadDocument);

/**
 * @route   POST /api/documents/:id/generate-summary
 * @desc    Générer ou regénérer le résumé AI pour un document
 * @access  Private
 */
router.post('/:id/generate-summary', protect, generateDocumentSummary);

/**
 * @route   GET /api/documents/:id
 * @desc    Récupérer un document par ID
 * @access  Private
 */
router.get('/:id', protect, getDocumentById);

/**
 * @route   PUT /api/documents/:id
 * @desc    Mettre à jour les métadonnées d'un document
 * @access  Private
 */
router.put('/:id', protect, updateDocument);

/**
 * @route   DELETE /api/documents/:id
 * @desc    Archiver ou supprimer définitivement un document
 * @access  Private
 * @query   permanent=true (optionnel pour suppression physique)
 */
router.delete('/:id', protect, deleteDocument);

/**
 * @route   GET /api/documents/project/:projectId
 * @desc    Récupérer tous les documents d'un projet
 * @access  Private
 */
router.get('/project/:projectId', protect, getProjectDocuments);

module.exports = router;
