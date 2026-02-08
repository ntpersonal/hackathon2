const { Document, User, Project, Meeting, Log, ProjectMember, Team, TeamMember } = require('../models');
const { notifyDocumentUploaded } = require('../utils/notificationHelper');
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
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.0-flash';

if (GoogleGenerativeAI && process.env.GOOGLE_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    // Safety: BLOCK_ONLY_HIGH so document content is less likely to be blocked
    const { HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
    const safetySettings = [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    ];
    model = genAI.getGenerativeModel({ model: GEMINI_MODEL, safetySettings });
    console.log('✅ Gemini AI initialized successfully with model:', GEMINI_MODEL);
  } catch (error) {
    console.error('❌ Failed to initialize Gemini:', error.message);
  }
} else {
  console.warn('⚠️ Gemini API key not found in environment variables');
}

/** Types acceptés par le modèle (français) */
const BACKEND_TYPES = ['rapport', 'compte_rendu_reunion', 'document_administratif', 'projet', 'recherche', 'autre'];

/**
 * Normalise le type de document : accepte les valeurs envoyées par le front (anglais) ou déjà en français.
 * @param {string} type - type envoyé par le client (ex: project_doc, report, autre, projet)
 * @returns {string} - type valide pour le modèle (rapport, projet, autre, etc.)
 */
