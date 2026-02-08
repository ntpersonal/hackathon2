import type { ButtonBaseProps } from '@mui/material/ButtonBase';

import { useNavigate } from 'react-router';
import { useState, useCallback } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Popover from '@mui/material/Popover';
import MenuList from '@mui/material/MenuList';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import MenuItem, { menuItemClasses } from '@mui/material/MenuItem';

import { useTeam } from 'src/contexts';
import { useAuth } from 'src/contexts';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export type WorkspacesPopoverProps = ButtonBaseProps & {
  data?: {
    id: string;
    name: string;
    logo: string;
    plan: string;
  }[];
};

export function WorkspacesPopover({ sx, ...other }: WorkspacesPopoverProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { teams, selectedTeam, setSelectedTeam, hasTeams, loading } = useTeam();

  const [openPopover, setOpenPopover] = useState<HTMLButtonElement | null>(null);

  const handleOpenPopover = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setOpenPopover(event.currentTarget);
  }, []);

  const handleClosePopover = useCallback(() => {
    setOpenPopover(null);
  }, []);

  const handleChangeWorkspace = useCallback(
    (team: typeof teams[number]) => {
      setSelectedTeam(team);
      handleClosePopover();
    },
    [handleClosePopover, setSelectedTeam]
  );

  const handleCreateTeam = useCallback(() => {
    handleClosePopover();
    navigate('/chefprojet/team');
  }, [handleClosePopover, navigate]);

  const renderAvatar = (alt: string, src: string) => (
    <Box component="img" alt={alt} src={src} sx={{ width: 24, height: 24, borderRadius: '50%' }} />
  );

  const renderLabel = (plan: string) => (
    <Label color={plan === 'Free' ? 'default' : 'info'}>{plan}</Label>
  );

  // Hide workspace selector completely for admin users
  if (user?.role === 'admin') {
    return null;
  }

  // If loading, show loading state
  if (loading) {
    return (
      <ButtonBase
        disableRipple
        sx={{
          pl: 2,
          py: 3,
          gap: 1.5,
          pr: 1.5,
          width: 1,
          borderRadius: 1.5,
          textAlign: 'left',
          justifyContent: 'flex-start',
          bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
          ...sx,
        }}
        {...other}
      >
        <Typography variant="body2" color="text.secondary">
          Loading teams...
        </Typography>
      </ButtonBase>
    );
  }

  // If no teams, hide create team button for admin and chef de projet
  if (!hasTeams) {
    return (
      <ButtonBase
        disableRipple
        onClick={handleCreateTeam}
        sx={{
          pl: 2,
          py: 3,
          gap: 1.5,
          pr: 1.5,
          width: 1,
          borderRadius: 1.5,
          textAlign: 'left',
          justifyContent: 'flex-start',
          bgcolor: (theme) => varAlpha(theme.vars.palette.warning['mainChannel'], 0.16),
          '&:hover': {
            bgcolor: (theme) => varAlpha(theme.vars.palette.warning['mainChannel'], 0.24),
          },
          ...sx,
        }}
        {...other}
      >
        <Iconify icon="mingcute:add-line" width={24} sx={{ color: 'warning.main' }} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="body2" fontWeight="fontWeightSemiBold" color="warning.main">
            Create Your Team
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Click to get started
          </Typography>
        </Box>
        <Iconify width={16} icon="eva:arrow-ios-forward-fill" sx={{ color: 'warning.main' }} />
      </ButtonBase>
    );
  }

  return (
    <>
      <ButtonBase
        disableRipple
        onClick={handleOpenPopover}
        sx={{
          pl: 2,
          py: 3,
          gap: 1.5,
          pr: 1.5,
          width: 1,
          borderRadius: 1.5,
          textAlign: 'left',
          justifyContent: 'flex-start',
          bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
          ...sx,
        }}
        {...other}
      >
        {renderAvatar(selectedTeam?.name || 'Team', selectedTeam?.logo || '/assets/icons/workspaces/logo-1.webp')}

        <Box
          sx={{
            gap: 1,
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            typography: 'body2',
            fontWeight: 'fontWeightSemiBold',
          }}
        >
          {selectedTeam?.name || 'Select Team'}
          {selectedTeam?.plan && renderLabel(selectedTeam.plan)}
        </Box>

        <Iconify width={16} icon="carbon:chevron-sort" sx={{ color: 'text.disabled' }} />
      </ButtonBase>

      <Popover open={!!openPopover} anchorEl={openPopover} onClose={handleClosePopover}>
        <MenuList
          disablePadding
          sx={{
            p: 0.5,
            gap: 0.5,
            width: 260,
            display: 'flex',
            flexDirection: 'column',
            [`& .${menuItemClasses.root}`]: {
              p: 1.5,
              gap: 1.5,
              borderRadius: 0.75,
              [`&.${menuItemClasses.selected}`]: {
                bgcolor: 'action.selected',
                fontWeight: 'fontWeightSemiBold',
              },
            },
          }}
        >
          {teams.map((team) => (
            <MenuItem
              key={team.id}
              selected={team.id === selectedTeam?.id}
              onClick={() => handleChangeWorkspace(team)}
            >
              {renderAvatar(team.name, team.logo || '/assets/icons/workspaces/logo-1.webp')}

              <Box component="span" sx={{ flexGrow: 1 }}>
                {team.name}
              </Box>

              {team.plan && renderLabel(team.plan)}
            </MenuItem>
          ))}
        </MenuList>
      </Popover>
    </>
  );
}
