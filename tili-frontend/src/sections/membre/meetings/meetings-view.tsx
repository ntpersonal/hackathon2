import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import AvatarGroup from '@mui/material/AvatarGroup';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Attendee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

interface Meeting {
  id: number;
  title: string;
  description?: string;
  meetingDate: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  meetingLink?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  projectId?: number;
  teamId?: number;
  createdBy: number;
  attendees?: number[];
  attendeesInfo?: Attendee[];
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

export function MeetingsView() {
  const { token, user } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [viewMeeting, setViewMeeting] = useState<Meeting | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    meetingDate: '',
    startTime: '',
    endTime: '',
    location: '',
    meetingLink: '',
  });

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

  // Fetch meetings
  const fetchMeetings = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/meetings?limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMeetings(data.data?.meetings || []);
        }
      }
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setSnackbar({ open: true, message: 'Failed to load meetings', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const handleOpenCreateDialog = () => {
    setEditingMeeting(null);
    setFormData({
      title: '',
      description: '',
      meetingDate: '',
      startTime: '',
      endTime: '',
      location: '',
      meetingLink: '',
    });
    setOpenDialog(true);
  };

  const handleOpenEditDialog = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setFormData({
      title: meeting.title,
      description: meeting.description || '',
      meetingDate: meeting.meetingDate ? meeting.meetingDate.split('T')[0] : '',
      startTime: meeting.startTime || '',
      endTime: meeting.endTime || '',
      location: meeting.location || '',
      meetingLink: meeting.meetingLink || '',
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingMeeting(null);
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      setSnackbar({ open: true, message: 'Meeting title is required', severity: 'error' });
      return;
    }

    if (!formData.meetingDate) {
      setSnackbar({ open: true, message: 'Meeting date is required', severity: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      const url = editingMeeting
        ? `${API_URL}/meetings/${editingMeeting.id}`
        : `${API_URL}/meetings`;

      const response = await fetch(url, {
        method: editingMeeting ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || null,
          meetingDate: formData.meetingDate,
          startTime: formData.startTime || null,
          endTime: formData.endTime || null,
          location: formData.location || null,
          meetingLink: formData.meetingLink || null,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({
          open: true,
          message: editingMeeting ? 'Meeting updated successfully' : 'Meeting created successfully',
          severity: 'success',
        });
        handleCloseDialog();
        fetchMeetings();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to save meeting', severity: 'error' });
      }
    } catch (error) {
      console.error('Error saving meeting:', error);
      setSnackbar({ open: true, message: 'Error saving meeting', severity: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMeeting = async (meetingId: number) => {
    if (!window.confirm('Are you sure you want to delete this meeting?')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/meetings/${meetingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSnackbar({ open: true, message: 'Meeting deleted successfully', severity: 'success' });
        fetchMeetings();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to delete meeting', severity: 'error' });
      }
    } catch (error) {
      console.error('Error deleting meeting:', error);
      setSnackbar({ open: true, message: 'Error deleting meeting', severity: 'error' });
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

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return '';
    return timeString.substring(0, 5);
  };

  const isUpcoming = (meeting: Meeting) => {
    const meetingDate = new Date(meeting.meetingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return meetingDate >= today && meeting.status === 'scheduled';
  };

  const canEditMeeting = (meeting: Meeting) => isChefProjet || meeting.createdBy === user?.id;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  // Separate meetings into upcoming and past
  const upcomingMeetings = meetings.filter((m) => isUpcoming(m));
  const pastMeetings = meetings.filter((m) => !isUpcoming(m));

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4">My Meetings</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {meetings.length} total meetings • {upcomingMeetings.length} upcoming
          </Typography>
        </Box>
        {isChefProjet && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreateDialog}
          >
            New Meeting
          </Button>
        )}
      </Box>

      {meetings.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            No meetings found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {isChefProjet ? 'Create your first meeting to get started.' : 'You have no scheduled meetings yet.'}
          </Typography>
        </Card>
      ) : (
        <>
          {/* Upcoming Meetings */}
          {upcomingMeetings.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                Upcoming Meetings
              </Typography>
              <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
                {upcomingMeetings.map((meeting) => (
                  <Card key={meeting.id} sx={{ p: 3, border: '2px solid', borderColor: 'primary.lighter' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" sx={{ flex: 1, pr: 1 }}>
                        {meeting.title}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Chip
                          label={meeting.status.replace('_', ' ')}
                          color={getStatusColor(meeting.status) as any}
                          size="small"
                        />
                        {canEditMeeting(meeting) && (
                          <>
                            <IconButton size="small" onClick={() => handleOpenEditDialog(meeting)}>
                              <Iconify icon="solar:pen-bold" width={18} />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteMeeting(meeting.id)}>
                              <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                            </IconButton>
                          </>
                        )}
                      </Box>
                    </Box>

                    {meeting.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {meeting.description}
                      </Typography>
                    )}

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Iconify icon="solar:calendar-bold" width={18} color="text.secondary" />
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(meeting.meetingDate)}
                      </Typography>
                    </Box>

                    {(meeting.startTime || meeting.endTime) && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Iconify icon="solar:clock-circle-outline" width={18} color="text.secondary" />
                        <Typography variant="body2" color="text.secondary">
                          {formatTime(meeting.startTime)} {meeting.endTime && `- ${formatTime(meeting.endTime)}`}
                        </Typography>
                      </Box>
                    )}

                    {meeting.location && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Iconify icon="solar:home-angle-bold-duotone" width={18} color="text.secondary" />
                        <Typography variant="body2" color="text.secondary">
                          {meeting.location}
                        </Typography>
                      </Box>
                    )}

                    {meeting.creator && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          Organized by: {meeting.creator.firstName} {meeting.creator.lastName}
                        </Typography>
                      </Box>
                    )}

                    {meeting.attendeesInfo && meeting.attendeesInfo.length > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: '0.75rem' } }}>
                          {meeting.attendeesInfo.map((attendee) => (
                            <Tooltip key={attendee.id} title={`${attendee.firstName} ${attendee.lastName}`}>
                              <Avatar>{attendee.firstName.charAt(0)}</Avatar>
                            </Tooltip>
                          ))}
                        </AvatarGroup>
                        <Typography variant="caption" color="text.secondary">
                          {meeting.attendeesInfo.length} attendee(s)
                        </Typography>
                      </Box>
                    )}

                    {meeting.meetingLink && (
                      <Button
                        fullWidth
                        variant="contained"
                        color="primary"
                        href={meeting.meetingLink}
                        target="_blank"
                        startIcon={<Iconify icon="solar:play-circle-bold" />}
                      >
                        Join Meeting
                      </Button>
                    )}
                  </Card>
                ))}
              </Box>
            </Box>
          )}

          {/* Past Meetings */}
          {pastMeetings.length > 0 && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2, color: 'text.secondary' }}>
                Past Meetings
              </Typography>
              <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
                {pastMeetings.map((meeting) => (
                  <Card key={meeting.id} sx={{ p: 3, opacity: 0.8 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" sx={{ flex: 1, pr: 1 }}>
                        {meeting.title}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Chip
                          label={meeting.status.replace('_', ' ')}
                          color={getStatusColor(meeting.status) as any}
                          size="small"
                        />
                        {canEditMeeting(meeting) && (
                          <IconButton size="small" color="error" onClick={() => handleDeleteMeeting(meeting.id)}>
                            <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                          </IconButton>
                        )}
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Iconify icon="solar:calendar-bold" width={18} color="text.secondary" />
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(meeting.meetingDate)}
                      </Typography>
                    </Box>

                    {(meeting.startTime || meeting.endTime) && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Iconify icon="solar:clock-circle-outline" width={18} color="text.secondary" />
                        <Typography variant="body2" color="text.secondary">
                          {formatTime(meeting.startTime)} {meeting.endTime && `- ${formatTime(meeting.endTime)}`}
                        </Typography>
                      </Box>
                    )}

                    {meeting.creator && (
                      <Typography variant="caption" color="text.secondary">
                        Organized by: {meeting.creator.firstName} {meeting.creator.lastName}
                      </Typography>
                    )}
                  </Card>
                ))}
              </Box>
            </Box>
          )}
        </>
      )}

      {/* View Meeting Dialog */}
      <Dialog open={!!viewMeeting} onClose={() => setViewMeeting(null)} maxWidth="sm" fullWidth>
        {viewMeeting && (
          <>
            <DialogTitle>{viewMeeting.title}</DialogTitle>
            <DialogContent>
              <Typography variant="body1">{viewMeeting.description}</Typography>
              <Typography variant="body2" sx={{ mt: 2 }}>
                Date: {formatDate(viewMeeting.meetingDate)}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setViewMeeting(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Create/Edit Meeting Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingMeeting ? 'Edit Meeting' : 'Create New Meeting'}</DialogTitle>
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
              rows={3}
            />
            <TextField
              fullWidth
              label="Meeting Date"
              type="date"
              value={formData.meetingDate}
              onChange={(e) => setFormData({ ...formData, meetingDate: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
              required
            />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                label="Start Time"
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                fullWidth
                label="End Time"
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>
            <TextField
              fullWidth
              label="Location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g., Conference Room A or Online"
            />
            <TextField
              fullWidth
              label="Meeting Link"
              value={formData.meetingLink}
              onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
              placeholder="e.g., https://zoom.us/j/..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={isSubmitting || !formData.title.trim() || !formData.meetingDate}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isSubmitting ? 'Saving...' : editingMeeting ? 'Update' : 'Create'}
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
    </>
  );
}
