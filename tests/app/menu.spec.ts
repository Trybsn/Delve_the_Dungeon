import { expect, test } from '@playwright/test';

test('opens the main menu', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByRole('heading', { name: 'Delve the Dungeon' })).toBeVisible();
});

test('the class page fits on a small phone, and shows the Special of the selected class', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('new');
  const start = page.locator('.start');
  const before = await start.boundingBox();
  for (const [name, special] of [
    ['Knight', 'Retaliate'],
    ['Mage', 'Arcane Blast'],
    ['Rogue', 'Backstab'],
  ]) {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await expect(page.locator('.specials .shown')).toContainText(special);
    await expect(page.locator('.specials p:visible')).toHaveCount(1);
    await expect(start).toHaveText(`Start as ${name}`);
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(await start.boundingBox()).toEqual(before);
  }
});

test('the back arrow returns to the menu', async ({ page }) => {
  for (const name of ['New run', 'Best results', 'Credits']) {
    await page.goto('menu');
    await page.getByRole('button', { name }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/menu$/);
  }
});
