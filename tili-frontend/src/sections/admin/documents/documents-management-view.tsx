import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Document {
  id: number;
  title: string;
  description?: string;
  type: 'rapport' | 'compte_rendu_reunion' | 'document_administratif' | 'projet' | 'recherche' | 'autre';
  version: number;
  tags: string[];
  accessLevel: 'public' | 'team' | 'project' | 'restricted';
  filePath: string;
  fileSize: number;
  mimeType: string;
  projectId?: number;
  meetingId?: number;
  isArchived: boolean;
  createdAt: string;
  uploader?: {
    id: number;
    firstName: string;
    lastName: string;
  };
  project?: {
    id: number;
    name: string;
  };
}

const DOCUMENT_TYPES = [
  { value: 'rapport', label: 'Rapport', icon: 'solar:document-text-bold', color: 'primary' },
  { value: 'compte_rendu_reunion', label: 'Compte Rendu', icon: 'solar:clipboard-list-bold', color: 'info' },
  { value: 'document_administratif', label: 'Document Administratif', icon: 'solar:shield-check-bold', color: 'warning' },
  { value: 'projet', label: 'Projet', icon: 'solar:folder-with-files-bold', color: 'success' },
  { value: 'recherche', label: 'Recherche', icon: 'solar:magnifer-bold', color: 'secondary' },
  { value: 'autre', label: 'Autre', icon: 'solar:file-bold', color: 'default' },
] as const;

const ACCESS_LEVELS = [
  { value: 'public', label: 'Public', color: 'success' },
  { value: 'team', label: 'Team', color: 'info' },
  { value: 'project', label: 'Project', color: 'primary' },
  { value: 'restricted', label: 'Restricted', color: 'error' },
] as const;

