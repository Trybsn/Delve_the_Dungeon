import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { FightSetup } from '../engine/helpers';
import { startFight } from '../engine/helpers';

import { useFightPlayback } from '@/composables/useFightPlayback';
import type { ActionId, RunState } from '@/engine';
import { applyChoice, getIntent } from '@/engine';

const act = (run: RunState, action: ActionId) => applyChoice(run, { type: 'action', action });

describe('fight playback', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** Everything that is shown must end up equal to what the rules calculated. */
  test.each<[ActionId, Parameters<typeof startFight>[0]]>([
    ['attack', { enemy: 'bat' }],
    ['defend', { upgrades: { thorns: 1 } }],
    ['rest', { enemy: 'goblin', playerState: { stamina: 0 }, enemyState: { moveIndex: 1 } }],
    ['special', { playerState: { stored: 12 }, enemyState: { guard: 50 } }],
    ['attack', { enemyState: { moveIndex: 2 } }],
    ['rest', { enemy: 'bat', enemyState: { moveIndex: 2 } }],
    ['attack', { upgrades: { adrenaline: 1 }, character: { hp: 20 } }],
    ['attack', { classId: 'mage', enemy: 'golem', playerState: { charges: 2 } }],
    ['special', { classId: 'mage', enemy: 'golem', playerState: { charges: 5 } }],
    ['special', { classId: 'rogue', enemy: 'cultist' }],
    ['rest', { enemy: 'spider' }],
    ['rest', { enemy: 'necromancer', enemyState: { hp: 50, moveIndex: 2 } }],
    ['attack', { upgrades: { leech: 1, bloodPrice: 1 }, character: { hp: 20 }, playerState: { stamina: 0 } }],
    ['rest', { upgrades: { secondWind: 1 }, character: { hp: 20 } }],
    ['rest', { relics: ['phoenixFeather', 'restlessHeart'], character: { hp: 4 } }],
    ['rest', { relics: ['frozenHourglass'] }],
    ['special', { specialChanges: ['grudge', 'bloodShield', 'martyr'], playerState: { stored: 21 }, enemy: 'golem' }],
    [
      'special',
      { classId: 'mage', enemy: 'golem', specialChanges: ['residualMana', 'frozenBlast'], playerState: { charges: 5 } },
    ],
    ['rest', { classId: 'mage', enemy: 'golem', specialChanges: ['focus'] }],
    ['special', { classId: 'mage', enemy: 'golem', specialChanges: ['bloodMagic'], enemyState: { moveIndex: 1 } }],
    [
      'special',
      {
        classId: 'rogue',
        enemy: 'golem',
        specialChanges: ['opportunist', 'poisonedBlade', 'exposedWeakness', 'shadowStep'],
      },
    ],
    ['attack', { classId: 'rogue', specialChanges: ['exposedWeakness'], enemyState: { exposed: true } }],
  ])('%s ends with the same numbers as the rules (%#)', async (action, setup) => {
    const before = startFight(setup);
    const { run: after, events } = act(before, action);
    const playback = useFightPlayback();
    const finished = playback.play(before, events);

    let last: RunState | null = null;
    while (playback.playing.value) {
      last = playback.run.value;
      await vi.advanceTimersByTimeAsync(10);
    }
    await finished;

    if (last?.phase.type !== 'fight' || after.phase.type !== 'fight') throw new Error('Expected a fight');
    expect(last.character.hp).toBe(after.character.hp);
    expect(last.phase.fight.enemy).toMatchObject({
      hp: after.phase.fight.enemy.hp,
      guard: after.phase.fight.enemy.guard,
      strength: after.phase.fight.enemy.strength,
      exposed: after.phase.fight.enemy.exposed,
    });
    expect(last.phase.fight.player).toMatchObject({
      stamina: after.phase.fight.player.stamina,
      stored: after.phase.fight.player.stored,
      charges: after.phase.fight.player.charges,
      weaken: after.phase.fight.player.weaken,
    });
  });

  test('a cancelled or stronger attack is shown as soon as the player has acted', async () => {
    const intentsOf = async (before: RunState) => {
      const playback = useFightPlayback();
      const finished = playback.play(before, act(before, 'special').events);
      const intents = new Set<string>();
      while (playback.playing.value) {
        const { phase } = playback.run.value!;
        if (phase.type === 'fight') {
          const { kind, damage } = getIntent(playback.run.value!, phase.fight);
          intents.add(`${kind} ${damage ?? ''}`.trim());
        }
        await vi.advanceTimersByTimeAsync(10);
      }
      await finished;
      return [...intents];
    };
    const mage: FightSetup = { classId: 'mage', enemy: 'golem', playerState: { charges: 5 } };
    expect(await intentsOf(startFight({ ...mage, specialChanges: ['frozenBlast'] }))).toEqual(['attack 11', 'frozen']);
    const rogue: FightSetup = { classId: 'rogue', enemy: 'golem', specialChanges: ['opportunist'] };
    expect(await intentsOf(startFight(rogue))).toEqual(['attack 11', 'attack 14']);
  });

  test('a busy turn takes at most 1 second', async () => {
    const status = { damage: 1, turns: 3 };
    const before = startFight({
      enemy: 'bat',
      upgrades: { thorns: 1 },
      enemyState: { hp: 12, burn: status, poison: status, guard: 50 },
      playerState: { burn: status, poison: status },
    });
    const playback = useFightPlayback();
    void playback.play(before, act(before, 'defend').events);
    expect(playback.playing.value).toBe(true);
    await vi.advanceTimersByTimeAsync(1010);
    expect(playback.playing.value).toBe(false);
  });

  test('can be skipped', async () => {
    const before = startFight();
    const playback = useFightPlayback();
    const finished = playback.play(before, act(before, 'attack').events);
    playback.skip();
    await finished;
    expect(playback.playing.value).toBe(false);
  });

  test('stops at the last blow when the fight is won', async () => {
    const before = startFight({ enemyState: { hp: 1 }, character: { hp: 10, xp: 10 } });
    const playback = useFightPlayback();
    const finished = playback.play(before, act(before, 'attack').events);
    await vi.advanceTimersByTimeAsync(200);
    expect(playback.run.value?.character.hp).toBe(10); // the level-up heals later
    await vi.advanceTimersByTimeAsync(1000);
    await finished;
  });

  test('floating numbers disappear, and none is left for the next fight', async () => {
    const before = startFight();
    const playback = useFightPlayback();
    void playback.play(before, act(before, 'attack').events);
    await vi.advanceTimersByTimeAsync(400);
    expect(playback.effects.enemy.float?.text).toBe('−8');
    await vi.advanceTimersByTimeAsync(2000);
    expect(playback.effects).toMatchObject({ enemy: { float: null }, player: { float: null } });

    const lastTurn = startFight({ enemyState: { hp: 1 } });
    const finished = playback.play(lastTurn, act(lastTurn, 'attack').events);
    playback.skip();
    await finished;
    expect(playback.effects.enemy.float).toBeNull();
  });
});
