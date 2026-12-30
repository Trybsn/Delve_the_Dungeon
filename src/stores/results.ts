import { defineStore } from 'pinia';
import { ref } from 'vue';

import type { RunState } from '@/engine';
import type { Results } from '@/storage/storage';
import { loadResults, saveResults } from '@/storage/storage';

const never = () => ({ wins: 0, floor: 0, chamber: 0 });

/** The best results of each class. They stay when a run is lost or replaced. */
export const useResultsStore = defineStore('results', () => {
  const best = ref<Results>({ knight: never(), mage: never(), rogue: never() });

  async function load(): Promise<void> {
    best.value = await loadResults();
  }

  /** Called when a chamber is entered and when a run is won. */
  function record({ character, floor, visited, phase }: RunState): void {
    const result = best.value[character.classId];
    const chamber = visited.length;
    if (floor > result.floor || (floor === result.floor && chamber > result.chamber)) {
      Object.assign(result, { floor, chamber });
    }
    if (phase.type === 'victory') result.wins += 1;
    saveResults(best.value);
  }

  return { best, load, record };
});
