import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import DialogContentText from '@mui/material/DialogContentText';

import { Iconify } from 'src/components/iconify';
import { MeetingScheduleForm } from 'src/sections/meetings/meeting-schedule-form';
import dayjs from 'dayjs';

// ----------------------------------------------------------------------

interface Meeting {
  id: number;
  title: string;
  description: string;
  meetingDate: string;
  duration: number;
  status: string;
  roomName: string;
  location: string;
  agenda: string;
  creator: {
    id: number;
    firstName: string;
    lastName: string;
  };
  project?: {
    id: number;
    name: string;
  };
  attendeesInfo: Array<{
    id: number;
    firstName: string;
    lastName: string;
  }>;
}

export function MeetingsManagementView() {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  // Edit/Delete state
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [actionMeeting, setActionMeeting] = useState<Meeting | null>(null);

  useEffect(() => {
    fetchMeetings();
    fetchProjects();
    fetchUsers();
  }, []);

  const fetchMeetings = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/sign-in');
        return;
      }

      const response = await fetch('http://localhost:5000/api/meetings', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }

      const data = await response.json();
      setMeetings(data.data.meetings);
    } catch (err: any) {
      console.error('Error fetching meetings:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/projects', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setProjects(data.data.projects || []);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/users', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.data.users || []);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const handleScheduleSubmit = async (meetingData: any) => {
    const token = localStorage.getItem('token');
    const url = actionMeeting
      ? `http://localhost:5000/api/meetings/${actionMeeting.id}`
      : 'http://localhost:5000/api/meetings';

    const method = actionMeeting ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(meetingData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to save meeting');
    }

    await fetchMeetings();
    setOpenDialog(false);
    setActionMeeting(null);
  };

  const handleDeleteMeeting = async () => {
    if (!actionMeeting) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/meetings/${actionMeeting.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete meeting');
      }

      await fetchMeetings();
      setDeleteConfirmOpen(false);
      setActionMeeting(null);
    } catch (err: any) {
      console.error('Error deleting meeting:', err);
      // You might want to show this error in the UI
      setError(err.message || 'Failed to delete meeting');
    }
  };

  const handleJoinMeeting = (meetingId: number) => {
    navigate(`/meetings/${meetingId}/room`);
  };

  const isUserHost = (meeting: Meeting) => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    return meeting.creator && meeting.creator.id === currentUser.id;
  };

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, meeting: Meeting) => {
    setAnchorEl(event.currentTarget);
    setActionMeeting(meeting);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleEditClick = () => {
    handleCloseMenu();
    setOpenDialog(true);
  };

  const handleDeleteClick = () => {
    handleCloseMenu();
    setDeleteConfirmOpen(true);
  };

  const handleAddMeeting = () => {
    setActionMeeting(null);
    setOpenDialog(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'scheduled':
        return 'info';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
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
          onClick={handleAddMeeting}
        >
          Schedule Meeting
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {meetings.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" paragraph>
            No meetings scheduled
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Click "Schedule Meeting" to create one.
          </Typography>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {meetings.map((meeting) => (
            <Grid key={meeting.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Typography variant="h6" sx={{ flexGrow: 1, mr: 1 }}>
                    {meeting.title}
                  </Typography>
                  {isUserHost(meeting) && (
                    <IconButton size="small" onClick={(e) => handleOpenMenu(e, meeting)}>
                      <Iconify icon="eva:more-vertical-fill" />
                    </IconButton>
                  )}
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Chip
                    label={meeting.status.replace('_', ' ')}
                    color={getStatusColor(meeting.status) as any}
                    size="small"
                  />
                </Box>

                {meeting.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                    {meeting.description}
                  </Typography>
                )}

                <Stack spacing={1} sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <Iconify icon="solar:calendar-bold" sx={{ mr: 1, width: 16, height: 16 }} />
                    <Typography variant="body2">
                      {dayjs(meeting.meetingDate).format('MMM DD, YYYY HH:mm')}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <Iconify icon="solar:clock-circle-outline" sx={{ mr: 1, width: 16, height: 16 }} />
                    <Typography variant="body2">
                      {meeting.duration} minutes
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                    <Iconify icon="solar:user-bold" sx={{ mr: 1, width: 16, height: 16 }} />
                    <Typography variant="body2">
                      Host: {meeting.creator.firstName} {meeting.creator.lastName}
                    </Typography>
                  </Box>

                  {meeting.attendeesInfo.length > 0 && (
                    <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                      <Iconify icon="solar:users-group-rounded-bold" sx={{ mr: 1, width: 16, height: 16 }} />
                      <Typography variant="body2">
                        {meeting.attendeesInfo.length} attendees
                      </Typography>
                    </Box>
                  )}

                  {meeting.project && (
                    <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                      <Iconify icon="solar:clipboard-list-bold" sx={{ mr: 1, width: 16, height: 16 }} />
                      <Typography variant="caption" sx={{ bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: 1 }}>
                        {meeting.project.name}
                      </Typography>
                    </Box>
                  )}
                </Stack>

                <Box sx={{ mt: 'auto' }}>
                  {(meeting.status === 'scheduled' || meeting.status === 'in_progress') && (
                    <Button
                      fullWidth
                      variant="contained"
                      color={isUserHost(meeting) ? 'primary' : 'inherit'}
                      startIcon={<Iconify icon="solar:camera-bold" />}
                      onClick={() => handleJoinMeeting(meeting.id)}
                    >
                      {isUserHost(meeting) ? 'Start Meeting' : 'Join Meeting'}
                    </Button>
                  )}
                  {meeting.status === 'completed' && (
                    <Button fullWidth disabled variant="outlined" color="success">
                      Completed
                    </Button>
                  )}
                  {meeting.status === 'cancelled' && (
                    <Button fullWidth disabled variant="outlined" color="error">
                      Cancelled
                    </Button>
                  )}
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Edit/Delete Menu */}
      <Menu
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={handleEditClick}>
          <Iconify icon="solar:pen-bold" sx={{ mr: 2 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 2 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Delete Meeting</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this meeting? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteMeeting} color="error" autoFocus>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <MeetingScheduleForm
        open={openDialog}
        onClose={() => {
          setOpenDialog(false);
          setActionMeeting(null);
        }}
        onSubmit={handleScheduleSubmit}
        projects={projects}
        users={users}
        initialValues={actionMeeting ? {
          ...actionMeeting,
          projectId: actionMeeting.project?.id || '',
          attendees: actionMeeting.attendeesInfo?.map(a => a.id) || []
        } as any : null}
      />
    </>
  );
}
