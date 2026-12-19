import { expect, test } from '@playwright/test';
import { signIn } from './auth';

test('sign-in survives closing the tab and sign-out clears the saved session', async ({ context, page }) => {
  await signIn(page);
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(reopened.getByRole('heading', { name: 'My recipes' })).toBeVisible();

  await reopened.getByRole('button', { name: 'Sign out' }).click();
  await expect(reopened).toHaveURL(/\/auth\/login$/);
  await reopened.close();

  const signedOut = await context.newPage();
  await signedOut.goto('/');
  await expect(signedOut).toHaveURL(/\/auth\/login$/);
});
