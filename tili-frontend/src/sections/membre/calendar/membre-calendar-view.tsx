import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  time: string;
  type: 'meeting' | 'deadline' | 'event';
}

const mockEvents: CalendarEvent[] = [
  { id: 1, title: 'Sprint Planning', date: '2026-02-10', time: '10:00', type: 'meeting' },
  { id: 2, title: 'Project Deadline', date: '2026-02-15', time: '18:00', type: 'deadline' },
  { id: 3, title: 'Team Building', date: '2026-02-20', time: '14:00', type: 'event' },
];

export function MembreCalendarView() {
  const [events] = useState<CalendarEvent[]>(mockEvents);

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
      <Typography variant="h4" sx={{ mb: 5 }}>
        Calendar
      </Typography>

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
    </>
  );
}

