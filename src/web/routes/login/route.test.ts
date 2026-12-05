import type { User } from '@supabase/supabase-js';
import { beforeEach, expect, test, vi } from 'vitest';
import { allowedUser, signIn } from '../../lib/auth/session.client';
import { clientLoader } from './route';

vi.mock('../../lib/auth/session.client', () => ({ allowedUser: vi.fn(), signIn: vi.fn() }));

const request = new Request('http://127.0.0.1:5174/auth/login');

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(allowedUser).mockResolvedValue(null);
});

test('shows the sign-in form by default', async () => {
  expect(await clientLoader({ request })).toEqual({});
  expect(signIn).not.toHaveBeenCalled();
});

test('redirects an existing session without signing in again', async () => {
  const request = new Request('http://127.0.0.1:5174/auth/login?authorization_id=example');
  vi.mocked(allowedUser).mockResolvedValue({ id: 'user' } as User);

  const response = await clientLoader({ request });
  expect(response).toBeInstanceOf(Response);
  expect((response as Response).headers.get('Location')).toBe('/auth/connect?authorization_id=example');
  expect(signIn).not.toHaveBeenCalled();
});
