// src/services/llama-service.ts

export interface LlamaResponse {
  intent: string;
  parameters?: Record<string, any>;
  route?: string;
  action?: string;
  entity?: string;
  values?: Record<string, any> & { id?: string; title?: string };
  operation?: string;
  confidence?: number;
}

export class LlamaService {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:11434') {
    this.baseUrl = baseUrl;
  }

  async processCommand(userInput: string, currentPath?: string): Promise<LlamaResponse> {
    // If caller didn't pass a currentPath, try to derive it from the browser location (when available)
    const resolvedPath = (currentPath && typeof currentPath === 'string' && currentPath.trim() !== '')
      ? currentPath
      : (typeof window !== 'undefined' && window.location && typeof window.location.pathname === 'string')
        ? window.location.pathname
        : '/membre';

    // Determine role prefix from resolvedPath (eg. /membre, /chefprojet, /admin)
    const allowedPrefixes = new Set(['/membre', '/chefprojet', '/admin']);
    const parts = resolvedPath.split('/').filter(Boolean);
    const rolePrefix = parts.length > 0 ? `/${parts[0]}` : '/membre';
    const prefix = allowedPrefixes.has(rolePrefix) ? rolePrefix : '/membre';

    // Build a list of role-prefixed routes so the model knows the correct base
    const routeSuffixes = [
      '',
      '/tasks',
      '/documents',
      '/meetings',
      '/calendar',
      '/invitations',
      '/profile',
      '/scrumboard',
      '/team',
      '/projects',
      '/milestones',
      '/events'
    ];

    const availableRoutes = routeSuffixes.map(s => `${prefix}${s}`);

    const systemPrompt = `You are a navigation and task assistant for a web application. The user is currently in the '${prefix}' area and routes should use that prefix unless the user explicitly asks for a different area (for example: 'go to admin calendar' or 'open member tasks').\n\n` +
      `Available routes for this user role (prefix '${prefix}'):\n` +
      availableRoutes.map(r => `- ${r}`).join('\n') +
      `\n\nAvailable actions:\n- navigate: go to a specific route (the model MUST return a route that starts with the user's current prefix unless the user requested another role)\n- refresh: reload the page\n- back: go back in history\n- forward: go forward in history\n- create_task: create a new task\n- create_meeting: create a new meeting\n- search: search for something\n\nImportant: Analyze the user's command and respond ONLY with a JSON object in this exact format (and nothing else):\n{\n  "intent": "navigate|action|create|search|unknown",\n  "route": "/chefprojet/tasks" (if navigation — prefer the user's role prefix),\n  "action": "refresh|back|forward|create_task|etc",\n  "parameters": {"key": "value"},\n  "confidence": 0.95\n}\n\nUser command: "${userInput}"\n\nRespond with JSON only, no explanation:`;

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama3.1',
          prompt: systemPrompt,
          stream: false,
          format: 'json',
        }),
      });

      if (!response.ok) {
        throw new Error(`Llama API error: ${response.statusText}`);
      }

      const data = await response.json();

      // data.response is expected to be a JSON string. Attempt safe parse.
      let parsedResponse: any;
      try {
        parsedResponse = typeof data.response === 'string' ? JSON.parse(data.response) : data.response;
      } catch (_e) {
        // If parsing fails, try to extract a JSON substring (best effort)
        const text = typeof data.response === 'string' ? data.response : JSON.stringify(data);
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
          try {
            parsedResponse = JSON.parse(text.slice(start, end + 1));
          } catch (_err) {
            throw new Error('Could not parse Llama response as JSON');
          }
        } else {
          throw new Error('Malformed Llama response');
        }
      }

      // Normalize route: if returned route is relative or missing prefix, add user's role prefix
      if (parsedResponse && parsedResponse.route && typeof parsedResponse.route === 'string') {
        const routeStr: string = parsedResponse.route;
        if (routeStr.startsWith('/')) {
          // If it starts with a known role (eg. /chefprojet) keep it. Otherwise, if it starts with a suffix like '/tasks', prepend prefix
          const firstSegment = `/${routeStr.split('/').filter(Boolean)[0] || ''}`;
          if (!allowedPrefixes.has(firstSegment)) {
            parsedResponse.route = `${prefix}${routeStr}`.replace(/\/+/g, '/');
          }
        } else {
          // non-leading slash, treat as suffix
          parsedResponse.route = `${prefix}/${routeStr}`.replace(/\/+/g, '/');
        }
      }

      return parsedResponse as LlamaResponse;
    } catch (error) {
      console.error('Error calling Llama:', error);
      throw error;
    }
  }

  // Alternative: Streaming response for real-time feedback
  async processCommandStream(
    userInput: string,
    onChunk: (chunk: string) => void,
    currentPath?: string
  ): Promise<LlamaResponse> {
    // Resolve current path same as in processCommand
    const resolvedPath = (currentPath && typeof currentPath === 'string' && currentPath.trim() !== '')
      ? currentPath
      : (typeof window !== 'undefined' && window.location && typeof window.location.pathname === 'string')
        ? window.location.pathname
        : '/membre';

    const allowedPrefixes = new Set(['/membre', '/chefprojet', '/admin']);
    const parts = resolvedPath.split('/').filter(Boolean);
    const rolePrefix = parts.length > 0 ? `/${parts[0]}` : '/membre';
    const prefix = allowedPrefixes.has(rolePrefix) ? rolePrefix : '/membre';

    const routeSuffixes = [
      '',
      '/tasks',
      '/documents',
      '/meetings',
      '/calendar',
      '/invitations',
      '/profile',
      '/scrumboard',
      '/team',
      '/projects',
      '/milestones',
      '/events'
    ];

    const availableRoutes = routeSuffixes.map(s => `${prefix}${s}`);

    const systemPrompt = `You are a navigation and task assistant for a web application. The user is currently in the '${prefix}' area and routes should use that prefix unless the user explicitly asks for a different area.\n\n` +
      `Available routes for this user role (prefix '${prefix}'):\n` +
      availableRoutes.map(r => `- ${r}`).join('\n') +
      `\n\nAvailable actions:\n- navigate: go to a specific route\n- refresh\n- back\n- forward\n- create_task\n- create_meeting\n- search\n\nImportant: Respond with JSON only.`;

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama3.1',
          prompt: systemPrompt,
          stream: true,
          format: 'json',
        }),
      });

      if (!response.ok) {
        throw new Error(`Llama API error (stream): ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const json = JSON.parse(line);
              if (json.response) {
                fullResponse += json.response;
                onChunk(json.response);
              }
            } catch (_e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

      // Attempt to parse final accumulated JSON (same robust parsing as processCommand)
      let parsedResponse: any;
      try {
        parsedResponse = typeof fullResponse === 'string' ? JSON.parse(fullResponse) : fullResponse;
      } catch (_e) {
        const text = typeof fullResponse === 'string' ? fullResponse : JSON.stringify(fullResponse);
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
          try {
            parsedResponse = JSON.parse(text.slice(start, end + 1));
          } catch (_err) {
            throw new Error('Could not parse streamed Llama response as JSON');
          }
        } else {
          throw new Error('Malformed streamed Llama response');
        }
      }

      // Normalize route as in processCommand
      if (parsedResponse && parsedResponse.route && typeof parsedResponse.route === 'string') {
        const routeStr: string = parsedResponse.route;
        if (routeStr.startsWith('/')) {
          const firstSegment = `/${routeStr.split('/').filter(Boolean)[0] || ''}`;
          if (!allowedPrefixes.has(firstSegment)) {
            parsedResponse.route = `${prefix}${routeStr}`.replace(/\/+/g, '/');
          }
        } else {
          parsedResponse.route = `${prefix}/${routeStr}`.replace(/\/+/g, '/');
        }
      }

      return parsedResponse as LlamaResponse;
    } catch (error) {
      console.error('Error streaming from Llama:', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch (error) {
      console.error('Cannot connect to Llama:', error);
      return false;
    }
  }
}
