import { AuthError, AuthSessionMissingError } from '@supabase/supabase-js';
import { beforeEach, expect, test, vi } from 'vitest';
import { allowedUser, signIn } from './session.client';
import { supabase } from './supabase.client';

vi.mock('./supabase.client', () => ({
  userId: 'local-user',
  supabase: { auth: { getUser: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn() } },
}));

beforeEach(() => vi.resetAllMocks());

const credentials = { email: 'dev@recipier.test', password: 'local-only' };

function loginForm() {
  const form = new FormData();
  form.set('email', ` ${credentials.email} `);
  form.set('password', credentials.password);
  return form;
}

test('a missing session leaves the browser signed out', async () => {
  vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: null }, error: new AuthSessionMissingError() });
  await expect(allowedUser()).resolves.toBeNull();
});

test('reports session verification failures', async () => {
  vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: null }, error: new AuthError('offline') });
  await expect(allowedUser()).rejects.toThrow('Could not verify your session');
});

test('signs out an account that is not allowed', async () => {
  vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: { id: 'other' } }, error: null } as never);
  await expect(allowedUser()).rejects.toThrow('This account is not allowed');
  expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
});

test('submitting credentials signs in and verifies the user', async () => {
  vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ error: null } as never);
  vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: { id: 'local-user' } }, error: null } as never);
  await signIn(loginForm());
  expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith(credentials);
  expect(supabase.auth.getUser).toHaveBeenCalledOnce();
});

test('a rejected login does not proceed to session verification', async () => {
  vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ error: new Error('invalid credentials') } as never);
  await expect(signIn(loginForm())).rejects.toThrow('Sign-in failed');
  expect(supabase.auth.getUser).not.toHaveBeenCalled();
});
