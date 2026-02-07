import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  time: string;
  type: 'meeting' | 'deadline' | 'event';
}

interface CalendarViewProps {
  canAddEvent?: boolean;
}

const mockEvents: CalendarEvent[] = [
  { id: 1, title: 'Sprint Planning', date: '2026-02-10', time: '10:00', type: 'meeting' },
  { id: 2, title: 'Project Deadline', date: '2026-02-15', time: '18:00', type: 'deadline' },
  { id: 3, title: 'Team Building', date: '2026-02-20', time: '14:00', type: 'event' },
];

export function CalendarView({ canAddEvent = false }: CalendarViewProps) {
  const [events, setEvents] = useState<CalendarEvent[]>(mockEvents);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    time: '',
    type: 'event' as 'meeting' | 'deadline' | 'event',
  });

  const handleAddEvent = () => {
    const newEvent: CalendarEvent = {
      id: Date.now(),
      ...formData,
    };
    setEvents([...events, newEvent]);
    setOpenDialog(false);
    setFormData({ title: '', date: '', time: '', type: 'event' });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'meeting':
        return 'primary';
      case 'deadline':
        return 'error';
      default:
        return 'success';
    }
  };

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 5 }}>
        <Typography variant="h4">Calendar</Typography>
        {canAddEvent && (
          <Button
            variant="contained"
            color="inherit"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setOpenDialog(true)}
          >
            Add Event
          </Button>
        )}
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {events.map((event) => (
          <Card key={event.id} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Chip
                label={event.type}
                color={getTypeColor(event.type) as any}
                size="small"
                sx={{ textTransform: 'capitalize' }}
              />
            </Box>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>{event.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {event.date} at {event.time}
            </Typography>
          </Card>
        ))}
      </Box>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Event</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Event Title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
            <TextField
              fullWidth
              type="date"
              label="Date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              fullWidth
              type="time"
              label="Time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button onClick={handleAddEvent} variant="contained">
            Add Event
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
