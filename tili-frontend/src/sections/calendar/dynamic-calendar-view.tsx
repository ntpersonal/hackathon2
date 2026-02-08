import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Checkbox from '@mui/material/Checkbox';
import Snackbar from '@mui/material/Snackbar';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface CalendarEvent {
  id: number | string;
  originalId?: number;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  color: string;
  location?: string;
  eventType: 'meeting' | 'deadline' | 'reminder' | 'other';
  createdBy?: number;
  teamId?: number;
  projectId?: number;
  // Specific fields for derived events
  status?: string;
  priority?: string;
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
  };
  team?: {
    id: number;
    name: string;
  };
  project?: {
    id: number;
    name: string;
  };
  attendees?: any[];
}

const eventTypeColors = {
  meeting: '#667eea',
  deadline: '#fc8181',
  reminder: '#f6ad55',
  other: '#48bb78'
};

interface DynamicCalendarViewProps {
  readOnly?: boolean;
}

export function DynamicCalendarView({ readOnly = false }: DynamicCalendarViewProps) {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'month' | 'day'>('month');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    allDay: false,
    color: '#1976d2',
    location: '',
    eventType: 'other' as 'meeting' | 'deadline' | 'reminder' | 'other',
    teamId: '',
    projectId: ''
  });

  const isAdmin = user?.role === 'admin';
  const isChefProjet = user?.role === 'project_manager' || user?.role === 'admin';
  const canEdit = !readOnly && (isAdmin || isChefProjet);

  // Fetch events, tasks, and meetings
  const fetchEvents = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);

      const [eventsRes, tasksRes, meetingsRes] = await Promise.all([
        fetch(`${API_URL}/events`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/tasks`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/meetings`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      const eventsData = await eventsRes.json();
      const tasksData = await tasksRes.json();
      const meetingsData = await meetingsRes.json();

      let allEvents: CalendarEvent[] = [];

      // Process Events
      if (eventsData.success) {
        allEvents = [...eventsData.data.events];
      }

      // Process Tasks
      if (tasksData.success) {
        const tasks = tasksData.data.tasks.map((task: any) => ({
          id: `task-${task.id}`, // specific ID format to avoid collision
          originalId: task.id,
          title: `Task: ${task.taskName}`,
          description: task.description,
          startDate: task.dueDate || new Date().toISOString(),
          endDate: task.dueDate || new Date().toISOString(),
          allDay: true,
          color: eventTypeColors.deadline, // Red/Orange for tasks
          location: '',
          eventType: 'deadline',
          status: task.status,
          priority: task.priority,
          project: task.project
        }));
        allEvents = [...allEvents, ...tasks];
      }

      // Process Meetings
      if (meetingsData.success) {
        const meetings = meetingsData.data.meetings.map((meeting: any) => {
          const start = new Date(meeting.meetingDate);
          const end = new Date(start.getTime() + meeting.duration * 60000);

          return {
            id: `meeting-${meeting.id}`, // specific ID format
            originalId: meeting.id,
            title: `Meeting: ${meeting.title}`,
            description: meeting.description,
            startDate: start.toISOString(),
            endDate: end.toISOString(),
            allDay: false,
            color: eventTypeColors.meeting, // Blue/Purple for meetings
            location: meeting.location || meeting.roomName || 'Online',
            eventType: 'meeting',
            attendees: meeting.attendeesInfo,
            project: meeting.project,
            creator: meeting.creator
          };
        });
        allEvents = [...allEvents, ...meetings];
      }

      setEvents(allEvents);
    } catch (error) {
      console.error('Error fetching calendar data:', error);
      setSnackbar({ open: true, message: 'Error loading calendar data', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Fetch teams and projects (standalone just for the add form)
  const fetchTeamsAndProjects = useCallback(async () => {
    if (!token) return;

    try {
      const [teamsRes, projectsRes] = await Promise.all([
        fetch(`${API_URL}/teams/my-teams`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/projects`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      const teamsData = await teamsRes.json();
      const projectsData = await projectsRes.json();

      if (teamsData.success) {
        setTeams(teamsData.data?.teams || []);
      }
      if (projectsData.success) {
        setProjects(projectsData.data?.projects || projectsData.projects || []);
      }
    } catch (error) {
      console.error('Error fetching teams/projects:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchEvents();
    fetchTeamsAndProjects();
  }, [fetchEvents, fetchTeamsAndProjects]);

  // Permission checks
  const canEditEvent = (event: CalendarEvent) => {
    if (isChefProjet) return true;
    return event.createdBy === user?.id;
  };

  const canDeleteEvent = () => isChefProjet;

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month, 1).getDay();
  };

  const getEventsForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((event) => {
      const eventDate = new Date(event.startDate).toISOString().split('T')[0];
      return eventDate === dateStr;
    });
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const today = () => {
    setCurrentDate(new Date());
    setViewMode('month');
    setSelectedDate(null);
  };

  const handleDateClick = (day: number) => {
    setSelectedDate(day);
    setViewMode('day');
  };

  const handleBackToMonth = () => {
    setViewMode('month');
    setSelectedDate(null);
  };

  // Dialog handlers
  const handleOpenDialog = (event?: CalendarEvent) => {
    if (event) {
      setEditingEvent(event);
      setFormData({
        title: event.title,
        description: event.description || '',
        startDate: new Date(event.startDate).toISOString().slice(0, 16),
        endDate: new Date(event.endDate).toISOString().slice(0, 16),
        allDay: event.allDay,
        color: event.color,
        location: event.location || '',
        eventType: event.eventType,
        teamId: event.teamId?.toString() || '',
        projectId: event.projectId?.toString() || ''
      });
    } else {
      setEditingEvent(null);
      const now = new Date();
      const startDate = selectedDate
        ? new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDate, 10, 0)
        : now;
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // +1 hour

      setFormData({
        title: '',
        description: '',
        startDate: startDate.toISOString().slice(0, 16),
        endDate: endDate.toISOString().slice(0, 16),
        allDay: false,
        color: '#1976d2',
        location: '',
        eventType: 'other',
        teamId: '',
        projectId: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingEvent(null);
  };

  // CRUD operations
  const handleSaveEvent = async () => {
    if (!formData.title.trim()) {
      setSnackbar({ open: true, message: 'Title is required', severity: 'error' });
      return;
    }

    try {
      const url = editingEvent
        ? `${API_URL}/events/${editingEvent.id}`
        : `${API_URL}/events`;

      const method = editingEvent ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          teamId: formData.teamId ? parseInt(formData.teamId, 10) : null,
          projectId: formData.projectId ? parseInt(formData.projectId, 10) : null
        })
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({
          open: true,
          message: editingEvent ? 'Event updated!' : 'Event created!',
          severity: 'success'
        });
        fetchEvents();
        handleCloseDialog();
      } else {
        setSnackbar({ open: true, message: data.message || 'Error saving event', severity: 'error' });
      }
    } catch (error) {
      console.error('Error saving event:', error);
      setSnackbar({ open: true, message: 'Error saving event', severity: 'error' });
    }
  };

  const handleDeleteEvent = async (eventId: number | string) => {
    if (typeof eventId === 'string') {
      setSnackbar({ open: true, message: 'Cannot delete tasks or meetings from calendar view', severity: 'warning' });
      return;
    }

    if (!window.confirm('Are you sure you want to delete this event?')) return;

    try {
      const response = await fetch(`${API_URL}/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: 'Event deleted!', severity: 'success' });
        fetchEvents();
        if (viewMode === 'day') {
          handleBackToMonth();
        }
      } else {
        setSnackbar({ open: true, message: data.message || 'Error deleting event', severity: 'error' });
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      setSnackbar({ open: true, message: 'Error deleting event', severity: 'error' });
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);

  const upcomingEvents = events
    .filter((event) => new Date(event.startDate) >= new Date())
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .slice(0, 5);

  const renderCalendarDays = () => {
    const days = [];
    const todayDate = new Date();

    // Empty cells before first day
    for (let i = 0; i < firstDay; i += 1) {
      days.push(
        <Box
          key={`empty-${i}`}
          sx={{
            minHeight: 100,
            bgcolor: 'grey.100',
            borderRight: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        />
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dayEvents = getEventsForDate(day);
      const isToday =
        day === todayDate.getDate() &&
        currentDate.getMonth() === todayDate.getMonth() &&
        currentDate.getFullYear() === todayDate.getFullYear();

      days.push(
        <Box
          key={day}
          onClick={() => handleDateClick(day)}

          sx={{
            minHeight: 100,
            p: 1,
            borderRight: 1,
            borderBottom: 1,
            borderColor: 'divider',
            cursor: 'pointer',
            bgcolor: isToday ? 'primary.lighter' : 'white',
            '&:hover': {
              bgcolor: 'grey.100',
            },
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              mb: 0.5,
              ...(isToday && {
                bgcolor: 'primary.main',
                color: 'white',
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }),
            }}
          >
            {day}
          </Typography>

          <Stack spacing={0.5}>
            {dayEvents.slice(0, 2).map((event) => (
              <Box
                key={event.id}
                sx={{
                  px: 0.75,
                  py: 0.5,
                  borderRadius: 0.5,
                  bgcolor: event.color,
                  color: 'white',
                  fontSize: '0.7rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={event.title}
              >
                {event.title}
              </Box>
            ))}
            {dayEvents.length > 2 && (
              <Typography variant="caption" color="text.secondary">
                +{dayEvents.length - 2} more
              </Typography>
            )}
          </Stack>
        </Box>
      );
    }

    return days;
  };

  const renderDayView = () => {
    if (!selectedDate) return null;

    const dayEvents = getEventsForDate(selectedDate);
    const selectedDateObj = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      selectedDate
    );

    return (
      <Card sx={{ p: 3 }}>
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
          <IconButton onClick={handleBackToMonth}>
            <Typography sx={{ fontSize: '1.5rem' }}>‹</Typography>
          </IconButton>

          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography variant="h5" color="primary">
              {selectedDateObj.toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </Typography>
          </Box>

          {canEdit && (
            <IconButton onClick={() => handleOpenDialog()}>
              <Iconify icon="mingcute:add-line" />
            </IconButton>
          )}
        </Stack>

        {dayEvents.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No events scheduled
            </Typography>
            {canEdit && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={() => handleOpenDialog()}
                sx={{ mt: 2 }}
              >
                Add Event
              </Button>
            )}
          </Box>
        ) : (
          <Stack spacing={2}>
            {dayEvents.map((event) => (
              <Card
                key={event.id}
                sx={{
                  p: 2.5,
                  borderLeft: 4,
                  borderColor: event.color,
                  bgcolor: 'grey.50',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" gutterBottom>
                      {event.title}
                    </Typography>
                    {event.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {event.description}
                      </Typography>
                    )}
                    <Typography variant="body2" color="text.secondary">
                      🕐 {new Date(event.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {' - '}
                      {new Date(event.endDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                    {event.location && (
                      <Typography variant="body2" color="text.secondary">
                        📍 {event.location}
                      </Typography>
                    )}
                    {event.team && (
                      <Typography variant="caption" color="text.disabled">
                        Team: {event.team.name}
                      </Typography>
                    )}
                    {event.project && (
                      <Typography variant="caption" color="text.disabled" sx={{ ml: 1 }}>
                        Project: {event.project.name}
                      </Typography>
                    )}
                  </Box>
                  {canEdit && typeof event.id === 'number' && (
                    <Stack direction="row" spacing={0.5}>
                      {canEditEvent(event) && (
                        <IconButton size="small" onClick={() => handleOpenDialog(event)}>
                          <Iconify icon="solar:pen-bold" width={18} />
                        </IconButton>
                      )}
                      {canDeleteEvent() && (
                        <IconButton size="small" color="error" onClick={() => handleDeleteEvent(event.id)}>
                          <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                        </IconButton>
                      )}
                    </Stack>
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Card>
    );
  };


  if (loading) {
    return (
      <Container maxWidth={false}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth={false}>
      <Stack spacing={3} sx={{ py: 3 }}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
        >
          <Box>
            <Typography variant="h4" gutterBottom>
              Event Calendar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {readOnly ? 'View events' : 'View and manage your events'}
            </Typography>
          </Box>

          {canEdit && (
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => handleOpenDialog()}
            >
              Add Event
            </Button>
          )}
        </Stack>

        {/* Calendar Content */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: viewMode === 'month' ? '1fr 350px' : '1fr' },
            gap: 3,
          }}
        >
          {/* Main Calendar or Day View */}
          {viewMode === 'month' ? (
            <Card sx={{ p: 3 }}>
              {/* Calendar Controls */}
              <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
                <IconButton onClick={previousMonth}>
                  <Typography sx={{ fontSize: '1.5rem' }}>‹</Typography>
                </IconButton>

                <Typography variant="h5" sx={{ flex: 1 }}>
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </Typography>

                <IconButton onClick={nextMonth}>
                  <Typography sx={{ fontSize: '1.5rem' }}>›</Typography>
                </IconButton>

                <Button variant="outlined" size="small" onClick={today}>
                  Today
                </Button>
              </Stack>

              {/* Calendar Grid */}
              <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
                {/* Day Headers */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    bgcolor: 'grey.100',
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  {dayNames.map((day) => (
                    <Box
                      key={day}
                      sx={{
                        p: 1.5,
                        textAlign: 'center',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        color: 'text.secondary',
                        textTransform: 'uppercase',
                      }}
                    >
                      {day}
                    </Box>
                  ))}
                </Box>

                {/* Calendar Days */}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                  {renderCalendarDays()}
                </Box>
              </Box>
            </Card>
          ) : (
            renderDayView()
          )}

          {/* Sidebar - Only show in month view */}
          {viewMode === 'month' && (
            <Stack spacing={2.5}>
              <Card sx={{ p: 2.5 }}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Upcoming Events
                </Typography>
                <Stack spacing={1.5}>
                  {upcomingEvents.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 2 }}>
                      No upcoming events
                    </Typography>
                  ) : (
                    upcomingEvents.map((event) => (
                      <Box
                        key={event.id}
                        sx={{
                          display: 'flex',
                          gap: 1.5,
                          p: 1.5,
                          bgcolor: 'grey.100',
                          borderRadius: 1,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          '&:hover': {
                            bgcolor: 'grey.200',
                            transform: 'translateX(4px)',
                          },
                        }}
                        onClick={() => handleOpenDialog(event)}
                      >
                        <Box
                          sx={{
                            width: 4,
                            borderRadius: 1,
                            bgcolor: event.color,
                            flexShrink: 0,
                          }}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                            {event.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {new Date(event.startDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </Typography>
                          <Typography variant="caption" color="text.disabled">
                            {new Date(event.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </Typography>
                        </Box>
                      </Box>
                    ))
                  )}
                </Stack>
              </Card>
            </Stack>
          )}
        </Box>

        {/* Add/Edit Event Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>{editingEvent ? 'Edit Event' : 'Add New Event'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                autoFocus
                label="Event Title"
                fullWidth
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />

              <TextField
                label="Description"
                fullWidth
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />

              <Stack direction="row" spacing={2}>
                <TextField
                  label="Start Date & Time"
                  type="datetime-local"
                  fullWidth
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  required
                />

                <TextField
                  label="End Date & Time"
                  type="datetime-local"
                  fullWidth
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Stack>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.allDay}
                    onChange={(e) => setFormData({ ...formData, allDay: e.target.checked })}
                  />
                }
                label="All Day Event"
              />

              <TextField
                label="Location"
                fullWidth
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />

              <FormControl fullWidth>
                <InputLabel>Event Type</InputLabel>
                <Select
                  value={formData.eventType}
                  label="Event Type"
                  onChange={(e) => setFormData({ ...formData, eventType: e.target.value as any })}
                >
                  <MenuItem value="meeting">Meeting</MenuItem>
                  <MenuItem value="deadline">Deadline</MenuItem>
                  <MenuItem value="reminder">Reminder</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Team (Optional)</InputLabel>
                <Select
                  value={formData.teamId}
                  label="Team (Optional)"
                  onChange={(e) => setFormData({ ...formData, teamId: e.target.value })}
                >
                  <MenuItem value="">None</MenuItem>
                  {teams.map((team) => (
                    <MenuItem key={team.id} value={team.id.toString()}>
                      {team.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Project (Optional)</InputLabel>
                <Select
                  value={formData.projectId}
                  label="Project (Optional)"
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                >
                  <MenuItem value="">None</MenuItem>
                  {projects.map((project) => (
                    <MenuItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Color"
                type="color"
                fullWidth
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button onClick={handleSaveEvent} variant="contained">
              {editingEvent ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Stack>
    </Container>
  );
}
