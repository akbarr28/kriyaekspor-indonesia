const TOKEN_KEY = 'kriyaekspor_auth_token';
const ACTIVE_USER_ID_KEY = 'kriyaekspor_active_user_id';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function setActiveUserHeaderId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(ACTIVE_USER_ID_KEY, userId);
  } else {
    localStorage.removeItem(ACTIVE_USER_ID_KEY);
  }
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = getAuthToken();
  const userId = localStorage.getItem(ACTIVE_USER_ID_KEY);
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (userId) headers['x-user-id'] = userId;
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
  } = {}
): Promise<T> {
  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers: buildHeaders(options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export interface UploadResult {
  url: string;
  filename: string;
  stored_filename: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
}

export async function uploadFileToServer(
  file: File,
  category: 'docs' | 'qc' | 'thumbnails' | 'blueprints'
): Promise<UploadResult> {
  const form = new FormData();
  form.append('file', file);

  const res = await fetch(`/api/uploads?category=${encodeURIComponent(category)}`, {
    method: 'POST',
    headers: buildHeaders(),
    body: form,
  });

  if (!res.ok) {
    let message = `Upload gagal (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  return res.json() as Promise<UploadResult>;
}
