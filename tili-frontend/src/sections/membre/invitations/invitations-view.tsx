import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Invitation {
  id: number;
  status: string;
  role: string;
  message?: string;
  createdAt: string;
  team: {
    id: number;
    name: string;
    description?: string;
    manager: {
      id: number;
      firstName: string;
      lastName: string;
      email: string;
      profilePicture?: string;
    };
  };
  inviter: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    profilePicture?: string;
  };
}

export function InvitationsView() {
  const { token } = useAuth();

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const fetchInvitations = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/teams/invitations/received`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.success) {
        setInvitations(data.data.invitations);
      }
    } catch (error) {
      console.error('Error fetching invitations:', error);
      setSnackbar({ open: true, message: 'Failed to load invitations', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleRespond = async (invitationId: number, response: 'accepted' | 'declined') => {
    setRespondingId(invitationId);
    try {
      const res = await fetch(`${API_URL}/teams/invitations/${invitationId}/respond`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ response }),
      });

      const data = await res.json();

      if (data.success) {
        setSnackbar({
          open: true,
          message: response === 'accepted' ? 'You have joined the team!' : 'Invitation declined',
          severity: response === 'accepted' ? 'success' : 'info',
        });
        // Remove invitation from list
        setInvitations(invitations.filter((inv) => inv.id !== invitationId));
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to respond', severity: 'error' });
      }
    } catch (error) {
      console.error('Error responding to invitation:', error);
      setSnackbar({ open: true, message: 'Error responding to invitation', severity: 'error' });
    } finally {
      setRespondingId(null);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Typography variant="h4" sx={{ mb: 5 }}>
        Team Invitations
      </Typography>

      {invitations.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Iconify icon="solar:chat-round-dots-bold" width={64} sx={{ color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            No pending invitations
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            When a project manager invites you to join their team, you&apos;ll see the invitation here.
          </Typography>
        </Card>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {invitations.map((invitation) => (
            <Card key={invitation.id} sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                <Avatar
                  src={invitation.inviter.profilePicture}
                  sx={{ width: 56, height: 56, bgcolor: 'primary.main' }}
                >
                  {invitation.team.name.charAt(0)}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h6">{invitation.team.name}</Typography>
                  {invitation.team.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {invitation.team.description}
                    </Typography>
                  )}
                  <Typography variant="body2" color="text.secondary">
                    Invited by{' '}
                    <strong>
                      {invitation.inviter.firstName} {invitation.inviter.lastName}
                    </strong>{' '}
                    as <strong>{invitation.role}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(invitation.createdAt).toLocaleDateString()}
                  </Typography>
                  {invitation.message && (
                    <Box
                      sx={{
                        mt: 2,
                        p: 2,
                        borderRadius: 1,
                        bgcolor: 'grey.100',
                      }}
                    >
                      <Typography variant="body2" fontStyle="italic">
                        &ldquo;{invitation.message}&rdquo;
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={
                    respondingId === invitation.id ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <Iconify icon="solar:check-circle-bold" />
                    )
                  }
                  onClick={() => handleRespond(invitation.id, 'accepted')}
                  disabled={respondingId !== null}
                  sx={{ flexGrow: 1 }}
                >
                  Accept
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => handleRespond(invitation.id, 'declined')}
                  disabled={respondingId !== null}
                  sx={{ flexGrow: 1 }}
                >
                  Decline
                </Button>
              </Box>
            </Card>
          ))}
        </Box>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
