<template>
  <header>
    <div class="line">
      <InfoTip class="character" align="start" :label="`${CLASSES[run.character.classId].name}: show stats`">
        <span class="tile portrait"><CharacterSprite :name="run.character.classId" :scale="2" portrait /></span>
        <template #tip>
          <b>{{ CLASSES[run.character.classId].name }}</b>
          <span v-for="[name, value] in stats" :key="name" class="stat">{{ name }}: {{ value }}</span>
        </template>
      </InfoTip>
      <span>Floor {{ run.floor }}</span>
      <span>Level {{ run.character.level }}</span>
      <span class="buttons">
        <button v-if="hasMap" class="open-map" type="button" @click="$emit('map')"><PixelIcon name="map" />Map</button>
        <button class="leave" type="button" @click="$emit('leave')">Menu</button>
      </span>
    </div>
    <div v-if="!compact" class="bars">
      <StatBar label="HP" :value="run.character.hp" :max="run.character.maxHp" color="var(--attack)" />
      <StatBar label="XP" :value="run.character.xp" :max="RULES.xpPerLevel" color="var(--torch)" />
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import CharacterSprite from './CharacterSprite.vue';
import InfoTip from './InfoTip.vue';
import PixelIcon from './PixelIcon.vue';
import StatBar from './StatBar.vue';

import { CLASSES } from '@/content/classes';
import { RULES } from '@/content/rules';
import type { RunState } from '@/engine';
import { getDefendPercent } from '@/engine';

const { run } = defineProps<{
  run: RunState;
  compact?: boolean;
  /** Shows a button that opens the map. */
  hasMap?: boolean;
}>();
defineEmits<{ leave: []; map: [] }>();

const stats = computed(() => {
  const { attack, maxHp, maxStamina } = run.character;
  return [
    ['Attack damage', attack],
    ['Max HP', maxHp],
    ['Block', `${getDefendPercent(run)}%`],
    ['Max stamina', maxStamina],
  ];
});
</script>

<style scoped>
.character {
  position: relative;
  font-size: 1rem;
}

.character :deep(button) {
  display: block;
  padding: 0.25rem 0.5rem 0.25rem 0;
}

.portrait {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
}

.character :deep(.bubble) {
  max-width: none;
}

.stat {
  display: block;
  white-space: nowrap;
}

.line {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  font-size: 1.125rem;
  white-space: nowrap;
}

.buttons {
  display: flex;
  gap: 0.75rem;
  margin-inline-start: auto;
}

.buttons button {
  min-width: 3rem;
  min-height: 3rem;
  color: var(--bone-dim);
  text-align: end;
}

.buttons .open-map {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  color: var(--torch);
}

.bars {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1rem;
}
</style>
