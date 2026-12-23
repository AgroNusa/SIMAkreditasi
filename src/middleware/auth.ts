import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const BOOTSTRAP_ADMIN_EMAIL = 'andydrtpm@gmail.com';

export type ServerUserRole =
  | 'Super Admin'
  | 'Admin Prodi'
  | 'Tim Akreditasi'
  | 'Dosen/Staff'
  | 'Viewer/Pimpinan';

export interface AppUserRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  initials: string;
  unit: string;
  role: ServerUserRole;
  status: string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  appUser?: AppUserRecord;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Ir\.)\s*/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function syncAuthenticatedUser(decoded: DecodedIdToken): Promise<AppUserRecord> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const displayName = (decoded.name ?? 'Pengguna Internal Prodi').trim().slice(0, 120);
  const initials = getInitials(displayName).slice(0, 4);
  const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL && decoded.email_verified === true;
  const defaultRole: ServerUserRole = isBootstrapAdmin ? 'Super Admin' : 'Dosen/Staff';
  const defaultUnit = isBootstrapAdmin
    ? 'Administrator Sistem Prodi TI'
    : 'Program Studi Teknik Informatika';

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      if (current.email !== email && email) {
        const updated = await db
          .update(users)
          .set({ email, updatedAt: new Date() })
          .where(eq(users.uid, decoded.uid))
          .returning();
        return updated[0] as AppUserRecord;
      }
      return current as AppUserRecord;
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || 'user@informatika.ac.id',
        displayName,
        initials,
        unit: defaultUnit,
        role: defaultRole,
        status: 'Aktif',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || 'user@informatika.ac.id',
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0] as AppUserRecord;
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Gagal menyinkronkan profil pengguna.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk kembali.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token autentikasi tidak valid.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const appUser = await syncAuthenticatedUser(decoded);
    if (appUser.status !== 'Aktif') {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh administrator.' });
      return;
    }
    req.appUser = appUser;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Token sesi tidak valid atau telah kedaluwarsa.' });
  }
};

export const requireRoles = (allowedRoles: ServerUserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.appUser) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(req.appUser.role)) {
      res.status(403).json({
        error: `Akses ditolak. Peran "${req.appUser.role}" tidak memiliki kewenangan untuk aksi ini.`,
      });
      return;
    }
    next();
  };
};
