import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type EventStatus = 'upcoming' | 'completed' | 'cancelled';
type EventCategory = 'Conference' | 'Launch' | 'Workshop' | 'Meeting' | 'Meetup' | 'Social';

type Event = {
  id: number;
  title: string;
  date: string;
  time: string;
  location: string;
  attendees: number;
  status: EventStatus;
  category: EventCategory;
  description: string;
};

const initialEvents: Event[] = [
  {
    id: 1,
    title: 'Annual Tech Conference 2026',
    date: '2026-03-15',
    time: '09:00 AM',
    location: 'San Francisco Convention Center',
    attendees: 250,
    status: 'upcoming',
    category: 'Conference',
    description: 'Annual technology conference featuring industry leaders',
  },
  {
    id: 2,
    title: 'Product Launch Event',
    date: '2026-02-20',
    time: '02:00 PM',
    location: 'Virtual Event',
    attendees: 500,
    status: 'upcoming',
    category: 'Launch',
    description: 'Launching our new product line',
  },
  {
    id: 3,
    title: 'Team Building Workshop',
    date: '2026-02-10',
    time: '10:00 AM',
    location: 'Company Headquarters',
    attendees: 50,
    status: 'completed',
    category: 'Workshop',
    description: 'Team building activities and workshops',
  },
  {
    id: 4,
    title: 'Quarterly Business Review',
    date: '2026-02-25',
    time: '03:00 PM',
    location: 'Board Room',
    attendees: 30,
    status: 'upcoming',
    category: 'Meeting',
    description: 'Q1 2026 business review meeting',
  },
  {
    id: 5,
    title: 'Developer Meetup',
    date: '2026-02-08',
    time: '06:00 PM',
    location: 'Tech Hub Downtown',
    attendees: 100,
    status: 'completed',
    category: 'Meetup',
    description: 'Monthly developer community meetup',
  },
  {
    id: 6,
    title: 'Client Appreciation Dinner',
    date: '2026-03-01',
    time: '07:00 PM',
    location: 'Grand Hotel Ballroom',
    attendees: 80,
    status: 'upcoming',
    category: 'Social',
    description: 'Annual client appreciation event',
  },
];

// ----------------------------------------------------------------------

