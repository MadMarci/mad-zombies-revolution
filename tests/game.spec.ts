import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, save?: object): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => void (r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)));
  if (save) {
    await page.addInitScript((data) => {
      // Nur beim ersten Laden, damit ein Neuladen den echten Spielstand zeigt.
      localStorage['mad-zombies-spielstand'] ??= JSON.stringify(data);
    }, save);
  }
  await page.goto('/');
  await page.getByRole('button', { name: 'Spielen' }).click();
  return errors;
}

async function startLevel(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Kämpfen' }).click();
  await page.getByRole('button', { name }).click();
  await expect(page.locator('.battle')).toHaveAttribute('data-phase', 'setup');
  await expect(page.locator('[data-card]')).toHaveCount(5);
}

test('Start auf der Basis, Deck und Level lassen sich öffnen', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('button', { name: 'Gruft' })).toBeVisible();
  await page.getByRole('button', { name: 'Gruft' }).click();
  await expect(page.getByRole('heading', { name: 'Dein Deck' })).toBeVisible();
  await expect(page.locator('.card.locked')).toHaveCount(6);
  await page.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Kämpfen' }).click();
  await expect(page.locator('.level:enabled')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Karte ziehen, Karte anklicken und Zombie zurücknehmen', async ({ page }) => {
  const errors = await open(page);
  await startLevel(page, 'Das Massengrab');
  await page.waitForTimeout(1500); // Kamerafahrt abwarten

  for (const button of await page.locator('.battle button:visible').all()) {
    await expect(button).toBeInViewport({ ratio: 0.95 });
  }
  const from = (await page.locator('[data-card="1"]').boundingBox())!;
  const to = (await page.locator('[data-tile="1-3"]').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('[data-card]')).toHaveCount(4);

  await page.locator('[data-card="0"]').click();
  await page.locator('[data-tile="3-0"]').click();
  await expect(page.locator('[data-card]')).toHaveCount(3);
  await page.locator('[data-tile="3-0"]').click();
  await expect(page.locator('[data-card]')).toHaveCount(4);

  await page.getByRole('button', { name: 'Rückzug' }).click();
  await expect(page.getByRole('button', { name: 'Kämpfen' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('ganzer Kampf: Sieg bringt einen neuen Zombie, der gespeichert bleibt', async ({ page }) => {
  // Starkes Deck gegen Level 1, damit der Ausgang feststeht.
  const errors = await open(page, {
    cleared: 0,
    collection: ['schlurfer', 'schlammwanst', 'siffer', 'knochenschuetze'],
    deck: { schlammwanst: 5, siffer: 5, knochenschuetze: 5 },
  });
  await startLevel(page, 'Das Massengrab');
  await page.getByRole('button', { name: 'Tempo x2' }).click();
  await page.getByRole('button', { name: 'Automatisch' }).click();
  await expect(page.locator('[data-card]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Kampf starten' }).click();

  const result = page.locator('.result');
  const free = page.locator('[data-tile="3-0"], [data-tile="3-4"], [data-tile="2-0"], [data-tile="2-4"]');
  for (let i = 0; !(await result.isVisible()) && i < 200; i++) {
    if (await page.locator('[data-card]').count()) {
      await free.nth(i % 4).click({ timeout: 2000 }).catch(() => {}); // Kampf kann gerade enden
    }
    await page.waitForTimeout(400);
  }
  await expect(result.getByRole('heading', { name: 'Sieg!' })).toBeVisible();
  await expect(result).toContainText('Grabenbrecher schließt sich dir an');
  await page.getByRole('button', { name: 'Zur Basis' }).click();

  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.locator('.status')).toContainText('1 von 6 Leveln, 5 von 7 Zombies');
  expect(errors).toEqual([]);
});
