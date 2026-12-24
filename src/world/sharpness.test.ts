import { expect, test } from 'vitest';
import { Sharpness } from './sharpness';

const STEPS = [2, 1.5, 1.25, 1];
/** Spielt `seconds` lang mit der Bildzeit, die `cost` für die jeweilige Schärfe nennt. */
function play(sharpness: Sharpness, seconds: number, cost: (ratio: number) => number): void {
  for (let t = 0; t < seconds; ) {
    const time = cost(sharpness.ratio);
    sharpness.frame(time);
    t += time;
  }
}

test('schnelles Gerät bleibt scharf', () => {
  const sharpness = new Sharpness(STEPS);
  play(sharpness, 60, () => 1 / 140);
  expect(sharpness.ratio).toBe(2);
});

test('schwache Grafik bekommt weniger Bildpunkte, bis es flüssig läuft', () => {
  const sharpness = new Sharpness(STEPS);
  play(sharpness, 10, (ratio) => 0.012 * ratio ** 2);
  expect(sharpness.ratio).toBeLessThanOrEqual(1.25);
});

test('langsam aus anderem Grund: Das Bild bleibt fast immer scharf', () => {
  const sharpness = new Sharpness(STEPS);
  let sharp = 0;
  for (let i = 0; i < 6000; i++) {
    sharpness.frame(1 / 30);
    if (sharpness.ratio === 2) sharp++;
  }
  expect(sharp / 6000).toBeGreaterThan(0.9);
});

test('nach einer langsamen Phase wird es wieder scharf', () => {
  const sharpness = new Sharpness(STEPS);
  play(sharpness, 7, (ratio) => 0.02 * ratio ** 2);
  expect(sharpness.ratio).toBe(1);
  play(sharpness, 120, () => 1 / 60);
  expect(sharpness.ratio).toBe(2);
});

test('sehr langsames Gerät ist nach wenigen Sekunden bei der gröbsten Stufe', () => {
  const sharpness = new Sharpness(STEPS);
  play(sharpness, 8, (ratio) => 0.1 * ratio ** 2);
  expect(sharpness.ratio).toBe(1);
});

test('beginnt mit der Schärfe des Bildschirms und wird feiner, wenn es flüssig läuft', () => {
  const sharpness = new Sharpness(STEPS, 1.25);
  expect(sharpness.ratio).toBe(1.25);
  play(sharpness, 10, () => 1 / 140);
  expect(sharpness.ratio).toBe(2);
});

test('feiner nur, wenn das Bild dabei flüssig bleibt', () => {
  const sharpness = new Sharpness(STEPS, 1);
  // 60 Bilder bei Schärfe 1, bei 1,25 schon deutlich weniger, aber noch keine 20 ms.
  let sharp = 0;
  for (let i = 0; i < 12000; i++) {
    sharpness.frame(sharpness.ratio === 1 ? 0.008 : 0.012);
    if (sharpness.ratio > 1) sharp++;
  }
  expect(sharp / 12000).toBeLessThan(0.05);
});
