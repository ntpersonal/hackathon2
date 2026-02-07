-- Migration pour améliorer la table documents
-- Date: 2024-02-07
-- Description: Ajout des champs pour versioning, tags, et contrôle d'accès

-- 1. Vérifier si la colonne existe avant de la modifier
SET @dbname = DATABASE();
SET @tablename = 'documents';
SET @columnname = 'type';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN type ENUM('rapport', 'compte_rendu_reunion', 'document_administratif', 'projet', 'recherche', 'autre') NOT NULL DEFAULT 'autre'"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 2. Modifier le type ENUM pour les types de documents (si existe déjà)
ALTER TABLE documents 
MODIFY COLUMN type ENUM('rapport', 'compte_rendu_reunion', 'document_administratif', 'projet', 'recherche', 'autre') 
NOT NULL DEFAULT 'autre';

-- 3. Ajouter le champ version si n'existe pas
SET @columnname = 'version';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN version INT NOT NULL DEFAULT 1 COMMENT 'Numéro de version du document'"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 4. Ajouter le champ parentDocumentId si n'existe pas
SET @columnname = 'parentDocumentId';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN parentDocumentId INT NULL COMMENT 'ID du document parent pour le versioning'"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 5. Ajouter la contrainte de clé étrangère pour parentDocumentId si n'existe pas
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (constraint_name = 'fk_parent_document')
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD CONSTRAINT fk_parent_document FOREIGN KEY (parentDocumentId) REFERENCES documents(id) ON DELETE SET NULL"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 6. Ajouter le champ tags si n'existe pas
SET @columnname = 'tags';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN tags JSON NULL COMMENT 'Tags pour faciliter la recherche et le classement'"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 7. Ajouter le champ accessLevel si n'existe pas
SET @columnname = 'accessLevel';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (column_name = @columnname)
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN accessLevel ENUM('public', 'team', 'project', 'restricted') NOT NULL DEFAULT 'project' COMMENT 'Niveau d''accès au document'"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 8. Créer les index pour améliorer les performances (si n'existent pas)
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (index_name = 'idx_documents_version')
  ) > 0,
  "SELECT 1",
  "CREATE INDEX idx_documents_version ON documents(version)"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (index_name = 'idx_documents_parent')
  ) > 0,
  "SELECT 1",
  "CREATE INDEX idx_documents_parent ON documents(parentDocumentId)"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
    WHERE
      (table_name = @tablename)
      AND (table_schema = @dbname)
      AND (index_name = 'idx_documents_access_level')
  ) > 0,
  "SELECT 1",
  "CREATE INDEX idx_documents_access_level ON documents(accessLevel)"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 9. Mettre à jour les documents existants avec les valeurs par défaut
UPDATE documents 
SET version = 1 
WHERE version IS NULL OR version = 0;

UPDATE documents 
SET tags = JSON_ARRAY() 
WHERE tags IS NULL;

UPDATE documents 
SET accessLevel = 'project' 
WHERE accessLevel IS NULL OR accessLevel = '';

-- 10. Créer une vue pour faciliter l'accès aux dernières versions (drop si existe)
DROP VIEW IF EXISTS latest_document_versions;
CREATE VIEW latest_document_versions AS
SELECT d.*
FROM documents d
LEFT JOIN documents d2 ON d.id = d2.parentDocumentId OR (d.parentDocumentId IS NOT NULL AND d.parentDocumentId = d2.parentDocumentId)
WHERE d2.id IS NULL OR d.version >= d2.version
GROUP BY d.id;

-- 11. Créer une vue pour les statistiques des documents (drop si existe)
DROP VIEW IF EXISTS document_statistics;
CREATE VIEW document_statistics AS
SELECT 
    COUNT(*) as total_documents,
    SUM(CASE WHEN type = 'rapport' THEN 1 ELSE 0 END) as total_rapports,
    SUM(CASE WHEN type = 'compte_rendu_reunion' THEN 1 ELSE 0 END) as total_comptes_rendus,
    SUM(CASE WHEN type = 'document_administratif' THEN 1 ELSE 0 END) as total_docs_admin,
    SUM(CASE WHEN type = 'projet' THEN 1 ELSE 0 END) as total_docs_projet,
    SUM(CASE WHEN type = 'recherche' THEN 1 ELSE 0 END) as total_recherche,
    SUM(CASE WHEN type = 'autre' THEN 1 ELSE 0 END) as total_autres,
    SUM(fileSize) as total_size_bytes,
    ROUND(SUM(fileSize) / 1024 / 1024, 2) as total_size_mb,
    COUNT(DISTINCT projectId) as total_projects_with_docs,
    COUNT(DISTINCT uploadedBy) as total_uploaders
FROM documents
WHERE isArchived = 0;

-- Vérification de la migration
SELECT 'Migration terminée avec succès!' as status;
SELECT COUNT(*) as total_documents FROM documents;
SELECT * FROM document_statistics;
