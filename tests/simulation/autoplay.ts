import { CLASSES } from '@/content/classes';
import type { ActionId, Choice, ClassId, FightState, RunState, UpgradeId } from '@/engine';
import { applyChoice, createRun, getActions, getEventChoices, getIntent, getReachableChambers } from '@/engine';

/** A simple but sensible strategy. It only uses what a player can see. */
function chooseAction(run: RunState, fight: FightState): ActionId {
  const { attack, defend, special } = getActions(run, fight);
  const { enemy, player } = fight;
  const incoming = getIntent(run, fight).damage ?? 0;
  // Defend must save about as much as an Attack would deal. The Knight also gets the blocked damage back.
  const classSpecial = CLASSES[run.character.classId].special;
  const defendValue = (defend.blocked ?? 0) * (classSpecial === 'retaliate' ? 2 : 1);
  const isBigHit = defendValue >= run.character.attack * 0.9 || incoming >= run.character.hp;
  // The last stamina is kept for defending, except by the Mage, who blocks too little.
  const reserve = classSpecial === 'arcaneBlast' ? 0 : 1;

  if (special.available && (special.damage ?? 0) >= enemy.hp) return 'special';
  if (attack.available && (attack.damage ?? 0) >= enemy.hp) return 'attack';
  if (defend.available && isBigHit) return 'defend';
  if (special.available && isSpecialWorthIt(run, fight, special.damage ?? 0)) return 'special';
  if (player.stamina <= reserve && !isBigHit) return 'rest';
  if (attack.available && enemy.guard === 0) return 'attack';
  return 'rest';
}

function isSpecialWorthIt(run: RunState, fight: FightState, damage: number): boolean {
  switch (CLASSES[run.character.classId].special) {
    case 'retaliate':
      return fight.enemy.guard === 0 && damage >= 15;
    case 'arcaneBlast':
      return fight.enemy.guard === 0;
    case 'backstab':
      return true;
  }
}

const UPGRADE_ORDER: UpgradeId[] = ['might', 'balancedTraining', 'thorns', 'glassEdge', 'vitality', 'firstStrike'];

function chooseNext(run: RunState): Choice {
  const { phase } = run;
  switch (phase.type) {
    case 'map': {
      // Fights give XP. Elites are only worth it with enough HP.
      const healthy = run.character.hp * 10 >= run.character.maxHp * 7;
      const order = healthy ? ['elite', 'fight', 'event', 'boss'] : ['event', 'fight', 'elite', 'boss'];
      const [best] = getReachableChambers(run).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
      return { type: 'enterChamber', chamberId: best.id };
    }
    case 'fight':
      return { type: 'action', action: chooseAction(run, phase.fight) };
    case 'event': {
      const available = getEventChoices(run, phase.eventId).filter((choice) => choice.available);
      const safe = available.find(({ canKill }) => !canKill);
      return { type: 'event', choiceId: (safe ?? available[0]).id };
    }
    case 'upgrade': {
      const preferred = UPGRADE_ORDER.find((id) => phase.options.includes(id));
      return { type: 'upgrade', upgradeId: preferred ?? phase.options[0] };
    }
    case 'reward':
      return { type: 'reward', rewardId: phase.options[0] };
    default:
      throw new Error('The run is over');
  }
}

export interface RunReport {
  run: RunState;
  choices: Choice[];
  fights: { floor: number; enemyId: string; turns: number }[];
}

export const autoplay = (classId: ClassId, seed: number): RunReport => playToEnd(createRun(classId, seed));

/** Plays a run until it is over. `pick` replaces the strategy, for example with random choices. */
export function playToEnd(start: RunState, pick: (run: RunState) => Choice = chooseNext): RunReport {
  let run = start;
  const choices: Choice[] = [];
  const fights: RunReport['fights'] = [];
  while (run.phase.type !== 'victory' && run.phase.type !== 'defeat') {
    const { phase: before, floor } = run;
    const choice = pick(run);
    choices.push(choice);
    run = applyChoice(run, choice).run;
    if (before.type === 'fight') {
      const turns = before.fight.turn + 1;
      if (turns > 100) throw new Error(`Seed ${run.rng.seed}: a fight took more than 100 turns`);
      if (run.phase.type !== 'fight') fights.push({ floor, enemyId: before.fight.enemyId, turns });
    }
  }
  return { run, choices, fights };
}
