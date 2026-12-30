import { describe, expect, it } from 'vitest';

import { CLASSES } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { EVENTS } from '@/content/events';
import { FLOORS } from '@/content/floors';
import { RELICS } from '@/content/relics';
import { SPECIAL_CHANGES } from '@/content/specialChanges';
import { UPGRADES } from '@/content/upgrades';
import { CHARACTER_SPRITES, PORTRAITS } from '@/sprites/characters';
import { EFFECT_SPRITES } from '@/sprites/effects';
import { EVENT_SPRITES, TORCHES } from '@/sprites/events';
import { ICONS } from '@/sprites/icons';
import { PALETTE } from '@/sprites/palette';
import { ROOM_PIECES } from '@/sprites/rooms';

function expectSprite(rows: string[], width: number, height = width): void {
  expect(rows).toHaveLength(height);
  for (const row of rows) {
    expect(row).toHaveLength(width);
    for (const color of row) if (color !== '.') expect(PALETTE).toHaveProperty(color);
  }
}

describe('sprites', () => {
  it('has a sprite for every class and enemy', () => {
    expect(Object.keys(CHARACTER_SPRITES).sort()).toEqual([...Object.keys(CLASSES), ...Object.keys(ENEMIES)].sort());
  });

  it.each(Object.entries(CHARACTER_SPRITES))('%s has the right size and only known colours', (name, rows) => {
    if (name === FLOORS.at(-1)!.boss) expectSprite(rows, 94, 64);
    else expectSprite(rows, FLOORS.some(({ boss }) => boss === name) ? 48 : 32);
  });

  it.each(Object.entries(PORTRAITS))('the portrait of the %s fills its box', (_, rows) => expectSprite(rows, 16));

  it('has a picture for every event', () => {
    expect(Object.keys(EVENT_SPRITES).sort()).toEqual(Object.keys(EVENTS).sort());
    for (const rows of Object.values(EVENT_SPRITES)) expectSprite(rows, 32);
  });

  it('has a picture for every piece of scenery', () => {
    for (const { src, width, height } of Object.values(ROOM_PIECES)) {
      expect(src).toMatch(/\.png$/);
      expect(Math.min(width, height)).toBeGreaterThan(0);
    }
  });

  it('has a torch for every floor', () => {
    expect(Object.keys(TORCHES)).toEqual(FLOORS.map((_, i) => String(i + 1)));
    for (const rows of Object.values(TORCHES)) expectSprite(rows, 16, 24);
  });

  it('has an icon for every status effect, upgrade, relic and Special change', () => {
    const statuses = ['guard', 'strength', 'enraged', 'exposed', 'weaken', 'poison', 'burn'];
    const owned = [UPGRADES, RELICS, SPECIAL_CHANGES].flatMap((content) => Object.keys(content));
    expect(Object.keys(EFFECT_SPRITES).sort()).toEqual([...statuses, ...owned].sort());
    for (const rows of Object.values(EFFECT_SPRITES)) expectSprite(rows, 12);
  });

  it('uses every picture only once', () => {
    const pictures = [...Object.values(EFFECT_SPRITES), ...Object.values(EVENT_SPRITES)].map((rows) => rows.join('/'));
    expect(new Set(pictures).size).toBe(pictures.length);
  });

  it.each(Object.entries(ICONS))('icon %s is 9×9', (_, rows) => {
    expect(rows.map((row) => row.length)).toEqual(Array(9).fill(9));
  });
});
