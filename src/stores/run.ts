import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { useResultsStore } from './results';

import type { Choice, ClassId, GameEvent, RunState } from '@/engine';
import { applyChoice, createRun } from '@/engine';
import { loadRun, saveRun } from '@/storage/storage';

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

/** Holds the current run, saves it, and passes the player's choices to the engine. */
export const useRunStore = defineStore('run', () => {
  // The engine returns a new object for every change, so nothing inside has to be reactive.
  const run = shallowRef<RunState | null>(null);
  /** There is a saved run that can't be continued. */
  const isSaveDamaged = ref(false);
  /** The run was opened with the dev menu. It is never saved, so the player's own run and results stay. */
  const isTrial = ref(false);

  const isOver = computed(() => run.value?.phase.type === 'victory' || run.value?.phase.type === 'defeat');
  const canContinue = computed(() => run.value !== null && !isOver.value);

  async function load(): Promise<void> {
    const loaded = await loadRun();
    run.value = loaded.run;
    isSaveDamaged.value = loaded.isDamaged;
    isTrial.value = false;
  }

  /** During a fight, the save keeps the state from its start. A finished run can't be continued. */
  function save({ phase }: RunState): void {
    if (isTrial.value) return;
    if (phase.type === 'fight' && phase.fight.turn > 0) return;
    saveRun(isOver.value ? null : run.value);
  }

  function start(classId: ClassId): void {
    run.value = createRun(classId, randomSeed());
    isSaveDamaged.value = false;
    isTrial.value = false;
    save(run.value);
  }

  function startTrial(trial: RunState): void {
    run.value = trial;
    isTrial.value = true;
  }

  /** Applies a choice and returns what happened, so that the screen can show it. */
  function choose(choice: Choice): GameEvent[] {
    if (!run.value) throw new Error('There is no current run');
    const result = applyChoice(run.value, choice);
    run.value = result.run;
    save(result.run);
    const isProgress = choice.type === 'enterChamber' || result.run.phase.type === 'victory';
    if (isProgress && !isTrial.value) useResultsStore().record(result.run);
    return result.events;
  }

  return { run, isSaveDamaged, isTrial, isOver, canContinue, load, start, startTrial, choose };
});