export function DocumentsManagementView() {
  const { token, user } = useAuth();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'autre' as Document['type'],
    tags: '',
    accessLevel: 'project' as Document['accessLevel'],
    projectId: '',
  });

  const fetchDocuments = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.documents) {
          setDocuments(data.data.documents);
        }
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!formData.title) {
        setFormData({ ...formData, title: file.name.split('.')[0] });
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !formData.title.trim()) {
      setSnackbar({ open: true, message: 'Please select a file and enter a title', severity: 'error' });
      return;
    }

    try {
      setUploading(true);
      const formDataToSend = new FormData();
      formDataToSend.append('file', selectedFile);
      formDataToSend.append('title', formData.title);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('accessLevel', formData.accessLevel);
      
      if (formData.description) {
        formDataToSend.append('description', formData.description);
      }
      if (formData.tags) {
        const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        formDataToSend.append('tags', JSON.stringify(tagsArray));
      }
      if (formData.projectId) {
        formDataToSend.append('projectId', formData.projectId);
      }

      const response = await fetch(`${API_URL}/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formDataToSend,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Document uploaded successfully', severity: 'success' });
        setOpenUploadDialog(false);
        setSelectedFile(null);
        setFormData({
          title: '',
          description: '',
          type: 'autre',
          tags: '',
          accessLevel: 'project',
          projectId: '',
        });
        fetchDocuments();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to upload document', severity: 'error' });
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      setSnackbar({ open: true, message: 'Error uploading document', severity: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId: number, title: string) => {
    try {
      const response = await fetch(`${API_URL}/documents/${documentId}/download`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = title;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        setSnackbar({ open: true, message: 'Failed to download document', severity: 'error' });
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      setSnackbar({ open: true, message: 'Error downloading document', severity: 'error' });
    }
  };

  const handleDelete = async (documentId: number) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/documents/${documentId}?permanent=true`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Document deleted successfully', severity: 'success' });
        fetchDocuments();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to delete document', severity: 'error' });
      }
    } catch (error) {
      console.error('Error deleting document:', error);
      setSnackbar({ open: true, message: 'Error deleting document', severity: 'error' });
    }
  };

  const getDocumentTypeInfo = (type: Document['type']) =>
    DOCUMENT_TYPES.find(t => t.value === type) || DOCUMENT_TYPES[5];

  const getAccessLevelInfo = (level: Document['accessLevel']) =>
    ACCESS_LEVELS.find(a => a.value === level) || ACCESS_LEVELS[2];

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  const getTags = (tags: any): string[] => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    if (typeof tags === 'string') {
      try {
        const parsed = JSON.parse(tags);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Box>
          <Typography variant="h4">Documents</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage all documents (Admin Access)
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="solar:pen-bold" />}
          onClick={() => setOpenUploadDialog(true)}
        >
          Upload Document
        </Button>
      </Box>

      {/* Documents Grid */}
      {documents.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 10 }}>
          <Iconify icon="solar:pen-bold" width={80} sx={{ color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No Documents Yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Upload your first document to get started.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="solar:pen-bold" />}
            onClick={() => setOpenUploadDialog(true)}
          >
            Upload First Document
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {documents.map((doc) => {
            const typeInfo = getDocumentTypeInfo(doc.type);
            const accessInfo = getAccessLevelInfo(doc.accessLevel);
            
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={doc.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                      <Iconify icon={typeInfo.icon as any} width={40} sx={{ color: `${typeInfo.color}.main`, mr: 2 }} />
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="h6" noWrap title={doc.title}>
                          {doc.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          v{doc.version}
                        </Typography>
                      </Box>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 0.5 }}>
                      <Chip label={typeInfo.label} size="small" color={typeInfo.color as any} />
                      <Chip label={accessInfo.label} size="small" color={accessInfo.color as any} variant="outlined" />
                    </Stack>

                    {doc.description && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mb: 2,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {doc.description}
                      </Typography>
                    )}

                    {doc.tags && getTags(doc.tags).length > 0 && (
                      <Stack direction="row" spacing={0.5} sx={{ mb: 2, flexWrap: 'wrap', gap: 0.5 }}>
                        {getTags(doc.tags).slice(0, 3).map((tag, index) => (
                          <Chip key={index} label={tag} size="small" variant="outlined" />
                        ))}
                        {getTags(doc.tags).length > 3 && (
                          <Chip label={`+${getTags(doc.tags).length - 3}`} size="small" variant="outlined" />
                        )}
                      </Stack>
                    )}

                    <Stack spacing={0.5}>
                      <Typography variant="caption" color="text.secondary">
                        <Iconify icon="solar:user-bold" width={14} sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                        {doc.uploader ? `${doc.uploader.firstName} ${doc.uploader.lastName}` : 'Unknown'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        <Iconify icon="solar:calendar-bold" width={14} sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                        {formatDate(doc.createdAt)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        <Iconify icon="solar:pen-bold" width={14} sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                        {formatFileSize(doc.fileSize)}
                      </Typography>
                      {doc.project && (
                        <Typography variant="caption" color="text.secondary">
                          <Iconify icon="solar:user-bold" width={14} sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                          {doc.project.name}
                        </Typography>
                      )}
                    </Stack>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleDownload(doc.id, doc.title)}
                      title="Download"
                    >
                      <Iconify icon="solar:eye-bold" width={20} />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDelete(doc.id)}
                      title="Delete"
                    >
                      <Iconify icon="solar:trash-bin-trash-bold" width={20} />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Upload Dialog */}
      <Dialog open={openUploadDialog} onClose={() => setOpenUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Document</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<Iconify icon="solar:pen-bold" />}
              fullWidth
            >
              {selectedFile ? selectedFile.name : 'Select File'}
              <input
                type="file"
                hidden
                onChange={handleFileSelect}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
              />
            </Button>

            <TextField
              fullWidth
              label="Title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />

            <TextField
              fullWidth
              select
              label="Document Type"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as Document['type'] })}
            >
              {DOCUMENT_TYPES.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              select
              label="Access Level"
              value={formData.accessLevel}
              onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value as Document['accessLevel'] })}
            >
              {ACCESS_LEVELS.map((level) => (
                <MenuItem key={level.value} value={level.value}>
                  {level.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              label="Tags (comma separated)"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="e.g., finance, 2024, Q1"
            />

            <TextField
              fullWidth
              type="number"
              label="Project ID (optional)"
              value={formData.projectId}
              onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenUploadDialog(false)}>Cancel</Button>
          <Button
            onClick={handleUpload}
            variant="contained"
            disabled={!selectedFile || !formData.title.trim() || uploading}
            startIcon={uploading ? <CircularProgress size={20} /> : <Iconify icon="solar:pen-bold" />}
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
