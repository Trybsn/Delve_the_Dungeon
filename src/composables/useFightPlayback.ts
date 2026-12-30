import type { ComputedRef } from 'vue';
import { computed, reactive, ref, shallowRef } from 'vue';

import type { FightState, GameEvent, RunState, Side } from '@/engine';

/** A turn is never shown for longer than this, however much happens in it. */
const MAX_TURN_MS = 1000;
const HIT_MS = 320;
const OTHER_MS = 140;
/** As long as the animation of a floating number. */
const FLOAT_MS = 900;

export interface SideEffects {
  /** The number floating over the character. The key restarts its animation. */
  float: { key: number; text: string; kind: 'damage' | 'heal' } | null;
  hit: boolean;
  acting: boolean;
}

export interface FightPlayback {
  /** The state to show while playing. It is null when nothing is playing. */
  run: ComputedRef<RunState | null>;
  playing: ComputedRef<boolean>;
  effects: Record<Side, SideEffects>;
  play: (before: RunState, events: GameEvent[]) => Promise<void>;
  /** Jumps to the end of the turn. */
  skip: () => void;
}

const HITS: GameEvent['type'][] = ['damage', 'healed', 'revived'];
const durationOf = ({ type }: GameEvent) => (HITS.includes(type) ? HIT_MS : OTHER_MS);

/**
 * Shows the events of a turn one after another. The rules have already finished the turn, so this only
 * changes a copy of the state from before it.
 */
export function useFightPlayback(): FightPlayback {
  const run = shallowRef<RunState | null>(null);
  const playing = ref(false);
  const effects = reactive<Record<Side, SideEffects>>({
    player: { float: null, hit: false, acting: false },
    enemy: { float: null, hit: false, acting: false },
  });
  let nextKey = 0;
  let skipped = false;
  let endWait: (() => void) | null = null;

  function wait(ms: number): Promise<void> {
    if (skipped) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        endWait = null;
        resolve();
      }
      endWait = done;
    });
  }

  function skip(): void {
    if (!playing.value) return;
    skipped = true;
    endWait?.();
  }

  function resetMotion(): void {
    for (const side of [effects.player, effects.enemy]) {
      side.hit = false;
      side.acting = false;
    }
  }

  /** The number must disappear by itself, or it would show up again in the next fight. */
  function showFloat(side: Side, text: string, kind: 'damage' | 'heal'): void {
    const key = nextKey++;
    effects[side].float = { key, text, kind };
    setTimeout(() => {
      if (effects[side].float?.key === key) effects[side].float = null;
    }, FLOAT_MS);
  }

  async function play(before: RunState, events: GameEvent[]): Promise<void> {
    // What happens after the last blow belongs to the next phase.
    const end = events.findIndex(({ type }) => type === 'fightWon');
    const shown = end === -1 ? events : events.slice(0, end);
    const total = shown.reduce((sum, event) => sum + durationOf(event), 0);
    const speed = Math.min(1, MAX_TURN_MS / total);

    skipped = false;
    playing.value = true;
    effects.player.float = null;
    effects.enemy.float = null;
    const copy = JSON.parse(JSON.stringify(before)) as RunState;
    for (const event of shown) {
      resetMotion();
      applyToCopy(copy, event);
      showMotion(event);
      run.value = { ...copy };
      await wait(durationOf(event) * speed);
    }
    resetMotion();
    if (end !== -1) {
      effects.player.float = null;
      effects.enemy.float = null;
    }
    playing.value = false;
    run.value = null;
  }

  function showMotion(event: GameEvent): void {
    if (event.type === 'playerActed') effects.player.acting = event.action === 'attack' || event.action === 'special';
    if (event.type === 'enemyActed') effects.enemy.acting = event.move.type === 'attack';
    if (event.type === 'damage') {
      effects[event.target].hit = event.amount > 0;
      showFloat(event.target, `−${event.amount}`, 'damage');
    }
    if (event.type === 'healed') showFloat(event.target, `+${event.amount}`, 'heal');
    if (event.type === 'revived') showFloat('player', `+${event.hp}`, 'heal');
  }

  return {
    run: computed(() => run.value),
    playing: computed(() => playing.value),
    effects,
    play,
    skip,
  };
}

function applyToCopy(run: RunState, event: GameEvent): void {
  if (run.phase.type !== 'fight') return;
  const { fight } = run.phase;
  const { character } = run;
  switch (event.type) {
    case 'playerActed':
      if (event.action === 'attack') fight.enemy.exposed = false;
      break;
    case 'specialSpent':
      Object.assign(fight.player, { stored: event.stored, charges: event.charges });
      break;
    case 'enemyFrozen':
      fight.enemy.frozen = true;
      break;
    case 'enemyExposed':
      fight.enemy.exposed = true;
      break;
    case 'enemyProvoked':
      fight.enemy.provoked = true;
      break;
    case 'revived':
      character.hp = event.hp;
      break;
    case 'damage':
      if (event.target === 'enemy') fight.enemy.hp = Math.max(fight.enemy.hp - event.amount, 0);
      else character.hp = Math.max(character.hp - event.amount, 0);
      break;
    case 'healed':
      if (event.target === 'enemy') fight.enemy.hp += event.amount;
      else character.hp += event.amount;
      break;
    case 'staminaChanged':
      fight.player.stamina += event.amount;
      break;
    case 'damageStored':
      fight.player.stored += event.amount;
      break;
    case 'chargesGained':
      fight.player.charges += event.amount;
      break;
    case 'guardStarted':
      fight.enemy.guard = event.percent;
      break;
    case 'guardEnded':
      fight.enemy.guard = 0;
      break;
    case 'strengthGained':
      fight.enemy.strength += event.amount;
      break;
    case 'statusApplied':
      applyStatus(fight, event);
      break;
  }
}

function applyStatus(fight: FightState, event: GameEvent & { type: 'statusApplied' }): void {
  const { target, status, damage = 0, turns } = event;
  if (status === 'weaken') fight.player.weaken = turns;
  else fight[target][status] = { damage, turns };
}