export default function EventManagementPage() {
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [events] = useState<Event[]>(initialEvents);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const getStatusColor = (status: EventStatus): 'info' | 'success' | 'error' => {
    const colors = {
      upcoming: 'info' as const,
      completed: 'success' as const,
      cancelled: 'error' as const,
    };
    return colors[status];
  };

  const getCategoryColor = (
    category: EventCategory
  ): 'primary' | 'secondary' | 'warning' | 'error' | 'info' | 'success' => {
    const colors = {
      Conference: 'primary' as const,
      Launch: 'warning' as const,
      Workshop: 'secondary' as const,
      Meeting: 'info' as const,
      Meetup: 'warning' as const,
      Social: 'error' as const,
    };
    return colors[category];
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const filteredEvents = events.filter((event) => {
    const matchesCategory = filterCategory === 'all' || event.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || event.status === filterStatus;
    return matchesCategory && matchesStatus;
  });

  const upcomingEvents = events.filter((e) => e.status === 'upcoming');
  const completedEvents = events.filter((e) => e.status === 'completed');
  const totalAttendees = events.reduce((sum, e) => sum + e.attendees, 0);

  return (
    <Container maxWidth={false}>
      <Stack spacing={3} sx={{ py: 3 }}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
        >
          <Box>
            <Typography variant="h4" gutterBottom>
              Event Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage and organize your events
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button variant="outlined">Export</Button>
            <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />}>
              Create Event
            </Button>
          </Stack>
        </Stack>

        {/* Stats */}
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
          <Card sx={{ p: 2.5, flex: '1 1 250px', minWidth: 250 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 60,
                  height: 60,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                }}
              >
                📅
              </Box>
              <Box>
                <Typography variant="h4">{events.length}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Events
                </Typography>
              </Box>
            </Stack>
          </Card>

          <Card sx={{ p: 2.5, flex: '1 1 250px', minWidth: 250 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 60,
                  height: 60,
                  borderRadius: 2,
                  bgcolor: 'info.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                }}
              >
                🎯
              </Box>
              <Box>
                <Typography variant="h4">{upcomingEvents.length}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Upcoming
                </Typography>
              </Box>
            </Stack>
          </Card>

          <Card sx={{ p: 2.5, flex: '1 1 250px', minWidth: 250 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 60,
                  height: 60,
                  borderRadius: 2,
                  bgcolor: 'success.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                }}
              >
                ✅
              </Box>
              <Box>
                <Typography variant="h4">{completedEvents.length}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Completed
                </Typography>
              </Box>
            </Stack>
          </Card>

          <Card sx={{ p: 2.5, flex: '1 1 250px', minWidth: 250 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 60,
                  height: 60,
                  borderRadius: 2,
                  bgcolor: 'warning.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                }}
              >
                👥
              </Box>
              <Box>
                <Typography variant="h4">{totalAttendees}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Attendees
                </Typography>
              </Box>
            </Stack>
          </Card>
        </Stack>

        {/* Toolbar */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          spacing={2}
        >
          <ToggleButtonGroup
            value={view}
            exclusive
            onChange={(e, newView) => newView && setView(newView)}
            size="small"
          >
            <ToggleButton value="list">📋 List View</ToggleButton>
            <ToggleButton value="grid">⊞ Grid View</ToggleButton>
          </ToggleButtonGroup>

          <Stack direction="row" spacing={2}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Category</InputLabel>
              <Select
                value={filterCategory}
                label="Category"
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <MenuItem value="all">All Categories</MenuItem>
                <MenuItem value="Conference">Conference</MenuItem>
                <MenuItem value="Launch">Launch</MenuItem>
                <MenuItem value="Workshop">Workshop</MenuItem>
                <MenuItem value="Meeting">Meeting</MenuItem>
                <MenuItem value="Meetup">Meetup</MenuItem>
                <MenuItem value="Social">Social</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="upcoming">Upcoming</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Stack>

        {/* Events Display */}
        {view === 'list' ? (
          <Stack spacing={2}>
            {filteredEvents.map((event) => (
              <Card key={event.id} sx={{ p: 2.5 }}>
                <Stack direction="row" spacing={2.5} alignItems="flex-start">
                  {/* Date Badge */}
                  <Box
                    sx={{
                      width: 70,
                      height: 70,
                      borderRadius: 1.5,
                      bgcolor: 'primary.main',
                      color: 'white',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Typography variant="h4" sx={{ lineHeight: 1 }}>
                      {new Date(event.date).getDate()}
                    </Typography>
                    <Typography variant="caption" sx={{ textTransform: 'uppercase', mt: 0.5 }}>
                      {new Date(event.date).toLocaleDateString('en-US', { month: 'short' })}
                    </Typography>
                  </Box>

                  {/* Event Details */}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ mb: 1 }}
                    >
                      <Typography variant="h6">{event.title}</Typography>
                      <Label color={getStatusColor(event.status)}>{event.status}</Label>
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      {event.description}
                    </Typography>

                    <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                      <Chip icon={<span>🕐</span>} label={event.time} size="small" />
                      <Chip icon={<span>📍</span>} label={event.location} size="small" />
                      <Chip
                        icon={<span>👥</span>}
                        label={`${event.attendees} attendees`}
                        size="small"
                      />
                      <Chip
                        label={event.category}
                        color={getCategoryColor(event.category)}
                        size="small"
                      />
                    </Stack>
                  </Box>

                  {/* Actions */}
                  <Stack direction="row" spacing={0.5}>
                    <IconButton size="small">
                      <Iconify icon="solar:eye-bold" width={18} />
                    </IconButton>
                    <IconButton size="small">
                      <Iconify icon="solar:pen-bold" width={18} />
                    </IconButton>
                    <IconButton size="small" color="error">
                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              </Card>
            ))}
          </Stack>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 2.5,
            }}
          >
            {filteredEvents.map((event) => (
              <Card
                key={event.id}
                sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column' }}
              >
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}>
                    <Chip
                      label={event.category}
                      color={getCategoryColor(event.category)}
                      size="small"
                    />
                    <Label color={getStatusColor(event.status)}>{event.status}</Label>
                  </Stack>

                  <Typography variant="h6" sx={{ mb: 1 }}>
                    {event.title}
                  </Typography>

                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flex: 1 }}>
                    {event.description}
                  </Typography>

                  <Stack spacing={1} sx={{ mb: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption">📅</Typography>
                      <Typography variant="body2">{formatDate(event.date)}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption">🕐</Typography>
                      <Typography variant="body2">{event.time}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption">📍</Typography>
                      <Typography variant="body2">{event.location}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption">👥</Typography>
                      <Typography variant="body2">{event.attendees} attendees</Typography>
                    </Stack>
                  </Stack>

                  <Stack direction="row" spacing={1}>
                    <Button variant="contained" size="small" fullWidth>
                      View Details
                    </Button>
                    <Button variant="outlined" size="small" fullWidth>
                      Edit
                    </Button>
                  </Stack>
                </Card>
            ))}
          </Box>
        )}
      </Stack>
    </Container>
  );
}
