import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { allowedUser, signIn } from '../../lib/auth/session.client';
import { clientLoader } from './route';

vi.mock('../../lib/auth/session.client', () => ({ allowedUser: vi.fn(), signIn: vi.fn() }));

const request = new Request('http://127.0.0.1:5174/auth/login');

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(allowedUser).mockResolvedValue(null);
});
afterEach(() => vi.unstubAllEnvs());

test('shows the sign-in form by default', async () => {
  expect(await clientLoader({ request })).toEqual({});
  expect(signIn).not.toHaveBeenCalled();
});

test('signs in with the local sample account when auto-login is enabled', async () => {
  vi.stubEnv('LOCAL_LOGIN_EMAIL', 'dev@recipier.test');
  vi.stubEnv('LOCAL_LOGIN_PASSWORD', 'recipier-local-only');

  const response = await clientLoader({ request });
  expect(response).toBeInstanceOf(Response);
  expect((response as Response).headers.get('Location')).toBe('/');
  expect([...vi.mocked(signIn).mock.calls[0][0]]).toEqual([
    ['email', 'dev@recipier.test'],
    ['password', 'recipier-local-only'],
  ]);
});
