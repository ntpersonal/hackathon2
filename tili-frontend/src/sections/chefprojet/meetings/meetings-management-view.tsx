import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';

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
  creator: {
    firstName: string;
    lastName: string;
  };
  project?: {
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

  const handleScheduleMeeting = async (meetingData: any) => {
    const token = localStorage.getItem('token');

    const response = await fetch('http://localhost:5000/api/meetings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(meetingData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to schedule meeting');
    }

    await fetchMeetings();
  };

  const handleJoinMeeting = (meetingId: number) => {
    navigate(`/meetings/${meetingId}/room`);
  };

  const isUserHost = (meeting: Meeting) => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    return meeting.creator && meeting.creator.id === currentUser.id;
  };

  const handleAddMeeting = () => {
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
        <Card sx={{ p: 3 }}>
          <Typography variant="body1" color="text.secondary" align="center">
            No meetings scheduled yet. Click "Schedule Meeting" to create one.
          </Typography>
        </Card>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
          {meetings.map((meeting) => (
            <Card key={meeting.id} sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6">{meeting.title}</Typography>
                <Chip
                  label={meeting.status}
                  color={getStatusColor(meeting.status) as any}
                  size="small"
                />
              </Box>
              
              {meeting.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} noWrap>
                  {meeting.description}
                </Typography>
              )}

              <Stack spacing={0.5} sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  <Iconify icon="mdi:calendar" sx={{ mr: 0.5 }} />
                  {dayjs(meeting.meetingDate).format('MMM DD, YYYY HH:mm')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <Iconify icon="mdi:clock-outline" sx={{ mr: 0.5 }} />
                  {meeting.duration} minutes
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <Iconify icon="mdi:account" sx={{ mr: 0.5 }} />
                  {meeting.creator.firstName} {meeting.creator.lastName}
                </Typography>
                {meeting.attendeesInfo.length > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    <Iconify icon="mdi:account-group" sx={{ mr: 0.5 }} />
                    {meeting.attendeesInfo.length} attendees
                  </Typography>
                )}
              </Stack>

              {meeting.project && (
                <Chip label={meeting.project.name} size="small" variant="outlined" sx={{ mb: 2 }} />
              )}

              {(meeting.status === 'scheduled' || meeting.status === 'in_progress') && (
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  startIcon={<Iconify icon="mdi:video" />}
                  onClick={() => handleJoinMeeting(meeting.id)}
                >
                  {isUserHost(meeting) ? 'Start Meeting' : 'Join Meeting'}
                </Button>
              )}
              {meeting.status === 'completed' && (
                <Button fullWidth disabled>
                  Meeting Completed
                </Button>
              )}
              {meeting.status === 'cancelled' && (
                <Button fullWidth disabled>
                  Meeting Cancelled
                </Button>
              )}
            </Card>
          ))}
        </Box>
      )}

      <MeetingScheduleForm
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        onSubmit={handleScheduleMeeting}
        projects={projects}
        users={users}
      />
    </>
  );
}
