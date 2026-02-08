import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';
import { useState, useEffect } from 'react';

import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import {
  Box,
  Chip,
  Alert,
  Button,
  Dialog,
  Select,
  MenuItem,
  TextField,
  InputLabel,
  DialogTitle,
  FormControl,
  DialogContent,
  DialogActions,
  OutlinedInput,
} from '@mui/material';

interface MeetingScheduleFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (meetingData: any) => Promise<void>;
  projects?: Array<{ id: number; name: string }>;
  users?: Array<{ id: number; firstName: string; lastName: string; email: string }>;
  initialValues?: {
    id?: number;
    title: string;
    description: string;
    projectId: string | number;
    meetingDate: Dayjs;
    duration: number;
    location: string;
    agenda: string;
    attendees: number[];
  } | null;
}

export function MeetingScheduleForm({
  open,
  onClose,
  onSubmit,
  projects = [],
  users = [],
  initialValues,
}: MeetingScheduleFormProps) {
  const [formData, setFormData] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    projectId: initialValues?.projectId || '',
    meetingDate: initialValues?.meetingDate ? dayjs(initialValues.meetingDate) : dayjs().add(1, 'hour'),
    duration: initialValues?.duration || 60,
    location: initialValues?.location || '',
    agenda: initialValues?.agenda || '',
    attendees: initialValues?.attendees || [] as number[],
  });

  // Update form data when initialValues change
  useEffect(() => {
    if (open && initialValues) {
      setFormData({
        title: initialValues.title,
        description: initialValues.description,
        projectId: initialValues.projectId,
        meetingDate: dayjs(initialValues.meetingDate),
        duration: initialValues.duration,
        location: initialValues.location,
        agenda: initialValues.agenda,
        attendees: initialValues.attendees,
      });
    } else if (open && !initialValues) {
      // Reset for new meeting
      setFormData({
        title: '',
        description: '',
        projectId: '',
        meetingDate: dayjs().add(1, 'hour'),
        duration: 60,
        location: '',
        agenda: '',
        attendees: [],
      });
    }
  }, [open, initialValues]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.title.trim()) {
      setError('Meeting title is required');
      return;
    }

    if (!formData.meetingDate) {
      setError('Meeting date and time are required');
      return;
    }

    if (formData.meetingDate.isBefore(dayjs())) {
      setError('Meeting date must be in the future');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSubmit({
        ...formData,
        meetingDate: formData.meetingDate.toISOString(),
        projectId: formData.projectId || null,
      });

      // Reset form
      setFormData({
        title: '',
        description: '',
        projectId: '',
        meetingDate: dayjs().add(1, 'hour'),
        duration: 60,
        location: '',
        agenda: '',
        attendees: [],
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{initialValues ? 'Edit Meeting' : 'Schedule New Meeting'}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Meeting Title"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            required
            fullWidth
            autoFocus
          />

          <TextField
            label="Description"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            multiline
            rows={3}
            fullWidth
          />

          <FormControl fullWidth>
            <InputLabel>Project (Optional)</InputLabel>
            <Select
              value={formData.projectId}
              onChange={(e) => handleChange('projectId', e.target.value)}
              label="Project (Optional)"
            >
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DateTimePicker
              label="Meeting Date & Time"
              value={formData.meetingDate}
              onChange={(newValue) => handleChange('meetingDate', newValue)}
              minDateTime={dayjs()}
            />
          </LocalizationProvider>

          <TextField
            label="Duration (minutes)"
            type="number"
            value={formData.duration}
            onChange={(e) => handleChange('duration', parseInt(e.target.value) || 60)}
            inputProps={{ min: 15, max: 480, step: 15 }}
            fullWidth
          />

          <TextField
            label="Location (Optional)"
            value={formData.location}
            onChange={(e) => handleChange('location', e.target.value)}
            fullWidth
            placeholder="e.g., Conference Room A or Online"
          />

          <TextField
            label="Agenda (Optional)"
            value={formData.agenda}
            onChange={(e) => handleChange('agenda', e.target.value)}
            multiline
            rows={3}
            fullWidth
          />

          <FormControl fullWidth>
            <InputLabel>Attendees</InputLabel>
            <Select
              multiple
              value={formData.attendees}
              onChange={(e) => handleChange('attendees', e.target.value)}
              input={<OutlinedInput label="Attendees" />}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {selected.map((userId) => {
                    const user = users.find((u) => u.id === userId);
                    return (
                      <Chip
                        key={userId}
                        label={user ? `${user.firstName} ${user.lastName}` : userId}
                        size="small"
                      />
                    );
                  })}
                </Box>
              )}
            >
              {users.map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.firstName} {user.lastName} ({user.email})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? 'Saving...' : (initialValues ? 'Save Changes' : 'Schedule Meeting')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