function mapDocumentType(type) {
  if (!type || typeof type !== 'string') return 'autre';
  const t = type.trim().toLowerCase();
  if (BACKEND_TYPES.includes(t)) return t;
  const map = {
    report: 'rapport',
    admin_doc: 'document_administratif',
    meeting_minutes: 'compte_rendu_reunion',
    project_doc: 'projet',
    research: 'recherche',
    other: 'autre',
  };
  return map[t] || 'autre';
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
 * Generate AI summary using Gemini (tries main model, then fallback model)
 */
const generateAISummary = async (text, documentType) => {
  if (!genAI || !process.env.GOOGLE_API_KEY) {
    console.warn('Gemini not available');
    return null;
  }

  if (!text || text.trim().length === 0) {
    console.warn('No text provided for summarization');
    return null;
  }

  const maxLength = 100000;
  const truncatedText = text.length > maxLength ? text.substring(0, maxLength) : text;

  const prompt = `Analysez ce document de type "${documentType}" et créez un résumé COURT et CONCIS adapté pour une lecture vocale (maximum 150 mots).

Le résumé doit inclure:
1. L'objectif principal du document (1 phrase)
2. Les 3-4 points clés les plus importants
3. Les dates ou échéances critiques (si présentes)
4. Une conclusion brève

Utilisez un langage simple et fluide, facile à lire à voix haute.

Document:
${truncatedText}`;

  const modelNames = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastError = null;
  const { HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
  const safetySettings = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  ];

  for (const modelName of modelNames) {
    try {
      const currentModel = genAI.getGenerativeModel({ model: modelName, safetySettings });

      console.log('Generating AI summary with model:', modelName);
      const result = await currentModel.generateContent(prompt);
      const response = result.response;

      let summary;
      try {
        summary = response.text ? response.text() : '';
      } catch (textError) {
        lastError = textError;
        console.warn('Response.text() failed (e.g. blocked):', textError.message);
        continue;
      }

      if (!summary || typeof summary !== 'string' || !summary.trim()) {
        console.warn('Empty summary from model', modelName);
        continue;
      }

      console.log('AI summary generated with', modelName, 'length:', summary.length);
      return {
        summary: summary.trim(),
        wordCount: text.split(/\s+/).length,
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      lastError = error;
      console.error('Error generating AI summary with', modelName, ':', error.message);
      if (error.message && (error.message.includes('404') || error.message.includes('not found'))) {
        console.warn('Model may not be available for this API key, trying fallback...');
      }
    }
  }

  if (lastError) {
    console.error('All models failed. Last error:', lastError.message);
  }
  return null;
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

      // Vérifier les permissions : admin, chef de projet ou membre du projet
      if (req.user.role !== 'admin') {
        const membership = await ProjectMember.findOne({
          where: {
            projectId: projectId,
            userId: req.user.id
          }
        });

        if (!membership) {
          fs.unlinkSync(req.file.path);
          return res.status(403).json({
            success: false,
            message: 'Vous n\'avez pas accès à ce projet'
          });
        }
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
    if (generateSummary === 'true' && genAI) {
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

    // Créer le document (type normalisé : front peut envoyer project_doc, report, etc.)
    const document = await Document.create({
      title,
      description: description || null,
      type: mapDocumentType(type),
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

    // Notify team managers about the document upload
    try {
      // Get all teams where the uploader is a member
      const userTeams = await TeamMember.findAll({
        where: { userId: req.user.id },
        include: [{
          model: Team,
          as: 'team',
          include: [{
            model: TeamMember,
            as: 'members',
            where: { role: 'manager' },
            include: [{
              model: User,
              as: 'user',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }]
          }]
        }]
      });

      // Collect all unique team managers
      const teamManagers = [];
      const managerIds = new Set();

      for (const userTeam of userTeams) {
        if (userTeam.team && userTeam.team.members) {
          for (const member of userTeam.team.members) {
            if (member.user && !managerIds.has(member.user.id)) {
              managerIds.add(member.user.id);
              teamManagers.push(member.user);
            }
          }
        }
      }

      // Send notifications to team managers
      if (teamManagers.length > 0) {
        await notifyDocumentUploaded(uploadedDocument, req.user, teamManagers);
      }
    } catch (notifError) {
      console.error('Error sending document upload notifications:', notifError);
      // Don't fail the upload if notification fails
    }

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
    if (!genAI || !process.env.GOOGLE_API_KEY) {
      console.error('Gemini not initialized. API Key:', process.env.GOOGLE_API_KEY ? 'Present' : 'Missing');
      return res.status(503).json({
        success: false,
        message: 'Service de résumé AI non disponible. Veuillez configurer GOOGLE_API_KEY dans .env.'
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
      console.error('Failed to generate AI summary (tried', GEMINI_MODEL, 'and', GEMINI_FALLBACK_MODEL, ')');
      return res.status(500).json({
        success: false,
        message: 'Impossible de générer le résumé. Vérifiez que GOOGLE_API_KEY est valide et que les quotas Gemini ne sont pas dépassés. Vous pouvez définir GEMINI_MODEL=gemini-2.0-flash dans .env si nécessaire.'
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
    const message = error?.message || String(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du résumé',
      error: message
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
      type: type !== undefined ? mapDocumentType(type) : document.type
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

/**
 * @desc    Récupérer l'historique des versions d'un document
 * @route   GET /api/documents/:id/versions
 * @access  Private
 */
const getDocumentVersions = async (req, res) => {
  try {
    const { id } = req.params;

    const document = await Document.findByPk(id);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    // Vérifier les permissions d'accès
    const hasAccess = await document.canUserAccess(req.user.id, req.user.role);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé à ce document'
      });
    }

    const versions = await Document.getVersionHistory(id);

    res.status(200).json({
      success: true,
      data: {
        versions,
        total: versions.length
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des versions:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des versions du document'
    });
  }
};

/**
 * @desc    Créer une nouvelle version d'un document
 * @route   POST /api/documents/:id/versions
 * @access  Private
 */
const createDocumentVersion = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier n\'a été uploadé'
      });
    }

    const originalDocument = await Document.findByPk(id);
    if (!originalDocument) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Document original non trouvé'
      });
    }

    // Vérifier les permissions : admin, chef de projet ou créateur du document
    const hasAccess = await originalDocument.canUserAccess(req.user.id, req.user.role);
    if (!hasAccess && originalDocument.uploadedBy !== req.user.id && req.user.role !== 'admin') {
      fs.unlinkSync(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de créer une nouvelle version'
      });
    }

    // Créer la nouvelle version
    const newVersion = await Document.createNewVersion(id, {
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user.id
    });

    // Logger l'action
    await Log.create({
      action: 'CREATE_DOCUMENT_VERSION',
      description: `Nouvelle version créée pour: ${originalDocument.title}`,
      entityType: 'document',
      entityId: newVersion.id,
      oldValue: { version: originalDocument.version },
      newValue: { version: newVersion.version },
      performedBy: req.user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      timestamp: new Date()
    });

    // Récupérer la nouvelle version avec les relations
    const createdVersion = await Document.findByPk(newVersion.id, {
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Nouvelle version créée avec succès',
      data: { document: createdVersion }
    });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Erreur lors de la création de la version:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la nouvelle version'
    });
  }
};

