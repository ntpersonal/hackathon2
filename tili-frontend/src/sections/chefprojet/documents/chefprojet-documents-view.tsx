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

interface Project {
  id: number;
  name: string;
  status: string;
}

export function ChefProjetDocumentsView() {
  const { token, user } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [openSummaryDialog, setOpenSummaryDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterProject, setFilterProject] = useState<string>('all');
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    type: 'project_doc' as Document['type'],
    projectId: '',
    file: null as File | null,
  });

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setProjects(data.data.projects || []);
      }
    } catch (err) {
      console.error('Failed to load projects');
    }
  }, [token]);

  const fetchDocuments = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        isArchived: 'false',
        limit: '1000',
      });
      
      if (filterType !== 'all') {
        params.append('type', filterType);
      }

      if (filterProject !== 'all') {
        params.append('projectId', filterProject);
      }

      const response = await fetch(`${API_URL}/documents?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      
      if (data.success) {
        setDocuments(data.data.documents || []);
      }
    } catch (err) {
      setError('Échec du chargement des documents');
    } finally {
      setLoading(false);
    }
  }, [token, filterType, filterProject]);

  useEffect(() => {
    fetchProjects();
    fetchDocuments();
  }, [fetchProjects, fetchDocuments]);

  const handleUpload = async () => {
    if (!uploadData.file || !uploadData.title) {
      setError('Veuillez fournir un titre et sélectionner un fichier');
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
      if (uploadData.projectId) {
        formData.append('projectId', uploadData.projectId);
      }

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
        setUploadData({ title: '', description: '', type: 'project_doc', projectId: '', file: null });
        setError(null);
      } else {
        setError(data.message || 'Échec de l\'upload du document');
      }
    } catch (err) {
      setError('Échec de l\'upload du document');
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
      setError('Échec du téléchargement du document');
    }
  };

  const handleViewDetails = async (docId: number) => {
    try {
      const response = await fetch(`${API_URL}/documents/${docId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setSelectedDocument(data.data.document);
        setOpenViewDialog(true);
      }
    } catch (err) {
      setError('Échec du chargement des détails');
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
        setSelectedDocument({
          ...doc,
          aiSummary: data.data.summary,
        });
        fetchDocuments();
      } else {
        setError(data.message || 'Échec de la génération du résumé');
      }
    } catch (err) {
      setError('Échec de la génération du résumé');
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

  const getDocumentsByType = () => {
    const byType: Record<string, number> = {
      report: 0,
      admin_doc: 0,
      meeting_minutes: 0,
      project_doc: 0,
      research: 0,
      other: 0,
    };
    documents.forEach((doc) => {
      byType[doc.type] = (byType[doc.type] || 0) + 1;
    });
    return byType;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  const docsByType = getDocumentsByType();

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Typography variant="h4">Mes Documents</Typography>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => setOpenUploadDialog(true)}
        >
          Ajouter Document
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: 'primary.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:file-line' as any} width={28} sx={{ color: 'primary.main' }} />
              </Box>
              <Box>
                <Typography variant="h4">{documents.length}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Documents
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: 'success.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:folder-line' as any} width={28} sx={{ color: 'success.main' }} />
              </Box>
              <Box>
                <Typography variant="h4">{docsByType.project_doc}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Documents Projet
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: 'info.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:clipboard-line' as any} width={28} sx={{ color: 'info.main' }} />
              </Box>
              <Box>
                <Typography variant="h4">{docsByType.meeting_minutes}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Comptes Rendus
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Card sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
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

          <TextField
            select
            label="Projet"
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            sx={{ minWidth: 200 }}
            size="small"
          >
            <MenuItem value="all">Tous les projets</MenuItem>
            {projects.map((project) => (
              <MenuItem key={project.id} value={project.id.toString()}>
                {project.name}
              </MenuItem>
            ))}
          </TextField>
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
                  <TableCell>Projet</TableCell>
                  <TableCell>Taille</TableCell>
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
                            <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 300, display: 'block' }}>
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
                      <TableCell>
                        {doc.project ? doc.project.name : '-'}
                      </TableCell>
                      <TableCell>{formatFileSize(doc.fileSize)}</TableCell>
                      <TableCell>
                        {new Date(doc.createdAt).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          onClick={() => handleViewDetails(doc.id)}
                          color="info"
                          title="Voir détails"
                        >
                          <Iconify icon="solar:eye-bold" />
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
                          onClick={() => handleDownload(doc.id)}
                          color="primary"
                          title="Télécharger"
                        >
                          <Iconify icon={'mingcute:download-2-line' as any} />
                        </IconButton>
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
          rowsPerPageOptions={[5, 10, 25]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      {/* Upload Dialog */}
      <Dialog open={openUploadDialog} onClose={() => setOpenUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Ajouter un Document</DialogTitle>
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
            <TextField
              fullWidth
              select
              label="Projet (optionnel)"
              value={uploadData.projectId}
              onChange={(e) => setUploadData({ ...uploadData, projectId: e.target.value })}
            >
              <MenuItem value="">Aucun projet</MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id.toString()}>
                  {project.name}
                </MenuItem>
              ))}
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
            Ajouter
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Détails du Document</DialogTitle>
        <DialogContent>
          {selectedDocument && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">Titre</Typography>
                <Typography variant="body1">{selectedDocument.title}</Typography>
              </Box>
              {selectedDocument.description && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Description</Typography>
                  <Typography variant="body1">{selectedDocument.description}</Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary">Type</Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip
                    label={getTypeLabel(selectedDocument.type)}
                    color={getTypeColor(selectedDocument.type)}
                    size="small"
                  />
                </Box>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Taille</Typography>
                <Typography variant="body1">{formatFileSize(selectedDocument.fileSize)}</Typography>
              </Box>
              {selectedDocument.project && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Projet</Typography>
                  <Typography variant="body1">{selectedDocument.project.name}</Typography>
                </Box>
              )}
              {selectedDocument.uploader && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Uploadé par</Typography>
                  <Typography variant="body1">
                    {selectedDocument.uploader.firstName} {selectedDocument.uploader.lastName}
                  </Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary">Date d&apos;upload</Typography>
                <Typography variant="body1">
                  {new Date(selectedDocument.createdAt).toLocaleString('fr-FR')}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenViewDialog(false)}>Fermer</Button>
          {selectedDocument && (
            <Button
              onClick={() => handleDownload(selectedDocument.id)}
              variant="contained"
              startIcon={<Iconify icon={'mingcute:download-2-line' as any} />}
            >
              Télécharger
            </Button>
          )}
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

