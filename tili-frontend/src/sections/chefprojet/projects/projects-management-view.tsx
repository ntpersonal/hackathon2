import { useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import LinearProgress from '@mui/material/LinearProgress';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth, useTeam } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Project {
  id: number;
  name: string;
  description?: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  category?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  teamId?: number;
  chefProjet?: number;
  createdAt: string;
  team?: {
    id: number;
    name: string;
  };
  projectManager?: {
    id: number;
    firstName: string;
    lastName: string;
  };
  _count?: {
    tasks: number;
  };
}

const STATUS_OPTIONS = [
  { value: 'planning', label: 'Planning', color: 'info' },
  { value: 'active', label: 'Active', color: 'success' },
  { value: 'on_hold', label: 'On Hold', color: 'warning' },
  { value: 'completed', label: 'Completed', color: 'default' },
  { value: 'cancelled', label: 'Cancelled', color: 'error' },
] as const;

const CATEGORY_OPTIONS = [
  'Development',
  'Design',
  'Marketing',
  'Research',
  'Operations',
  'Other',
];

export function ProjectsManagementView() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { teams, selectedTeam, hasTeams, loading: teamLoading, fetchTeams } = useTeam();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'planning' as Project['status'],
    category: '',
    startDate: '',
    endDate: '',
    budget: '',
    teamId: '' as string | number,
  });

  // Fetch projects for the selected team
  const fetchProjects = useCallback(async () => {
    if (!token || !selectedTeam) {
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/projects?teamId=${selectedTeam.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.projects) {
          setProjects(data.data.projects);
        } else {
          setProjects([]);
        }
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [token, selectedTeam]);

  useEffect(() => {
    if (token && selectedTeam) {
      fetchProjects();
    } else {
      setProjects([]);
      setLoading(false);
    }
  }, [token, selectedTeam, fetchProjects]);

  const handleOpenCreateDialog = () => {
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      status: 'planning',
      category: '',
      startDate: '',
      endDate: '',
      budget: '',
      teamId: selectedTeam?.id || '',
    });
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (project: Project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      description: project.description || '',
      status: project.status,
      category: project.category || '',
      startDate: project.startDate ? project.startDate.split('T')[0] : '',
      endDate: project.endDate ? project.endDate.split('T')[0] : '',
      budget: project.budget ? String(project.budget) : '',
      teamId: project.teamId || selectedTeam?.id || '',
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingProject(null);
  };

  const handleSubmit = async () => {
    if (!formData.teamId) {
      setSnackbar({ open: true, message: 'Please select a team', severity: 'error' });
      return;
    }

    if (!formData.name.trim()) {
      setSnackbar({ open: true, message: 'Project name is required', severity: 'error' });
      return;
    }

    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        status: formData.status,
        category: formData.category || null,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        budget: formData.budget ? parseFloat(formData.budget) : null,
        teamId: formData.teamId,
        chefProjet: user?.id,
      };

      const url = editingProject
        ? `${API_URL}/projects/${editingProject.id}`
        : `${API_URL}/projects`;

      const response = await fetch(url, {
        method: editingProject ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({
          open: true,
          message: editingProject ? 'Project updated successfully' : 'Project created successfully',
          severity: 'success',
        });
        handleCloseDialog();
        fetchProjects();
        // Refresh teams to update project info in context
        fetchTeams();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to save project', severity: 'error' });
      }
    } catch (error) {
      console.error('Error saving project:', error);
      setSnackbar({ open: true, message: 'Error saving project', severity: 'error' });
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    if (!window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Project deleted successfully', severity: 'success' });
        fetchProjects();
        fetchTeams();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to delete project', severity: 'error' });
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      setSnackbar({ open: true, message: 'Error deleting project', severity: 'error' });
    }
  };

  const getStatusChip = (status: Project['status']) => {
    const statusOption = STATUS_OPTIONS.find((opt) => opt.value === status);
    return (
      <Chip
        label={statusOption?.label || status}
        color={statusOption?.color as any}
        size="small"
      />
    );
  };

  const getProgress = (project: Project) => {
    // Simple progress calculation based on status
    switch (project.status) {
      case 'completed':
        return 100;
      case 'active':
        return 50;
      case 'on_hold':
        return 30;
      case 'planning':
        return 10;
      case 'cancelled':
        return 0;
      default:
        return 0;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  const formatBudget = (budget?: number) => {
    if (!budget) return '-';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(budget);
  };

  // Show loading while team is loading
  if (teamLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  // If no teams exist, show message to create team
  if (!hasTeams) {
    return (
      <Box sx={{ textAlign: 'center', py: 10 }}>
        <Iconify icon="solar:users-group-rounded-bold" width={80} sx={{ color: 'text.secondary', mb: 2 }} />
        <Typography variant="h5" gutterBottom>
          No Team Found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          You need to create a team before you can manage projects.
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => navigate('/chefprojet/team')}
        >
          Create Your Team
        </Button>
      </Box>
    );
  }

  // If no team is selected
  if (!selectedTeam) {
    return (
      <Box sx={{ textAlign: 'center', py: 10 }}>
        <Iconify icon="eva:arrow-ios-upward-fill" width={80} sx={{ color: 'text.secondary', mb: 2 }} />
        <Typography variant="h5" gutterBottom>
          Select a Team
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Please select a team from the sidebar to view and manage projects.
        </Typography>
      </Box>
    );
  }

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
          <Typography variant="h4">Projects</Typography>
          <Typography variant="body2" color="text.secondary">
            Team: {selectedTeam.name}
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={handleOpenCreateDialog}
        >
          New Project
        </Button>
      </Box>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 10 }}>
          <Iconify icon="solar:calendar-bold" width={80} sx={{ color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No Projects Yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Create your first project to start organizing your team&apos;s work.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreateDialog}
          >
            Create First Project
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {projects.map((project) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={project.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardHeader
                  title={project.name}
                  subheader={project.category || 'No category'}
                  action={getStatusChip(project.status)}
                  titleTypographyProps={{ variant: 'h6', noWrap: true }}
                  subheaderTypographyProps={{ variant: 'body2' }}
                />
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      mb: 2,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      minHeight: 40,
                    }}
                  >
                    {project.description || 'No description provided'}
                  </Typography>

                  {/* Progress */}
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        Progress
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {getProgress(project)}%
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={getProgress(project)}
                      color={project.status === 'completed' ? 'success' : 'primary'}
                    />
                  </Box>

                  {/* Details */}
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Iconify icon="solar:calendar-bold" width={16} sx={{ color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Start: {formatDate(project.startDate)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Iconify icon="solar:calendar-bold" width={16} sx={{ color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        End: {formatDate(project.endDate)}
                      </Typography>
                    </Box>
                    {project.budget && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Iconify icon="solar:cart-3-bold" width={16} sx={{ color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          Budget: {formatBudget(project.budget)}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
                  <Button
                    size="small"
                    startIcon={<Iconify icon="solar:pen-bold" width={16} />}
                    onClick={() => handleOpenEditDialog(project)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<Iconify icon="solar:trash-bin-trash-bold" width={16} />}
                    onClick={() => handleDeleteProject(project.id)}
                  >
                    Delete
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingProject ? 'Edit Project' : 'Create New Project'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              select
              label="Assign to Team"
              value={formData.teamId}
              onChange={(e) => setFormData({ ...formData, teamId: e.target.value })}
              required
              helperText={teams.length === 0 ? 'No teams available' : 'Select the team for this project'}
            >
              {teams.map((team) => (
                <MenuItem key={team.id} value={team.id}>
                  {team.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              label="Project Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  select
                  label="Status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as Project['status'] })}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  select
                  label="Category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <MenuItem value="">
                    <em>None</em>
                  </MenuItem>
                  {CATEGORY_OPTIONS.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Start Date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="End Date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
            </Grid>
            <TextField
              fullWidth
              type="number"
              label="Budget"
              value={formData.budget}
              onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              slotProps={{
                input: {
                  startAdornment: <Typography sx={{ mr: 1 }}>$</Typography>,
                },
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={!formData.name.trim() || !formData.teamId}>
            {editingProject ? 'Save Changes' : 'Create Project'}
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
