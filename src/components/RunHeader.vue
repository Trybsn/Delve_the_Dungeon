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
      <button class="leave" type="button" @click="$emit('leave')">Menu</button>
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
import StatBar from './StatBar.vue';

import { CLASSES } from '@/content/classes';
import { RULES } from '@/content/rules';
import type { RunState } from '@/engine';

const { run } = defineProps<{ run: RunState; compact?: boolean }>();
defineEmits<{ leave: [] }>();

const stats = computed(() => {
  const { attack, maxHp, block, maxStamina } = run.character;
  return [
    ['Attack damage', attack],
    ['Max HP', maxHp],
    ['Block', `${block}%`],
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
  gap: 1.25rem;
  align-items: center;
  font-size: 1.125rem;
}

.leave {
  min-width: 3rem;
  min-height: 3rem;
  margin-inline-start: auto;
  color: var(--bone-dim);
  text-align: end;
}

.bars {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1rem;
}
</style>
