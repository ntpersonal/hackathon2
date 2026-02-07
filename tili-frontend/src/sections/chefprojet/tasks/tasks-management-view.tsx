import { useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth, useTeam } from 'src/contexts';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

interface Project {
  id: number;
  name: string;
  status: string;
  chefProjet?: number;
  createdBy?: number;
}

interface Task {
  id: number;
  taskName: string;
  description?: string;
  assignedTo: number | null;
  assignedUser?: TeamMember | null;
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: string;
  projectId?: number | null;
  teamId?: number | null;
  project?: {
    id: number;
    name: string;
  };
}

export function TasksManagementView() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { selectedTeam, teams, hasTeams, hasProject, loading: teamLoading, getTeamMembers } = useTeam();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });
  const [formData, setFormData] = useState({
    title: '',
    assignedTo: '' as string | number,
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    dueDate: '',
    description: '',
    projectId: '' as string | number,
    teamId: '' as string | number,
  });

  // Get team members from context
  const teamMembers = getTeamMembers();

  // Fetch projects owned by the current user (chef de projet)
  const fetchProjects = useCallback(async () => {
    if (!token || !user) return;

    try {
      const response = await fetch(`${API_URL}/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.projects) {
          // Filter projects where the current user is the chefProjet
          // Only show projects that have chefProjet set to the current user's ID
          const userProjects = data.data.projects.filter(
            (project: any) => project.chefProjet === user.id
          );
          setProjects(userProjects);
        }
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  }, [token, user]);

  // Fetch tasks for the selected team
  const fetchTasks = useCallback(async () => {
    if (!token || !selectedTeam) {
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/tasks?teamId=${selectedTeam.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success && data.data?.tasks) {
        setTasks(data.data.tasks);
      } else {
        console.error('Failed to fetch tasks:', data.message);
        setTasks([]);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [token, selectedTeam]);

  // Fetch projects on mount
  useEffect(() => {
    if (token) {
      fetchProjects();
    }
  }, [token, fetchProjects]);

  // Refetch tasks when selected team changes
  useEffect(() => {
    if (token && selectedTeam) {
      fetchTasks();
      // Set default teamId when team is selected
      setFormData(prev => ({ ...prev, teamId: selectedTeam.id }));
    } else {
      setTasks([]);
      setLoading(false);
    }
  }, [token, selectedTeam, fetchTasks]);

  // Set default projectId when project is available
  useEffect(() => {
    if (selectedTeam?.project?.id) {
      setFormData(prev => ({ ...prev, projectId: selectedTeam.project!.id }));
    }
  }, [selectedTeam?.project?.id]);

  const handleAddTask = async () => {
    if (!token) {
      setSnackbar({ open: true, message: 'Authentication required. Please log in again.', severity: 'error' });
      return;
    }

    // Validate that at least teamId or projectId is provided
    if (!formData.teamId && !formData.projectId) {
      setSnackbar({ open: true, message: 'Please select a team or a project', severity: 'error' });
      return;
    }

    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskName: formData.title,
          description: formData.description || null,
          assignedTo: formData.assignedTo ? Number(formData.assignedTo) : null,
          priority: formData.priority,
          dueDate: formData.dueDate || null,
          teamId: formData.teamId ? Number(formData.teamId) : null,
          projectId: formData.projectId ? Number(formData.projectId) : null,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Task created successfully', severity: 'success' });
        setOpenDialog(false);
        setFormData({
          title: '',
          assignedTo: '',
          priority: 'medium',
          dueDate: '',
          description: '',
          projectId: selectedTeam?.project?.id || '',
          teamId: selectedTeam?.id || '',
        });
        fetchTasks();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to create task', severity: 'error' });
      }
    } catch (error) {
      console.error('Error creating task:', error);
      setSnackbar({ open: true, message: 'Error creating task', severity: 'error' });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'blocked':
        return 'error';
      default:
        return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
      case 'urgent':
        return 'error';
      case 'medium':
        return 'warning';
      default:
        return 'info';
    }
  };

  const getAssigneeName = (task: Task) => {
    if (task.assignedUser) {
      return `${task.assignedUser.firstName} ${task.assignedUser.lastName}`;
    }
    return 'Unassigned';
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
          You need to create a team before you can manage tasks.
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
          Please select a team from the sidebar to view and manage tasks.
        </Typography>
      </Box>
    );
  }

  // If team exists but no project, show create project prompt
  if (!hasProject) {
    return (
      <Box sx={{ textAlign: 'center', py: 10 }}>
        <Iconify icon="solar:calendar-bold" width={80} sx={{ color: 'warning.main', mb: 2 }} />
        <Typography variant="h5" gutterBottom>
          No Project Found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
          Team: <strong>{selectedTeam.name}</strong>
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          You need to create a project for your team before you can manage tasks.
        </Typography>
        <Button
          variant="contained"
          color="warning"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => navigate('/chefprojet/projects')}
          size="large"
        >
          Create Your Project
        </Button>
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
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Box>
          <Typography variant="h4">Tasks Management</Typography>
          <Typography variant="body2" color="text.secondary">
            Team: {selectedTeam.name}
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => setOpenDialog(true)}
        >
          New Task
        </Button>
      </Box>

      <Card>
        <Scrollbar>
          <TableContainer>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Task</TableCell>
                  <TableCell>Assignee</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Due Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography variant="body2" color="text.secondary">
                        No tasks found for {selectedTeam.name}. Create your first task!
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  tasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>{task.taskName}</TableCell>
                      <TableCell>{getAssigneeName(task)}</TableCell>
                      <TableCell>
                        <Chip
                          label={task.status.replace('_', ' ')}
                          color={getStatusColor(task.status) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={task.priority}
                          color={getPriorityColor(task.priority) as any}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      </Card>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Task for {selectedTeam.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Task Title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
            <TextField
              fullWidth
              select
              label="Assign To"
              value={formData.assignedTo}
              onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              helperText={teamMembers.length === 0 ? 'No team members available. Invite members first.' : ''}
            >
              <MenuItem value="">
                <em>Unassigned</em>
              </MenuItem>
              {teamMembers.map((member) => (
                <MenuItem key={member.id} value={member.id}>
                  {member.firstName} {member.lastName} ({member.email})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
            >
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
              <MenuItem value="urgent">Urgent</MenuItem>
            </TextField>
            <TextField
              fullWidth
              type="date"
              label="Due Date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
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
              label="Project"
              value={formData.projectId}
              onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
              helperText="Select a project for this task"
            >
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button onClick={handleAddTask} variant="contained" disabled={!formData.title}>
            Create Task
          </Button>
        </DialogActions>
      </Dialog>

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
