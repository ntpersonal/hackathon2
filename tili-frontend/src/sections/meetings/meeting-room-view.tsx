import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  CircularProgress,
  Alert,
  Chip,
  Stack,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { JitsiMeet } from 'src/components/jitsi';

interface MeetingData {
  id: number;
  title: string;
  roomName: string;
  meetingDate: string;
  duration: number;
  status: string;
  creator: {
    id: number;
    firstName: string;
    lastName: string;
  };
  project?: {
    id: number;
    name: string;
  };
}

interface UserData {
  id: number;
  displayName: string;
  email: string;
  isModerator: boolean;
  isCreator: boolean;
  isHost: boolean;
}

export function MeetingRoomView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState<MeetingData | null>(null);
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    fetchMeetingDetails();
  }, [id]);

  const fetchMeetingDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/sign-in');
        return;
      }

      const response = await fetch(`http://localhost:5000/api/meetings/${id}/join`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to join meeting');
      }

      const data = await response.json();
      setMeeting(data.data.meeting);
      setUser(data.data.user);
    } catch (err: any) {
      console.error('Error fetching meeting details:', err);
      setError(err.message || 'Failed to load meeting');
    } finally {
      setLoading(false);
    }
  };

  const handleMeetingEnd = () => {
    navigate('/meetings');
  };

  const handleRecordingStatusChanged = (recording: boolean) => {
    setIsRecording(recording);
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

  if (error || !meeting || !user) {
    return (
      <Container>
        <Box sx={{ mt: 4 }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error || 'Meeting not found'}
          </Alert>
          <Button variant="contained" onClick={() => navigate('/meetings')}>
            Back to Meetings
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper
        elevation={3}
        sx={{
          p: 2,
          borderRadius: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Box>
          <Typography variant="h5" gutterBottom>
            {meeting.title}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            {user.isModerator && (
              <Chip 
                icon={<Iconify icon="mdi:shield-crown" />}
                label="Host" 
                size="small" 
                color="warning"
              />
            )}
            {meeting.project && (
              <Chip label={meeting.project.name} size="small" color="primary" />
            )}
            <Chip
              label={meeting.status}
              size="small"
              color={meeting.status === 'in_progress' ? 'success' : 'default'}
            />
            {isRecording && (
              <Chip
                icon={<Iconify icon="mdi:record-circle" />}
                label="Recording"
                size="small"
                color="error"
              />
            )}
          </Stack>
        </Box>
        <Button
          variant="outlined"
          color="error"
          startIcon={<Iconify icon="mdi:phone-hangup" />}
          onClick={handleMeetingEnd}
        >
          Leave Meeting
        </Button>
      </Paper>

      {/* User Instructions */}
      <Box sx={{ px: 2, pt: 2 }}>
        {user.isModerator ? (
          <Alert severity="info" sx={{ mb: 1 }}>
            <strong>You are the meeting host.</strong> Join first to allow others to enter. 
            If you see a prejoin screen, click through it to start the meeting.
          </Alert>
        ) : (
          <Alert severity="warning" sx={{ mb: 1 }}>
            <strong>Please wait for the host to join first.</strong> If you see a prejoin screen 
            or "waiting room" message, wait 30 seconds and refresh the page. Do NOT click "I am the host".
          </Alert>
        )}
      </Box>

      {/* Jitsi Meet Container */}
      <Box sx={{ flex: 1, overflow: 'hidden', px: 2, pb: 2 }}>
        <JitsiMeet
          roomName={meeting.roomName}
          displayName={user.displayName}
          email={user.email}
          isModerator={user.isModerator}
          onMeetingEnd={handleMeetingEnd}
          onRecordingStatusChanged={handleRecordingStatusChanged}
        />
      </Box>
    </Box>
  );
}
