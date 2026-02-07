const { Document, User, Project, Meeting, Log } = require('../models');
const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');

// Load required dependencies
let GoogleGenerativeAI, PDFParse, mammoth;
try {
  const { GoogleGenerativeAI: GeminiAI } = require('@google/generative-ai');
  GoogleGenerativeAI = GeminiAI;
  
  // pdf-parse v2.x - extract the PDFParse class
  const pdfParseModule = require('pdf-parse');
  PDFParse = pdfParseModule.PDFParse;
  
  mammoth = require('mammoth');
  
  console.log('AI dependencies loaded successfully:', {
    GoogleGenerativeAI: !!GoogleGenerativeAI,
    PDFParse: typeof PDFParse,
    mammoth: !!mammoth
  });
} catch (error) {
  console.warn('AI dependencies not installed. AI summarization will be disabled.', error.message);
}

// Initialize Gemini client
let genAI, model;
if (GoogleGenerativeAI && process.env.GOOGLE_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    
    // ✅ Use the correct model name for your API key
    const modelName = 'gemini-2.5-flash';
    model = genAI.getGenerativeModel({ model: modelName });
    console.log('✅ Gemini AI initialized successfully with model:', modelName);
  } catch (error) {
    console.error('❌ Failed to initialize Gemini:', error.message);
  }
} else {
  console.warn('⚠️ Gemini API key not found in environment variables');
}

/**
 * Extract text from different file types
 */
const extractTextFromFile = async (filePath, mimeType) => {
  try {
    console.log('Extracting text from file:', { filePath, mimeType });
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error('File does not exist:', filePath);
      return null;
    }
    
    // Check if libraries are loaded
    console.log('Libraries available:', { PDFParse: typeof PDFParse, mammoth: !!mammoth });
    
    // PDF files
    if (mimeType === 'application/pdf') {
      if (!PDFParse) {
        console.error('PDFParse not available');
        return null;
      }
      console.log('Processing PDF file...');
      const dataBuffer = fs.readFileSync(filePath);
      console.log('PDF buffer size:', dataBuffer.length);
      
      // ✅ pdf-parse v2.x: Create instance and call getText()
      const parser = new PDFParse({ data: dataBuffer });
      const result = await parser.getText();
      console.log('PDF text extracted, length:', result.text.length);
      return result.text;
    }
    
    // Word documents (.docx)
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      if (!mammoth) {
        console.error('mammoth library not loaded');
        return null;
      }
      console.log('Processing DOCX file...');
      const result = await mammoth.extractRawText({ path: filePath });
      console.log('DOCX text extracted, length:', result.value.length);
      return result.value;
    }
    
    // Text files
    if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      console.log('Processing text file...');
      const text = fs.readFileSync(filePath, 'utf8');
      console.log('Text file extracted, length:', text.length);
      return text;
    }
    
    console.log('Unsupported mime type:', mimeType);
    return null;
  } catch (error) {
    console.error('Error extracting text:', error);
    return null;
  }
};

/**
 * Generate AI summary using Gemini
 */
