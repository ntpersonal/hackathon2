import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type Priority = 'high' | 'medium' | 'low';

type TaskCard = {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  assignee: string;
  dueDate: string;
  tags: string[];
};

type Board = {
  id: number;
  title: string;
  color: string;
  cards: TaskCard[];
};

const initialBoards: Board[] = [
  {
    id: 1,
    title: 'To Do',
    color: '#667eea',
    cards: [
      {
        id: 1,
        title: 'Design new landing page',
        description: 'Create mockups for the new landing page design',
        priority: 'high',
        assignee: '👨‍💼',
        dueDate: 'Feb 15',
        tags: ['design', 'ui'],
      },
      {
        id: 2,
        title: 'Update documentation',
        description: 'Add API documentation for new endpoints',
        priority: 'medium',
        assignee: '👩‍💻',
        dueDate: 'Feb 18',
        tags: ['docs'],
      },
      {
        id: 3,
        title: 'Fix mobile responsiveness',
        description: 'Address mobile layout issues on dashboard',
        priority: 'high',
        assignee: '👨‍💻',
        dueDate: 'Feb 12',
        tags: ['bug', 'mobile'],
      },
    ],
  },
  {
    id: 2,
    title: 'In Progress',
    color: '#f6ad55',
    cards: [
      {
        id: 4,
        title: 'Implement user authentication',
        description: 'Add JWT-based authentication system',
        priority: 'high',
        assignee: '👨‍💼',
        dueDate: 'Feb 14',
        tags: ['backend', 'security'],
      },
      {
        id: 5,
        title: 'Create dashboard widgets',
        description: 'Build reusable widget components',
        priority: 'medium',
        assignee: '👩‍🎨',
        dueDate: 'Feb 16',
        tags: ['frontend', 'components'],
      },
    ],
  },
  {
    id: 3,
    title: 'Review',
    color: '#9f7aea',
    cards: [
      {
        id: 6,
        title: 'Code review for payment module',
        description: 'Review and test payment integration',
        priority: 'high',
        assignee: '👨‍💻',
        dueDate: 'Feb 13',
        tags: ['review', 'payment'],
      },
    ],
  },
  {
    id: 4,
    title: 'Done',
    color: '#48bb78',
    cards: [
      {
        id: 7,
        title: 'Setup CI/CD pipeline',
        description: 'Configure automated deployment',
        priority: 'medium',
        assignee: '👩‍💻',
        dueDate: 'Feb 10',
        tags: ['devops'],
      },
      {
        id: 8,
        title: 'Database optimization',
        description: 'Optimize slow queries and add indexes',
        priority: 'high',
        assignee: '👨‍💼',
        dueDate: 'Feb 8',
        tags: ['database', 'performance'],
      },
    ],
  },
];

// ----------------------------------------------------------------------

