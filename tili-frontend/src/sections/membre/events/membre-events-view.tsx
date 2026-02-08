import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

interface Event {
  id: number;
  title: string;
  date: string;
  time: string;
  location: string;
  type: 'meeting' | 'workshop' | 'conference' | 'other';
  status: 'upcoming' | 'ongoing' | 'completed';
}

const mockEvents: Event[] = [
  { id: 1, title: 'Annual Review Meeting', date: '2026-02-15', time: '09:00', location: 'Conference Room A', type: 'meeting', status: 'upcoming' },
  { id: 2, title: 'Team Workshop', date: '2026-02-20', time: '14:00', location: 'Training Room', type: 'workshop', status: 'upcoming' },
  { id: 3, title: 'Project Kickoff', date: '2026-02-08', time: '10:00', location: 'Online', type: 'conference', status: 'completed' },
];

export function MembreEventsView() {
  const [events] = useState<Event[]>(mockEvents);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'ongoing':
        return 'warning';
      default:
        return 'info';
    }
  };

  return (
    <>
      <Typography variant="h4" sx={{ mb: 5 }}>
        Events
      </Typography>

      <Card>
        <Scrollbar>
          <TableContainer>
            <Table sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Event</TableCell>
                  <TableCell>Date & Time</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>{event.title}</TableCell>
                    <TableCell>{event.date} at {event.time}</TableCell>
                    <TableCell>{event.location}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{event.type}</TableCell>
                    <TableCell>
                      <Chip
                        label={event.status}
                        color={getStatusColor(event.status) as any}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      </Card>
    </>
  );
}

