import { expect, test } from '@playwright/test';

test('opens the main menu', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByRole('heading', { name: 'Rogue Game' })).toBeVisible();
});
