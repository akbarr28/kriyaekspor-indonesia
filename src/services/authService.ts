import { clearUserScopedCache } from '../db/database';
import type { UserAccount } from '../types';
import { ApiError, apiRequest, getAuthToken, setAuthToken } from './apiClient';
import { pullSnapshotFromServer } from './syncService';

const USER_CACHE_KEY = 'kriyaekspor_auth_user';

export function getCachedUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserAccount;
  } catch {
    return null;
  }
}

function setCachedUser(user: UserAccount | null): void {
  if (user) {
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_CACHE_KEY);
  }
}

export async function loginWithCredentials(email: string, password: string): Promise<UserAccount> {
  const resp = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  setAuthToken(resp.token);
  setCachedUser(resp.user);
  await pullSnapshotFromServer();
  return resp.user;
}

/**
 * Restores session on app startup.
 * - If online & token valid: returns fresh server user.
 * - If online & server rejects 401: clears session and returns null.
 * - If offline / server unreachable & cached user exists: allows offline work with cached session.
 */
export async function restoreSession(): Promise<{
  user: UserAccount | null;
  serverReachable: boolean;
}> {
  const token = getAuthToken();
  const cached = getCachedUser();
  if (!token) {
    setCachedUser(null);
    return { user: null, serverReachable: navigator.onLine };
  }

  try {
    const resp = await apiRequest<{ user: UserAccount }>('/api/auth/me');
    setCachedUser(resp.user);
    await pullSnapshotFromServer();
    return { user: resp.user, serverReachable: true };
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      setAuthToken(null);
      setCachedUser(null);
      await clearUserScopedCache(false);
      return { user: null, serverReachable: true };
    }
    // Network/offline error -> preserve cached session so field artisans can keep working offline
    return { user: cached, serverReachable: false };
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // Best-effort server logout; still clear local credentials if offline
  } finally {
    setAuthToken(null);
    setCachedUser(null);
    // Clear user-scoped local cache on logout (always wipes Tier-3 HPP & Audit logs)
    await clearUserScopedCache(true);
  }
}
