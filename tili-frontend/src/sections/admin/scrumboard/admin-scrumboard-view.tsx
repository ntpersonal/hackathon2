import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

interface Task {
  id: number;
  title: string;
  assignee: string;
  priority: 'low' | 'medium' | 'high';
}

interface Column {
  id: string;
  title: string;
  tasks: Task[];
}

const initialColumns: Column[] = [
  {
    id: 'todo',
    title: 'To Do',
    tasks: [
      { id: 1, title: 'Design login page', assignee: 'John', priority: 'high' },
      { id: 2, title: 'Setup database', assignee: 'Jane', priority: 'medium' },
    ],
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    tasks: [
      { id: 3, title: 'Implement API', assignee: 'Bob', priority: 'high' },
    ],
  },
  {
    id: 'review',
    title: 'Review',
    tasks: [
      { id: 4, title: 'Code review', assignee: 'Alice', priority: 'medium' },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    tasks: [
      { id: 5, title: 'Project setup', assignee: 'John', priority: 'low' },
    ],
  },
];

export function AdminScrumboardView() {
  const [columns] = useState<Column[]>(initialColumns);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      default:
        return 'info';
    }
  };

  const getColumnColor = (columnId: string) => {
    switch (columnId) {
      case 'todo':
        return 'grey.200';
      case 'in_progress':
        return 'warning.lighter';
      case 'review':
        return 'info.lighter';
      case 'done':
        return 'success.lighter';
      default:
        return 'grey.100';
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Scrumboard</Typography>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="mingcute:add-line" />}
        >
          Add Task
        </Button>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
          gap: 2,
          width: '100%',
          overflow: 'hidden',
        }}
      >
        {columns.map((column) => (
          <Box
            key={column.id}
            sx={{
              bgcolor: getColumnColor(column.id),
              borderRadius: 2,
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              minHeight: { xs: 'auto', md: 400 },
              maxHeight: { xs: 'none', md: 'calc(100vh - 250px)' },
              overflow: 'hidden',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexShrink: 0 }}>
              <Typography variant="subtitle1" fontWeight="bold">
                {column.title}
              </Typography>
              <Chip label={column.tasks.length} size="small" />
            </Box>

            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1.5,
                overflow: 'auto',
                flex: 1,
                '&::-webkit-scrollbar': {
                  width: 6,
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: 'grey.400',
                  borderRadius: 3,
                },
              }}
            >
              {column.tasks.map((task) => (
                <Card
                  key={task.id}
                  sx={{
                    p: 2,
                    cursor: 'grab',
                    flexShrink: 0,
                    '&:hover': {
                      boxShadow: 3,
                    },
                  }}
                >
                  <Typography variant="subtitle2" sx={{ mb: 1, wordBreak: 'break-word' }}>
                    {task.title}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {task.assignee}
                    </Typography>
                    <Chip
                      label={task.priority}
                      color={getPriorityColor(task.priority) as any}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </Card>
              ))}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
