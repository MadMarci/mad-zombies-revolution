import { expect, test } from 'vitest';
import { createScreenManager } from './screen-manager';

test('zeigt die gewählte Ansicht und lässt Ansichten weiterschalten', () => {
  const shown: unknown[] = [];
  const container = { replaceChildren: (...nodes: unknown[]) => void shown.push(...nodes) };
  const a = { id: 'a' } as unknown as Node;
  const b = { id: 'b' } as unknown as Node;
  let next = () => {};

  const manager = createScreenManager<'a' | 'b'>(container, {
    a: (go) => {
      next = () => go('b');
      return a;
    },
    b: () => b,
  });

  manager.go('a');
  next();
  expect(shown).toEqual([a, b]);
});
