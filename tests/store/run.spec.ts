import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, test } from 'vitest';

import { useRunStore } from '@/stores/run';

describe('run store', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('starts without a run', () => {
    const store = useRunStore();
    expect(store.run).toBeNull();
    expect(store.canContinue).toBe(false);
    expect(() => store.choose({ type: 'action', action: 'rest' })).toThrow();
  });

  test('starts a run and applies choices', () => {
    const store = useRunStore();
    store.start('knight');
    expect(store.canContinue).toBe(true);
    const events = store.choose({ type: 'enterChamber', chamberId: '1-1' });
    expect(events[0].type).toBe('fightStarted');
    expect(store.run?.phase.type).toBe('fight');
  });

  test('keeps the run unchanged after an impossible choice', () => {
    const store = useRunStore();
    store.start('knight');
    const before = store.run;
    expect(() => store.choose({ type: 'enterChamber', chamberId: 'boss' })).toThrow();
    expect(store.run).toBe(before);
  });

  test('a finished run cannot be continued', () => {
    const store = useRunStore();
    store.start('knight');
    store.run = { ...store.run!, phase: { type: 'defeat' } };
    expect(store.isOver).toBe(true);
    expect(store.canContinue).toBe(false);
  });
});