/**
 * @desc    Rechercher des documents
 * @route   GET /api/documents/search
 * @access  Private
 */
const searchDocuments = async (req, res) => {
  try {
    const {
      query,
      type,
      tags,
      projectId,
      startDate,
      endDate,
      uploadedBy,
      page = 1,
      limit = 10
    } = req.query;

    const where = { isArchived: false };

    // Recherche par titre ou description
    if (query) {
      where[Op.or] = [
        { title: { [Op.like]: `%${query}%` } },
        { description: { [Op.like]: `%${query}%` } }
      ];
    }

    // Filtrer par type
    if (type) {
      where.type = type;
    }

    // Filtrer par projet
    if (projectId) {
      where.projectId = projectId;
    }

    // Filtrer par uploadeur
    if (uploadedBy) {
      where.uploadedBy = uploadedBy;
    }

    // Filtrer par date
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        where.createdAt[Op.lte] = new Date(endDate);
      }
    }

    // Filtrer par tags
    if (tags) {
      const tagArray = typeof tags === 'string' ? JSON.parse(tags) : tags;
      where.tags = { [Op.contains]: tagArray };
    }

    // Filtrer selon les permissions de l'utilisateur
    if (req.user.role !== 'admin') {
      where[Op.or] = [
        { accessLevel: 'public' },
        { uploadedBy: req.user.id },
        {
          accessLevel: 'project',
          projectId: {
            [Op.in]: await getUserProjectIds(req.user.id)
          }
        }
      ];
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: documents } = await Document.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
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
        }
      ]
    });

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
    console.error('Erreur lors de la recherche de documents:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche de documents'
    });
  }
};

/**
 * @desc    Récupérer les statistiques des documents
 * @route   GET /api/documents/stats
 * @access  Private (Admin ou Lead)
 */
const getDocumentStats = async (req, res) => {
  try {
    const { projectId } = req.query;

    const where = { isArchived: false };
    if (projectId) {
      where.projectId = projectId;
    }

    // Vérifier les permissions
    if (req.user.role !== 'admin' && projectId) {
      const membership = await ProjectMember.findOne({
        where: {
          projectId: projectId,
          userId: req.user.id
        }
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'Accès refusé'
        });
      }
    }

    const documents = await Document.findAll({ where });

    const stats = {
      total: documents.length,
      byType: {
        rapport: documents.filter(d => d.type === 'rapport').length,
        compte_rendu_reunion: documents.filter(d => d.type === 'compte_rendu_reunion').length,
        document_administratif: documents.filter(d => d.type === 'document_administratif').length,
        projet: documents.filter(d => d.type === 'projet').length,
        recherche: documents.filter(d => d.type === 'recherche').length,
        autre: documents.filter(d => d.type === 'autre').length
      },
      byAccessLevel: {
        public: documents.filter(d => d.accessLevel === 'public').length,
        team: documents.filter(d => d.accessLevel === 'team').length,
        project: documents.filter(d => d.accessLevel === 'project').length,
        restricted: documents.filter(d => d.accessLevel === 'restricted').length
      },
      totalSize: documents.reduce((sum, d) => sum + (d.fileSize || 0), 0),
      totalSizeMB: (documents.reduce((sum, d) => sum + (d.fileSize || 0), 0) / (1024 * 1024)).toFixed(2),
      recentUploads: documents.filter(d => {
        const uploadDate = new Date(d.createdAt);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return uploadDate >= weekAgo;
      }).length
    };

    res.status(200).json({
      success: true,
      data: { stats }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
};

/**
 * Fonction utilitaire pour récupérer les IDs des projets d'un utilisateur
 */
async function getUserProjectIds(userId) {
  const memberships = await ProjectMember.findAll({
    where: { userId },
    attributes: ['projectId']
  });
  return memberships.map(m => m.projectId);
}

module.exports = {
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
};
