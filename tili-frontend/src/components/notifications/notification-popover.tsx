import type { IconButtonProps } from '@mui/material/IconButton';

import { useState } from 'react';

import Box from '@mui/material/Box';
import List from '@mui/material/List';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Popover from '@mui/material/Popover';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ListItemButton from '@mui/material/ListItemButton';

import { useRouter } from 'src/routes/hooks';

import { fToNow } from 'src/utils/format-time';

import { useNotifications } from 'src/contexts';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

export type NotificationPopoverProps = IconButtonProps & {
  data?: any[];
};

export function NotificationPopover({ data = [], sx, ...other }: NotificationPopoverProps) {
  const router = useRouter();
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } =
    useNotifications();

  const [openPopover, setOpenPopover] = useState<HTMLButtonElement | null>(null);

  const handleOpenPopover = (event: React.MouseEvent<HTMLButtonElement>) => {
    setOpenPopover(event.currentTarget);
  };

  const handleClosePopover = () => {
    setOpenPopover(null);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleNotificationClick = async (notification: any) => {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
    handleClosePopover();
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await deleteNotification(id);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return 'solar:checklist-minimalistic-bold';
      case 'task_updated':
        return 'solar:document-text-bold';
      case 'team_invitation':
        return 'solar:users-group-rounded-bold';
      case 'invitation_accepted':
        return 'solar:check-circle-bold';
      case 'invitation_declined':
        return 'solar:close-circle-bold';
      case 'meeting_scheduled':
        return 'solar:calendar-bold';
      case 'document_uploaded':
        return 'solar:file-text-bold';
      default:
        return 'solar:bell-bing-bold';
    }
  };

  return (
    <>
      <IconButton
        color={openPopover ? 'primary' : 'default'}
        onClick={handleOpenPopover}
        sx={sx}
        {...other}
      >
        <Badge badgeContent={unreadCount} color="error">
          <Iconify icon="solar:bell-bing-bold-duotone" width={24} />
        </Badge>
      </IconButton>

      <Popover
        open={!!openPopover}
        anchorEl={openPopover}
        onClose={handleClosePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              ml: 0.75,
              width: 360,
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', py: 2, px: 2.5 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle1">Notifications</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              You have {unreadCount} unread messages
            </Typography>
          </Box>

          {unreadCount > 0 && (
            <Tooltip title="Mark all as read">
              <IconButton color="primary" onClick={handleMarkAllAsRead}>
                <Iconify icon="eva:done-all-fill" />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Scrollbar sx={{ height: { xs: 340, sm: 'auto' }, maxHeight: 480 }}>
          <List disablePadding>
            {notifications.length === 0 ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <Iconify
                  icon="solar:bell-bing-bold-duotone"
                  width={48}
                  sx={{ color: 'text.disabled', mb: 2 }}
                />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  No notifications yet
                </Typography>
              </Box>
            ) : (
              notifications.map((notification) => (
                <ListItemButton
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  sx={{
                    py: 1.5,
                    px: 2.5,
                    mt: '1px',
                    ...(notification.isRead && {
                      bgcolor: 'action.selected',
                    }),
                  }}
                >
                  <Stack direction="row" spacing={2} sx={{ width: 1 }}>
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 1.5,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: notification.isRead ? 'action.selected' : 'primary.lighter',
                      }}
                    >
                      <Iconify
                        icon={getNotificationIcon(notification.type) as any}
                        width={24}
                        sx={{
                          color: notification.isRead ? 'text.disabled' : 'primary.main',
                        }}
                      />
                    </Box>

                    <Stack spacing={0.5} sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle2">{notification.title}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {notification.message}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                        {fToNow(notification.createdAt)}
                      </Typography>
                    </Stack>

                    <IconButton
                      size="small"
                      onClick={(e) => handleDelete(e, notification.id)}
                      sx={{ alignSelf: 'flex-start' }}
                    >
                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                    </IconButton>
                  </Stack>
                </ListItemButton>
              ))
            )}
          </List>
        </Scrollbar>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Box sx={{ p: 1 }}>
          <Button fullWidth disableRipple onClick={handleClosePopover}>
            Close
          </Button>
        </Box>
      </Popover>
    </>
  );
}
