import { expect, test } from '@playwright/test';

test('opens the main menu', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByRole('heading', { name: 'Rogue Game' })).toBeVisible();
});

test('the back arrow returns to the menu', async ({ page }) => {
  for (const name of ['New run', 'Credits']) {
    await page.goto('/menu');
    await page.getByRole('button', { name }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/menu$/);
  }
});
