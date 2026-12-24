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
  await page.getByRole('button', { name: 'In den Kampf' }).click();
  await expect(page.locator('.battle')).toHaveAttribute('data-phase', 'setup');
  await expect(page.locator('[data-card]')).toHaveCount(5);
}

test('Start auf der Basis, Deck und Karte lassen sich öffnen', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('button', { name: 'Hauptgruft' }).click();
  await page.getByRole('button', { name: 'Decks und Sammlung' }).click();
  await expect(page.getByRole('heading', { name: 'Decks' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Schlurfer' })).toBeVisible();
  await expect(page.locator('.unit-tile.locked').first()).toContainText('Unbekannt');
  await page.getByRole('button', { name: 'Schließen' }).click();
  await page.getByRole('button', { name: 'Kämpfen' }).click();
  await expect(page.locator('.circle.open')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Karte: Level zeigt Zeiten und Särge, Gesperrtes bleibt zu, Ziehen verschiebt', async ({ page }) => {
  const errors = await open(page, {
    records: { massengrab: 33, schuetzengraben: 40, abwasserkanal: null },
    collection: ['schlurfer', 'grabenbrecher', 'schlammwanst', 'siffer'],
    deck: { grabenbrecher: 4, schlammwanst: 4, siffer: 4 },
  });
  await page.getByRole('button', { name: 'Kämpfen' }).click();
  // Nach dem Tutorial gehen fünf Wege ab, und alle Gebiete sind spielbar.
  await expect(page.locator('.circle.gate')).toHaveCount(5);
  await expect(page.locator('.circle.gate.ready')).toHaveCount(5);
  await expect(page.locator('[data-spot="massengrab"]')).toContainText('Bestzeit 0:33');

  const dialog = page.getByRole('dialog');

  await page.locator('[data-spot="kompanie"] .circle').click();
  await expect(page.getByRole('heading', { name: 'Das Sperrgebiet' })).toBeVisible();
  const spot = page.locator('[data-spot="glockenturm"] .circle');
  await spot.click();
  await expect(dialog.locator('.coffins li')).toHaveCount(3);
  await expect(dialog.locator('.coffins .blood')).toContainText('unter 0:28');
  await expect(dialog.locator('.coffins .wood')).toBeInViewport({ ratio: 0.95 });
  await expect(dialog.getByRole('button', { name: 'In den Kampf' })).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('button', { name: 'Schließen' }).click();

  await page.locator('[data-spot="kompanie-2"] .circle').click();
  await expect(dialog.getByRole('button', { name: 'Schaff zuerst: Der Glockenturm' })).toBeDisabled();
  await page.getByRole('button', { name: 'Schließen' }).click();

  // Ziehen direkt auf einem Kreis verschiebt die Karte und öffnet nichts.
  const before = (await spot.boundingBox())!;
  const [x, y] = [before.x + before.width / 2, before.y + before.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 150, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await spot.boundingBox())!.x).toBeLessThan(before.x - 60);
  await expect(dialog).toHaveCount(0);

  // Fünf Etappen zu zehn Leveln, am Ende der letzten steht der Boss.
  await page.getByRole('button', { name: 'Etappe 5' }).click();
  await expect(page.locator('[data-spot="kompanie-50"]')).toContainText('Level 50');
  await expect(page.locator('[data-spot="boss"]')).toContainText('Oberst Rost');

  await page.getByRole('button', { name: 'Übersicht' }).click();
  await page.getByRole('button', { name: 'Zur Basis' }).click();
  await expect(page.locator('.status')).toBeVisible();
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
  await expect(page.locator('.slot.selected')).toHaveCount(0);

  // Gewählte Karte wieder weglegen: noch ein Klick oder Escape.
  await page.locator('[data-card="2"]').click();
  await expect(page.locator('.slot.selected')).toHaveCount(1);
  await page.locator('[data-card="2"]').click();
  await expect(page.locator('.slot.selected')).toHaveCount(0);
  await page.locator('[data-card="2"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.slot.selected')).toHaveCount(0);

  await page.getByRole('button', { name: 'Rückzug' }).click();
  await expect(page.locator('.map')).toBeVisible();
  expect(errors).toEqual([]);
});

// Eigener Test, damit die 30 Sekunden Aufstellzeit auch auf langsamen Testrechnern reichen.
test('Gesetzten Zombie umziehen und vom Feld herunterziehen', async ({ page }) => {
  const errors = await open(page);
  await startLevel(page, 'Das Massengrab');
  await page.waitForTimeout(1500); // Kamerafahrt abwarten
  await page.locator('[data-card="1"]').click();
  await page.locator('[data-tile="1-3"]').click();
  await expect(page.locator('[data-card]')).toHaveCount(4);

  const center = async (selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const dragTo = async (from: string, x: number, y: number) => {
    await page.mouse.move(...(await center(from)));
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.up();
  };
  await dragTo('[data-tile="1-3"]', ...(await center('[data-tile="2-1"]')));
  await expect(page.locator('[data-card]')).toHaveCount(4);
  await dragTo('[data-tile="2-1"]', ...(await center('.supply')));
  await expect(page.locator('[data-card]')).toHaveCount(5);

  await page.getByRole('button', { name: 'Rückzug' }).click();
  await expect(page.locator('.map')).toBeVisible();
  expect(errors).toEqual([]);
});

test('ganzer Kampf: Sieg bringt Sarg und neuen Zombie, beides bleibt gespeichert', async ({ page }) => {
  // Starkes Deck gegen Level 1, damit der Ausgang feststeht.
  const errors = await open(page, {
    cleared: 0,
    collection: ['schlurfer', 'schlammwanst', 'siffer', 'knochenschuetze'],
    deck: { schlammwanst: 5, siffer: 5, knochenschuetze: 5 },
    dry: 5, // im Sarg liegt sicher ein seltener, neuer Zombie: das vollste Fenster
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
      await page.locator('[data-card="0"]').click({ timeout: 2000 }).catch(() => {});
      await free.nth(i % 4).click({ timeout: 2000 }).catch(() => {}); // Kampf kann gerade enden
    }
    await page.waitForTimeout(400);
  }
  await expect(result.getByRole('heading', { name: 'Sieg!' })).toBeVisible();
  await result.getByRole('button', { name: /sarg öffnen/ }).click();
  await expect(result).toContainText('Grabenbrecher schließt sich dir an');
  await expect(result.locator('.loot-list')).toContainText('Neu im Deck!');
  await expect(result.getByRole('button', { name: 'Zur Karte' })).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('button', { name: 'Zur Karte' }).click();
  await expect(page.locator('[data-spot="massengrab"]')).toContainText('Bestzeit');
  await expect(page.locator('[data-spot="schuetzengraben"]')).toContainText('Neu');

  await page.reload();
  await page.getByRole('button', { name: 'Spielen' }).click();
  await expect(page.locator('.status')).toContainText(/1 von \d+ Leveln/);
  await expect(page.locator('.status .meat')).toContainText('60');
  expect(errors).toEqual([]);
});
