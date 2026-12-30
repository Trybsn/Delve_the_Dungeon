import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { startFight } from '../engine/helpers';

import type { RunState } from '@/engine';
import { createRun } from '@/engine';
import { useResultsStore } from '@/stores/results';
import { useRunStore } from '@/stores/run';

/** Stands for the storage of the device, which doesn't exist here. */
const { device } = vi.hoisted(() => ({ device: new Map<string, string>() }));
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({ key }: { key: string }) => ({ value: device.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => void device.set(key, value),
    remove: async ({ key }: { key: string }) => void device.delete(key),
  },
}));

const written = () => new Promise((resolve) => setTimeout(resolve));

/** The stores of an app that was just opened, after loading. */
async function openApp() {
  await written();
  setActivePinia(createPinia());
  const [store, results] = [useRunStore(), useResultsStore()];
  await Promise.all([store.load(), results.load()]);
  return { store, results };
}

beforeEach(() => device.clear());

describe('saving a run', () => {
  test('nothing is loaded the first time', async () => {
    const { store } = await openApp();
    expect(store).toMatchObject({ run: null, isSaveDamaged: false });
  });

  test('a run from the dev menu changes neither the saved run nor the best results', async () => {
    const { store } = await openApp();
    store.start('rogue');
    await written();
    const before = new Map(device);

    store.startTrial(createRun('mage', 1));
    store.choose({ type: 'enterChamber', chamberId: store.run!.map[0][0].id });
    await written();
    expect(device).toEqual(before);

    await store.load();
    expect(store).toMatchObject({ isTrial: false, run: { character: { classId: 'rogue' } } });
  });

  test('a run continues where it was, with the same offer', async () => {
    const { store } = await openApp();
    store.start('rogue');
    expect((await openApp()).store.run).toEqual(store.run);

    store.run = { ...store.run!, phase: { type: 'event', eventId: 'bloodAltar' } };
    store.choose({ type: 'event', choiceId: 'large' });
    expect(store.run?.phase.type).toBe('upgrade');
    const reopened = (await openApp()).store;
    expect(reopened.canContinue).toBe(true);
    expect(reopened.run).toEqual(store.run);
  });

  test('a fight starts again from its beginning, with the same enemy', async () => {
    const { store } = await openApp();
    store.start('knight');
    store.choose({ type: 'enterChamber', chamberId: '1-1' });
    const atStart = store.run;
    store.choose({ type: 'action', action: 'attack' });
    store.choose({ type: 'action', action: 'rest' });
    expect(store.run).not.toEqual(atStart);
    expect((await openApp()).store.run).toEqual(atStart);
  });

  test('a finished run is not loaded again', async () => {
    const { store } = await openApp();
    store.start('knight');
    store.run = startFight({ character: { hp: 1 } });
    store.choose({ type: 'action', action: 'rest' });
    expect(store.isOver).toBe(true);
    expect((await openApp()).store.run).toBeNull();
  });

  const damage: [string, (run: RunState) => unknown][] = [
    ['another version', (run) => ({ ...run, version: 0 })],
    ['an unknown class', (run) => ({ ...run, character: { ...run.character, classId: 'bard' } })],
    ['a missing number', (run) => ({ ...run, character: { ...run.character, hp: null } })],
    ['an unknown relic', (run) => ({ ...run, relics: ['toaster'] })],
    ['an unknown event', (run) => ({ ...run, phase: { type: 'event', eventId: 'party' } })],
    ['no map', (run) => ({ ...run, map: undefined })],
    ['a fight without an enemy', (run) => ({ ...run, phase: { type: 'fight', fight: {} } })],
    ['no run', () => 5],
  ];
  test.each(damage)('a save with %s is reported instead of loaded', async (_, change) => {
    const { store } = await openApp();
    store.start('knight');
    await written();
    const [[key, text]] = [...device].filter(([, value]) => value.includes('"rng"'));
    device.set(key, JSON.stringify(change(JSON.parse(text))));
    const reopened = (await openApp()).store;
    expect(reopened).toMatchObject({ run: null, isSaveDamaged: true });
    reopened.start('mage');
    expect(reopened.isSaveDamaged).toBe(false);
    expect((await openApp()).store).toMatchObject({ isSaveDamaged: false, run: { character: { classId: 'mage' } } });
  });

  test('a save that is not even JSON is reported', async () => {
    const { store } = await openApp();
    store.start('knight');
    await written();
    for (const key of device.keys()) device.set(key, '{"version": 1, "rn');
    expect((await openApp()).store.isSaveDamaged).toBe(true);
  });
});

describe('best results', () => {
  test('keep the furthest chamber of each class', async () => {
    const { store, results } = await openApp();
    expect(results.best.knight).toEqual({ wins: 0, floor: 0, chamber: 0 });
    store.start('knight');
    store.choose({ type: 'enterChamber', chamberId: '1-1' });
    expect(results.best.knight).toEqual({ wins: 0, floor: 1, chamber: 1 });

    const later = createRun('knight', 1);
    later.floor = 2;
    later.visited = later.map.slice(0, 5).map(([{ id }]) => id);
    store.run = later;
    store.choose({ type: 'enterChamber', chamberId: 'boss' });
    store.start('knight');
    store.choose({ type: 'enterChamber', chamberId: '1-1' });
    const reopened = (await openApp()).results;
    expect(reopened.best.knight).toEqual({ wins: 0, floor: 2, chamber: 6 });
    expect(reopened.best.mage.floor).toBe(0);
  });

  test('count wins', async () => {
    const { store } = await openApp();
    for (let i = 0; i < 2; i++) {
      const run = startFight({ classId: 'mage', enemy: 'dragon', enemyState: { hp: 1 } });
      store.run = { ...run, floor: 3 };
      store.choose({ type: 'action', action: 'attack' });
      expect(store.run?.phase.type).toBe('victory');
    }
    expect((await openApp()).results.best.mage.wins).toBe(2);
  });

  test('a damaged entry does not break the others', async () => {
    const { results } = await openApp();
    results.record({ ...createRun('rogue', 1), visited: ['1-1'] });
    await written();
    const [[key, text]] = [...device];
    device.set(key, JSON.stringify({ ...JSON.parse(text), knight: { wins: 'many' }, mage: null }));
    const { best } = (await openApp()).results;
    expect(best.rogue).toEqual({ wins: 0, floor: 1, chamber: 1 });
    expect(best.knight).toEqual({ wins: 0, floor: 0, chamber: 0 });
    expect(best.mage.wins).toBe(0);
  });
});
