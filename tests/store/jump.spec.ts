import { describe, expect, it } from 'vitest';

import { FLOORS } from '@/content/floors';
import type { Target } from '@/dev/jump';
import { jumpTo } from '@/dev/jump';
import { isValidRun } from '@/storage/validRun';

describe('the jumps of the dev menu', () => {
  const cases = FLOORS.flatMap(({ enemies, boss }, index): [number, Target][] => {
    const others = ['map', 'event', 'upgrade', 'defeat', index < FLOORS.length - 1 ? 'reward' : 'victory'] as const;
    return [
      ...[...enemies, boss].map((enemyId): [number, Target] => [index + 1, { type: 'fight', enemyId }]),
      ...enemies.map((enemyId): [number, Target] => [index + 1, { type: 'fight', enemyId, elite: true }]),
      ...others.map((type): [number, Target] => [index + 1, { type }]),
    ];
  });

  it.each(cases)('opens floor %i: %j', (floor, target) => {
    for (const classId of ['knight', 'mage', 'rogue'] as const) {
      const run = jumpTo(classId, floor, target, 1);
      expect(run.floor).toBe(floor);
      expect(run.character.classId).toBe(classId);
      expect(run.phase).toMatchObject(
        target.type === 'fight'
          ? { type: 'fight', fight: { enemyId: target.enemyId, elite: !!target.elite } }
          : { type: target.type },
      );
      // Finished runs aren't saved, so the check doesn't know them.
      if (target.type !== 'victory' && target.type !== 'defeat') expect(isValidRun(run)).toBe(true);
    }
  });
});