const generateAISummary = async (text, documentType) => {
  try {
    if (!model) {
      console.warn('Gemini model not initialized');
      return null;
    }

    if (!text || text.trim().length === 0) {
      console.warn('No text provided for summarization');
      return null;
    }

    // Truncate text if too long (Gemini has a 30k token limit for gemini-pro)
    const maxLength = 100000;
    const truncatedText = text.length > maxLength ? text.substring(0, maxLength) : text;

    console.log('Generating AI summary for document type:', documentType);
    console.log('Text length:', text.length, 'Truncated length:', truncatedText.length);

    const prompt = `Analysez ce document de type "${documentType}" et créez un résumé COURT et CONCIS adapté pour une lecture vocale (maximum 150 mots).

Le résumé doit inclure:
1. L'objectif principal du document (1 phrase)
2. Les 3-4 points clés les plus importants
3. Les dates ou échéances critiques (si présentes)
4. Une conclusion brève

Utilisez un langage simple et fluide, facile à lire à voix haute.

Document:
${truncatedText}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const summary = response.text();
    
    console.log('AI summary generated, length:', summary.length);
    
    return {
      summary,
      wordCount: text.split(/\s+/).length,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error generating AI summary:', error);
    console.error('Error details:', {
      message: error.message,
      status: error.status,
      type: error.type
    });
    return null;
  }
};

/**
 * @desc    Upload un document
 * @route   POST /api/documents
 * @access  Private
 */
const uploadDocument = async (req, res) => {
  try {
    // Vérifier qu'un fichier a été uploadé
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier n\'a été uploadé'
      });
    }

    const { title, description, type, projectId, meetingId, generateSummary = 'true' } = req.body;

    // Validation des champs requis
    if (!title) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Le titre du document est requis'
      });
    }

    // Vérifier que le projet existe si projectId est fourni
    if (projectId) {
      const project = await Project.findByPk(projectId);
      if (!project) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({
          success: false,
          message: 'Projet non trouvé'
        });
      }
    }

    // Vérifier que la réunion existe si meetingId est fourni
    if (meetingId) {
      const meeting = await Meeting.findByPk(meetingId);
      if (!meeting) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({
          success: false,
          message: 'Réunion non trouvée'
        });
      }
    }

    // Extract text and generate summary if requested
    let aiSummary = null;
    if (generateSummary === 'true' && model) {
      try {
        const extractedText = await extractTextFromFile(req.file.path, req.file.mimetype);
        if (extractedText) {
          aiSummary = await generateAISummary(extractedText, type || 'other');
        }
      } catch (summaryError) {
        console.error('Error during summarization:', summaryError);
        // Continue without summary - don't fail the upload
      }
    }

    // Créer le document
    const document = await Document.create({
      title,
      description: description || null,
      type: type || 'other',
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      projectId: projectId || null,
      meetingId: meetingId || null,
      uploadedBy: req.user.id,
      isArchived: false,
      aiSummary: aiSummary
    });

    // Logger l'action
    await Log.create({
      action: 'UPLOAD_DOCUMENT',
      description: `Document uploadé: ${document.title}${aiSummary ? ' (avec résumé AI)' : ''}`,
      entityType: 'document',
      entityId: document.id,
      oldValue: null,
      newValue: {
        title: document.title,
        type: document.type,
        fileSize: document.fileSize,
        projectId: document.projectId,
        meetingId: document.meetingId,
        hasSummary: !!aiSummary
      },
      performedBy: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    // Récupérer le document complet avec les relations
    const uploadedDocument = await Document.findByPk(document.id, {
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'status']
        },
        {
          model: Meeting,
          as: 'meeting',
          attributes: ['id', 'title', 'meetingDate']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Document uploadé avec succès',
      data: { document: uploadedDocument }
    });

  } catch (error) {
    // Supprimer le fichier si erreur lors de la création
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Erreur lors de l\'upload du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload du document'
    });
  }
};

/**
 * @desc    Générer ou regénérer le résumé AI pour un document existant
 * @route   POST /api/documents/:id/generate-summary
 * @access  Private
 */
const generateDocumentSummary = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if Gemini is available
    if (!model) {
      console.error('Gemini model not initialized. API Key:', process.env.GOOGLE_API_KEY ? 'Present' : 'Missing');
      return res.status(503).json({
        success: false,
        message: 'Service de résumé AI non disponible. Veuillez configurer GOOGLE_API_KEY.'
      });
    }

    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    console.log('Document found:', {
      id: document.id,
      title: document.title,
      mimeType: document.mimeType,
      filePath: document.filePath
    });

    // Check if file exists
    if (!fs.existsSync(document.filePath)) {
      console.error('File not found at path:', document.filePath);
      return res.status(404).json({
        success: false,
        message: 'Fichier non trouvé sur le serveur'
      });
    }

    console.log('File exists, attempting to extract text...');

    // Extract text from file
    const extractedText = await extractTextFromFile(document.filePath, document.mimeType);

    if (!extractedText) {
      console.error('Failed to extract text. MimeType:', document.mimeType);
      return res.status(400).json({
        success: false,
        message: `Impossible d'extraire le texte de ce type de fichier (${document.mimeType}). Types supportés: PDF (application/pdf), DOCX (application/vnd.openxmlformats-officedocument.wordprocessingml.document), TXT (text/plain)`
      });
    }

    console.log('Text extracted successfully, length:', extractedText.length);

    // Generate AI summary
    const aiSummary = await generateAISummary(extractedText, document.type);

    if (!aiSummary) {
      console.error('Failed to generate AI summary');
      return res.status(500).json({
        success: false,
        message: 'Erreur lors de la génération du résumé'
      });
    }

    console.log('AI summary generated successfully');

    // Update document with AI summary
    await document.update({
      aiSummary: aiSummary
    });

    // Log the action
    await Log.create({
      action: 'GENERATE_AI_SUMMARY',
      description: `Résumé AI généré pour: ${document.title}`,
      entityType: 'document',
      entityId: document.id,
      oldValue: null,
      newValue: { hasSummary: true },
      performedBy: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Résumé AI généré avec succès',
      data: { 
        summary: aiSummary,
        document: {
          id: document.id,
          title: document.title,
          type: document.type
        }
      }
    });

  } catch (error) {
    console.error('Erreur lors de la génération du résumé:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du résumé',
      error: error.message
    });
  }
};

