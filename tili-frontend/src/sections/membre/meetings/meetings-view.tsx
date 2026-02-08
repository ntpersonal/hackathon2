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

import { Iconify } from 'src/components/iconify';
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

export function MeetingsView() {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMeetings();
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

  const handleJoinMeeting = (meetingId: number) => {
    navigate(`/meetings/${meetingId}/room`);
  };

  const isUserHost = (meeting: Meeting) => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    return meeting.creator && meeting.creator.id === currentUser.id;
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
      <Typography variant="h4" sx={{ mb: 5 }}>
        My Meetings
      </Typography>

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
            You don't have any upcoming meetings.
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
    </>
  );
}
