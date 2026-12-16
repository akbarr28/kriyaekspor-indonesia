const TOKEN_KEY = 'kriyaekspor_auth_token';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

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

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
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
    headers: buildHeaders(
      options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined
    ),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let message = `Permintaan gagal (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(message, res.status);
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
    let message = `Unggahan gagal (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore
    }
    throw new ApiError(message, res.status);
  }

  return res.json() as Promise<UploadResult>;
}
