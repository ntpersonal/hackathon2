import { useTranslation } from 'react-i18next';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import LinearProgress from '@mui/material/LinearProgress';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

import { AnalyticsCurrentVisits } from 'src/sections/overview/analytics-current-visits';
import { AnalyticsWidgetSummary } from 'src/sections/overview/analytics-widget-summary';
import { AnalyticsOrderTimeline } from 'src/sections/overview/analytics-order-timeline';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface DashboardStats {
  projects: {
    total: number;
    active: number;
    completed: number;
    onHold: number;
    cancelled: number;
  };
  tasks: {
    total: number;
    todo: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
  team: {
    totalMembers: number;
    pendingInvitations: number;
  };
  meetings: {
    total: number;
    upcoming: number;
    today: number;
  };
  recentActivities: Array<{
    id: string;
    type: string;
    title: string;
    time: string | null;
  }>;
}

export function ChefProjetDashboardView() {
  const { token } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    projects: { total: 0, active: 0, completed: 0, onHold: 0, cancelled: 0 },
    tasks: { total: 0, todo: 0, inProgress: 0, completed: 0, overdue: 0 },
    team: { totalMembers: 0, pendingInvitations: 0 },
    meetings: { total: 0, upcoming: 0, today: 0 },
    recentActivities: [],
  });

  const fetchDashboardData = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);

      // Fetch all data in parallel
      const [projectsRes, tasksRes, teamsRes, meetingsRes] = await Promise.all([
        fetch(`${API_URL}/projects`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/tasks`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/teams/my-teams`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/meetings`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const [projectsData, tasksData, teamsData, meetingsData] = await Promise.all([
        projectsRes.json(),
        tasksRes.json(),
        teamsRes.json(),
        meetingsRes.json(),
      ]);

      // Process projects
      const projects = projectsData.data?.projects || projectsData.projects || [];
      const projectStats = {
        total: projects.length,
        active: projects.filter((p: any) => p.status === 'active' || p.status === 'in_progress').length,
        completed: projects.filter((p: any) => p.status === 'completed').length,
        onHold: projects.filter((p: any) => p.status === 'on_hold').length,
        cancelled: projects.filter((p: any) => p.status === 'cancelled').length,
      };

      // Process tasks
      const tasks = tasksData.data?.tasks || tasksData.tasks || [];
      const now = new Date();
      const taskStats = {
        total: tasks.length,
        todo: tasks.filter((task: any) => task.status === 'todo' || task.status === 'pending').length,
        inProgress: tasks.filter((task: any) => task.status === 'in_progress' || task.status === 'in progress').length,
        completed: tasks.filter((task: any) => task.status === 'completed' || task.status === 'done').length,
        overdue: tasks.filter((task: any) => {
          if (task.status === 'completed' || task.status === 'done') return false;
          if (!task.dueDate) return false;
          return new Date(task.dueDate) < now;
        }).length,
      };

      // Process teams
      const teams = teamsData.data?.teams || [];
      let totalMembers = 0;
      teams.forEach((team: any) => {
        totalMembers += team.teamMembers?.length || 0;
      });

      // Fetch pending invitations
      let pendingInvitations = 0;
      try {
        const invitationsRes = await fetch(`${API_URL}/teams/invitations/sent`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const invitationsData = await invitationsRes.json();
        const invitations = invitationsData.data?.invitations || [];
        pendingInvitations = invitations.filter((i: any) => i.status === 'pending').length;
      } catch (e) {
        console.error('Error fetching invitations:', e);
      }

      // Process meetings
      const meetings = meetingsData.data?.meetings || meetingsData.meetings || [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const meetingStats = {
        total: meetings.length,
        upcoming: meetings.filter((m: any) => new Date(m.startTime || m.date) >= now).length,
        today: meetings.filter((m: any) => {
          const meetingDate = new Date(m.startTime || m.date);
          return meetingDate >= today && meetingDate < tomorrow;
        }).length,
      };

      // Build recent activities from tasks and meetings
      const recentActivities: DashboardStats['recentActivities'] = [];

      // Add recent tasks
      const recentTasks = tasks
        .sort((a: any, b: any) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime())
        .slice(0, 3);

      recentTasks.forEach((task: any, index: number) => {
        recentActivities.push({
          id: `task-${task.id}`,
          type: `order${(index % 4) + 1}`,
          title: `Task: ${task.title || task.name}`,
          time: task.updatedAt || task.createdAt,
        });
      });

      // Add upcoming meetings
      const upcomingMeetings = meetings
        .filter((m: any) => new Date(m.startTime || m.date) >= now)
        .sort((a: any, b: any) => new Date(a.startTime || a.date).getTime() - new Date(b.startTime || b.date).getTime())
        .slice(0, 2);

      upcomingMeetings.forEach((meeting: any, index: number) => {
        recentActivities.push({
          id: `meeting-${meeting.id}`,
          type: `order${((index + 3) % 4) + 1}`,
          title: `Meeting: ${meeting.title || meeting.name}`,
          time: meeting.startTime || meeting.date,
        });
      });

      setStats({
        projects: projectStats,
        tasks: taskStats,
        team: { totalMembers, pendingInvitations },
        meetings: meetingStats,
        recentActivities: recentActivities.slice(0, 5),
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  const taskCompletionRate = stats.tasks.total > 0
    ? Math.round((stats.tasks.completed / stats.tasks.total) * 100)
    : 0;

  const projectCompletionRate = stats.projects.total > 0
    ? Math.round((stats.projects.completed / stats.projects.total) * 100)
    : 0;

  return (
    <>
      <Typography variant="h4" sx={{ mb: { xs: 3, md: 5 } }}>
        {t('common.welcomeBack')} 👋
      </Typography>

      {/* Summary Cards */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <AnalyticsWidgetSummary
            title={t('common.totalProjects')}
            percent={stats.projects.active > 0 ? 12.5 : 0}
            total={stats.projects.total}
            icon={<img alt="icon" src="/assets/icons/glass/ic-glass-bag.svg" />}
            chart={{
              categories: ['Active', 'Completed', 'On Hold', 'Cancelled'],
              series: [stats.projects.active, stats.projects.completed, stats.projects.onHold, stats.projects.cancelled],
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <AnalyticsWidgetSummary
            title={t('common.teamMembers')}
            percent={stats.team.pendingInvitations > 0 ? 5.2 : 0}
            total={stats.team.totalMembers}
            color="secondary"
            icon={<img alt="icon" src="/assets/icons/glass/ic-glass-users.svg" />}
            chart={{
              categories: ['Members', 'Pending'],
              series: [stats.team.totalMembers, stats.team.pendingInvitations],
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <AnalyticsWidgetSummary
            title={t('common.activeTasks')}
            percent={stats.tasks.overdue > 0 ? -2.4 : 8.1}
            total={stats.tasks.todo + stats.tasks.inProgress}
            color="warning"
            icon={<img alt="icon" src="/assets/icons/glass/ic-glass-buy.svg" />}
            chart={{
              categories: ['To Do', 'In Progress', 'Completed', 'Overdue'],
              series: [stats.tasks.todo, stats.tasks.inProgress, stats.tasks.completed, stats.tasks.overdue],
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <AnalyticsWidgetSummary
            title={t('common.upcomingMeetings')}
            percent={stats.meetings.today > 0 ? 15.3 : 0}
            total={stats.meetings.upcoming}
            color="info"
            icon={<img alt="icon" src="/assets/icons/glass/ic-glass-message.svg" />}
            chart={{
              categories: ['Today', 'Upcoming', 'Total'],
              series: [stats.meetings.today, stats.meetings.upcoming, stats.meetings.total],
            }}
          />
        </Grid>

        {/* Project Progress Card */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Card sx={{ p: 3, height: '100%' }}>
            <CardHeader title={t('common.projectProgress')} sx={{ p: 0, mb: 3 }} />
            <Stack spacing={3}>
              <Box>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.overallCompletion')}
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {projectCompletionRate}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={projectCompletionRate}
                  color="primary"
                  sx={{ height: 8, borderRadius: 1 }}
                />
              </Box>
              <Box>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.taskCompletion')}
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {taskCompletionRate}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={taskCompletionRate}
                  color="success"
                  sx={{ height: 8, borderRadius: 1 }}
                />
              </Box>

              <Stack spacing={2} sx={{ mt: 2 }}>
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: 'primary.lighter',
                      color: 'primary.dark',
                    }}
                  >
                    <Iconify icon="solar:cart-3-bold" width={24} />
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle2">{t('common.activeProjects')}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {stats.projects.active} {t('common.projectsInProgress')}
                    </Typography>
                  </Box>
                  <Typography variant="h6" color="primary.main">
                    {stats.projects.active}
                  </Typography>
                </Stack>

                <Stack direction="row" alignItems="center" spacing={2}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: 'warning.lighter',
                      color: 'warning.dark',
                    }}
                  >
                    <Iconify icon="solar:bell-bing-bold-duotone" width={24} />
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle2">{t('common.overdueTasks')}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('common.tasksPastDueDate')}
                    </Typography>
                  </Box>
                  <Typography variant="h6" color="warning.main">
                    {stats.tasks.overdue}
                  </Typography>
                </Stack>
              </Stack>
            </Stack>
          </Card>
        </Grid>

        {/* Task Distribution Pie Chart */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <AnalyticsCurrentVisits
            title={t('common.taskDistribution')}
            subheader={`${stats.tasks.total} ${t('common.totalTasks')}`}
            chart={{
              series: [
                { label: 'To Do', value: stats.tasks.todo },
                { label: 'In Progress', value: stats.tasks.inProgress },
                { label: 'Completed', value: stats.tasks.completed },
                { label: 'Overdue', value: stats.tasks.overdue },
              ].filter(item => item.value > 0),
            }}
            sx={{ height: '100%' }}
          />
        </Grid>

        {/* Recent Activity Timeline */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <AnalyticsOrderTimeline
            title={t('common.recentActivity')}
            subheader={t('common.latestUpdates')}
            list={
              stats.recentActivities.length > 0
                ? stats.recentActivities
                : [
                    { id: '1', type: 'order1', title: t('common.noRecentActivity'), time: null },
                  ]
            }
            sx={{ height: '100%' }}
          />
        </Grid>

        {/* Quick Stats Cards */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 3 }}>
            <CardHeader title={t('common.teamOverview')} sx={{ p: 0, mb: 3 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'primary.lighter',
                    textAlign: 'center',
                  }}
                >
                  <Iconify icon="solar:users-group-rounded-bold" width={32} sx={{ color: 'primary.main', mb: 1 }} />
                  <Typography variant="h4" color="primary.darker">
                    {stats.team.totalMembers}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.teamMembers')}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'warning.lighter',
                    textAlign: 'center',
                  }}
                >
                  <Iconify icon="solar:letter-bold" width={32} sx={{ color: 'warning.main', mb: 1 }} />
                  <Typography variant="h4" color="warning.darker">
                    {stats.team.pendingInvitations}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.pendingInvites')}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'info.lighter',
                    textAlign: 'center',
                  }}
                >
                  <Iconify icon="solar:calendar-bold" width={32} sx={{ color: 'info.main', mb: 1 }} />
                  <Typography variant="h4" color="info.darker">
                    {stats.meetings.today}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.meetingsToday')}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'success.lighter',
                    textAlign: 'center',
                  }}
                >
                  <Iconify icon="solar:check-circle-bold" width={32} sx={{ color: 'success.main', mb: 1 }} />
                  <Typography variant="h4" color="success.darker">
                    {stats.tasks.completed}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('common.tasksDone')}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Card>
        </Grid>

        {/* Project Status Distribution */}
        <Grid size={{ xs: 12, md: 6 }}>
          <AnalyticsCurrentVisits
            title={t('common.projectStatus')}
            subheader={`${stats.projects.total} ${t('common.totalProjects')}`}
            chart={{
              series: [
                { label: 'Active', value: stats.projects.active },
                { label: 'Completed', value: stats.projects.completed },
                { label: 'On Hold', value: stats.projects.onHold },
                { label: 'Cancelled', value: stats.projects.cancelled },
              ].filter(item => item.value > 0),
              colors: ['#00A76F', '#FFAB00', '#00B8D9', '#FF5630'],
            }}
          />
        </Grid>
      </Grid>
    </>
  );
}
