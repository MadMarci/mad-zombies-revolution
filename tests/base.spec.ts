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
  const sign = (id: string) => page.locator(`[data-sign="${id}"]`);
  const dialog = page.getByRole('dialog');
  const close = () => page.getByRole('button', { name: 'Schließen' }).click();
  await expect(sign('krieger')).toContainText('2 wachsen');
  await expect(sign('tank')).toContainText('Verschüttet');

  // Alle Schilder sind frei klickbar, auch am Handy.
  for (const id of ['gruft', 'grube', 'krieger', 'tank', 'gift', 'spezial']) {
    await sign(id).click();
    await expect(dialog).toBeVisible();
    await close();
  }

  await page.getByRole('button', { name: 'Testhilfe' }).click();
  await page.getByRole('button', { name: '8 Stunden vorspulen' }).click();
  await page.getByRole('button', { name: '1000 Gammelfleisch' }).click();
  await page.getByRole('button', { name: '1000 Gammelfleisch' }).click();
  await close();
  await expect(sign('krieger')).toContainText('Stufe 1');
  await page.locator('[data-harvest]').click();
  await expect(page.locator('.status .meat')).toContainText('2240');

  await sign('krieger').click();
  await expect(dialog.locator('[data-build]')).toBeDisabled();
  await expect(dialog.getByRole('button', { name: 'Berserker' })).toBeDisabled();
  await close();
  await sign('gruft').click();
  await dialog.locator('[data-build]').click();
  await close();
  await sign('krieger').click();
  await dialog.locator('[data-build]').click();
  await dialog.getByRole('button', { name: 'Berserker' }).click();
  await expect(dialog.locator('.path.taken')).toContainText('Berserker');
  await close();
  await expect(page.locator('.status .meat')).toContainText('640');

  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(sign('gruft')).toContainText('Stufe 2');
  await sign('krieger').click();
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
  await expect(page.locator('.absent')).toContainText('Ein Zombie');
  await expect(page.getByRole('button', { name: 'In den Kampf' })).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Übersicht' }).click();
  await page.getByRole('button', { name: 'Zur Basis' }).click();
  await expect(page.locator('.sign.busy')).toContainText('1 wächst');
  expect(errors).toEqual([]);
});
