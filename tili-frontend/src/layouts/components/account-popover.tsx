import type { IconButtonProps } from '@mui/material/IconButton';

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Popover from '@mui/material/Popover';
import Divider from '@mui/material/Divider';
import MenuList from '@mui/material/MenuList';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuItem, { menuItemClasses } from '@mui/material/MenuItem';

import { useRouter, usePathname } from 'src/routes/hooks';

import { useAuth } from 'src/contexts';

// ----------------------------------------------------------------------

export type AccountPopoverProps = IconButtonProps & {
  data?: {
    label: string;
    href: string;
    icon?: React.ReactNode;
    info?: React.ReactNode;
  }[];
};

export function AccountPopover({ data = [], sx, ...other }: AccountPopoverProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const pathname = usePathname();

  const [openPopover, setOpenPopover] = useState<HTMLButtonElement | null>(null);

  const handleOpenPopover = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setOpenPopover(event.currentTarget);
  }, []);

  const handleClosePopover = useCallback(() => {
    setOpenPopover(null);
  }, []);

  // Get profile path based on user role
  const getProfilePath = () => {
    switch (user?.role) {
      case 'admin':
        return '/admin/profile';
      case 'project_manager':
        return '/chefprojet/profile';
      case 'consultant':
        return '/membre/profile';
      default:
        return '/';
    }
  };

  // Get home path based on user role
  const getHomePath = () => {
    switch (user?.role) {
      case 'admin':
        return '/admin';
      case 'project_manager':
        return '/chefprojet';
      case 'consultant':
        return '/membre';
      default:
        return '/';
    }
  };

  // Get settings path based on user role
  const getSettingsPath = () => {
    switch (user?.role) {
      case 'admin':
        return '/admin/settings';
      case 'project_manager':
        return '/chefprojet/settings';
      case 'consultant':
        return '/membre/settings';
      default:
        return '/';
    }
  };

  // Map menu items to use dynamic paths
  const menuItems = data.map((item) => {
    if (item.label === 'Profile') {
      return { ...item, href: getProfilePath() };
    }
    if (item.label === 'Home') {
      return { ...item, href: getHomePath() };
    }
    if (item.label === 'Settings') {
      return { ...item, href: getSettingsPath() };
    }
    return item;
  });

  const handleClickItem = useCallback(
    (path: string) => {
      handleClosePopover();
      router.push(path);
    },
    [handleClosePopover, router]
  );

  const handleLogout = useCallback(() => {
    handleClosePopover();
    logout();
    navigate('/sign-in');
  }, [handleClosePopover, logout, navigate]);

  // Get user display name from firstName and lastName or fallback to username
  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.username
    : 'Guest';

  // Get user email
  const userEmail = user?.email || '';

  // Get user initials for avatar fallback
  const userInitials = user
    ? `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`.toUpperCase() ||
    user.username?.charAt(0).toUpperCase()
    : 'G';

  return (
    <>
      <IconButton
        onClick={handleOpenPopover}
        sx={{
          p: '2px',
          width: 40,
          height: 40,
          background: (theme) =>
            `conic-gradient(${theme.vars.palette.primary.light}, ${theme.vars.palette.warning.light}, ${theme.vars.palette.primary.light})`,
          ...sx,
        }}
        {...other}
      >
        <Avatar src={user?.profilePicture} alt={displayName} sx={{ width: 1, height: 1 }}>
          {userInitials}
        </Avatar>
      </IconButton>

      <Popover
        open={!!openPopover}
        anchorEl={openPopover}
        onClose={handleClosePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: { width: 200 },
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1.5 }}>
          <Typography variant="subtitle2" noWrap>
            {displayName}
          </Typography>

          <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
            {userEmail}
          </Typography>
        </Box>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <MenuList
          disablePadding
          sx={{
            p: 1,
            gap: 0.5,
            display: 'flex',
            flexDirection: 'column',
            [`& .${menuItemClasses.root}`]: {
              px: 1,
              gap: 2,
              borderRadius: 0.75,
              color: 'text.secondary',
              '&:hover': { color: 'text.primary' },
              [`&.${menuItemClasses.selected}`]: {
                color: 'text.primary',
                bgcolor: 'action.selected',
                fontWeight: 'fontWeightSemiBold',
              },
            },
          }}
        >
          {menuItems.map((option) => (
            <MenuItem
              key={option.label}
              selected={option.href === pathname}
              onClick={() => handleClickItem(option.href)}
            >
              {option.icon}
              {option.label}
            </MenuItem>
          ))}
        </MenuList>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Box sx={{ p: 1 }}>
          <Button fullWidth color="error" size="medium" variant="text" onClick={handleLogout}>
            Logout
          </Button>
        </Box>
      </Popover>
    </>
  );
}