/**
 * @desc    Récupérer tous les documents
 * @route   GET /api/documents
 * @access  Private
 */
const getAllDocuments = async (req, res) => {
  try {
    const {
      type,
      projectId,
      meetingId,
      isArchived = 'false',
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      order = 'DESC'
    } = req.query;

    // Construire les conditions de filtrage
    const where = {};

    if (type) {
      where.type = type;
    }

    if (projectId) {
      where.projectId = projectId;
    }

    if (meetingId) {
      where.meetingId = meetingId;
    }

    // Filtrer par isArchived
    where.isArchived = isArchived === 'true';

    // Calculer l'offset pour la pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Récupérer les documents avec pagination
    const { count, rows: documents } = await Document.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [[sortBy, order.toUpperCase()]],
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'status']
        },
        {
          model: Meeting,
          as: 'meeting',
          attributes: ['id', 'title', 'meetingDate']
        }
      ]
    });

    // Calculer le nombre total de pages
    const totalPages = Math.ceil(count / parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        documents,
        total: count,
        page: parseInt(page),
        totalPages,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des documents:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des documents'
    });
  }
};

/**
 * @desc    Récupérer un document par ID
 * @route   GET /api/documents/:id
 * @access  Private
 */
const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;

    const document = await Document.findByPk(id, {
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'description', 'status', 'category']
        },
        {
          model: Meeting,
          as: 'meeting',
          attributes: ['id', 'title', 'description', 'meetingDate', 'status']
        }
      ]
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      data: { document }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du document'
    });
  }
};

/**
 * @desc    Télécharger un document
 * @route   GET /api/documents/:id/download
 * @access  Private
 */
const downloadDocument = async (req, res) => {
  try {
    const { id } = req.params;

    // Récupérer le document
    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    // Vérifier que le fichier existe
    if (!fs.existsSync(document.filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Fichier non trouvé sur le serveur'
      });
    }

    // Logger l'action de téléchargement
    await Log.create({
      action: 'DOWNLOAD_DOCUMENT',
      description: `Document téléchargé: ${document.title}`,
      entityType: 'document',
      entityId: document.id,
      oldValue: null,
      newValue: {
        title: document.title,
        downloadedBy: req.user.id
      },
      performedBy: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    // Extraire le nom original du fichier
    const originalName = path.basename(document.filePath);

    // Télécharger le fichier
    res.download(document.filePath, originalName, (err) => {
      if (err) {
        console.error('Erreur lors du téléchargement:', err);
        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: 'Erreur lors du téléchargement du fichier'
          });
        }
      }
    });

  } catch (error) {
    console.error('Erreur lors du téléchargement du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement du document'
    });
  }
};

/**
 * @desc    Mettre à jour un document
 * @route   PUT /api/documents/:id
 * @access  Private
 */
