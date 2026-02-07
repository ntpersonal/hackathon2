import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

interface Milestone {
  id: number;
  title: string;
  description: string;
  dueDate: string;
  progress: number;
  status: 'pending' | 'in_progress' | 'completed';
}

const mockMilestones: Milestone[] = [
  {
    id: 1,
    title: 'Phase 1: Research',
    description: 'Complete user research and requirements gathering',
    dueDate: '2026-02-15',
    progress: 100,
    status: 'completed',
  },
  {
    id: 2,
    title: 'Phase 2: Design',
    description: 'UI/UX design and prototyping',
    dueDate: '2026-02-28',
    progress: 60,
    status: 'in_progress',
  },
  {
    id: 3,
    title: 'Phase 3: Development',
    description: 'Frontend and backend implementation',
    dueDate: '2026-03-30',
    progress: 0,
    status: 'pending',
  },
];

export function ProjectMilestonesView() {
  const [milestones, setMilestones] = useState<Milestone[]>(mockMilestones);

  const handleValidate = (id: number) => {
    setMilestones(
      milestones.map((m) =>
        m.id === id ? { ...m, status: 'completed', progress: 100 } : m
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <>
      <Typography variant="h4" sx={{ mb: 5 }}>
        Project Milestones
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {milestones.map((milestone) => (
          <Card key={milestone.id} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box>
                <Typography variant="h6">{milestone.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {milestone.description}
                </Typography>
              </Box>
              <Chip
                label={milestone.status.replace('_', ' ')}
                color={getStatusColor(milestone.status) as any}
                size="small"
              />
            </Box>

            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Progress
                </Typography>
                <Typography variant="body2">{milestone.progress}%</Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={milestone.progress}
                color={milestone.status === 'completed' ? 'success' : 'primary'}
              />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Due: {milestone.dueDate}
              </Typography>
              {milestone.status !== 'completed' && (
                <Button
                  variant="contained"
                  color="success"
                  size="small"
                  startIcon={<Iconify icon="solar:check-circle-bold" />}
                  onClick={() => handleValidate(milestone.id)}
                >
                  Validate
                </Button>
              )}
            </Box>
          </Card>
        ))}
      </Box>
    </>
  );
}
