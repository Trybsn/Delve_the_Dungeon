<template>
  <!-- Outside the game, so that it is above everything and doesn't move anything. -->
  <Teleport to="body">
    <button v-if="!open" class="dev-tab" type="button" @click="open = true">Dev</button>
    <aside v-else class="dev-menu" aria-label="Dev menu">
      <header>
        <b>Jump to</b>
        <button type="button" @click="open = false">Hide</button>
      </header>
      <div class="group">
        <button
          v-for="(definition, id) in CLASSES"
          :key="id"
          type="button"
          :class="{ chosen: id === classId }"
          :aria-pressed="id === classId"
          @click="classId = id"
        >
          {{ definition.name }}
        </button>
        <label><input v-model="elite" type="checkbox" /> Elite enemies</label>
      </div>
      <section v-for="({ enemies, boss }, index) in FLOORS" :key="index">
        <b>Floor {{ index + 1 }}</b>
        <div class="group">
          <button class="boss" type="button" @click="jump(index + 1, { type: 'fight', enemyId: boss })">
            {{ ENEMIES[boss].name }}
          </button>
          <button
            v-for="enemyId in enemies"
            :key="enemyId"
            type="button"
            @click="jump(index + 1, { type: 'fight', enemyId, elite })"
          >
            {{ ENEMIES[enemyId].name }}
          </button>
          <button
            v-for="{ type, name } in OTHERS.filter(({ floors }) => floors.includes(index + 1))"
            :key="type"
            type="button"
            @click="jump(index + 1, { type })"
          >
            {{ name }}
          </button>
        </div>
      </section>
      <p v-if="store.isTrial">Not saved. Your own run and best results stay as they are.</p>
      <button v-if="store.isTrial" type="button" @click="leaveTrial">Back to my own run</button>
    </aside>
  </Teleport>
</template>

<script setup lang="ts">
import { useIonRouter } from '@ionic/vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import type { Target } from './jump';
import { jumpTo } from './jump';

import { CLASSES } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { FLOORS } from '@/content/floors';
import type { ClassId } from '@/engine';
import { useRunStore } from '@/stores/run';

/** Opens any floor, fight or screen at once, to check how it looks. Only part of `npm run dev`, see App.vue. */
const OTHERS: { type: Exclude<Target['type'], 'fight'>; name: string; floors: number[] }[] = [
  { type: 'map', name: 'Map', floors: [1, 2, 3] },
  { type: 'event', name: 'Event', floors: [1, 2, 3] },
  { type: 'upgrade', name: 'Upgrade', floors: [1, 2, 3] },
  { type: 'reward', name: 'Boss reward', floors: [1, 2] },
  { type: 'victory', name: 'Victory', floors: [3] },
  { type: 'defeat', name: 'Defeat', floors: [1, 2, 3] },
];

const store = useRunStore();
const router = useRouter();
const ionRouter = useIonRouter();

/** The menu is always open if there is space for it next to the game, which is 40rem wide. */
const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
const hasSpace = () => (window.innerWidth - 40 * rem) / 2 >= 15 * rem;
const open = ref(hasSpace());
const classId = ref<ClassId>('knight');
const elite = ref(false);

function jump(floor: number, target: Target): void {
  store.startTrial(jumpTo(classId.value, floor, target, crypto.getRandomValues(new Uint32Array(1))[0]));
  if (router.currentRoute.value.path !== '/run') ionRouter.navigate('/run', 'root', 'replace');
  if (!hasSpace()) open.value = false;
}

async function leaveTrial(): Promise<void> {
  await store.load();
  if (!store.run) ionRouter.navigate('/menu', 'root', 'replace');
}
</script>

<style scoped>
.dev-tab,
.dev-menu {
  position: fixed;
  z-index: 30000;
  color: #f3ead3;
  background: #14111f;
  border: 0.0625rem solid #6a5f9c;
}

/* On a phone: a small tab at the edge, half transparent because it is above the game. */
.dev-tab {
  top: 40%;
  left: 0;
  padding: 0.75rem 0.125rem;
  font-size: 0.75rem;
  writing-mode: vertical-rl;
  opacity: 0.6;
}

.dev-menu {
  top: 0.75rem;
  left: 0.75rem;
  display: grid;
  gap: 0.75rem;
  width: 13.5rem;
  max-height: calc(100% - 1.5rem);
  padding: 0.75rem;
  overflow-y: auto;
  font-size: 0.875rem;
}

header {
  display: flex;
  justify-content: space-between;
}

.group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.dev-menu button {
  padding: 0.25rem 0.5rem;
  background: #2e2850;
}

.dev-menu button:hover {
  background: #403868;
}

.dev-menu button.boss,
.dev-menu button.chosen {
  color: #2a1c08;
  background: #ffb545;
}
</style>
