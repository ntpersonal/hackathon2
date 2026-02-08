import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Tabs from '@mui/material/Tabs';
import Menu from '@mui/material/Menu';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import AvatarGroup from '@mui/material/AvatarGroup';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import CircularProgress from '@mui/material/CircularProgress';
import DialogContentText from '@mui/material/DialogContentText';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { MeetingScheduleForm } from 'src/sections/meetings/meeting-schedule-form';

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
    avatarUrl?: string;
  };
  project?: {
    id: number;
    name: string;
  };
  attendeesInfo: Array<{
    id: number;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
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

  // Tabs
  const [currentTab, setCurrentTab] = useState('upcoming');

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

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    setCurrentTab(newValue);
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

  const filteredMeetings = useMemo(() => {
    if (currentTab === 'upcoming') {
      return meetings.filter((meeting) => ['scheduled', 'in_progress'].includes(meeting.status));
    }
    if (currentTab === 'past') {
      return meetings.filter((meeting) => ['completed', 'cancelled'].includes(meeting.status));
    }
    return meetings;
  }, [meetings, currentTab]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth={false}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 5 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Meetings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your project meetings and schedules
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={handleAddMeeting}
        >
          New Meeting
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Tabs
        value={currentTab}
        onChange={handleTabChange}
        sx={{
          mb: 3,
          borderBottom: 1,
          borderColor: 'divider',
          '& .MuiTab-root': { fontWeight: 'bold' }
        }}
      >
        <Tab label="Upcoming" value="upcoming" iconPosition="start" icon={<Iconify icon="solar:calendar-date-bold" />} />
        <Tab label="Past" value="past" iconPosition="start" icon={<Iconify icon="solar:history-bold" />} />
        <Tab label="All Meetings" value="all" iconPosition="start" icon={<Iconify icon="solar:list-bold" />} />
      </Tabs>

      {filteredMeetings.length === 0 ? (
        <Card sx={{ p: 10, textAlign: 'center', bgcolor: 'background.neutral' }}>
          <Iconify icon="solar:calendar-add-broken" width={64} sx={{ mb: 2, color: 'text.disabled' }} />
          <Typography variant="h6" paragraph color="text.secondary">
            No meetings found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            There are no {currentTab === 'all' ? '' : currentTab} meetings to display.
          </Typography>
          {currentTab === 'upcoming' && (
            <Button variant="outlined" onClick={handleAddMeeting}>
              Schedule a Meeting
            </Button>
          )}
        </Card>
      ) : (
        <Grid container spacing={3}>
          {filteredMeetings.map((meeting) => (
            <Grid key={meeting.id} size={{ xs: 12, sm: 6, md: 4, xl: 3 }}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: (theme) => theme.shadows[10]
                  }
                }}
              >
                <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                    <Label
                      variant="soft"
                      color={getStatusColor(meeting.status)}
                    >
                      {meeting.status.replace('_', ' ').toUpperCase()}
                    </Label>

                    {isUserHost(meeting) && (
                      <IconButton size="small" onClick={(e) => handleOpenMenu(e, meeting)}>
                        <Iconify icon="eva:more-vertical-fill" />
                      </IconButton>
                    )}
                  </Stack>

                  <Typography variant="subtitle1" noWrap sx={{ mb: 1, fontWeight: 'bold' }}>
                    {meeting.title}
                  </Typography>

                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2, color: 'text.secondary' }}>
                    <Iconify icon="solar:calendar-bold" width={16} />
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {dayjs(meeting.meetingDate).format('MMM DD, YYYY • HH:mm')}
                    </Typography>
                  </Stack>

                  <Divider sx={{ borderStyle: 'dashed', mb: 2 }} />

                  <Stack spacing={2} sx={{ mb: 3, flexGrow: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ color: 'text.secondary' }}>
                      <Iconify icon="solar:clock-circle-bold" width={16} />
                      <Typography variant="caption">
                        {meeting.duration} minutes
                      </Typography>
                    </Stack>

                    {meeting.project && (
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ color: 'text.secondary' }}>
                        <Iconify icon="solar:folder-with-files-bold" width={16} />
                        <Typography variant="caption">
                          {meeting.project.name}
                        </Typography>
                      </Stack>
                    )}

                    <Stack direction="row" alignItems="center" spacing={1} sx={{ color: 'text.secondary' }}>
                      <Iconify icon="solar:users-group-rounded-bold" width={16} />
                      <Box sx={{ flexGrow: 1 }}>
                        <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 24, height: 24, fontSize: 12 } }}>
                          {meeting.attendeesInfo.map((attendee) => (
                            <Avatar
                              key={attendee.id}
                              alt={`${attendee.firstName} ${attendee.lastName}`}
                              src={attendee.avatarUrl} // Assuming avatarUrl exists or fallback
                            >
                              {attendee.firstName.charAt(0)}
                            </Avatar>
                          ))}
                        </AvatarGroup>
                      </Box>
                    </Stack>
                  </Stack>

                  <Box sx={{ mt: 'auto', pt: 2 }}>
                    {(meeting.status === 'scheduled' || meeting.status === 'in_progress') ? (
                      <Button
                        fullWidth
                        variant="contained"
                        color={isUserHost(meeting) ? 'primary' : 'inherit'}
                        startIcon={<Iconify icon={isUserHost(meeting) ? "solar:videocamera-record-bold" : "solar:login-2-bold"} />}
                        onClick={() => handleJoinMeeting(meeting.id)}
                        sx={{ borderRadius: 1 }}
                      >
                        {isUserHost(meeting) ? 'Start Meeting' : 'Join Meeting'}
                      </Button>
                    ) : (
                      <Button fullWidth disabled variant="outlined" color="inherit">
                        {meeting.status === 'completed' ? 'Ended' : 'Cancelled'}
                      </Button>
                    )}
                  </Box>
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
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: { minWidth: 140 }
        }}
      >
        <MenuItem onClick={handleEditClick}>
          <Iconify icon="solar:pen-bold" sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 1 }} />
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
          <Button onClick={handleDeleteMeeting} color="error" variant="contained">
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
    </Container>
  );
}
