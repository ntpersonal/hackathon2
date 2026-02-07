import { useTranslation } from 'react-i18next';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Auto-refresh interval in milliseconds (30 seconds)
const AUTO_REFRESH_INTERVAL = 30000;

interface Task {
  id: number;
  taskName: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  assignedTo?: number;
  createdBy?: number;
  projectId?: number;
  teamId?: number;
  assignedUser?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  project?: {
    id: number;
    name: string;
  };
}

interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

interface Column {
  id: string;
  title: string;
  status: string;
  tasks: Task[];
}

// Map backend status to column
const statusToColumn: Record<string, string> = {
  not_started: 'todo',
  todo: 'todo',
  pending: 'todo',
  in_progress: 'in_progress',
  'in progress': 'in_progress',
  review: 'review',
  completed: 'done',
  done: 'done',
};

// Map column to backend status
const columnToStatus: Record<string, string> = {
  todo: 'not_started',
  in_progress: 'in_progress',
  review: 'review',
  done: 'completed',
};

export function ScrumboardView() {
  const { token, user } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [columns, setColumns] = useState<Column[]>([
    { id: 'todo', title: t('tasks.toDo'), status: 'not_started', tasks: [] },
    { id: 'in_progress', title: t('tasks.inProgress'), status: 'in_progress', tasks: [] },
    { id: 'review', title: t('tasks.review'), status: 'review', tasks: [] },
    { id: 'done', title: t('tasks.done'), status: 'completed', tasks: [] },
  ]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Dialog states
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Form states
  const [newTask, setNewTask] = useState({
    taskName: '',
    description: '',
    priority: 'medium',
    assignedTo: '',
    dueDate: '',
    projectId: '',
    teamId: '',
  });

  // Snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const isChefProjet = user?.role === 'project_manager' || user?.role === 'admin';
  const currentUserId = user?.id;

  // Check if user can move a task
  const canMoveTask = (task: Task, fromColumn: string, toColumn: string): boolean => {
    // Chef projet can move any task anywhere
    if (isChefProjet) return true;

    // Only assigned user can move their own tasks
    if (task.assignedTo !== currentUserId) return false;

    // Assigned user cannot move to/from 'done' column
    if (fromColumn === 'done' || toColumn === 'done') return false;

    // Assigned user can move between todo, in_progress, and review
    return true;
  };

  // Fetch all tasks
  const fetchTasks = useCallback(async (showRefreshing = false, projectId?: string) => {
    if (!token) return;

    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const url = projectId 
        ? `${API_URL}/tasks?limit=100&projectId=${projectId}`
        : `${API_URL}/tasks?limit=100`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Handle authentication errors
        if (response.status === 401 || response.status === 500) {
          if (errorData.message?.includes('Token') || errorData.message?.includes('autorisé')) {
            setSnackbar({ 
              open: true, 
              message: 'Session expirée. Veuillez vous reconnecter.', 
              severity: 'error' 
            });
            // Optionally redirect to login after a delay
            setTimeout(() => {
              window.location.href = '/sign-in';
            }, 2000);
            return;
          }
        }
        
        console.error(`HTTP error! status: ${response.status}`);
        setSnackbar({ open: true, message: t('tasks.loadTasksError'), severity: 'error' });
        return;
      }

      const data = await response.json();

      if (data.success) {
        const tasks = data.data?.tasks || [];

        // Organize tasks into columns
        const newColumns: Column[] = [
          { id: 'todo', title: t('tasks.toDo'), status: 'not_started', tasks: [] },
          { id: 'in_progress', title: t('tasks.inProgress'), status: 'in_progress', tasks: [] },
          { id: 'review', title: t('tasks.review'), status: 'review', tasks: [] },
          { id: 'done', title: t('tasks.done'), status: 'completed', tasks: [] },
        ];

        tasks.forEach((task: Task) => {
          const columnId = statusToColumn[task.status] || 'todo';
          const column = newColumns.find((c) => c.id === columnId);
          if (column) {
            column.tasks.push(task);
          }
        });

        setColumns(newColumns);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setSnackbar({ open: true, message: t('tasks.loadTasksError'), severity: 'error' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, t]);

  // Fetch team members for assignment
  const fetchTeamMembers = useCallback(async () => {
    if (!token || !isChefProjet) return;

    try {
      const response = await fetch(`${API_URL}/teams/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        console.warn('Failed to fetch team members');
        return;
      }

      const data = await response.json();
      if (data.success) {
        setTeamMembers(data.data?.members || []);
      }
    } catch (error) {
      console.error('Error fetching team members:', error);
    }
  }, [token, isChefProjet]);

  // Fetch projects
  const fetchProjects = useCallback(async () => {
    if (!token || !isChefProjet) return;

    try {
      const response = await fetch(`${API_URL}/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        console.warn('Failed to fetch projects');
        return;
      }

      const data = await response.json();
      if (data.success) {
        setProjects(data.data?.projects || data.projects || []);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  }, [token, isChefProjet]);

  // Fetch teams
  const fetchTeams = useCallback(async () => {
    if (!token || !isChefProjet) return;

    try {
      const response = await fetch(`${API_URL}/teams/my-teams`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        console.warn('Failed to fetch teams');
        return;
      }

      const data = await response.json();
      if (data.success) {
        setTeams(data.data?.teams || []);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  }, [token, isChefProjet]);

  // Manual refresh handler
  const handleRefresh = useCallback(() => {
    fetchTasks(true, selectedProjectId || undefined);
  }, [fetchTasks, selectedProjectId]);

  // Initial data fetch
  useEffect(() => {
    fetchTasks(false, selectedProjectId || undefined);
    fetchTeamMembers();
    fetchProjects();
    fetchTeams();
  }, [fetchTasks, fetchTeamMembers, fetchProjects, fetchTeams, selectedProjectId]);

  // Auto-refresh interval
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTasks(true, selectedProjectId || undefined);
    }, AUTO_REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchTasks, selectedProjectId]);

  // Create new task
  const handleCreateTask = async () => {
    if (!newTask.taskName.trim()) {
      setSnackbar({ open: true, message: t('tasks.taskNameRequired'), severity: 'error' });
      return;
    }

    if (!newTask.projectId && !newTask.teamId) {
      setSnackbar({ open: true, message: t('tasks.selectProjectOrTeam'), severity: 'error' });
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskName: newTask.taskName,
          description: newTask.description,
          priority: newTask.priority,
          assignedTo: newTask.assignedTo || null,
          dueDate: newTask.dueDate || null,
          projectId: newTask.projectId || null,
          teamId: newTask.teamId || null,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: t('tasks.taskCreatedSuccess'), severity: 'success' });
        setOpenCreateDialog(false);
        setNewTask({
          taskName: '',
          description: '',
          priority: 'medium',
          assignedTo: '',
          dueDate: '',
          projectId: '',
          teamId: '',
        });
        fetchTasks();
      } else {
        setSnackbar({ open: true, message: data.message || t('tasks.taskCreatedError'), severity: 'error' });
      }
    } catch (error) {
      console.error('Error creating task:', error);
      setSnackbar({ open: true, message: t('tasks.taskCreatedError'), severity: 'error' });
    } finally {
      setIsCreating(false);
    }
  };

  // Move task to different column
  const handleMoveTask = async (task: Task, fromColumnId: string, toColumnId: string) => {
    if (!canMoveTask(task, fromColumnId, toColumnId)) {
      setSnackbar({
        open: true,
        message: isChefProjet
          ? t('tasks.cannotMoveTask')
          : toColumnId === 'done'
            ? t('tasks.onlyPMCanMarkDone')
            : t('tasks.canOnlyMoveAssignedTasks'),
        severity: 'warning',
      });
      return;
    }

    const newStatus = columnToStatus[toColumnId];

    try {
      const response = await fetch(`${API_URL}/tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle authentication errors
        if (response.status === 401 || response.status === 403 || response.status === 500) {
          if (data.message?.includes('Token') || data.message?.includes('autorisé')) {
            setSnackbar({ 
              open: true, 
              message: 'Session expirée. Veuillez vous reconnecter.', 
              severity: 'error' 
            });
            setTimeout(() => {
              window.location.href = '/sign-in';
            }, 2000);
            return;
          }
          // Handle permission errors
          setSnackbar({ open: true, message: data.message || t('tasks.taskMovedError'), severity: 'error' });
          return;
        }
      }

      if (data.success) {
        // Update local state
        setColumns((prevColumns) => {
          const newColumns = prevColumns.map((col) => ({
            ...col,
            tasks: col.tasks.filter((taskItem) => taskItem.id !== task.id),
          }));

          const targetColumn = newColumns.find((col) => col.id === toColumnId);
          if (targetColumn) {
            targetColumn.tasks.push({ ...task, status: newStatus });
          }

          return newColumns;
        });

        setSnackbar({ open: true, message: t('tasks.taskMovedSuccess'), severity: 'success' });
      } else {
        setSnackbar({ open: true, message: data.message || t('tasks.taskMovedError'), severity: 'error' });
      }
    } catch (error) {
      console.error('Error moving task:', error);
      setSnackbar({ open: true, message: t('tasks.taskMovedError'), severity: 'error' });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      default:
        return 'info';
    }
  };

  const getColumnColor = (columnId: string) => {
    switch (columnId) {
      case 'todo':
        return 'grey.200';
      case 'in_progress':
        return 'warning.lighter';
      case 'review':
        return 'info.lighter';
      case 'done':
        return 'success.lighter';
      default:
        return 'grey.100';
    }
  };

  const getColumnHeaderColor = (columnId: string) => {
    switch (columnId) {
      case 'todo':
        return 'grey.600';
      case 'in_progress':
        return 'warning.dark';
      case 'review':
        return 'info.dark';
      case 'done':
        return 'success.dark';
      default:
        return 'grey.600';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4">{t('nav.scrumboard')}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {isChefProjet
                ? t('tasks.manageAllTasks')
                : t('tasks.moveYourTasks')}
            </Typography>
            {lastUpdated && (
              <Typography variant="caption" color="text.disabled">
                • {t('tasks.lastUpdated')}: {lastUpdated.toLocaleTimeString()}
              </Typography>
            )}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {/* Project Filter */}
          <FormControl sx={{ minWidth: 200 }} size="small">
            <InputLabel>{t('tasks.filterByProject')}</InputLabel>
            <Select
              value={selectedProjectId}
              label={t('tasks.filterByProject')}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              <MenuItem value="">{t('tasks.allProjects')}</MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <Tooltip title={t('tasks.refreshTasks')}>
            <IconButton
              onClick={handleRefresh}
              disabled={refreshing}
              sx={{
                animation: refreshing ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' },
                },
              }}
            >
              <Iconify icon="solar:restart-bold" width={24} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Refreshing indicator */}
      {refreshing && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
          <Chip
            icon={<CircularProgress size={14} />}
            label={t('tasks.refreshing')}
            size="small"
            variant="outlined"
          />
        </Box>
      )}

      <Box
        sx={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
          gap: 2,
          width: '100%',
          overflow: 'hidden',
        }}
      >
        {columns.map((column) => (
          <Box
            key={column.id}
            sx={{
              bgcolor: getColumnColor(column.id),
              borderRadius: 2,
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              minHeight: { xs: 'auto', md: 400 },
              maxHeight: { xs: 'none', md: 'calc(100vh - 280px)' },
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 2,
                flexShrink: 0,
              }}
            >
              <Typography variant="subtitle1" fontWeight="bold" color={getColumnHeaderColor(column.id)}>
                {column.title}
              </Typography>
              <Chip label={column.tasks.length} size="small" color="default" />
            </Box>

            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                overflow: 'auto',
                flex: 1,
                '&::-webkit-scrollbar': { width: 6 },
                '&::-webkit-scrollbar-thumb': { backgroundColor: 'grey.400', borderRadius: 3 },
              }}
            >
              {column.tasks.length === 0 ? (
                <Box
                  sx={{
                    p: 2,
                    textAlign: 'center',
                    color: 'text.secondary',
                    border: '2px dashed',
                    borderColor: 'grey.300',
                    borderRadius: 1,
                  }}
                >
                  <Typography variant="body2">{t('common.noTasks')}</Typography>
                </Box>
              ) : (
                column.tasks.map((task) => {
                  const canMove = task.assignedTo === currentUserId || isChefProjet;
                  const isOwnTask = task.assignedTo === currentUserId;

                  return (
                    <Card
                      key={task.id}
                      sx={{
                        p: 2,
                        flexShrink: 0,
                        border: isOwnTask ? '2px solid' : 'none',
                        borderColor: isOwnTask ? 'primary.main' : 'transparent',
                        opacity: canMove ? 1 : 0.8,
                        '&:hover': {
                          boxShadow: canMove ? 4 : 1,
                        },
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ mb: 1, wordBreak: 'break-word' }}>
                        {task.taskName}
                      </Typography>

                      {task.description && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            mb: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {task.description}
                        </Typography>
                      )}

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                        {task.assignedUser && (
                          <Tooltip title={`${task.assignedUser.firstName} ${task.assignedUser.lastName}`}>
                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                              {task.assignedUser.firstName.charAt(0)}
                            </Avatar>
                          </Tooltip>
                        )}
                        <Chip
                          label={task.priority}
                          color={getPriorityColor(task.priority) as any}
                          size="small"
                          variant="outlined"
                        />
                        {task.dueDate && (
                          <Typography variant="caption" color="text.secondary">
                            {t('tasks.due')}: {new Date(task.dueDate).toLocaleDateString()}
                          </Typography>
                        )}
                      </Box>

                      {/* Move buttons */}
                      {canMove && (
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                          {column.id !== 'todo' && (
                            <Tooltip
                              title={
                                column.id === 'done' && !isChefProjet
                                  ? t('tasks.onlyPMCanMoveFromDone')
                                  : t('tasks.moveLeft')
                              }
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const colIndex = columns.findIndex((c) => c.id === column.id);
                                    if (colIndex > 0) {
                                      handleMoveTask(task, column.id, columns[colIndex - 1].id);
                                    }
                                  }}
                                  disabled={column.id === 'done' && !isChefProjet}
                                >
                                  <Iconify icon="eva:arrow-ios-downward-fill" width={16} sx={{ transform: 'rotate(90deg)' }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                          {column.id !== 'done' && (
                            <Tooltip
                              title={
                                column.id === 'review' && !isChefProjet
                                  ? t('tasks.onlyPMCanMarkAsDone')
                                  : t('tasks.moveRight')
                              }
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    const colIndex = columns.findIndex((c) => c.id === column.id);
                                    if (colIndex < columns.length - 1) {
                                      handleMoveTask(task, column.id, columns[colIndex + 1].id);
                                    }
                                  }}
                                  disabled={column.id === 'review' && !isChefProjet}
                                >
                                  <Iconify icon="eva:arrow-ios-forward-fill" width={16} />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                        </Box>
                      )}
                    </Card>
                  );
                })
              )}
            </Box>
          </Box>
        ))}
      </Box>

      {/* Create Task Dialog */}
      <Dialog open={openCreateDialog} onClose={() => setOpenCreateDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t('tasks.createNewTask')}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label={t('tasks.taskName')}
              value={newTask.taskName}
              onChange={(e) => setNewTask({ ...newTask, taskName: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label={t('common.description')}
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              multiline
              rows={3}
            />
            <FormControl fullWidth>
              <InputLabel>{t('common.priority')}</InputLabel>
              <Select
                value={newTask.priority}
                label={t('common.priority')}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
              >
                <MenuItem value="low">{t('common.low')}</MenuItem>
                <MenuItem value="medium">{t('common.medium')}</MenuItem>
                <MenuItem value="high">{t('common.high')}</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>{t('tasks.assignedTo')}</InputLabel>
              <Select
                value={newTask.assignedTo}
                label={t('tasks.assignedTo')}
                onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
              >
                <MenuItem value="">{t('tasks.unassigned')}</MenuItem>
                {teamMembers.map((member) => (
                  <MenuItem key={member.id} value={member.id}>
                    {member.firstName} {member.lastName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>{t('tasks.project')}</InputLabel>
              <Select
                value={newTask.projectId}
                label={t('tasks.project')}
                onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value, teamId: '' })}
              >
                <MenuItem value="">{t('tasks.none')}</MenuItem>
                {projects.map((project) => (
                  <MenuItem key={project.id} value={project.id}>
                    {project.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>{t('tasks.team')}</InputLabel>
              <Select
                value={newTask.teamId}
                label={t('tasks.team')}
                onChange={(e) => setNewTask({ ...newTask, teamId: e.target.value, projectId: '' })}
              >
                <MenuItem value="">{t('tasks.none')}</MenuItem>
                {teams.map((team) => (
                  <MenuItem key={team.id} value={team.id}>
                    {team.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label={t('tasks.dueDate')}
              type="date"
              value={newTask.dueDate}
              onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateDialog(false)} disabled={isCreating}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleCreateTask}
            variant="contained"
            disabled={isCreating || !newTask.taskName.trim()}
            startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isCreating ? t('tasks.creating') : t('tasks.createTask')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
