import { expect, test } from '@playwright/test';

test('Startseite lädt und führt zur Teamwahl und zurück', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });

  await page.goto('/');
  await expect(page).toHaveTitle('Mad Zombies Revolution');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mad Zombies Revolution');
  await expect(page.getByRole('button', { name: 'Spielen' })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

  await page.getByRole('button', { name: 'Zombie antippen' }).click();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.getByRole('heading', { name: 'Wähle deine Bande' })).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  expect(errors).toEqual([]);
});
