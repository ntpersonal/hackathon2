import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface TeamMember {
  id: number;
  odooUserId?: number;
  odooUser?: any;

  firstName: string;
  lastName: string;
  email: string;
  username: string;
  profilePicture?: string;
  role: string;
  joinedAt: string;
}

interface Team {
  id: number;
  name: string;
  description?: string;
  status: string;
  manager: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  teamMembers: Array<{
    id: number;
    role: string;
    user: {
      id: number;
      firstName: string;
      lastName: string;
      email: string;
      username: string;
      profilePicture?: string;
    };
  }>;
}

interface AvailableUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  profilePicture?: string;
}

interface Invitation {
  id: number;
  status: string;
  role: string;
  message?: string;
  createdAt: string;
  invitedUser: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    profilePicture?: string;
  };
}

export function TeamManagementView() {
  const { token, isLoading: authLoading } = useAuth();

  // Teams state - now supports multiple teams
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Members and invitations for selected team
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<Invitation[]>([]);

  // Dialog states
  const [openCreateTeamDialog, setOpenCreateTeamDialog] = useState(false);
  const [openInviteDialog, setOpenInviteDialog] = useState(false);

  // Form states
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [selectedUser, setSelectedUser] = useState<AvailableUser | null>(null);
  const [memberRole, setMemberRole] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Loading states
  const [isCreating, setIsCreating] = useState(false);
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Get currently selected team
  const selectedTeam = teams[selectedTeamIndex] || null;

  // Fetch all teams for the current user
  const fetchAllTeams = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/teams/my-teams`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.success && data.data?.teams) {
        setTeams(data.data.teams);

        // Update members for first team if exists
        if (data.data.teams.length > 0) {
          const firstTeam = data.data.teams[0];
          if (firstTeam.teamMembers) {
            const formattedMembers = firstTeam.teamMembers.map((tm: any) => ({
              id: tm.user.id,
              firstName: tm.user.firstName,
              lastName: tm.user.lastName,
              email: tm.user.email,
              username: tm.user.username,
              profilePicture: tm.user.profilePicture,
              role: tm.role,
              joinedAt: tm.joinedAt,
            }));
            setMembers(formattedMembers);
          }
        }
      } else {
        // Fallback to my-team endpoint for backward compatibility
        const fallbackResponse = await fetch(`${API_URL}/teams/my-team`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const fallbackData = await fallbackResponse.json();

        if (fallbackData.success && fallbackData.data?.team) {
          setTeams([fallbackData.data.team]);
          if (fallbackData.data.team.teamMembers) {
            const formattedMembers = fallbackData.data.team.teamMembers.map((tm: any) => ({
              id: tm.user.id,
              firstName: tm.user.firstName,
              lastName: tm.user.lastName,
              email: tm.user.email,
              username: tm.user.username,
              profilePicture: tm.user.profilePicture,
              role: tm.role,
              joinedAt: tm.joinedAt,
            }));
            setMembers(formattedMembers);
          }
        } else {
          setTeams([]);
        }
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
      setSnackbar({ open: true, message: 'Failed to load teams data', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Update members when selected team changes
  useEffect(() => {
    if (selectedTeam?.teamMembers) {
      const formattedMembers = selectedTeam.teamMembers.map((tm: any) => ({
        id: tm.user.id,
        firstName: tm.user.firstName,
        lastName: tm.user.lastName,
        email: tm.user.email,
        username: tm.user.username,
        profilePicture: tm.user.profilePicture,
        role: tm.role,
        joinedAt: tm.joinedAt,
      }));
      setMembers(formattedMembers);
    } else {
      setMembers([]);
    }
  }, [selectedTeam]);

  // Fetch sent invitations for selected team
  const fetchSentInvitations = useCallback(async () => {
    if (!token || !selectedTeam) return;

    try {
      const response = await fetch(`${API_URL}/teams/invitations/sent?teamId=${selectedTeam.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.success) {
        const teamInvitations = data.data.invitations.filter(
          (inv: Invitation) => inv.status === 'pending'
        );
        setPendingInvitations(teamInvitations);
      }
    } catch (error) {
      console.error('Error fetching invitations:', error);
    }
  }, [token, selectedTeam]);

  // Fetch available users
  const fetchAvailableUsers = useCallback(async (search?: string) => {
    if (!token || !selectedTeam) return;

    try {
      let url = `${API_URL}/teams/available-members?teamId=${selectedTeam.id}`;
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.success) {
        setAvailableUsers(data.data.users);
      }
    } catch (error) {
      console.error('Error fetching available users:', error);
    }
  }, [token, selectedTeam]);

  useEffect(() => {
    fetchAllTeams();
  }, [fetchAllTeams]);

  useEffect(() => {
    if (selectedTeam) {
      fetchSentInvitations();
      fetchAvailableUsers(searchQuery);
    }
  }, [selectedTeam, fetchSentInvitations, fetchAvailableUsers, searchQuery]);

  // Handle tab change
  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setSelectedTeamIndex(newValue);
  };

  // Create team
  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      setSnackbar({ open: true, message: 'Team name is required', severity: 'error' });
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch(`${API_URL}/teams`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: teamName,
          description: teamDescription,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: 'Team created successfully!', severity: 'success' });
        setOpenCreateTeamDialog(false);
        setTeamName('');
        setTeamDescription('');
        fetchAllTeams();
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to create team', severity: 'error' });
      }
    } catch (error) {
      console.error('Error creating team:', error);
      setSnackbar({ open: true, message: 'Error creating team', severity: 'error' });
    } finally {
      setIsCreating(false);
    }
  };

  // Send invitation
  const handleSendInvitation = async () => {
    if (!selectedUser || !selectedTeam) {
      setSnackbar({ open: true, message: 'Please select a user to invite', severity: 'error' });
      return;
    }

    setIsSendingInvite(true);
    try {
      const response = await fetch(`${API_URL}/teams/invitations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          teamId: selectedTeam.id,
          targetUserId: selectedUser.id,
          role: memberRole || 'member',
          message: inviteMessage,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: 'Invitation sent successfully!', severity: 'success' });
        setOpenInviteDialog(false);
        setSelectedUser(null);
        setMemberRole('');
        setInviteMessage('');
        fetchSentInvitations();
        fetchAvailableUsers(searchQuery);
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to send invitation', severity: 'error' });
      }
    } catch (error) {
      console.error('Error sending invitation:', error);
      setSnackbar({ open: true, message: 'Error sending invitation', severity: 'error' });
    } finally {
      setIsSendingInvite(false);
    }
  };

  // Cancel invitation
  const handleCancelInvitation = async (invitationId: number) => {
    try {
      const response = await fetch(`${API_URL}/teams/invitations/${invitationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: 'Invitation cancelled', severity: 'info' });
        fetchSentInvitations();
        fetchAvailableUsers(searchQuery);
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to cancel invitation', severity: 'error' });
      }
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      setSnackbar({ open: true, message: 'Error cancelling invitation', severity: 'error' });
    }
  };

  // Remove member
  const handleRemoveMember = async (memberId: number) => {
    if (!selectedTeam) return;

    try {
      const response = await fetch(`${API_URL}/teams/${selectedTeam.id}/members/${memberId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (data.success) {
        setSnackbar({ open: true, message: 'Member removed from team', severity: 'info' });
        fetchAllTeams();
        fetchAvailableUsers(searchQuery);
      } else {
        setSnackbar({ open: true, message: data.message || 'Failed to remove member', severity: 'error' });
      }
    } catch (error) {
      console.error('Error removing member:', error);
      setSnackbar({ open: true, message: 'Error removing member', severity: 'error' });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Show loading while auth is initializing
  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  // No teams - show create team view
  if (teams.length === 0) {
    return (
      <>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Iconify icon="solar:users-group-rounded-bold" width={80} sx={{ color: 'text.secondary', mb: 3 }} />
          <Typography variant="h4" gutterBottom>
            You don&apos;t have any teams yet
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 500, mx: 'auto' }}>
            Create your first team to start collaborating with team members. You can create multiple teams and invite consultants to join them.
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setOpenCreateTeamDialog(true)}
          >
            Create Your First Team
          </Button>
        </Box>

        {/* Create Team Dialog */}
        <Dialog open={openCreateTeamDialog} onClose={() => setOpenCreateTeamDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Create a New Team</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField
                fullWidth
                label="Team Name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., Development Team"
                required
              />
              <TextField
                fullWidth
                label="Description"
                value={teamDescription}
                onChange={(e) => setTeamDescription(e.target.value)}
                placeholder="Brief description of your team"
                multiline
                rows={3}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCreateTeamDialog(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateTeam}
              variant="contained"
              disabled={isCreating || !teamName.trim()}
              startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : null}
            >
              {isCreating ? 'Creating...' : 'Create Team'}
            </Button>
          </DialogActions>
        </Dialog>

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

  // Has teams - show team management view with tabs
  return (
    <>
      {/* Header with Create New Team button */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Team Management</Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={() => setOpenCreateTeamDialog(true)}
        >
          Create New Team
        </Button>
      </Box>

      {/* Team Tabs */}
      <Card sx={{ mb: 3 }}>
        <Tabs
          value={selectedTeamIndex}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          {teams.map((team, index) => (
            <Tab
              key={team.id}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Iconify icon="solar:users-group-rounded-bold" width={20} />
                  {team.name}
                  <Chip
                    label={team.teamMembers?.length || 0}
                    size="small"
                    sx={{ ml: 1, height: 20, fontSize: '0.75rem' }}
                  />
                </Box>
              }
            />
          ))}
        </Tabs>
      </Card>

      {/* Selected Team Content */}
      {selectedTeam && (
        <>
          {/* Team Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
            <Box>
              <Typography variant="h5">{selectedTeam.name}</Typography>
              {selectedTeam.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {selectedTeam.description}
                </Typography>
              )}
            </Box>
            <Button
              variant="contained"
              color="inherit"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => setOpenInviteDialog(true)}
            >
              Invite Member
            </Button>
          </Box>

          {/* Pending Invitations */}
          {pendingInvitations.length > 0 && (
            <Card sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Pending Invitations ({pendingInvitations.length})
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {pendingInvitations.map((invitation) => (
                  <Box
                    key={invitation.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      p: 2,
                      borderRadius: 1,
                      bgcolor: 'warning.lighter',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar src={invitation.invitedUser.profilePicture}>
                        {invitation.invitedUser.firstName.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2">
                          {invitation.invitedUser.firstName} {invitation.invitedUser.lastName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {invitation.invitedUser.email}
                        </Typography>
                      </Box>
                      <Chip label="Pending" size="small" color="warning" />
                    </Box>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleCancelInvitation(invitation.id)}
                    >
                      Cancel
                    </Button>
                  </Box>
                ))}
              </Box>
            </Card>
          )}

          {/* Team Members */}
          <Typography variant="h6" sx={{ mb: 2 }}>
            Team Members ({members.length})
          </Typography>

          {members.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Iconify icon="solar:user-bold" width={48} sx={{ color: 'text.secondary', mb: 2 }} />
              <Typography variant="body1" color="text.secondary">
                No team members yet. Start by inviting consultants to join this team.
              </Typography>
            </Card>
          ) : (
            <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {members.map((member) => (
                <Card key={member.id} sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar src={member.profilePicture} sx={{ width: 56, height: 56 }}>
                      {member.firstName.charAt(0)}
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle1">
                        {member.firstName} {member.lastName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {member.email}
                      </Typography>
                      <Chip label={member.role} size="small" sx={{ mt: 1 }} />
                    </Box>
                    <Button color="error" size="small" onClick={() => handleRemoveMember(member.id)}>
                      <Iconify icon="solar:trash-bin-trash-bold" />
                    </Button>
                  </Box>
                </Card>
              ))}
            </Box>
          )}
        </>
      )}

      {/* Create Team Dialog */}
      <Dialog open={openCreateTeamDialog} onClose={() => setOpenCreateTeamDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create a New Team</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Team Name"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g., Marketing Team"
              required
            />
            <TextField
              fullWidth
              label="Description"
              value={teamDescription}
              onChange={(e) => setTeamDescription(e.target.value)}
              placeholder="Brief description of your team"
              multiline
              rows={3}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateTeamDialog(false)} disabled={isCreating}>
            Cancel
          </Button>
          <Button
            onClick={handleCreateTeam}
            variant="contained"
            disabled={isCreating || !teamName.trim()}
            startIcon={isCreating ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isCreating ? 'Creating...' : 'Create Team'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Invite Member Dialog */}
      <Dialog open={openInviteDialog} onClose={() => setOpenInviteDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Invite Member to {selectedTeam?.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <Autocomplete
              options={availableUsers}
              getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.email})`}
              value={selectedUser}
              onChange={(_, newValue) => setSelectedUser(newValue)}
              onInputChange={(_, value) => setSearchQuery(value)}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <Box component="li" key={key} {...otherProps} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar src={option.profilePicture} sx={{ width: 32, height: 32 }}>
                      {option.firstName.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">
                        {option.firstName} {option.lastName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {option.email}
                      </Typography>
                    </Box>
                  </Box>
                );
              }}
              renderInput={(params) => (
                <TextField {...params} label="Search and Select User" placeholder="Type to search..." />
              )}
              noOptionsText="No available users found"
            />
            <TextField
              fullWidth
              label="Role in Team"
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              placeholder="e.g., Developer, Designer, Analyst"
            />
            <TextField
              fullWidth
              label="Invitation Message (optional)"
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
              placeholder="Add a personal message..."
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenInviteDialog(false)} disabled={isSendingInvite}>
            Cancel
          </Button>
          <Button
            onClick={handleSendInvitation}
            variant="contained"
            disabled={isSendingInvite || !selectedUser}
            startIcon={isSendingInvite ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isSendingInvite ? 'Sending...' : 'Send Invitation'}
          </Button>
        </DialogActions>
      </Dialog>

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
