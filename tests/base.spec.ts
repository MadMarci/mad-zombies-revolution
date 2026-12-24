import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, save: object): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((data) => {
    localStorage['mad-zombies-spielstand'] ??= JSON.stringify(data);
  }, save);
  await page.goto('/');
  await page.getByRole('button', { name: 'Spielen' }).click();
  return errors;
}

test('Basis: sammeln, ausbauen, Weg wählen, nachzüchten, alles bleibt gespeichert', async ({ page }) => {
  const errors = await open(page, {
    records: { massengrab: 20 },
    collection: ['schlurfer', 'grabenbrecher'],
    deck: { grabenbrecher: 5 },
    copies: { grabenbrecher: 2 },
    healing: { grabenbrecher: [Date.now() + 300_000, Date.now() + 400_000] },
  });
  const sign = (id: string) => page.locator(`[data-place="${id}"]`);
  const tag = (id: string) => page.locator(`[data-place="${id}"] + .tag small`);
  const dialog = page.getByRole('dialog');
  const close = () => page.getByRole('button', { name: 'Schließen' }).click();
  await expect(tag('kaserne')).toHaveText(/[34]:\d\d/);

  // Alle Schilder sind frei klickbar, auch am Handy.
  for (const id of ['kaserne', 'labor', 'grube']) {
    await sign(id).click();
    await expect(dialog).toBeVisible();
    await close();
  }

  await page.getByRole('button', { name: 'Dein Profil' }).click();
  await page.getByRole('button', { name: '+8 Stunden' }).click();
  await page.getByRole('button', { name: '+1000' }).click();
  await page.getByRole('button', { name: '+1000' }).click();
  await close();
  await expect(tag('kaserne')).toBeEmpty();
  await page.locator('[data-harvest]').click();
  await expect(page.locator('.status .meat')).toContainText('2240');

  // Erst die Kaserne ausbauen, dann im Labor den Zombie.
  const berserker = dialog.getByRole('button', { name: 'Berserker' });
  const dismiss = async () => {
    for (let open = await dialog.count(); open; open--) await dialog.last().getByRole('button', { name: 'Schließen' }).click();
  };
  const openUnit = async () => {
    await sign('labor').click();
    await dialog.getByRole('button', { name: 'Grabenbrecher' }).click();
  };
  await openUnit();
  await expect(berserker).toBeDisabled();
  await dismiss();
  await sign('kaserne').click();
  await dialog.locator('[data-build]').click();
  await close();
  await openUnit();
  await berserker.click();
  await expect(dialog.locator('.path.taken')).toContainText('Berserker');
  await dismiss();
  await expect(page.locator('.status .meat')).toContainText('1040');

  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await openUnit();
  await expect(dialog.locator('.path.taken')).toContainText('Berserker');
  expect(errors).toEqual([]);
});

test('Niederlage: Gefallene fehlen im Deck und wachsen in der Basis nach', async ({ page }) => {
  const errors = await open(page, {
    records: { massengrab: 20, schuetzengraben: 20, abwasserkanal: 20 },
    collection: ['schlurfer', 'grabenbrecher', 'schlammwanst', 'siffer', 'knochenschuetze'],
    deck: { grabenbrecher: 5, schlammwanst: 5, siffer: 5, knochenschuetze: 5 },
    upgrades: { siffer: { stage: 3, path: 'b' } },
  });
  await page.getByRole('button', { name: 'Kämpfen' }).click();
  await page.locator('[data-spot="kompanie"] .circle').click();
  await page.locator('[data-spot="glockenturm"] .circle').click();
  await page.getByRole('button', { name: 'In den Kampf' }).click();
  await page.getByRole('button', { name: 'Tempo x2' }).click();
  await page.locator('[data-card="0"]').click();
  await page.locator('[data-tile="0-2"]').click();
  await page.getByRole('button', { name: 'Kampf starten' }).click();
  const result = page.locator('.result');
  await expect(result).toContainText('Überrannt!', { timeout: 90_000 });
  await expect(result.locator('.fallen')).toContainText('1×');
  await page.getByRole('button', { name: 'Zur Karte' }).click();
  await page.locator('[data-spot="glockenturm"] .circle').click();
  await expect(page.locator('.absent')).toContainText('1 wächst');
  await expect(page.getByRole('button', { name: 'In den Kampf' })).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Übersicht' }).click();
  await page.getByRole('button', { name: 'Zur Basis' }).click();
  await expect(page.locator('.tag small:not(:empty)')).toHaveCount(1);
  expect(errors).toEqual([]);
});
