import type { ActionId, Choice, FightState, RunState, UpgradeId } from '@/engine';
import { applyChoice, createRun, getActions, getEventChoices, getIntent, getReachableChambers } from '@/engine';

/** A simple but sensible strategy. It only uses what a player can see. */
function chooseAction(run: RunState, fight: FightState): ActionId {
  const { attack, defend, special } = getActions(run, fight);
  const { hp } = fight.enemy;
  const incoming = getIntent(fight).damage ?? 0;

  if (special.available && (special.damage ?? 0) >= hp) return 'special';
  if (attack.available && (attack.damage ?? 0) >= hp) return 'attack';
  if (defend.available && (incoming >= 7 || incoming >= run.character.hp)) return 'defend';
  if (special.available && fight.enemy.guard === 0 && (special.damage ?? 0) >= 15) return 'special';
  if (fight.player.stamina <= 1 && incoming < 7) return 'rest';
  if (attack.available && fight.enemy.guard === 0) return 'attack';
  return 'rest';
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
    default:
      throw new Error('The run is over');
  }
}

export interface RunReport {
  run: RunState;
  choices: Choice[];
  fights: { enemyId: string; turns: number }[];
}

/** Plays a complete run. `pick` replaces the strategy, for example with random choices. */
export function autoplay(seed: number, pick: (run: RunState) => Choice = chooseNext): RunReport {
  let run = createRun('knight', seed);
  const choices: Choice[] = [];
  const fights: RunReport['fights'] = [];
  while (run.phase.type !== 'victory' && run.phase.type !== 'defeat') {
    const before = run.phase;
    const choice = pick(run);
    choices.push(choice);
    run = applyChoice(run, choice).run;
    if (before.type === 'fight') {
      const turns = before.fight.turn + 1;
      if (turns > 100) throw new Error(`Seed ${seed}: a fight took more than 100 turns`);
      if (run.phase.type !== 'fight') fights.push({ enemyId: before.fight.enemyId, turns });
    }
  }
  return { run, choices, fights };
}