export default function ScrumboardPage() {
  const [boards, setBoards] = useState<Board[]>(initialBoards);
  const [draggedCard, setDraggedCard] = useState<{ card: TaskCard; fromBoardId: number } | null>(
    null
  );

  const getPriorityColor = (priority: Priority): 'error' | 'warning' | 'success' => {
    const colors = {
      high: 'error' as const,
      medium: 'warning' as const,
      low: 'success' as const,
    };
    return colors[priority];
  };

  const handleDragStart = (card: TaskCard, boardId: number) => {
    setDraggedCard({ card, fromBoardId: boardId });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (toBoardId: number) => {
    if (!draggedCard) return;

    const { card, fromBoardId } = draggedCard;

    if (fromBoardId === toBoardId) {
      setDraggedCard(null);
      return;
    }

    setBoards((prevBoards) =>
      prevBoards.map((board) => {
        if (board.id === fromBoardId) {
          return {
            ...board,
            cards: board.cards.filter((c) => c.id !== card.id),
          };
        }
        if (board.id === toBoardId) {
          return {
            ...board,
            cards: [...board.cards, card],
          };
        }
        return board;
      })
    );

    setDraggedCard(null);
  };

  const totalTasks = boards.reduce((sum, board) => sum + board.cards.length, 0);
  const inProgressTasks = boards.find((b) => b.title === 'In Progress')?.cards.length || 0;
  const completedTasks = boards.find((b) => b.title === 'Done')?.cards.length || 0;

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
              Scrumboard
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Project Management Board
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button variant="outlined">
              Settings
            </Button>
            <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />}>
              Add Card
            </Button>
          </Stack>
        </Stack>

        {/* Stats */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Card sx={{ flex: 1, p: 2.5, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Total Tasks
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              {totalTasks}
            </Typography>
          </Card>
          <Card sx={{ flex: 1, p: 2.5, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              In Progress
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              {inProgressTasks}
            </Typography>
          </Card>
          <Card sx={{ flex: 1, p: 2.5, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Completed
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              {completedTasks}
            </Typography>
          </Card>
          <Card sx={{ flex: 1, p: 2.5, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Team Members
            </Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              4
            </Typography>
          </Card>
        </Stack>

        {/* Board Columns */}
        <Box
          sx={{
            display: 'flex',
            gap: 2.5,
            overflowX: 'auto',
            pb: 2,
            '&::-webkit-scrollbar': {
              height: 8,
            },
            '&::-webkit-scrollbar-track': {
              bgcolor: 'grey.200',
              borderRadius: 1,
            },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'grey.400',
              borderRadius: 1,
              '&:hover': {
                bgcolor: 'grey.500',
              },
            },
          }}
        >
          {boards.map((board) => (
            <Box
              key={board.id}
              sx={{
                flex: '0 0 320px',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: 'calc(100vh - 320px)',
              }}
            >
              {/* Column Header */}
              <Card
                sx={{
                  p: 2,
                  borderTop: 3,
                  borderTopColor: board.color,
                  borderRadius: '8px 8px 0 0',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: board.color,
                      }}
                    />
                    <Typography variant="subtitle1" fontWeight={600}>
                      {board.title}
                    </Typography>
                    <Chip label={board.cards.length} size="small" />
                  </Stack>
                  <IconButton size="small">
                    <Iconify icon="eva:more-vertical-fill" />
                  </IconButton>
                </Stack>
              </Card>

              {/* Cards Container */}
              <Box
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(board.id)}
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  bgcolor: 'grey.100',
                  p: 2,
                  borderRadius: '0 0 8px 8px',
                  '&::-webkit-scrollbar': {
                    width: 6,
                  },
                  '&::-webkit-scrollbar-track': {
                    bgcolor: 'grey.200',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    bgcolor: 'grey.400',
                    borderRadius: 1,
                    '&:hover': {
                      bgcolor: 'grey.500',
                    },
                  },
                }}
              >
                <Stack spacing={1.5}>
                  {board.cards.map((card) => (
                    <Card
                      key={card.id}
                      draggable
                      onDragStart={() => handleDragStart(card, board.id)}
                      sx={{
                        p: 2,
                        cursor: 'grab',
                        transition: 'all 0.2s',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: (theme) => theme.shadows[8],
                        },
                        '&:active': {
                          cursor: 'grabbing',
                        },
                        opacity: draggedCard?.card.id === card.id ? 0.5 : 1,
                      }}
                    >
                      {/* Card Header */}
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1.5 }}
                      >
                        <Chip
                          label={card.priority}
                          color={getPriorityColor(card.priority)}
                          size="small"
                        />
                        <IconButton size="small">
                          <Iconify icon="eva:more-vertical-fill" width={16} />
                        </IconButton>
                      </Stack>

                      {/* Card Content */}
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>
                        {card.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        {card.description}
                      </Typography>

                      {/* Tags */}
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                        {card.tags.map((tag, index) => (
                          <Chip key={index} label={tag} size="small" variant="outlined" />
                        ))}
                      </Stack>

                      {/* Card Footer */}
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ pt: 1.5, borderTop: 1, borderColor: 'divider' }}
                      >
                        <Avatar
                          sx={{
                            width: 28,
                            height: 28,
                            fontSize: '0.875rem',
                            bgcolor: 'primary.main',
                          }}
                        >
                          {card.assignee}
                        </Avatar>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Typography variant="caption" color="text.secondary">
                            📅
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {card.dueDate}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Card>
                  ))}

                  {/* Add Card Button */}
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<Iconify icon="mingcute:add-line" />}
                    sx={{
                      borderStyle: 'dashed',
                      py: 1.5,
                      color: 'text.secondary',
                      borderColor: 'grey.300',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: 'action.hover',
                      },
                    }}
                  >
                    Add Card
                  </Button>
                </Stack>
              </Box>
            </Box>
          ))}
        </Box>
      </Stack>
    </Container>
  );
}
