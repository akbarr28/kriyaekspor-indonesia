import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { hashPassword, recordServerAudit, sqlite } from './db';

export type ServerUserRole =
  | 'PERAJIN'
  | 'DESAINER'
  | 'PEMASOK'
  | 'EKSPORTIR'
  | 'VERIFIER'
  | 'DINAS'
  | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  title: string;
  organization: string;
  role: ServerUserRole;
  location: string;
  workshop_id: string | null;
  supplier_id: string | null;
  avatar_initials: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  authToken?: string;
}

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days for offline-capable mobile field sessions

export function findUserByToken(token: string): AuthUser | null {
  const now = new Date().toISOString();
  const session = sqlite
    .prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > ?')
    .get(token, now) as { user_id: string } | undefined;

  if (!session) return null;

  const user = sqlite
    .prepare(
      `SELECT id, email, name, title, organization, role, location, workshop_id, supplier_id, avatar_initials
       FROM users WHERE id = ?`
    )
    .get(session.user_id) as AuthUser | undefined;

  return user ?? null;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    return token || null;
  }
  const queryToken = req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }
  return null;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  const user = findUserByToken(token);
  if (!user) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    return;
  }

  req.user = user;
  req.authToken = token;
  next();
}

export function requireRole(...allowedRoles: ServerUserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Akses ditolak. Peran ${req.user.role} tidak berwenang mengakses sumber daya ini.`,
      });
      return;
    }
    next();
  };
}

export function handleLogin(req: Request, res: Response): void {
  const email = String(req.body?.email || '')
    .trim()
    .toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    return;
  }

  const row = sqlite
    .prepare(
      `SELECT id, email, password_hash, name, title, organization, role, location, workshop_id, supplier_id, avatar_initials
       FROM users WHERE lower(email) = ?`
    )
    .get(email) as (AuthUser & { password_hash: string }) | undefined;

  if (!row || row.password_hash !== hashPassword(password)) {
    res.status(401).json({ error: 'Email atau kata sandi salah.' });
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  sqlite
    .prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, row.id, now.toISOString(), expiresAt);

  const user: AuthUser = {
    id: row.id,
    email: row.email,
    name: row.name,
    title: row.title,
    organization: row.organization,
    role: row.role,
    location: row.location,
    workshop_id: row.workshop_id,
    supplier_id: row.supplier_id,
    avatar_initials: row.avatar_initials,
  };

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'LOGIN',
    target_entity: 'sessions',
    target_id: user.id,
    summary: `${user.name} (${user.role}) masuk ke sistem.`,
  });

  res.json({ token, expires_at: expiresAt, user });
}

export function handleLogout(req: AuthenticatedRequest, res: Response): void {
  if (req.authToken) {
    sqlite.prepare('DELETE FROM sessions WHERE token = ?').run(req.authToken);
  }
  res.json({ ok: true });
}

export function handleGetMe(req: AuthenticatedRequest, res: Response): void {
  res.json({ user: req.user });
}
