import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Document {
  id: number;
  title: string;
  description?: string;
  type: 'report' | 'admin_doc' | 'meeting_minutes' | 'project_doc' | 'research' | 'other';
  filePath: string;
  fileSize: number;
  mimeType: string;
  projectId?: number;
  meetingId?: number;
  uploadedBy: number;
  isArchived: boolean;
  createdAt: string;
  aiSummary?: {
    summary: string;
    wordCount: number;
    generatedAt: string;
  };
  uploader?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  project?: {
    id: number;
    name: string;
    status: string;
  };
}

interface Stats {
  total: number;
  byType: {
    report: number;
    admin_doc: number;
    meeting_minutes: number;
    project_doc: number;
    research: number;
    other: number;
  };
  totalSize: number;
}

export function AdminDocumentsView() {
  const { token } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openSummaryDialog, setOpenSummaryDialog] = useState(false);
  const [editingDocument, setEditingDocument] = useState<Document | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    type: 'other' as Document['type'],
    file: null as File | null,
  });

  const fetchDocuments = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        isArchived: showArchived.toString(),
        limit: '1000',
      });
      
      if (filterType !== 'all') {
        params.append('type', filterType);
      }

      const response = await fetch(`${API_URL}/documents?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      
      if (data.success) {
        setDocuments(data.data.documents || []);
        calculateStats(data.data.documents || []);
      }
    } catch (err) {
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [token, filterType, showArchived]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const calculateStats = (docs: Document[]) => {
    const calculatedStats: Stats = {
      total: docs.length,
      byType: {
        report: docs.filter(d => d.type === 'report').length,
        admin_doc: docs.filter(d => d.type === 'admin_doc').length,
        meeting_minutes: docs.filter(d => d.type === 'meeting_minutes').length,
        project_doc: docs.filter(d => d.type === 'project_doc').length,
        research: docs.filter(d => d.type === 'research').length,
        other: docs.filter(d => d.type === 'other').length,
      },
      totalSize: docs.reduce((sum, d) => sum + (d.fileSize || 0), 0),
    };
    setStats(calculatedStats);
  };

  const handleUpload = async () => {
    if (!uploadData.file || !uploadData.title) {
      setError('Please provide a title and select a file');
      return;
    }
    if (!token) {
      setError('Vous devez être connecté pour déposer un document.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', uploadData.file);
      formData.append('title', uploadData.title);
      formData.append('description', uploadData.description);
      formData.append('type', uploadData.type);

      const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch(`${API_URL}/documents`, {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        fetchDocuments();
        setOpenUploadDialog(false);
        setUploadData({ title: '', description: '', type: 'other', file: null });
        setError(null);
      } else {
        setError(data.message || 'Failed to upload document');
      }
    } catch (err) {
      setError('Failed to upload document');
    }
  };

  const handleEdit = async () => {
    if (!editingDocument) return;

    try {
      const response = await fetch(`${API_URL}/documents/${editingDocument.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingDocument.title,
          description: editingDocument.description,
          type: editingDocument.type,
        }),
      });

      if (response.ok) {
        fetchDocuments();
        setOpenEditDialog(false);
        setEditingDocument(null);
      }
    } catch (err) {
      setError('Failed to update document');
    }
  };

  const handleDownload = async (docId: number) => {
    try {
      const response = await fetch(`${API_URL}/documents/${docId}/download`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `document-${docId}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      setError('Failed to download document');
    }
  };

  const handleArchive = async (docId: number) => {
    if (!window.confirm('Are you sure you want to archive this document?')) return;

    try {
      await fetch(`${API_URL}/documents/${docId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      fetchDocuments();
    } catch (err) {
      setError('Failed to archive document');
    }
  };

  const handleDelete = async (docId: number) => {
    if (!window.confirm('Are you sure you want to permanently delete this document?')) return;

    try {
      await fetch(`${API_URL}/documents/${docId}?permanent=true`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      fetchDocuments();
    } catch (err) {
      setError('Failed to delete document');
    }
  };

  const handleGenerateSummary = async (doc: Document) => {
    setSelectedDocument(doc);
    setGeneratingSummary(true);
    setOpenSummaryDialog(true);

    try {
      const response = await fetch(`${API_URL}/documents/${doc.id}/generate-summary`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        // Update the document with the new summary
        setSelectedDocument({
          ...doc,
          aiSummary: data.data.summary,
        });
        fetchDocuments(); // Refresh the list
      } else {
        setError(data.message || 'Failed to generate summary');
      }
    } catch (err) {
      setError('Failed to generate summary');
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleViewSummary = (doc: Document) => {
    setSelectedDocument(doc);
    setOpenSummaryDialog(true);
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      report: 'Rapport',
      admin_doc: 'Document Administratif',
      meeting_minutes: 'Compte Rendu',
      project_doc: 'Document Projet',
      research: 'Recherche',
      other: 'Autre',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, any> = {
      report: 'primary',
      admin_doc: 'secondary',
      meeting_minutes: 'info',
      project_doc: 'success',
      research: 'warning',
      other: 'default',
    };
    return colors[type] || 'default';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Typography variant="h4">Gestion Documentaire</Typography>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => setOpenUploadDialog(true)}
        >
          Nouveau Document
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      {stats && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    bgcolor: 'primary.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon={'mingcute:file-line' as any} width={32} sx={{ color: 'primary.main' }} />
                </Box>
                <Box>
                  <Typography variant="h3">{stats.total}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Documents
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    bgcolor: 'success.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon={'mingcute:file-text-line' as any} width={32} sx={{ color: 'success.main' }} />
                </Box>
                <Box>
                  <Typography variant="h3">{stats.byType.report}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Rapports
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    bgcolor: 'info.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon={'mingcute:clipboard-line' as any} width={32} sx={{ color: 'info.main' }} />
                </Box>
                <Box>
                  <Typography variant="h3">{stats.byType.meeting_minutes}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Comptes Rendus
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    bgcolor: 'warning.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon={'mingcute:storage-line' as any} width={32} sx={{ color: 'warning.main' }} />
                </Box>
                <Box>
                  <Typography variant="h3">{formatFileSize(stats.totalSize)}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Espace Utilisé
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            select
            label="Type de Document"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            sx={{ minWidth: 200 }}
            size="small"
          >
            <MenuItem value="all">Tous les types</MenuItem>
            <MenuItem value="report">Rapports</MenuItem>
            <MenuItem value="admin_doc">Documents Administratifs</MenuItem>
            <MenuItem value="meeting_minutes">Comptes Rendus</MenuItem>
            <MenuItem value="project_doc">Documents Projet</MenuItem>
            <MenuItem value="research">Recherche</MenuItem>
            <MenuItem value="other">Autre</MenuItem>
          </TextField>

          <Button
            variant={showArchived ? 'contained' : 'outlined'}
            onClick={() => setShowArchived(!showArchived)}
            startIcon={<Iconify icon={'mingcute:archive-line' as any} />}
          >
            {showArchived ? 'Afficher Actifs' : 'Afficher Archivés'}
          </Button>
        </Box>
      </Card>

      {/* Documents Table */}
      <Card>
        <Scrollbar>
          <TableContainer sx={{ overflow: 'unset' }}>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Titre</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Taille</TableCell>
                  <TableCell>Uploadé par</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documents
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((doc) => (
                    <TableRow key={doc.id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="subtitle2">{doc.title}</Typography>
                          {doc.description && (
                            <Typography variant="caption" color="text.secondary">
                              {doc.description}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getTypeLabel(doc.type)}
                          color={getTypeColor(doc.type)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{formatFileSize(doc.fileSize)}</TableCell>
                      <TableCell>
                        {doc.uploader
                          ? `${doc.uploader.firstName} ${doc.uploader.lastName}`
                          : 'Unknown'}
                      </TableCell>
                      <TableCell>
                        {new Date(doc.createdAt).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          onClick={() => handleDownload(doc.id)}
                          color="primary"
                          title="Télécharger"
                        >
                          <Iconify icon={'mingcute:download-2-line' as any} />
                        </IconButton>
                        {doc.aiSummary ? (
                          <IconButton
                            onClick={() => handleViewSummary(doc)}
                            color="info"
                            title="Voir le résumé AI"
                          >
                            <Iconify icon={'mingcute:ai-line' as any} />
                          </IconButton>
                        ) : (
                          <IconButton
                            onClick={() => handleGenerateSummary(doc)}
                            color="secondary"
                            title="Générer un résumé AI"
                          >
                            <Iconify icon={'mingcute:sparkles-line' as any} />
                          </IconButton>
                        )}
                        <IconButton
                          onClick={() => {
                            setEditingDocument(doc);
                            setOpenEditDialog(true);
                          }}
                          title="Modifier"
                        >
                          <Iconify icon="solar:pen-bold" />
                        </IconButton>
                        {!showArchived ? (
                          <IconButton
                            onClick={() => handleArchive(doc.id)}
                            color="warning"
                            title="Archiver"
                          >
                            <Iconify icon={'mingcute:archive-line' as any} />
                          </IconButton>
                        ) : (
                          <IconButton
                            onClick={() => handleDelete(doc.id)}
                            color="error"
                            title="Supprimer définitivement"
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          page={page}
          count={documents.length}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[5, 10, 25, 50]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      {/* Upload Dialog */}
      <Dialog open={openUploadDialog} onClose={() => setOpenUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Uploader un Document</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Titre"
              value={uploadData.title}
              onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Description"
              value={uploadData.description}
              onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
              multiline
              rows={3}
            />
            <TextField
              fullWidth
              select
              label="Type de Document"
              value={uploadData.type}
              onChange={(e) => setUploadData({ ...uploadData, type: e.target.value as Document['type'] })}
            >
              <MenuItem value="report">Rapport</MenuItem>
              <MenuItem value="admin_doc">Document Administratif</MenuItem>
              <MenuItem value="meeting_minutes">Compte Rendu</MenuItem>
              <MenuItem value="project_doc">Document Projet</MenuItem>
              <MenuItem value="research">Recherche</MenuItem>
              <MenuItem value="other">Autre</MenuItem>
            </TextField>
            <Button
              variant="outlined"
              component="label"
              startIcon={<Iconify icon={'mingcute:upload-2-line' as any} />}
              fullWidth
            >
              {uploadData.file ? uploadData.file.name : 'Sélectionner un fichier'}
              <input
                type="file"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setUploadData({ ...uploadData, file });
                  }
                }}
              />
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenUploadDialog(false)}>Annuler</Button>
          <Button onClick={handleUpload} variant="contained">
            Uploader
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Modifier le Document</DialogTitle>
        <DialogContent>
          {editingDocument && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField
                fullWidth
                label="Titre"
                value={editingDocument.title}
                onChange={(e) =>
                  setEditingDocument({ ...editingDocument, title: e.target.value })
                }
              />
              <TextField
                fullWidth
                label="Description"
                value={editingDocument.description || ''}
                onChange={(e) =>
                  setEditingDocument({ ...editingDocument, description: e.target.value })
                }
                multiline
                rows={3}
              />
              <TextField
                fullWidth
                select
                label="Type de Document"
                value={editingDocument.type}
                onChange={(e) =>
                  setEditingDocument({
                    ...editingDocument,
                    type: e.target.value as Document['type'],
                  })
                }
              >
                <MenuItem value="report">Rapport</MenuItem>
                <MenuItem value="admin_doc">Document Administratif</MenuItem>
                <MenuItem value="meeting_minutes">Compte Rendu</MenuItem>
                <MenuItem value="project_doc">Document Projet</MenuItem>
                <MenuItem value="research">Recherche</MenuItem>
                <MenuItem value="other">Autre</MenuItem>
              </TextField>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)}>Annuler</Button>
          <Button onClick={handleEdit} variant="contained">
            Enregistrer
          </Button>
        </DialogActions>
      </Dialog>

      {/* AI Summary Dialog */}
      <Dialog 
        open={openSummaryDialog} 
        onClose={() => {
          setOpenSummaryDialog(false);
          setSelectedDocument(null);
        }} 
        maxWidth="md" 
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Iconify icon={'mingcute:ai-line' as any} width={24} />
            Résumé AI - {selectedDocument?.title}
          </Box>
        </DialogTitle>
        <DialogContent>
          {generatingSummary ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 5, gap: 2 }}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary">
                Génération du résumé en cours...
              </Typography>
            </Box>
          ) : selectedDocument?.aiSummary ? (
            <Box sx={{ pt: 2 }}>
              <Box sx={{ mb: 2, p: 2, bgcolor: 'background.neutral', borderRadius: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Généré le {new Date(selectedDocument.aiSummary.generatedAt).toLocaleString('fr-FR')}
                  {' • '}
                  {selectedDocument.aiSummary.wordCount} mots analysés
                </Typography>
              </Box>
              <Box sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                <Typography variant="body1">
                  {selectedDocument.aiSummary.summary}
                </Typography>
              </Box>
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  startIcon={<Iconify icon={'mingcute:refresh-2-line' as any} />}
                  onClick={() => {
                    if (selectedDocument) {
                      handleGenerateSummary(selectedDocument);
                    }
                  }}
                >
                  Régénérer
                </Button>
              </Box>
            </Box>
          ) : (
            <Box sx={{ py: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Aucun résumé disponible pour ce document.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setOpenSummaryDialog(false);
            setSelectedDocument(null);
          }}>
            Fermer
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

