import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Priority = 'high' | 'medium' | 'low';
type Filter = 'all' | 'active' | 'completed';

type Todo = {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  priority: Priority;
  dueDate: string;
  category: string;
};

const initialTodos: Todo[] = [
  {
    id: 1,
    title: 'Complete project documentation',
    description: 'Write comprehensive documentation for the new API',
    completed: false,
    priority: 'high',
    dueDate: '2026-02-15',
    category: 'Work',
  },
  {
    id: 2,
    title: 'Review pull requests',
    description: 'Review and merge pending pull requests',
    completed: true,
    priority: 'medium',
    dueDate: '2026-02-10',
    category: 'Work',
  },
  {
    id: 3,
    title: 'Update dependencies',
    description: 'Update all npm packages to latest versions',
    completed: false,
    priority: 'low',
    dueDate: '2026-02-20',
    category: 'Maintenance',
  },
  {
    id: 4,
    title: 'Team meeting preparation',
    description: 'Prepare slides for weekly team meeting',
    completed: false,
    priority: 'high',
    dueDate: '2026-02-12',
    category: 'Meeting',
  },
  {
    id: 5,
    title: 'Fix responsive design issues',
    description: 'Address mobile layout problems on dashboard',
    completed: false,
    priority: 'high',
    dueDate: '2026-02-14',
    category: 'Bug',
  },
  {
    id: 6,
    title: 'Code review session',
    description: 'Conduct code review with junior developers',
    completed: true,
    priority: 'medium',
    dueDate: '2026-02-08',
    category: 'Work',
  },
];

// ----------------------------------------------------------------------

export default function TodoPage() {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [newTodo, setNewTodo] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTodo.trim()) {
      const todo: Todo = {
        id: Date.now(),
        title: newTodo,
        description: '',
        completed: false,
        priority: 'medium',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Work',
      };
      setTodos([todo, ...todos]);
      setNewTodo('');
    }
  };

  const toggleTodo = (id: number) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)));
  };

  const deleteTodo = (id: number) => {
    setTodos(todos.filter((todo) => todo.id !== id));
  };

  const filteredTodos = todos.filter((todo) => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const stats = {
    total: todos.length,
    active: todos.filter((t) => !t.completed).length,
    completed: todos.filter((t) => t.completed).length,
  };

  const getPriorityColor = (priority: Priority): 'error' | 'warning' | 'success' => {
    const colors = {
      high: 'error' as const,
      medium: 'warning' as const,
      low: 'success' as const,
    };
    return colors[priority];
  };

  return (
    <Container maxWidth="lg">
      <Stack spacing={3} sx={{ py: 3 }}>
        {/* Header */}
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Todo List
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage your tasks efficiently
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Card sx={{ px: 2, py: 1.5, minWidth: 80, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                Total
              </Typography>
              <Typography variant="h5">{stats.total}</Typography>
            </Card>
            <Card sx={{ px: 2, py: 1.5, minWidth: 80, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                Active
              </Typography>
              <Typography variant="h5">{stats.active}</Typography>
            </Card>
            <Card sx={{ px: 2, py: 1.5, minWidth: 80, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                Done
              </Typography>
              <Typography variant="h5">{stats.completed}</Typography>
            </Card>
          </Stack>
        </Stack>

        {/* Add Todo Form */}
        <Card sx={{ p: 3 }}>
          <form onSubmit={handleAddTodo}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                placeholder="Add a new task..."
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                sx={{ minWidth: 140 }}
              >
                Add Task
              </Button>
            </Stack>
          </form>
        </Card>

        {/* Filters */}
        <Stack direction="row" spacing={1}>
          <Button
            variant={filter === 'all' ? 'contained' : 'outlined'}
            onClick={() => setFilter('all')}
          >
            All Tasks
          </Button>
          <Button
            variant={filter === 'active' ? 'contained' : 'outlined'}
            onClick={() => setFilter('active')}
          >
            Active
          </Button>
          <Button
            variant={filter === 'completed' ? 'contained' : 'outlined'}
            onClick={() => setFilter('completed')}
          >
            Completed
          </Button>
        </Stack>

        {/* Todo List */}
        <Stack spacing={1.5}>
          {filteredTodos.length === 0 ? (
            <Card sx={{ p: 6, textAlign: 'center' }}>
              <Typography variant="h2" sx={{ mb: 2 }}>
                📝
              </Typography>
              <Typography variant="body1" color="text.secondary">
                No tasks found
              </Typography>
            </Card>
          ) : (
            filteredTodos.map((todo) => (
              <Card
                key={todo.id}
                sx={{
                  p: 2.5,
                  opacity: todo.completed ? 0.6 : 1,
                  transition: 'all 0.2s',
                  '&:hover': {
                    boxShadow: (theme) => theme.shadows[8],
                  },
                }}
              >
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <Checkbox
                    checked={todo.completed}
                    onChange={() => toggleTodo(todo.id)}
                    sx={{ mt: -0.5 }}
                  />

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="subtitle1"
                      sx={{
                        textDecoration: todo.completed ? 'line-through' : 'none',
                        color: todo.completed ? 'text.disabled' : 'text.primary',
                        mb: 0.5,
                      }}
                    >
                      {todo.title}
                    </Typography>

                    {todo.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {todo.description}
                      </Typography>
                    )}

                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip
                        label={todo.priority}
                        color={getPriorityColor(todo.priority)}
                        size="small"
                      />
                      <Chip label={todo.category} size="small" variant="outlined" />
                      <Chip
                        label={new Date(todo.dueDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                        size="small"
                        variant="outlined"
                      />
                    </Stack>
                  </Box>

                  <Stack direction="row" spacing={0.5}>
                    <IconButton size="small" color="default">
                      <Iconify icon="solar:pen-bold" width={18} />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => deleteTodo(todo.id)}>
                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              </Card>
            ))
          )}
        </Stack>
      </Stack>
    </Container>
  );
}
