import { AuthUser, clearAuth, getToken } from './auth';
import { DatabaseSchema, TargetDbType } from './types';

function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    const clean = configured.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return 'https://automated-db.onrender.com/api';
  }
  return 'http://localhost:4000/api';
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${resolveApiBase()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      clearAuth();
    }
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: AuthUser }>('/auth/me'),

  listProjects: () => request<{ projects: import('./types').Project[] }>('/projects'),

  createProject: (payload: { name: string; prompt: string }) =>
    request<{ project: import('./types').Project }>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProject: (id: string) =>
    request<{ project: import('./types').Project }>(`/projects/${id}`),

  saveSchema: (id: string, schema: DatabaseSchema) =>
    request<{ project: import('./types').Project }>(`/projects/${id}/schema`, {
      method: 'PATCH',
      body: JSON.stringify({ schema }),
    }),

  aiEditSchema: (
    id: string,
    payload: { instruction: string; currentSchema?: DatabaseSchema }
  ) =>
    request<{ project: import('./types').Project }>(`/projects/${id}/ai-edit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteProject: (id: string) =>
    request<{ deleted: boolean }>(`/projects/${id}`, { method: 'DELETE' }),

  validateConnection: (
    projectId: string,
    payload: { dbType: TargetDbType; label: string; connectionString: string }
  ) =>
    request<{ valid: boolean; metadata?: string; error?: string }>(
      `/projects/${projectId}/connections/validate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  saveConnection: (
    projectId: string,
    payload: { dbType: TargetDbType; label: string; connectionString: string }
  ) =>
    request<{ connection: import('./types').DatabaseConnection }>(
      `/projects/${projectId}/connections`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  deleteConnection: (connectionId: string) =>
    request<{ deleted: boolean }>(`/connections/${connectionId}`, {
      method: 'DELETE',
    }),

  previewMigration: (projectId: string, dbType: TargetDbType) =>
    request<{ dbType: TargetDbType; script: string }>(
      `/projects/${projectId}/migrations/preview`,
      {
        method: 'POST',
        body: JSON.stringify({ dbType }),
      }
    ),

  applyMigration: (
    projectId: string,
    payload: { connectionId: string; confirmed: true; script?: string }
  ) =>
    request<{ migration: import('./types').MigrationRecord }>(
      `/projects/${projectId}/migrations/apply`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  listAllMigrations: () =>
    request<{ migrations: import('./types').MigrationRecord[] }>('/migrations'),
};
