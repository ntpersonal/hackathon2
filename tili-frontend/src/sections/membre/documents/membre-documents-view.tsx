import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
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

export function MembreDocumentsView() {
  const { token } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [openSummaryDialog, setOpenSummaryDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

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
  }, [token, filterType]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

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

  const getTypeIcon = (type: string): string => {
    const icons: Record<string, string> = {
      report: 'mingcute:file-text-line',
      admin_doc: 'mingcute:file-line',
      meeting_minutes: 'mingcute:clipboard-line',
      project_doc: 'mingcute:folder-line',
      research: 'mingcute:book-2-line',
      other: 'mingcute:file-line',
    };
    return icons[type] || 'mingcute:file-line';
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

  const filteredDocuments = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      <Box sx={{ mb: 5 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>
          Bibliothèque de Documents
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Consultez et téléchargez les documents partagés
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card
            sx={{
              p: 2.5,
              cursor: 'pointer',
              transition: 'all 0.3s',
              border: filterType === 'all' ? 2 : 1,
              borderColor: filterType === 'all' ? 'primary.main' : 'divider',
              '&:hover': { boxShadow: 4 },
            }}
            onClick={() => setFilterType('all')}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: 'primary.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:file-line' as any} width={24} sx={{ color: 'primary.main' }} />
              </Box>
              <Box>
                <Typography variant="h5">{documents.length}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Tous
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card
            sx={{
              p: 2.5,
              cursor: 'pointer',
              transition: 'all 0.3s',
              border: filterType === 'report' ? 2 : 1,
              borderColor: filterType === 'report' ? 'primary.main' : 'divider',
              '&:hover': { boxShadow: 4 },
            }}
            onClick={() => setFilterType('report')}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: 'success.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:file-text-line' as any} width={24} sx={{ color: 'success.main' }} />
              </Box>
              <Box>
                <Typography variant="h5">{docsByType.report}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Rapports
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card
            sx={{
              p: 2.5,
              cursor: 'pointer',
              transition: 'all 0.3s',
              border: filterType === 'meeting_minutes' ? 2 : 1,
              borderColor: filterType === 'meeting_minutes' ? 'primary.main' : 'divider',
              '&:hover': { boxShadow: 4 },
            }}
            onClick={() => setFilterType('meeting_minutes')}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: 'info.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:clipboard-line' as any} width={24} sx={{ color: 'info.main' }} />
              </Box>
              <Box>
                <Typography variant="h5">{docsByType.meeting_minutes}</Typography>
                <Typography variant="caption" color="text.secondary">
                  CR Réunions
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card
            sx={{
              p: 2.5,
              cursor: 'pointer',
              transition: 'all 0.3s',
              border: filterType === 'admin_doc' ? 2 : 1,
              borderColor: filterType === 'admin_doc' ? 'primary.main' : 'divider',
              '&:hover': { boxShadow: 4 },
            }}
            onClick={() => setFilterType('admin_doc')}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: 'secondary.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:file-line' as any} width={24} sx={{ color: 'secondary.main' }} />
              </Box>
              <Box>
                <Typography variant="h5">{docsByType.admin_doc}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Admin
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card
            sx={{
              p: 2.5,
              cursor: 'pointer',
              transition: 'all 0.3s',
              border: filterType === 'project_doc' ? 2 : 1,
              borderColor: filterType === 'project_doc' ? 'primary.main' : 'divider',
              '&:hover': { boxShadow: 4 },
            }}
            onClick={() => setFilterType('project_doc')}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: 'warning.lighter',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon={'mingcute:folder-line' as any} width={24} sx={{ color: 'warning.main' }} />
              </Box>
              <Box>
                <Typography variant="h5">{docsByType.project_doc}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Projets
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Search Bar */}
      <Card sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Rechercher un document..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <Box sx={{ mr: 1, display: 'flex' }}>
                  <Iconify icon="eva:search-fill" width={20} sx={{ color: 'text.disabled' }} />
                </Box>
              ),
            },
          }}
        />
      </Card>

      {/* Documents Table */}
      <Card>
        <Scrollbar>
          <TableContainer sx={{ overflow: 'unset' }}>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Document</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Projet</TableCell>
                  <TableCell>Taille</TableCell>
                  <TableCell>Uploadé par</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredDocuments
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((doc) => (
                    <TableRow key={doc.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: 1,
                              bgcolor: `${getTypeColor(doc.type)}.lighter`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Iconify
                              icon={getTypeIcon(doc.type) as any}
                              width={20}
                              sx={{ color: `${getTypeColor(doc.type)}.main` }}
                            />
                          </Box>
                          <Box>
                            <Typography variant="subtitle2">{doc.title}</Typography>
                            {doc.description && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                noWrap
                                sx={{ maxWidth: 250, display: 'block' }}
                              >
                                {doc.description}
                              </Typography>
                            )}
                          </Box>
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
                        {doc.project ? (
                          <Typography variant="body2">{doc.project.name}</Typography>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            -
                          </Typography>
                        )}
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
          count={filteredDocuments.length}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[5, 10, 25]}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Card>

      {/* View Details Dialog */}
      <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Détails du Document</DialogTitle>
        <DialogContent>
          {selectedDocument && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 2 }}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Titre
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {selectedDocument.title}
                </Typography>
              </Box>
              {selectedDocument.description && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                    Description
                  </Typography>
                  <Typography variant="body2">{selectedDocument.description}</Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Type
                </Typography>
                <Chip
                  label={getTypeLabel(selectedDocument.type)}
                  color={getTypeColor(selectedDocument.type)}
                  size="small"
                />
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Taille du fichier
                </Typography>
                <Typography variant="body2">{formatFileSize(selectedDocument.fileSize)}</Typography>
              </Box>
              {selectedDocument.project && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                    Projet associé
                  </Typography>
                  <Typography variant="body2">{selectedDocument.project.name}</Typography>
                </Box>
              )}
              {selectedDocument.uploader && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                    Uploadé par
                  </Typography>
                  <Typography variant="body2">
                    {selectedDocument.uploader.firstName} {selectedDocument.uploader.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedDocument.uploader.email}
                  </Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Date d&apos;upload
                </Typography>
                <Typography variant="body2">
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

