



// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  color: string;
  location?: string;
  eventType: 'meeting' | 'deadline' | 'reminder' | 'other';
  createdBy: number;
  teamId?: number;
  projectId?: number;
  creator?: {
    id: number;
    firstName: string;
    lastName: string;
  };
  team?: {
    id: number;
    name: string;
  };
  project?: {
    id: number;
    name: string;
  };
}
