import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';

import type { Choice, ClassId, GameEvent, RunState } from '@/engine';
import { applyChoice, createRun } from '@/engine';

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

/** Holds the current run and passes the player's choices to the engine. */
export const useRunStore = defineStore('run', () => {
  // The engine returns a new object for every change, so nothing inside has to be reactive.
  const run = shallowRef<RunState | null>(null);

  const isOver = computed(() => run.value?.phase.type === 'victory' || run.value?.phase.type === 'defeat');
  const canContinue = computed(() => run.value !== null && !isOver.value);

  function start(classId: ClassId): void {
    run.value = createRun(classId, randomSeed());
  }

  /** Applies a choice and returns what happened, so that the screen can show it. */
  function choose(choice: Choice): GameEvent[] {
    if (!run.value) throw new Error('There is no current run');
    const result = applyChoice(run.value, choice);
    run.value = result.run;
    return result.events;
  }

  return { run, isOver, canContinue, start, choose };
});
