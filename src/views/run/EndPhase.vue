<template>
  <section class="end">
    <WallScene class="end-scene" :floor="run.floor">
      <CharacterSprite :name="run.character.classId" :scale="4" :class="{ fallen: !won }" />
    </WallScene>
    <h1>{{ won ? `The ${lastBoss} has fallen` : 'Your run ends here' }}</h1>
    <p v-if="won">You cleared all {{ FLOORS.length }} floors as the {{ CLASSES[run.character.classId].name }}.</p>
    <p v-else>
      You reached chamber {{ run.visited.length }} of {{ run.map.length }} on floor {{ run.floor }}. {{ cause }}
    </p>
    <dl>
      <dt>Level</dt>
      <dd>{{ run.character.level }}</dd>
      <dt>Enemies defeated</dt>
      <dd>{{ run.summary.enemiesDefeated }}</dd>
      <dt>Damage dealt</dt>
      <dd>{{ run.summary.damageDealt }}</dd>
      <dt>Turns taken</dt>
      <dd>{{ run.summary.turns }}</dd>
    </dl>
    <ion-button expand="block" @click="$emit('newRun')">New run</ion-button>
    <ion-button expand="block" class="quiet" @click="$emit('menu')">Main menu</ion-button>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed } from 'vue';

import CharacterSprite from '@/components/CharacterSprite.vue';
import WallScene from '@/components/WallScene.vue';
import { CLASSES } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { FLOORS } from '@/content/floors';
import type { RunState } from '@/engine';

const { run } = defineProps<{ run: RunState; cause: string }>();
defineEmits<{ newRun: []; menu: [] }>();

const lastBoss = ENEMIES[FLOORS[FLOORS.length - 1].boss].name;
const won = computed(() => run.phase.type === 'victory');
</script>

<style scoped>
.end {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
  justify-content: flex-end;
}

.end-scene {
  flex: 1;
  min-height: 11rem;
  margin: -0.25rem -1rem 0;
}

.fallen {
  filter: grayscale(0.8) brightness(0.8);
  transform: rotate(-90deg);
}

dl {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.375rem;
  margin: 0.75rem 0 1.25rem;
  font-size: 1.125rem;
}

dt {
  color: var(--bone-dim);
}

dd {
  margin: 0;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
</style>
