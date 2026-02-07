import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Task {
  id: number;
  taskName: string;
  description?: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: string | null;
  project?: {
    id: number;
    name: string;
  } | null;
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
  } | null;
}

export function MyTasksView() {
  const { token, user } = useAuth();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Fetch tasks assigned to the current user
  const fetchMyTasks = useCallback(async () => {
    if (!token || !user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/tasks/user/${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setTasks(data.data.tasks || []);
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
  }, [token, user]);

  useEffect(() => {
    fetchMyTasks();
  }, [fetchMyTasks]);

  // Update task status
  const handleStatusChange = async (taskId: number, newStatus: string) => {
    if (!token) return;

    setUpdating(taskId);
    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Task status updated!', severity: 'success' });
        fetchMyTasks(); // Refresh tasks
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to update status', severity: 'error' });
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      setSnackbar({ open: true, message: 'Error updating task status', severity: 'error' });
    } finally {
      setUpdating(null);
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

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  // Calculate task stats
  const stats = {
    total: tasks.length,
    notStarted: tasks.filter(t => t.status === 'not_started').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    blocked: tasks.filter(t => t.status === 'blocked').length,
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
      <Typography variant="h4" sx={{ mb: 3 }}>
        My Tasks
      </Typography>

      {/* Task Stats */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 2, mb: 4 }}>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h4" color="primary">{stats.total}</Typography>
          <Typography variant="body2" color="text.secondary">Total Tasks</Typography>
        </Card>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h4" color="text.secondary">{stats.notStarted}</Typography>
          <Typography variant="body2" color="text.secondary">Not Started</Typography>
        </Card>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h4" color="warning.main">{stats.inProgress}</Typography>
          <Typography variant="body2" color="text.secondary">In Progress</Typography>
        </Card>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h4" color="success.main">{stats.completed}</Typography>
          <Typography variant="body2" color="text.secondary">Completed</Typography>
        </Card>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h4" color="error.main">{stats.blocked}</Typography>
          <Typography variant="body2" color="text.secondary">Blocked</Typography>
        </Card>
      </Box>

      {/* Tasks Table */}
      {tasks.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Iconify icon="solar:clipboard-list-bold" width={64} sx={{ color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No Tasks Assigned
          </Typography>
          <Typography variant="body2" color="text.secondary">
            You don&apos;t have any tasks assigned to you yet. Tasks assigned by your project manager will appear here.
          </Typography>
        </Card>
      ) : (
        <Card>
          <Scrollbar>
            <TableContainer>
              <Table sx={{ minWidth: 800 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Task</TableCell>
                    <TableCell>Project</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Due Date</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tasks.map((task) => (
                    <TableRow key={task.id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="subtitle2">{task.taskName}</Typography>
                          {task.description && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {task.description}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {task.project?.name || '-'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={task.priority}
                          color={getPriorityColor(task.priority) as any}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{formatDate(task.dueDate)}</TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={task.status}
                          onChange={(e) => handleStatusChange(task.id, e.target.value)}
                          disabled={updating === task.id}
                          sx={{ minWidth: 140 }}
                        >
                          <MenuItem value="not_started">
                            <Chip label="Not Started" size="small" color="default" sx={{ width: '100%' }} />
                          </MenuItem>
                          <MenuItem value="in_progress">
                            <Chip label="In Progress" size="small" color="warning" sx={{ width: '100%' }} />
                          </MenuItem>
                          <MenuItem value="completed">
                            <Chip label="Completed" size="small" color="success" sx={{ width: '100%' }} />
                          </MenuItem>
                          <MenuItem value="blocked">
                            <Chip label="Blocked" size="small" color="error" sx={{ width: '100%' }} />
                          </MenuItem>
                        </TextField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Scrollbar>
        </Card>
      )}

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
