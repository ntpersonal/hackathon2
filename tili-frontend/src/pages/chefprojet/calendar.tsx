import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type CalendarEvent = {
  date: string;
  title: string;
  time: string;
  color: string;
};

const events: CalendarEvent[] = [
  { date: '2026-02-05', title: 'Team Meeting', time: '10:00 AM', color: '#667eea' },
  { date: '2026-02-08', title: 'Developer Meetup', time: '06:00 PM', color: '#f6ad55' },
  { date: '2026-02-10', title: 'Team Building', time: '10:00 AM', color: '#48bb78' },
  { date: '2026-02-14', title: "Valentine's Day Event", time: '07:00 PM', color: '#fc8181' },
  { date: '2026-02-15', title: 'Project Review', time: '02:00 PM', color: '#667eea' },
  { date: '2026-02-20', title: 'Product Launch', time: '02:00 PM', color: '#ed8936' },
  { date: '2026-02-25', title: 'Quarterly Review', time: '03:00 PM', color: '#38b2ac' },
  { date: '2026-02-28', title: 'Client Meeting', time: '11:00 AM', color: '#9f7aea' },
];

// ----------------------------------------------------------------------

export default function EventCalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 1, 1)); // February 2026
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'month' | 'day'>('month');
  const [openDialog, setOpenDialog] = useState(false);
  const [newEventName, setNewEventName] = useState('');

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month, 1).getDay();
  };

  const getEventsForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((event) => event.date === dateStr);
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const today = () => {
    setCurrentDate(new Date());
    setViewMode('month');
    setSelectedDate(null);
  };

  const handleDateClick = (day: number) => {
    setSelectedDate(day);
    setViewMode('day');
  };

  const handleBackToMonth = () => {
    setViewMode('month');
    setSelectedDate(null);
  };

  const handleAddEvent = () => {
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setNewEventName('');
  };

  const handleSaveEvent = () => {
    // Here you would add the event to your events array
    // For now, we'll just close the dialog
    handleCloseDialog();
  };

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);

  const upcomingEvents = events
    .filter((event) => new Date(event.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  const renderCalendarDays = () => {
    const days = [];
    const todayDate = new Date();

    // Empty cells before first day
    for (let i = 0; i < firstDay; i += 1) {
      days.push(
        <Box
          key={`empty-${i}`}
          sx={{
            minHeight: 100,
            bgcolor: 'grey.100',
            borderRight: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        />
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dayEvents = getEventsForDate(day);
      const isToday =
        day === todayDate.getDate() &&
        currentDate.getMonth() === todayDate.getMonth() &&
        currentDate.getFullYear() === todayDate.getFullYear();

      days.push(
        <Box
          key={day}
          onClick={() => handleDateClick(day)}
          sx={{
            minHeight: 100,
            p: 1,
            borderRight: 1,
            borderBottom: 1,
            borderColor: 'divider',
            cursor: 'pointer',
            bgcolor: isToday ? 'primary.lighter' : 'white',
            '&:hover': {
              bgcolor: 'grey.100',
            },
            '&:nth-of-type(7n)': {
              borderRight: 0,
            },
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              mb: 0.5,
              ...(isToday && {
                bgcolor: 'primary.main',
                color: 'white',
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }),
            }}
          >
            {day}
          </Typography>

          <Stack spacing={0.5}>
            {dayEvents.slice(0, 2).map((event, index) => (
              <Box
                key={index}
                sx={{
                  px: 0.75,
                  py: 0.5,
                  borderRadius: 0.5,
                  bgcolor: event.color,
                  color: 'white',
                  fontSize: '0.7rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={event.title}
              >
                {event.title}
              </Box>
            ))}
            {dayEvents.length > 2 && (
              <Typography variant="caption" color="text.secondary">
                +{dayEvents.length - 2} more
              </Typography>
            )}
          </Stack>
        </Box>
      );
    }

    return days;
  };

  const renderDayView = () => {
    if (!selectedDate) return null;

    const dayEvents = getEventsForDate(selectedDate);
    const selectedDateObj = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      selectedDate
    );

    return (
      <Card sx={{ p: 3 }}>
        {/* Day View Header */}
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
          <IconButton onClick={handleBackToMonth}>
            <Typography sx={{ fontSize: '1.5rem' }}>‹</Typography>
          </IconButton>

          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography variant="h5" color="primary">
              {selectedDateObj.toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </Typography>
          </Box>

          <IconButton onClick={handleAddEvent}>
            <Iconify icon="mingcute:add-line" />
          </IconButton>
        </Stack>

        {/* Events for the day */}
        {dayEvents.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No events scheduled
            </Typography>
            <Button
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={handleAddEvent}
              sx={{ mt: 2 }}
            >
              Add Event
            </Button>
          </Box>
        ) : (
          <Stack spacing={2}>
            {dayEvents.map((event, index) => (
              <Card
                key={index}
                sx={{
                  p: 2.5,
                  borderLeft: 4,
                  borderColor: event.color,
                  bgcolor: 'grey.50',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      {event.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      🕐 {event.time}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.5}>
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
        )}
      </Card>
    );
  };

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
              Event Calendar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              View and manage your events
            </Typography>
          </Box>

          <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />}>
            Add Event
          </Button>
        </Stack>

        {/* Calendar Content */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: viewMode === 'month' ? '1fr 350px' : '1fr' },
            gap: 3,
          }}
        >
          {/* Main Calendar or Day View */}
          {viewMode === 'month' ? (
            <Card sx={{ p: 3 }}>
            {/* Calendar Controls */}
            <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
              <IconButton onClick={previousMonth}>
                <Typography sx={{ fontSize: '1.5rem' }}>‹</Typography>
              </IconButton>

              <Typography variant="h5" sx={{ flex: 1 }}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </Typography>

              <IconButton onClick={nextMonth}>
                <Typography sx={{ fontSize: '1.5rem' }}>›</Typography>
              </IconButton>

              <Button variant="outlined" size="small" onClick={today}>
                Today
              </Button>
            </Stack>

            {/* Calendar Grid */}
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
              {/* Day Headers */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  bgcolor: 'grey.100',
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                {dayNames.map((day) => (
                  <Box
                    key={day}
                    sx={{
                      p: 1.5,
                      textAlign: 'center',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      color: 'text.secondary',
                      textTransform: 'uppercase',
                    }}
                  >
                    {day}
                  </Box>
                ))}
              </Box>

              {/* Calendar Days */}
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {renderCalendarDays()}
              </Box>
            </Box>
          </Card>
          ) : (
            renderDayView()
          )}

          {/* Sidebar - Only show in month view */}
          {viewMode === 'month' && (
          <Stack spacing={2.5}>
            {/* Upcoming Events */}
            <Card sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Upcoming Events
              </Typography>
              <Stack spacing={1.5}>
                {upcomingEvents.map((event, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex',
                      gap: 1.5,
                      p: 1.5,
                      bgcolor: 'grey.100',
                      borderRadius: 1,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': {
                        bgcolor: 'grey.200',
                        transform: 'translateX(4px)',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: 4,
                        borderRadius: 1,
                        bgcolor: event.color,
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                        {event.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {new Date(event.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">
                        {event.time}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Card>

            {/* Event Categories */}
            <Card sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Event Categories
              </Typography>
              <Stack spacing={1}>
                {[
                  { color: '#667eea', label: 'Meetings' },
                  { color: '#f6ad55', label: 'Workshops' },
                  { color: '#48bb78', label: 'Team Events' },
                  { color: '#ed8936', label: 'Launches' },
                  { color: '#38b2ac', label: 'Reviews' },
                ].map((category) => (
                  <Box
                    key={category.label}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      p: 1,
                      borderRadius: 1,
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: 'grey.100',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: category.color,
                        flexShrink: 0,
                      }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {category.label}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Card>

            {/* Quick Stats */}
            <Card sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Quick Stats
              </Typography>
              <Stack spacing={1.5}>
                {[
                  { label: 'This Month', value: events.length },
                  { label: 'This Week', value: 3 },
                  { label: 'Today', value: 0 },
                ].map((stat) => (
                  <Box
                    key={stat.label}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 1.25,
                      bgcolor: 'grey.100',
                      borderRadius: 1,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {stat.label}
                    </Typography>
                    <Typography variant="h6">{stat.value}</Typography>
                  </Box>
                ))}
              </Stack>
            </Card>
          </Stack>
          )}
        </Box>

        {/* Add Event Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>Add New Event</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Event Name"
              fullWidth
              value={newEventName}
              onChange={(e) => setNewEventName(e.target.value)}
              placeholder="Please enter a name for your event"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button onClick={handleSaveEvent} variant="contained">
              OK
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
}
