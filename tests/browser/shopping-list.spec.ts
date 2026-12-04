import { expect, test, type Page } from '@playwright/test';
import { demoUserId, supabaseOrigin } from './settings';

async function signIn(page: Page) {
  const user = { id: demoUserId, email: 'cook@example.test', aud: 'authenticated' };
  await page.route(`${supabaseOrigin}/auth/v1/**`, route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/auth/v1/user') return route.fulfill({ json: user });
    if (path === '/auth/v1/token') {
      return route.fulfill({ json: {
        access_token: 'browser-test-token', refresh_token: 'browser-test-refresh-token', expires_in: 3600, user,
      } });
    }
    return route.abort();
  });
  await page.route(`${supabaseOrigin}/rest/v1/recipes?*`, route => route.fulfill({ json: [] }));

  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill('browser-test-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'My recipes' })).toBeVisible();
}

test('editing a shopping item focuses the dialog and refreshes the list on save', async ({ page }) => {
  const id = '00000000-0000-4000-8000-000000000012';
  let item = {
    id, name: 'Ice', amount_text: null,
    description: null, original_name: null, quantities: [{ amount: 1, unit: 'bags' }],
  };
  await page.route('**/api/shopping-list', route => route.fulfill({ json: { items: [] } }));
  await page.route('**/api/shopping-list-extras', route => {
    const request = route.request();
    if (request.method() === 'GET') return route.fulfill({ json: { items: [item] } });
    if (request.method() === 'PATCH') {
      item = { ...item, ...request.postDataJSON() };
      return route.fulfill({ json: item });
    }
    return route.abort();
  });

  await signIn(page);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Shopping list' }).click();
  await page.getByRole('button', { name: 'Edit Ice' }).click();

  const dialog = page.getByRole('dialog');
  const name = dialog.locator('input[name="name"]');
  const amount = dialog.getByRole('spinbutton', { name: 'Amount' });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Ice');
  await expect(amount).toHaveValue('1');
  await name.fill('Crushed ice');
  await amount.fill('2');

  const [patch] = await Promise.all([
    page.waitForRequest(request => request.url().endsWith('/api/shopping-list-extras') && request.method() === 'PATCH'),
    dialog.getByRole('button', { name: 'Save' }).click(),
  ]);
  expect(patch.postDataJSON()).toEqual({ id, name: 'Crushed ice', quantities: [{ amount: 2, unit: 'bags' }] });
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: /updated\.$/ })).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: 'Crushed ice' });
  await expect(row).toContainText('2 bags');
  await expect(row.getByRole('button', { name: 'Edit Crushed ice' })).toBeFocused();
});
