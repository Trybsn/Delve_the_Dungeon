<template>
  <section class="upgrade">
    <h1>{{ source === 'level' ? `Level ${run.character.level}` : 'The altar accepts' }}</h1>
    <p>Choose one upgrade</p>
    <ChoiceCard
      v-for="option in infos"
      :key="option.id"
      :selected="selected === option.id"
      @click="selected = option.id"
    >
      <PixelSprite class="icon" :rows="EFFECT_SPRITES[option.id]" :scale="3" />
      <span class="top">
        <span class="display">{{ option.name }}</span>
        <span class="rarity" :class="option.rarity">{{ RARITY_LABELS[option.rarity] }}</span>
      </span>
      <span v-for="{ text, tone, change } in option.effects" :key="text" class="effect">
        <span :class="tone">{{ text }}</span>
        <span v-if="change" class="change"> ({{ change }})</span>
      </span>
    </ChoiceCard>
    <ion-button class="confirm" expand="block" :disabled="!selected" @click="confirm">
      {{ selectedName ? `Take ${selectedName}` : 'Select an upgrade' }}
    </ion-button>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, ref } from 'vue';

import ChoiceCard from '@/components/ChoiceCard.vue';
import PixelSprite from '@/components/PixelSprite.vue';
import type { Choice, Rarity, RunState, UpgradeId } from '@/engine';
import { getUpgradeInfo } from '@/engine';
import { EFFECT_SPRITES } from '@/sprites/effects';

const { run, options } = defineProps<{ run: RunState; options: UpgradeId[]; source: 'level' | 'event' }>();
const emit = defineEmits<{ choose: [choice: Choice] }>();

const RARITY_LABELS: Record<Rarity, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare' };
const selected = ref<UpgradeId | null>(null);
const infos = computed(() => options.map((id) => getUpgradeInfo(run, id)));
const selectedName = computed(() => infos.value.find(({ id }) => id === selected.value)?.name);

function confirm(): void {
  if (selected.value) emit('choose', { type: 'upgrade', upgradeId: selected.value });
}
</script>

<style scoped>
.upgrade {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
}

.card {
  position: relative;
  padding-left: 4.25rem;
}

.icon {
  position: absolute;
  top: 0.875rem;
  left: 1rem;
}

.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.common {
  color: var(--common);
}

.uncommon {
  color: var(--uncommon);
}

.rare {
  color: var(--rare);
}

.effect {
  display: block;
}

.change {
  color: var(--bone-dim);
}

.confirm {
  margin-top: auto;
}
</style>
