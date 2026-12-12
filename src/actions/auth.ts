'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb, hashPassword, verifyPassword } from '@/lib/mongodb';
import {
  clearAdminSessionCookie,
  requireAdminAction,
  setAdminSessionCookie,
} from '@/lib/auth';

export interface LoginActionState {
  error?: string;
}

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function loginAdminAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    username: formData.get('username'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: 'Please enter both username and password.' };
  }

  const username = parsed.data.username.toLowerCase();
  const password = parsed.data.password;

  try {
    const db = await getDb();
    const admin = await db.collection('admins').findOne({ username });

    if (!admin || !admin.passwordHash || !verifyPassword(password, String(admin.passwordHash))) {
      return { error: 'Invalid admin username or password.' };
    }

    await setAdminSessionCookie({
      username: String(admin.username),
      displayName: String(admin.displayName || 'Villa Administrator'),
      role: String(admin.role || 'superadmin'),
    });
  } catch (err) {
    console.error('[loginAdminAction] Error:', err);
    return { error: 'Unable to sign in right now. Please check database connection.' };
  }

  const nextUrl = String(formData.get('next') || '/admin');
  const safeNext = nextUrl.startsWith('/admin') && !nextUrl.startsWith('/admin/login')
    ? nextUrl
    : '/admin';

  redirect(safeNext);
}

export async function logoutAdminAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect('/admin/login');
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export async function changeAdminPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminAction();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid password input.' };
  }

  const db = await getDb();
  const admin = await db.collection('admins').findOne({ username: session.username });
  if (!admin || !verifyPassword(parsed.data.currentPassword, String(admin.passwordHash))) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  await db.collection('admins').updateOne(
    { username: session.username },
    {
      $set: {
        passwordHash: hashPassword(parsed.data.newPassword),
        updatedAt: new Date().toISOString(),
      },
    }
  );

  return { ok: true };
}
