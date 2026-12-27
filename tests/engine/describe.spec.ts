import { expect, test } from 'vitest';

import { ENEMIES } from '@/content/enemies';
import { describeMove } from '@/engine';

test('explanations of moves contain only the effect', () => {
  for (const { pattern } of Object.values(ENEMIES)) {
    for (const move of pattern) {
      const text = describeMove(move);
      expect(text).not.toContain(`${move.name}:`);
      expect(text).not.toContain('before blocking');
    }
  }
});
