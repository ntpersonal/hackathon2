module.exports = (sequelize, DataTypes) => {
  const Document = sequelize.define('Document', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Le titre du document est requis'
        },
        len: {
          args: [1, 255],
          msg: 'Le titre doit contenir entre 1 et 255 caractères'
        }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    type: {
      type: DataTypes.ENUM('rapport', 'compte_rendu_reunion', 'document_administratif', 'projet', 'recherche', 'autre'),
      allowNull: false,
      defaultValue: 'autre',
      validate: {
        isIn: {
          args: [['rapport', 'compte_rendu_reunion', 'document_administratif', 'projet', 'recherche', 'autre']],
          msg: 'Le type doit être rapport, compte_rendu_reunion, document_administratif, projet, recherche ou autre'
        }
      }
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: {
          args: [1],
          msg: 'La version doit être au moins 1'
        }
      }
    },
    parentDocumentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'documents',
        key: 'id'
      },
      onDelete: 'SET NULL',
      comment: 'ID du document parent pour le versioning'
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
      comment: 'Tags pour faciliter la recherche et le classement'
    },
    accessLevel: {
      type: DataTypes.ENUM('public', 'team', 'project', 'restricted'),
      allowNull: false,
      defaultValue: 'project',
      comment: 'Niveau d\'accès au document'
    },
    filePath: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Le chemin du fichier est requis'
        }
      }
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: {
          args: [0],
          msg: 'La taille du fichier ne peut pas être négative'
        }
      }
    },
    mimeType: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    projectId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'projects',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    meetingId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'meetings',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    uploadedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    isArchived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    aiSummary: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('aiSummary');
        return rawValue ? JSON.parse(rawValue) : null;
      },
      set(value) {
        this.setDataValue('aiSummary', value ? JSON.stringify(value) : null);
      }
    }
  }, {
    tableName: 'documents',
    timestamps: true,
    indexes: [
      {
        fields: ['type']
      },
      {
        fields: ['projectId']
      },
      {
        fields: ['meetingId']
      },
      {
        fields: ['uploadedBy']
      },
      {
        fields: ['isArchived']
      },
      {
        fields: ['parentDocumentId']
      },
      {
        fields: ['version']
      },
      {
        fields: ['accessLevel']
      }
    ]
  });

  // ============================================
  // MÉTHODES D'INSTANCE
  // ============================================

  /**
   * Obtenir la taille du fichier en MB
   * @returns {string}
   */
  Document.prototype.getFileSizeInMB = function() {
    if (!this.fileSize) return '0.00';
    return (this.fileSize / (1024 * 1024)).toFixed(2);
  };

  /**
   * Obtenir la taille du fichier en KB
   * @returns {string}
   */
  Document.prototype.getFileSizeInKB = function() {
    if (!this.fileSize) return '0';
    return (this.fileSize / 1024).toFixed(2);
  };

  /**
   * Vérifier si c'est une image
   * @returns {boolean}
   */
  Document.prototype.isImage = function() {
    if (!this.mimeType) return false;
    return this.mimeType.startsWith('image/');
  };

  /**
   * Vérifier si c'est un PDF
   * @returns {boolean}
   */
  Document.prototype.isPDF = function() {
    return this.mimeType === 'application/pdf';
  };

  /**
   * Vérifier si c'est un document Office
   * @returns {boolean}
   */
  Document.prototype.isOfficeDocument = function() {
    if (!this.mimeType) return false;
    const officeMimes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];
    return officeMimes.includes(this.mimeType);
  };

  /**
   * Archiver le document
   * @returns {Promise<Document>}
   */
  Document.prototype.archive = async function() {
    this.isArchived = true;
    return await this.save();
  };

  /**
   * Désarchiver le document
   * @returns {Promise<Document>}
   */
  Document.prototype.unarchive = async function() {
    this.isArchived = false;
    return await this.save();
  };

  // ============================================
  // MÉTHODES STATIQUES
  // ============================================

  /**
   * Obtenir les documents par type
   * @param {string} type
   * @returns {Promise<Document[]>}
   */
  Document.getByType = async function(type) {
    return await Document.findAll({
      where: { type, isArchived: false }
    });
  };

  /**
   * Obtenir les documents non archivés
   * @returns {Promise<Document[]>}
   */
  Document.getActive = async function() {
    return await Document.findAll({
      where: { isArchived: false }
    });
  };

  /**
   * Obtenir les documents archivés
   * @returns {Promise<Document[]>}
   */
  Document.getArchived = async function() {
    return await Document.findAll({
      where: { isArchived: true }
    });
  };

  /**
   * Calculer la taille totale des documents
   * @returns {Promise<number>}
   */
  Document.getTotalSize = async function() {
    const result = await Document.findAll({
      attributes: [
        [sequelize.fn('SUM', sequelize.col('fileSize')), 'totalSize']
      ]
    });
    return result[0]?.dataValues?.totalSize || 0;
  };

  /**
   * Obtenir l'historique des versions d'un document
   * @param {number} documentId
   * @returns {Promise<Document[]>}
   */
  Document.getVersionHistory = async function(documentId) {
    const document = await Document.findByPk(documentId);
    if (!document) return [];

    // Trouver le document racine
    let rootDocumentId = document.parentDocumentId || documentId;
    
    // Récupérer toutes les versions
    return await Document.findAll({
      where: {
        [sequelize.Op.or]: [
          { id: rootDocumentId },
          { parentDocumentId: rootDocumentId }
        ]
      },
      order: [['version', 'DESC']],
      include: [
        {
          model: sequelize.models.User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });
  };

  /**
   * Créer une nouvelle version d'un document
   * @param {number} documentId
   * @param {Object} newDocumentData
   * @returns {Promise<Document>}
   */
  Document.createNewVersion = async function(documentId, newDocumentData) {
    const originalDocument = await Document.findByPk(documentId);
    if (!originalDocument) {
      throw new Error('Document original non trouvé');
    }

    // Déterminer le document parent
    const parentId = originalDocument.parentDocumentId || originalDocument.id;
    
    // Trouver la version la plus récente
    const latestVersion = await Document.findOne({
      where: {
        [sequelize.Op.or]: [
          { id: parentId },
          { parentDocumentId: parentId }
        ]
      },
      order: [['version', 'DESC']]
    });

    const newVersion = latestVersion ? latestVersion.version + 1 : 2;

    // Créer la nouvelle version
    return await Document.create({
      ...newDocumentData,
      parentDocumentId: parentId,
      version: newVersion,
      title: originalDocument.title,
      description: originalDocument.description,
      type: originalDocument.type,
      projectId: originalDocument.projectId,
      meetingId: originalDocument.meetingId,
      tags: originalDocument.tags,
      accessLevel: originalDocument.accessLevel
    });
  };

  /**
   * Rechercher des documents par tags
   * @param {Array<string>} tags
   * @returns {Promise<Document[]>}
   */
  Document.searchByTags = async function(tags) {
    if (!tags || tags.length === 0) return [];
    
    return await Document.findAll({
      where: {
        tags: {
          [sequelize.Op.contains]: tags
        },
        isArchived: false
      }
    });
  };

  /**
   * Vérifier si un utilisateur a accès à un document
   * @param {number} userId
   * @param {string} userRole
   * @param {number} projectId
   * @returns {Promise<boolean>}
   */
  Document.prototype.canUserAccess = async function(userId, userRole, projectId = null) {
    // Admin a accès à tout
    if (userRole === 'admin') return true;

    // Document public accessible à tous
    if (this.accessLevel === 'public') return true;

    // Document uploadé par l'utilisateur
    if (this.uploadedBy === userId) return true;

    // Document de projet - vérifier si l'utilisateur est membre
    if (this.accessLevel === 'project' && this.projectId) {
      const ProjectMember = sequelize.models.ProjectMember;
      const membership = await ProjectMember.findOne({
        where: {
          projectId: this.projectId,
          userId: userId
        }
      });
      return !!membership;
    }

    // Document d'équipe - vérifier si l'utilisateur est dans l'équipe
    if (this.accessLevel === 'team') {
      // À implémenter selon la logique d'équipe
      return true;
    }

    // Document restreint - seulement le créateur et admin
    if (this.accessLevel === 'restricted') {
      return false;
    }

    return false;
  };

  return Document;
};
