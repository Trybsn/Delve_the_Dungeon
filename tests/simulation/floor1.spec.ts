import { expect, test } from 'vitest';

import { autoplay } from './autoplay';

import type { ActionId, Choice, RunState } from '@/engine';
import { applyChoice, createRun, getActions, getEventChoices, getReachableChambers } from '@/engine';
import { nextInt, pickOne } from '@/engine/rng';

test('the automatic strategy finishes every run and can both win and lose', () => {
  const reports = Array.from({ length: 1000 }, (_, seed) => autoplay(seed));
  const wins = reports.filter(({ run }) => run.phase.type === 'victory').length;
  const fights = reports.flatMap((report) => report.fights);
  const average = (list: typeof fights) => (list.reduce((sum, { turns }) => sum + turns, 0) / list.length).toFixed(1);
  console.info(
    `Knight, floor 1: ${((wins / reports.length) * 100).toFixed(1)}% wins, ` +
      `regular fights ${average(fights.filter(({ enemyId }) => enemyId !== 'slimeKing'))} turns, ` +
      `boss ${average(fights.filter(({ enemyId }) => enemyId === 'slimeKing'))} turns`,
  );
  expect(wins).toBeGreaterThan(0);
  expect(wins).toBeLessThan(reports.length);
});

test('random choices never break the rules', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const rng = { seed: seed + 50_000, position: 0 };
    const pick = (run: RunState): Choice => {
      expectValid(run);
      const { phase } = run;
      switch (phase.type) {
        case 'map':
          return { type: 'enterChamber', chamberId: pickOne(rng, getReachableChambers(run)).id };
        case 'fight': {
          const actions = Object.values(getActions(run, phase.fight)).filter(({ available }) => available);
          // Attack more often than not, so that fights don't last forever.
          const canAttack = actions.some(({ action }) => action === 'attack');
          const action: ActionId = canAttack && nextInt(rng, 1, 2) === 1 ? 'attack' : pickOne(rng, actions).action;
          return { type: 'action', action };
        }
        case 'event': {
          const available = getEventChoices(run, phase.eventId).filter((choice) => choice.available);
          return { type: 'event', choiceId: pickOne(rng, available).id };
        }
        case 'upgrade':
          return { type: 'upgrade', upgradeId: pickOne(rng, phase.options) };
        default:
          throw new Error('The run is over');
      }
    };
    autoplay(seed, pick);
  }
});

test('the same seed and choices give the same run, also when it is saved and loaded at every step', () => {
  for (let seed = 0; seed < 50; seed++) {
    const { run: expected, choices } = autoplay(seed);
    let run = createRun('knight', seed);
    for (const choice of choices) run = applyChoice(JSON.parse(JSON.stringify(run)), choice).run;
    expect(run).toEqual(expected);
  }
});

function expectValid({ character, phase }: RunState): void {
  const numbers = [character.hp, character.maxHp, character.attack, character.block, character.xp];
  const valid =
    numbers.every(Number.isInteger) &&
    character.hp > 0 &&
    character.hp <= character.maxHp &&
    character.maxHp >= 10 &&
    character.attack >= 1 &&
    character.block <= 90 &&
    (phase.type !== 'fight' ||
      (phase.fight.enemy.hp > 0 &&
        phase.fight.player.stamina >= 0 &&
        phase.fight.player.stamina <= character.maxStamina &&
        phase.fight.player.stored <= 30));
  if (!valid) throw new Error(`Invalid state: ${JSON.stringify({ character, phase })}`);
}
