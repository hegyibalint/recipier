import { expect, type Page } from '@playwright/test';
import { demoUserId, supabaseOrigin } from './settings';

const user = { id: demoUserId, email: 'cook@example.test', aud: 'authenticated' };

export async function signIn(page: Page) {
  await page.context().route(`${supabaseOrigin}/auth/v1/**`, route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/auth/v1/user') return route.fulfill({ json: user });
    if (path === '/auth/v1/token') {
      return route.fulfill({ json: {
        access_token: 'browser-test-token', refresh_token: 'browser-test-refresh-token', expires_in: 3600, user,
      } });
    }
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204 });
    return route.abort();
  });
  await page.context().route(`${supabaseOrigin}/rest/v1/recipes?*`, route => route.fulfill({ json: [] }));

  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill('browser-test-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'My recipes' })).toBeVisible();
}
