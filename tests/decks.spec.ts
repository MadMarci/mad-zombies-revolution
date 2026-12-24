import { expect, test } from '@playwright/test';

test('Decks: benennen, füllen, im Fenster aufwerten und vor dem Kampf wählen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((data) => {
    localStorage['mad-zombies-spielstand'] ??= JSON.stringify(data);
  }, {
    records: { massengrab: 20 },
    collection: ['schlurfer', 'grabenbrecher', 'siffer'],
    deck: { grabenbrecher: 4 }, // Spielstand von früher, mit nur einem Deck
    copies: { grabenbrecher: 12 },
    buildings: { gruft: 2 },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Spielen' }).click();
  const dialog = page.getByRole('dialog').last();
  const close = () => dialog.getByRole('button', { name: 'Schließen' }).click();

  await page.locator('[data-place="kaserne"]').click();
  await expect(dialog.locator('[data-slot="0"]')).toContainText('4 / 20');
  await dialog.locator('[data-slot="1"]').click();
  await dialog.getByLabel('Name des Decks').fill('<b>Gift</b>');
  await dialog.getByRole('button', { name: 'Siffer ins Deck' }).click();
  await dialog.getByRole('button', { name: 'Siffer ins Deck' }).click();
  await dialog.getByRole('button', { name: 'Siffer ins Deck' }).click();
  await dialog.getByRole('button', { name: 'Siffer rausnehmen' }).click();
  await expect(dialog.locator('[data-slot="1"]')).toContainText('<b>Gift</b>2 / 20');
  await expect(dialog.locator('[data-slot="0"]')).toContainText('4 / 20');

  await close();
  await page.locator('[data-place="labor"]').click();
  await expect(dialog.locator('.unit-tile').first()).toContainText('Bereit!');
  await dialog.getByRole('button', { name: 'Grabenbrecher' }).click();
  await dialog.getByRole('button', { name: 'Berserker' }).click();
  await expect(dialog.locator('.path.taken')).toContainText('Berserker');
  await close();
  await expect(dialog.locator('.unit-tile.offer')).toHaveCount(0);
  await expect(dialog).toContainText('Berserker');
  await close();

  await page.getByRole('button', { name: 'Kämpfen' }).click();
  await page.locator('[data-spot="schuetzengraben"] .circle').click();
  const select = dialog.getByLabel('Dein Deck');
  await expect(select.locator('option')).toHaveText(['Deck 1', '<b>Gift</b>']);
  await expect(select).toHaveValue('1');
  await select.selectOption('0');
  await dialog.getByRole('button', { name: 'Deck ändern' }).click();
  await dialog.getByRole('button', { name: 'Grabenbrecher ins Deck' }).click();
  await close();
  await expect(dialog.getByRole('button', { name: 'In den Kampf' })).toBeInViewport({ ratio: 0.95 });
  await dialog.getByRole('button', { name: 'In den Kampf' }).click();
  await expect(page.locator('.battle')).toHaveAttribute('data-phase', 'setup');

  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.locator('[data-place="kaserne"]').click();
  await expect(dialog.locator('[data-slot="0"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('[data-slot="0"]')).toContainText('5 / 20');
  await expect(dialog.locator('[data-slot="1"]')).toContainText('2 / 20');

  // Alles löschen geht erst beim zweiten Klick.
  await close();
  await page.getByRole('button', { name: 'Dein Profil' }).click();
  await dialog.getByRole('button', { name: 'Neu anfangen' }).click();
  await dialog.getByRole('button', { name: 'Wirklich alles löschen?' }).click();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.locator('[data-place="kaserne"]').click();
  await expect(dialog.locator('[data-slot="0"]')).toContainText('leer');
  expect(errors).toEqual([]);
});
