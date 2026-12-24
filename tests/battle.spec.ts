import { expect, test, type Page } from '@playwright/test';

async function startBattle(page: Page, team: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Spielen' }).click();
  await page.getByRole('button', { name: team }).click();
  await page.getByRole('button', { name: 'Tempo x2' }).click();
  return errors;
}

for (const team of ['Kanalbrut', 'Verlorene Kompanie']) {
  test(`ein ganzer Kampf mit ${team} läuft bis zum Ergebnis`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors = await startBattle(page, team);
    const battle = page.locator('.battle');
    const again = page.getByRole('button', { name: 'Nochmal' });

    for (let turn = 0; turn < 80; turn++) {
      await expect(battle).toHaveAttribute('data-phase', /player|over/, { timeout: 20_000 });
      if ((await battle.getAttribute('data-phase')) === 'over') break;
      // Special nutzen, sobald er bereit ist, sonst Basisangriff.
      const special = page.locator('[data-kind="special"]');
      if (await special.isEnabled()) await special.click();
      if ((await battle.getAttribute('data-phase')) !== 'player') continue; // wirkte sofort
      const target = page.locator('.fighter.target').first();
      if (await target.count()) await target.click();
      else await page.locator('[data-kind="swap"]').click();
      await expect(battle).not.toHaveAttribute('data-phase', 'player');
    }

    await expect(again).toBeVisible();
    await again.click();
    await expect(page.locator('.round')).toHaveText('Runde 1');
    expect(errors).toEqual([]);
  });
}

test('alles Wichtige ist sichtbar, groß genug und lässt sich treffen', async ({ page }) => {
  await startBattle(page, 'Kanalbrut');
  await expect(page.locator('.battle')).toHaveAttribute('data-phase', 'player', { timeout: 20_000 });
  for (const button of await page.locator('.battle button:visible').all()) {
    await expect(button).toBeInViewport({ ratio: 0.99 });
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.9);
  }
  // Jeder Zombie lässt sich in der Mitte seiner Figur antippen, keiner verdeckt den anderen.
  for (const fighter of await page.locator('.fighter').all()) await fighter.click({ trial: true });

  await page.getByRole('button', { name: 'Regeln' }).click();
  await expect(page.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Aufgeben' }).click();
  await expect(page.getByRole('heading', { name: 'Wähle deine Bande' })).toBeVisible();
});