const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, type } = req.body;

    // Récupérer le document existant
    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    // Sauvegarder les anciennes valeurs pour le log
    const oldValue = {
      title: document.title,
      description: document.description,
      type: document.type
    };

    // Mettre à jour le document (pas le fichier, seulement les métadonnées)
    await document.update({
      title: title !== undefined ? title : document.title,
      description: description !== undefined ? description : document.description,
      type: type !== undefined ? type : document.type
    });

    // Nouvelles valeurs pour le log
    const newValue = {
      title: document.title,
      description: document.description,
      type: document.type
    };

    // Logger l'action
    await Log.create({
      action: 'UPDATE_DOCUMENT',
      description: `Document mis à jour: ${document.title}`,
      entityType: 'document',
      entityId: document.id,
      oldValue,
      newValue,
      performedBy: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    // Récupérer le document mis à jour avec les relations
    const updatedDocument = await Document.findByPk(document.id, {
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'status']
        },
        {
          model: Meeting,
          as: 'meeting',
          attributes: ['id', 'title', 'meetingDate']
        }
      ]
    });

    res.status(200).json({
      success: true,
      message: 'Document mis à jour avec succès',
      data: { document: updatedDocument }
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du document'
    });
  }
};

/**
 * @desc    Supprimer un document (soft delete)
 * @route   DELETE /api/documents/:id
 * @access  Private
 */
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { permanent } = req.query; // ?permanent=true pour suppression physique

    const document = await Document.findByPk(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    // Sauvegarder les informations avant suppression pour le log
    const documentData = {
      id: document.id,
      title: document.title,
      type: document.type,
      filePath: document.filePath
    };

    if (permanent === 'true') {
      // Suppression physique du fichier
      if (fs.existsSync(document.filePath)) {
        try {
          fs.unlinkSync(document.filePath);
        } catch (err) {
          console.error('Erreur lors de la suppression du fichier:', err);
        }
      }

      // Logger l'action avant la suppression
      await Log.create({
        action: 'DELETE_DOCUMENT_PERMANENT',
        description: `Document supprimé définitivement: ${document.title}`,
        entityType: 'document',
        entityId: document.id,
        oldValue: documentData,
        newValue: null,
        performedBy: req.user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        timestamp: new Date()
      });

      // Suppression en base de données
      await document.destroy();

      return res.status(200).json({
        success: true,
        message: 'Document supprimé définitivement avec succès'
      });
    } else {
      // Soft delete - archiver le document
      await document.update({ isArchived: true });

      // Logger l'action
      await Log.create({
        action: 'ARCHIVE_DOCUMENT',
        description: `Document archivé: ${document.title}`,
        entityType: 'document',
        entityId: document.id,
        oldValue: { isArchived: false },
        newValue: { isArchived: true },
        performedBy: req.user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        timestamp: new Date()
      });

      res.status(200).json({
        success: true,
        message: 'Document archivé avec succès',
        data: { document }
      });
    }

  } catch (error) {
    console.error('Erreur lors de la suppression du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du document'
    });
  }
};

/**
 * @desc    Récupérer tous les documents d'un projet
 * @route   GET /api/documents/project/:projectId
 * @access  Private
 */
const getProjectDocuments = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { isArchived = 'false', sortBy = 'createdAt', order = 'DESC' } = req.query;

    // Vérifier que le projet existe
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet non trouvé'
      });
    }

    // Construire les conditions de filtrage
    const where = {
      projectId,
      isArchived: isArchived === 'true'
    };

    // Récupérer tous les documents du projet
    const documents = await Document.findAll({
      where,
      order: [[sortBy, order.toUpperCase()]],
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Meeting,
          as: 'meeting',
          attributes: ['id', 'title', 'meetingDate']
        }
      ]
    });

    // Statistiques sur les documents
    const stats = {
      total: documents.length,
      byType: {
        report: documents.filter(d => d.type === 'report').length,
        admin_doc: documents.filter(d => d.type === 'admin_doc').length,
        meeting_minutes: documents.filter(d => d.type === 'meeting_minutes').length,
        project_doc: documents.filter(d => d.type === 'project_doc').length,
        research: documents.filter(d => d.type === 'research').length,
        other: documents.filter(d => d.type === 'other').length
      },
      totalSize: documents.reduce((sum, d) => sum + (d.fileSize || 0), 0),
      withSummary: documents.filter(d => d.aiSummary).length
    };

    res.status(200).json({
      success: true,
      data: {
        documents,
        stats,
        project: {
          id: project.id,
          name: project.name
        }
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des documents du projet:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des documents du projet'
    });
  }
};

module.exports = {
  uploadDocument,
  getAllDocuments,
  getDocumentById,
  downloadDocument,
  updateDocument,
  deleteDocument,
  getProjectDocuments,
  generateDocumentSummary
};
