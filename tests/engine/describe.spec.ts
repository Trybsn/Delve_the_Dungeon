import { describe, expect, test } from 'vitest';

import { ENEMIES } from '@/content/enemies';
import { describeMove } from '@/engine';

const moves = Object.values(ENEMIES).flatMap(({ pattern }) => pattern);

describe('enemy moves', () => {
  test('an attack is explained with its damage', () => {
    expect(describeMove({ name: 'Slam', type: 'attack', damage: 6 }, 9)).toBe('Deals 9 damage.');
    const guard = { name: 'Harden', type: 'guard', percent: 50 } as const;
    expect(describeMove(guard)).toBe('Takes less damage during your next turn.');
    expect(describeMove(guard, 0, true)).toBe('Takes more damage during your next turn.');
    expect(describeMove({ name: 'Drain Bite', type: 'attack', damage: 5, drainPercent: 50 }, 5)).toBe(
      'Deals 5 damage and heals for 50% of the damage you take.',
    );
    const status = { damage: 2, turns: 3 };
    expect(describeMove({ name: 'Venom Bite', type: 'attack', damage: 5, poison: status }, 5)).toBe(
      'Deals 5 damage and applies Poison.',
    );
    expect(describeMove({ name: 'Ember Breath', type: 'attack', damage: 5, burn: status }, 5)).toBe(
      'Deals 5 damage and applies Burn.',
    );
  });

  test('explanations contain only the effect', () => {
    for (const move of moves) expect(describeMove(move, 1)).not.toContain(`${move.name}:`);
  });

  test('every enemy has its own attacks', () => {
    const owners = new Map<string, string>();
    for (const [enemy, { pattern }] of Object.entries(ENEMIES)) {
      for (const { name, type } of pattern) {
        if (type !== 'attack') continue;
        expect(name).not.toMatch(/^(Heavy )?Attack$/);
        expect(owners.get(name) ?? enemy).toBe(enemy);
        owners.set(name, enemy);
      }
    }
  });
});
