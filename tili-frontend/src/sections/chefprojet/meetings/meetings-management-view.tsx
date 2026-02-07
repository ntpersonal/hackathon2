import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth, useTeam } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Attendee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

interface Project {
  id: number;
  name: string;
  status: string;
}

interface Meeting {
  id: number;
  title: string;
  description?: string;
  meetingDate: string;
  duration?: number;
  location?: string;
  agenda?: string;
  notes?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  attendees: number[];
  attendeesInfo?: Attendee[];
  projectId?: number;
  project?: Project;
  createdBy: number;
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface FormData {
  title: string;
  description: string;
  meetingDate: string;
  meetingTime: string;
  duration: string;
  location: string;
  agenda: string;
  notes: string;
  attendees: number[];
  projectId: string | number;
}

const initialFormData: FormData = {
  title: '',
  description: '',
  meetingDate: '',
  meetingTime: '',
  duration: '60',
  location: '',
  agenda: '',
  notes: '',
  attendees: [],
  projectId: '',
};

export function MeetingsManagementView() {
  const { token, user } = useAuth();
  const { loading: teamLoading, getTeamMembers } = useTeam();

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openNotesDialog, setOpenNotesDialog] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Get team members from context
  const teamMembers = getTeamMembers();

  // Fetch projects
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
          const userProjects = data.data.projects.filter(
            (project: Project) => (project as any).chefProjet === user.id
          );
          setProjects(userProjects);
        }
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  }, [token, user]);

  // Fetch meetings
  const fetchMeetings = useCallback(async () => {
    if (!token) {
      setMeetings([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      // Request more meetings with a higher limit
      const response = await fetch(`${API_URL}/meetings?limit=100`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log('Meetings API response:', data);

      if (response.ok && data.success && data.data?.meetings) {
        // Filter out cancelled meetings
        const activeMeetings = data.data.meetings.filter(
          (meeting: Meeting) => meeting.status !== 'cancelled'
        );
        console.log('Active meetings:', activeMeetings);
        setMeetings(activeMeetings);
      } else {
        console.error('Failed to fetch meetings:', data.message);
        setMeetings([]);
      }
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchProjects();
      fetchMeetings();
    }
  }, [token, fetchProjects, fetchMeetings]);

  // Reset form when dialog closes
  const resetForm = () => {
    setFormData(initialFormData);
    setSelectedMeeting(null);
    setIsEditing(false);
  };

  const handleOpenCreateDialog = () => {
    resetForm();
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (meeting: Meeting) => {
    const meetingDate = new Date(meeting.meetingDate);
    setSelectedMeeting(meeting);
    setIsEditing(true);
    setFormData({
      title: meeting.title,
      description: meeting.description || '',
      meetingDate: meetingDate.toISOString().split('T')[0],
      meetingTime: meetingDate.toTimeString().slice(0, 5),
      duration: meeting.duration?.toString() || '60',
      location: meeting.location || '',
      agenda: meeting.agenda || '',
      notes: meeting.notes || '',
      attendees: meeting.attendees || [],
      projectId: meeting.projectId || '',
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    resetForm();
  };

  const handleOpenDeleteDialog = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setOpenDeleteDialog(true);
  };

  const handleOpenNotesDialog = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setFormData((prev) => ({ ...prev, notes: meeting.notes || '' }));
    setOpenNotesDialog(true);
  };

  // Create or Update meeting
  const handleSaveMeeting = async () => {
    if (!token) {
      setSnackbar({ open: true, message: 'Authentication required. Please log in again.', severity: 'error' });
      return;
    }

    if (!formData.title || !formData.meetingDate || !formData.meetingTime) {
      setSnackbar({ open: true, message: 'Title, date and time are required', severity: 'error' });
      return;
    }

    try {
      const meetingDateTime = new Date(`${formData.meetingDate}T${formData.meetingTime}`);

      const payload = {
        title: formData.title,
        description: formData.description || null,
        meetingDate: meetingDateTime.toISOString(),
        duration: formData.duration ? parseInt(formData.duration, 10) : null,
        location: formData.location || null,
        agenda: formData.agenda || null,
        notes: formData.notes || null,
        attendees: formData.attendees,
        projectId: formData.projectId ? Number(formData.projectId) : null,
      };

      console.log('Saving meeting with payload:', payload);

      const url = isEditing ? `${API_URL}/meetings/${selectedMeeting?.id}` : `${API_URL}/meetings`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('Save meeting response:', data);

      if (response.ok && data.success) {
        setSnackbar({
          open: true,
          message: isEditing ? 'Meeting updated successfully' : 'Meeting created successfully',
          severity: 'success',
        });
        handleCloseDialog();
        // Small delay to ensure DB transaction is committed before refetching
        setTimeout(() => {
          fetchMeetings();
        }, 300);
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to save meeting', severity: 'error' });
      }
    } catch (error) {
      console.error('Error saving meeting:', error);
      setSnackbar({ open: true, message: 'Error saving meeting', severity: 'error' });
    }
  };

  // Delete (cancel) meeting
  const handleDeleteMeeting = async () => {
    if (!token || !selectedMeeting) return;

    try {
      const response = await fetch(`${API_URL}/meetings/${selectedMeeting.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Meeting cancelled successfully', severity: 'success' });
        setOpenDeleteDialog(false);
        setSelectedMeeting(null);
        fetchMeetings();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to cancel meeting', severity: 'error' });
      }
    } catch (error) {
      console.error('Error cancelling meeting:', error);
      setSnackbar({ open: true, message: 'Error cancelling meeting', severity: 'error' });
    }
  };

  // Update meeting status
  const handleUpdateStatus = async (meeting: Meeting, newStatus: 'in_progress' | 'completed') => {
    if (!token) return;

    // If completing, require notes
    if (newStatus === 'completed' && !meeting.notes) {
      handleOpenNotesDialog(meeting);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/meetings/${meeting.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({
          open: true,
          message: `Meeting ${newStatus === 'in_progress' ? 'started' : 'completed'} successfully`,
          severity: 'success',
        });
        fetchMeetings();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to update meeting status', severity: 'error' });
      }
    } catch (error) {
      console.error('Error updating meeting status:', error);
      setSnackbar({ open: true, message: 'Error updating meeting status', severity: 'error' });
    }
  };

  // Complete meeting with notes
  const handleCompleteMeetingWithNotes = async () => {
    if (!token || !selectedMeeting) return;

    try {
      const response = await fetch(`${API_URL}/meetings/${selectedMeeting.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: 'completed',
          notes: formData.notes,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Meeting completed successfully', severity: 'success' });
        setOpenNotesDialog(false);
        setSelectedMeeting(null);
        setFormData((prev) => ({ ...prev, notes: '' }));
        fetchMeetings();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to complete meeting', severity: 'error' });
      }
    } catch (error) {
      console.error('Error completing meeting:', error);
      setSnackbar({ open: true, message: 'Error completing meeting', severity: 'error' });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'cancelled':
        return 'error';
      default:
        return 'info';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  };

  // Show loading
  if (teamLoading || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Typography variant="h4">Meetings Management</Typography>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={handleOpenCreateDialog}
        >
          New Meeting
        </Button>
      </Box>

      {meetings.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <Iconify icon="solar:calendar-bold" width={80} sx={{ color: 'text.secondary', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            No Meetings Found
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Create your first meeting to get started.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreateDialog}
          >
            Create Meeting
          </Button>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
          {meetings.map((meeting) => {
            const { date, time } = formatDateTime(meeting.meetingDate);
            return (
              <Card key={meeting.id} sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6">{meeting.title}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={meeting.status.replace('_', ' ')}
                      color={getStatusColor(meeting.status) as any}
                      size="small"
                    />
                    <IconButton size="small" onClick={() => handleOpenEditDialog(meeting)}>
                      <Iconify icon="solar:pen-bold" width={18} />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => handleOpenDeleteDialog(meeting)}>
                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                    </IconButton>
                  </Box>
                </Box>

                {meeting.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {meeting.description}
                  </Typography>
                )}

                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                  <Iconify icon="solar:calendar-bold" width={16} sx={{ mr: 1, verticalAlign: 'middle' }} />
                  {date} at {time}
                </Typography>

                {meeting.duration && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    <Iconify icon="solar:alarm-bold" width={16} sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Duration: {meeting.duration} min
                  </Typography>
                )}

                {meeting.location && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    <Iconify icon="solar:letter-bold" width={16} sx={{ mr: 1, verticalAlign: 'middle' }} />
                    {meeting.location}
                  </Typography>
                )}

                {meeting.project && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <Iconify icon="solar:clipboard-list-bold" width={16} sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Project: {meeting.project.name}
                  </Typography>
                )}

                {meeting.attendeesInfo && meeting.attendeesInfo.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="text.secondary">Participants:</Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                      {meeting.attendeesInfo.map((attendee) => (
                        <Chip
                          key={attendee.id}
                          label={`${attendee.firstName} ${attendee.lastName}`}
                          size="small"
                          variant="outlined"
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                  {meeting.status === 'scheduled' && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="primary"
                      startIcon={<Iconify icon="solar:play-circle-bold" />}
                      onClick={() => handleUpdateStatus(meeting, 'in_progress')}
                    >
                      Start Meeting
                    </Button>
                  )}
                  {meeting.status === 'in_progress' && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      startIcon={<Iconify icon="solar:check-circle-bold" />}
                      onClick={() => handleUpdateStatus(meeting, 'completed')}
                    >
                      Complete Meeting
                    </Button>
                  )}
                </Box>
              </Card>
            );
          })}
        </Box>
      )}

      {/* Create/Edit Meeting Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{isEditing ? 'Edit Meeting' : 'Create New Meeting'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Meeting Title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              multiline
              rows={2}
            />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                type="date"
                label="Date"
                value={formData.meetingDate}
                onChange={(e) => setFormData({ ...formData, meetingDate: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />
              <TextField
                fullWidth
                type="time"
                label="Time"
                value={formData.meetingTime}
                onChange={(e) => setFormData({ ...formData, meetingTime: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                required
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                type="number"
                label="Duration (minutes)"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              />
              <TextField
                fullWidth
                label="Location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Room 101 or Video Call Link"
              />
            </Box>
            <TextField
              fullWidth
              select
              label="Project (optional)"
              value={formData.projectId}
              onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
            >
              <MenuItem value="">No Project</MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              select
              label="Participants"
              value={formData.attendees}
              onChange={(e) => setFormData({ ...formData, attendees: e.target.value as unknown as number[] })}
              SelectProps={{
                multiple: true,
                renderValue: (selected) => {
                  const selectedIds = selected as number[];
                  return selectedIds
                    .map((id) => {
                      const member = teamMembers.find((m) => m.id === id);
                      return member ? `${member.firstName} ${member.lastName}` : '';
                    })
                    .filter(Boolean)
                    .join(', ');
                },
              }}
            >
              {teamMembers.map((member) => (
                <MenuItem key={member.id} value={member.id}>
                  {member.firstName} {member.lastName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              label="Agenda"
              value={formData.agenda}
              onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
              multiline
              rows={3}
              placeholder="Meeting agenda items..."
            />
            {isEditing && (
              <TextField
                fullWidth
                label="Notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                multiline
                rows={3}
                placeholder="Meeting notes..."
              />
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveMeeting} variant="contained">
            {isEditing ? 'Update Meeting' : 'Create Meeting'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle>Cancel Meeting</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel the meeting &quot;{selectedMeeting?.title}&quot;?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>No, Keep It</Button>
          <Button onClick={handleDeleteMeeting} variant="contained" color="error">
            Yes, Cancel Meeting
          </Button>
        </DialogActions>
      </Dialog>

      {/* Complete Meeting with Notes Dialog */}
      <Dialog open={openNotesDialog} onClose={() => setOpenNotesDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Complete Meeting</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Please add notes before completing the meeting.
          </Typography>
          <TextField
            fullWidth
            label="Meeting Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            multiline
            rows={4}
            placeholder="Summary of what was discussed..."
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenNotesDialog(false)}>Cancel</Button>
          <Button
            onClick={handleCompleteMeetingWithNotes}
            variant="contained"
            color="success"
            disabled={!formData.notes.trim()}
          >
            Complete Meeting
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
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
    </>
  );
}
