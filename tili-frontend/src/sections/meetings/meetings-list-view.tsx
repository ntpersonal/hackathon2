import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Box,
  Card,
  Grid,
  Chip,
  Stack,
  Alert,
  Button,
  Tooltip,
  Container,
  Typography,
  CardContent,
  CardActions,
  CircularProgress,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { MeetingScheduleForm } from './meeting-schedule-form';

interface Meeting {
  id: number;
  title: string;
  description: string;
  meetingDate: string;
  duration: number;
  status: string;
  roomName: string;
  hostId: number;
  createdBy: number;
  creator: {
    id: number;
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

export function MeetingsListView() {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openScheduleForm, setOpenScheduleForm] = useState(false);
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
    return meeting.hostId === currentUser.id || meeting.createdBy === currentUser.id;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'info';
      case 'in_progress':
        return 'success';
      case 'completed':
        return 'default';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <Container>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '60vh',
          }}
        >
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
          <Typography variant="h4">Meetings</Typography>
          <Button
            variant="contained"
            startIcon={<Iconify icon="mdi:calendar-plus" />}
            onClick={() => setOpenScheduleForm(true)}
          >
            Schedule Meeting
          </Button>
        </Stack>

        {/* Important Instructions */}
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            <strong>How to join meetings:</strong>
          </Typography>
          <Typography variant="body2">
            • If you&apos;re the <strong>host</strong> (marked with ⭐): Click &quot;Start Meeting&quot; and join FIRST to let others in<br />
            • If you&apos;re an <strong>attendee</strong>: Wait for the host to join first, then click &quot;Join Meeting&quot;<br />
            • If you see a prejoin screen, do NOT click &quot;I am the host&quot; unless you actually are
          </Typography>
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {meetings.length === 0 ? (
          <Card>
            <CardContent>
              <Typography variant="body1" color="text.secondary" align="center">
                No meetings scheduled yet. Click &quot;Schedule Meeting&quot; to create one.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={3}>
            {meetings.map((meeting) => (
              <Grid size={{ xs: 12, md: 6, lg: 4 }} key={meeting.id}>
                <Card>
                  <CardContent>
                    <Stack spacing={2}>
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {meeting.title}
                        </Typography>
                        {meeting.description && (
                          <Typography variant="body2" color="text.secondary" noWrap>
                            {meeting.description}
                          </Typography>
                        )}
                      </Box>

                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        <Chip
                          label={meeting.status}
                          size="small"
                          color={getStatusColor(meeting.status)}
                        />
                        {meeting.project && (
                          <Chip label={meeting.project.name} size="small" variant="outlined" />
                        )}
                        {isUserHost(meeting) && (
                          <Chip
                            label="You&apos;re the Host"
                            size="small"
                            color="warning"
                            icon={<Iconify icon="mdi:star" />}
                          />
                        )}
                      </Stack>

                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          <Iconify icon="mdi:calendar" sx={{ mr: 0.5 }} />
                          {dayjs(meeting.meetingDate).format('MMM DD, YYYY HH:mm')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          <Iconify icon="mdi:clock-outline" sx={{ mr: 0.5 }} />
                          {meeting.duration} minutes
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          <Iconify icon="mdi:account" sx={{ mr: 0.5 }} />
                          {meeting.creator.firstName} {meeting.creator.lastName}
                        </Typography>
                        {meeting.attendeesInfo.length > 0 && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            <Iconify icon="mdi:account-group" sx={{ mr: 0.5 }} />
                            {meeting.attendeesInfo.length} attendees
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </CardContent>
                  <CardActions>
                    {meeting.status === 'scheduled' || meeting.status === 'in_progress' ? (
                      isUserHost(meeting) ? (
                        <Button
                          size="small"
                          variant="contained"
                          color="warning"
                          startIcon={<Iconify icon="mdi:video" />}
                          onClick={() => handleJoinMeeting(meeting.id)}
                          fullWidth
                        >
                          Start Meeting (Join First!)
                        </Button>
                      ) : (
                        <Tooltip title="Wait for the host to join first, then click to join">
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<Iconify icon="mdi:video" />}
                            onClick={() => handleJoinMeeting(meeting.id)}
                            fullWidth
                          >
                            Join Meeting
                          </Button>
                        </Tooltip>
                      )
                    ) : (
                      <Button size="small" disabled fullWidth>
                        Meeting {meeting.status}
                      </Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <MeetingScheduleForm
        open={openScheduleForm}
        onClose={() => setOpenScheduleForm(false)}
        onSubmit={handleScheduleMeeting}
        projects={projects}
        users={users}
      />
    </Container>
  );
}
