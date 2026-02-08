// src/services/action-executor.ts

import type { LlamaResponse } from './llama-service';

export interface TaskData {
  id?: number;
  title: string;
  description?: string;
  status?: 'todo' | 'in-progress' | 'done';
  priority?: 'low' | 'medium' | 'high';
  assignee?: string;
  due_date?: string;
  tags?: string[];
}

export interface MeetingData {
  id?: number;
  title: string;
  date: string;
  time: string;
  duration?: number;
  attendees?: string[];
  location?: string;
}

export class ActionExecutor {
  // TASK OPERATIONS
  async createTask(values: Record<string, any>): Promise<TaskData> {
    console.log('Creating task with:', values);
    
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: values.title,
        description: values.description || '',
        status: values.status || 'todo',
        priority: values.priority || 'medium',
        assignee: values.assignee,
        due_date: values.due_date,
        tags: values.tags || [],
      }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to create task');
    }
    
    return response.json();
  }

  async updateTask(taskId: number, values: Record<string, any>): Promise<TaskData> {
    console.log(`Updating task ${taskId} with:`, values);
    
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    
    if (!response.ok) {
      throw new Error('Failed to update task');
    }
    
    return response.json();
  }

  async deleteTask(taskId: number): Promise<void> {
    console.log(`Deleting task ${taskId}`);
    
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete task');
    }
  }

  async bulkUpdateTasks(filter: Record<string, any>, updates: Record<string, any>): Promise<any> {
    console.log('Bulk updating tasks:', { filter, updates });
    
    const response = await fetch('/api/tasks/bulk-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filter, updates }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to bulk update tasks');
    }
    
    return response.json();
  }

  // MEETING OPERATIONS
  async createMeeting(values: Record<string, any>): Promise<MeetingData> {
    console.log('Creating meeting with:', values);
    
    const response = await fetch('/api/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: values.title,
        date: values.date,
        time: values.time,
        duration: values.duration || 60,
        attendees: values.attendees || [],
        location: values.location,
      }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to create meeting');
    }
    
    return response.json();
  }

  async updateMeeting(meetingId: number, values: Record<string, any>): Promise<MeetingData> {
    console.log(`Updating meeting ${meetingId} with:`, values);
    
    const response = await fetch(`/api/meetings/${meetingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    
    if (!response.ok) {
      throw new Error('Failed to update meeting');
    }
    
    return response.json();
  }

  // DOCUMENT OPERATIONS
  async uploadDocument(values: Record<string, any>): Promise<any> {
    console.log('Uploading document:', values);
    
    // Trigger file picker
    window.dispatchEvent(new CustomEvent('open-file-upload', {
      detail: { folder: values.folder, tags: values.tags }
    }));
    
    return { message: 'File picker opened', folder: values.folder };
  }

  async searchTasks(query: string): Promise<TaskData[]> {
    console.log('Searching tasks:', query);
    
    const response = await fetch(`/api/tasks/search?q=${encodeURIComponent(query)}`);
    
    if (!response.ok) {
      throw new Error('Failed to search tasks');
    }
    
    return response.json();
  }

  // MAIN EXECUTOR
  async execute(llamaResponse: LlamaResponse): Promise<any> {
    const { intent, entity, values, operation, action } = llamaResponse;

    console.log('🤖 Executing:', { intent, entity, values, operation, action });

    // CREATE operations
    if (intent === 'create') {
      if (!values) {
        throw new Error('No values provided for create operation');
      }

      switch (entity) {
        case 'task':
          return this.createTask(values);
        case 'meeting':
          return this.createMeeting(values);
        default:
          throw new Error(`Unknown entity for create: ${entity}`);
      }
    }

    // UPDATE operations
    if (intent === 'update') {
      if (!values) {
        throw new Error('No values provided for update operation');
      }

      // Bulk update
      if (operation === 'bulk') {
        const { filter, ...updates } = values;
        return this.bulkUpdateTasks(filter || {}, updates);
      }

      // Single update
      const id = Number(values.id);
      if (!id || Number.isNaN(id)) {
        throw new Error('ID required for update operation');
      }

      const { id: _, ...updateData } = values;

      switch (entity) {
        case 'task':
          return this.updateTask(id, updateData);
        case 'meeting':
          return this.updateMeeting(id, updateData);
        default:
          throw new Error(`Unknown entity for update: ${entity}`);
      }
    }

    // DELETE operations
    if (intent === 'delete') {
      const id = Number(values?.id);
      if (!id || Number.isNaN(id)) {
        throw new Error('ID required for delete operation');
      }

      switch (entity) {
        case 'task':
          return this.deleteTask(id);
        default:
          throw new Error(`Unknown entity for delete: ${entity}`);
      }
    }

    // SEARCH operations
    if (intent === 'search') {
      const query = values?.query;
      if (!query) {
        throw new Error('Query required for search');
      }

      switch (entity) {
        case 'task':
          return this.searchTasks(query);
        default:
          throw new Error(`Unknown entity for search: ${entity}`);
      }
    }

    // UPLOAD operations
    if (intent === 'upload') {
      return this.uploadDocument(values || {});
    }

    throw new Error(`Unknown intent: ${intent}`);
  }
}