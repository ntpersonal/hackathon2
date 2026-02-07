import { useTranslation } from 'react-i18next';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Task {
  id: number;
  taskName: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project?: {
    id: number;
    name: string;
  } | null;
}

interface Invitation {
  id: number;
  status: string;
  team: {
    id: number;
    name: string;
  };
}

export function MembreDashboardView() {
  const { token, user } = useAuth();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [teamsCount, setTeamsCount] = useState(0);

  const fetchDashboardData = useCallback(async () => {
    if (!token || !user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Fetch tasks assigned to user
      const tasksResponse = await fetch(`${API_URL}/tasks/user/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const tasksData = await tasksResponse.json();
      if (tasksData.success) {
        setTasks(tasksData.data.tasks || []);
      }

      // Fetch pending invitations
      const invitationsResponse = await fetch(`${API_URL}/teams/invitations/received`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const invitationsData = await invitationsResponse.json();
      if (invitationsData.success) {
        setInvitations(invitationsData.data.invitations || []);
      }

      // Fetch teams count
      const teamsResponse = await fetch(`${API_URL}/teams/member-teams`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const teamsData = await teamsResponse.json();
      if (teamsData.success) {
        setTeamsCount(teamsData.data.teams?.length || 0);
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Calculate task stats
  const taskStats = {
    total: tasks.length,
    inProgress: tasks.filter(task => task.status === 'in_progress').length,
    completed: tasks.filter(task => task.status === 'completed').length,
    pending: tasks.filter(task => task.status === 'not_started').length,
  };

  // Get recent tasks (last 5)
  const recentTasks = tasks.slice(0, 5);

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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Typography variant="h4" sx={{ mb: 5 }}>
        {t('common.welcomeBack')}, {user?.firstName}! 👋
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'primary.lighter' }}>
            <Iconify icon="solar:clipboard-list-bold" width={48} sx={{ color: 'primary.main', mb: 1 }} />
            <Typography variant="h3" color="primary.main">{taskStats.total}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('common.totalTasks')}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'warning.lighter' }}>
            <Iconify icon="solar:refresh-bold" width={48} sx={{ color: 'warning.main', mb: 1 }} />
            <Typography variant="h3" color="warning.main">{taskStats.inProgress}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('tasks.inProgress')}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'success.lighter' }}>
            <Iconify icon="solar:check-circle-bold" width={48} sx={{ color: 'success.main', mb: 1 }} />
            <Typography variant="h3" color="success.main">{taskStats.completed}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('tasks.completed')}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center', bgcolor: 'info.lighter' }}>
            <Iconify icon="solar:users-group-rounded-bold" width={48} sx={{ color: 'info.main', mb: 1 }} />
            <Typography variant="h3" color="info.main">{teamsCount}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('team.title')}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Tasks */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 3 }}>
              {t('tasks.recentTasks')}
            </Typography>

            {recentTasks.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Iconify icon="solar:clipboard-list-bold" width={48} sx={{ color: 'text.secondary', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  {t('tasks.noTasksAssigned')}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {recentTasks.map((task) => (
                  <Box
                    key={task.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'background.neutral',
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle2">{task.taskName}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {task.project?.name || t('tasks.noProject')}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Chip
                        label={task.priority}
                        color={getPriorityColor(task.priority) as any}
                        size="small"
                        variant="outlined"
                      />
                      <Chip
                        label={task.status.replace('_', ' ')}
                        color={getStatusColor(task.status) as any}
                        size="small"
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        </Grid>

        {/* Pending Invitations */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 3 }}>
              {t('team.teamInvitations')}
              {invitations.length > 0 && (
                <Chip label={invitations.length} color="warning" size="small" sx={{ ml: 1 }} />
              )}
            </Typography>

            {invitations.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Iconify icon="solar:letter-bold" width={48} sx={{ color: 'text.secondary', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  {t('team.noPendingInvitations')}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {invitations.map((invitation) => (
                  <Box
                    key={invitation.id}
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'warning.lighter',
                    }}
                  >
                    <Typography variant="subtitle2">{invitation.team.name}</Typography>
                    <Chip label={t('team.pending')} color="warning" size="small" sx={{ mt: 1 }} />
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
