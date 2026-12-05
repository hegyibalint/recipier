import { expect, test, vi } from 'vitest';
import { localUser } from '../../../supabase/local-data';
import { signIn } from '../../lib/auth/session.client';
import { tryAutoLogin } from './auto-login.local';

vi.mock('../../lib/auth/session.client', () => ({ signIn: vi.fn() }));

test('auto-login signs in with the seeded local account', async () => {
  await expect(tryAutoLogin()).resolves.toBe(true);
  expect([...vi.mocked(signIn).mock.calls[0][0]]).toEqual([
    ['email', localUser.email],
    ['password', localUser.password],
  ]);
});
