import { expect, test } from 'vitest';

import { autoplay, playToEnd } from './autoplay';

import { CLASSES } from '@/content/classes';
import { FLOORS } from '@/content/floors';
import { RULES } from '@/content/rules';
import type { ActionId, Choice, ClassId, RunState } from '@/engine';
import { applyChoice, createRun, getActions, getEventChoices, getReachableChambers, getStoredLimit } from '@/engine';
import { gainReward, rollRewards } from '@/engine/rewards';
import { nextInt, pickOne } from '@/engine/rng';
import { gainUpgrade, rollOffer } from '@/engine/upgrades';

const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
const BOSSES = FLOORS.map(({ boss }) => boss as string);

test.each(CLASS_IDS)('the automatic strategy finishes every run as the %s', (classId) => {
  const reports = Array.from({ length: 1000 }, (_, seed) => autoplay(classId, seed));
  const fights = reports.flatMap((report) => report.fights);
  const percent = (count: number) => `${((count / reports.length) * 100).toFixed(1)}%`;
  const average = (list: typeof fights) =>
    list.length === 0 ? '–' : (list.reduce((sum, { turns }) => sum + turns, 0) / list.length).toFixed(1);

  const won = reports.filter(({ run }) => run.phase.type === 'victory');
  const cleared = BOSSES.map((_, i) =>
    reports.filter(({ run }) => won.some((w) => w.run === run) || run.floor > i + 1),
  );
  console.info(
    [
      `${CLASSES[classId].name}: ${percent(won.length)} wins`,
      ...BOSSES.map((boss, i) => {
        const regular = fights.filter(({ floor, enemyId }) => floor === i + 1 && enemyId !== boss);
        const bossFights = fights.filter(({ enemyId }) => enemyId === boss);
        return `  floor ${i + 1}: cleared by ${percent(cleared[i].length)}, regular fights ${average(regular)} turns, boss ${average(bossFights)} turns`;
      }),
    ].join('\n'),
  );
  expect(cleared[0].length).toBeGreaterThan(0);
  expect(won.length).toBeLessThan(reports.length);
});

test('random choices never break the rules', () => {
  for (let seed = 0; seed < 1500; seed++) {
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
        case 'reward':
          return { type: 'reward', rewardId: pickOne(rng, phase.options) };
        default:
          throw new Error('The run is over');
      }
    };
    const start = createRun(CLASS_IDS[seed % CLASS_IDS.length], seed);
    // Random choices rarely get far, so two thirds of the runs start on a later floor.
    start.floor = 1 + (Math.floor(seed / CLASS_IDS.length) % FLOORS.length);
    // Every run starts with a few rewards and upgrades, so that all of them meet in many combinations.
    for (let i = 0; i < 3; i++) {
      gainReward(start, pickOne(rng, rollRewards(start)), []);
      gainUpgrade(start, pickOne(rng, rollOffer(start)), []);
    }
    playToEnd(start, pick);
  }
});

test('the same seed and choices give the same run, also when it is saved and loaded at every step', () => {
  for (let seed = 0; seed < 60; seed++) {
    const classId = CLASS_IDS[seed % CLASS_IDS.length];
    const { run: expected, choices } = autoplay(classId, seed);
    let run = createRun(classId, seed);
    for (const choice of choices) run = applyChoice(JSON.parse(JSON.stringify(run)), choice).run;
    expect(run).toEqual(expected);
  }
});

function expectValid(run: RunState): void {
  const { character, phase, relics } = run;
  const numbers = [character.hp, character.maxHp, character.attack, character.block, character.xp];
  const valid =
    numbers.every(Number.isInteger) &&
    character.hp > 0 &&
    character.hp <= character.maxHp &&
    character.maxHp >= 10 &&
    character.attack >= 1 &&
    character.block >= 0 &&
    character.block <= (relics.includes('aegis') ? 100 : RULES.maxBlock) &&
    character.maxStamina >= RULES.minMaxStamina &&
    (phase.type !== 'fight' ||
      (phase.fight.enemy.hp > 0 &&
        phase.fight.player.stamina >= 0 &&
        phase.fight.player.stamina <= character.maxStamina &&
        phase.fight.player.stored <= getStoredLimit(run) &&
        phase.fight.player.charges <= RULES.maxCharges));
  if (!valid) throw new Error(`Invalid state: ${JSON.stringify({ character, phase })}`);
}
