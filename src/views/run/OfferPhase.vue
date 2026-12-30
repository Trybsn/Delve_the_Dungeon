<template>
  <section class="offer" :class="phase.type">
    <h1>{{ title }}</h1>
    <ChoiceCard
      v-for="option in options"
      :key="option.id"
      :selected="selected === option.id"
      @click="selected = option.id"
    >
      <PixelSprite class="icon" :rows="EFFECT_SPRITES[option.id]" :scale="3" />
      <span class="top">
        <span class="display">{{ option.name }}</span>
        <span class="tag" :class="option.kind">{{ TAGS[option.kind] }}</span>
      </span>
      <span v-for="{ text, tone, change } in option.effects" :key="text" class="effect">
        <span :class="tone">{{ text }}</span>
        <span v-if="change" class="change"> ({{ change }})</span>
      </span>
    </ChoiceCard>
    <UpgradeList class="owned" :run="run" />
    <ion-button class="confirm" expand="block" :disabled="!selected" @click="confirm">
      {{ selectedName ? `Take ${selectedName}` : `Select ${phase.type === 'reward' ? 'a reward' : 'an upgrade'}` }}
    </ion-button>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, ref } from 'vue';

import ChoiceCard from '@/components/ChoiceCard.vue';
import PixelSprite from '@/components/PixelSprite.vue';
import UpgradeList from '@/components/UpgradeList.vue';
import type { Choice, EffectInfo, Phase, Rarity, RewardId, RewardInfo, RunState, UpgradeId } from '@/engine';
import { getRewardInfo, getUpgradeInfo } from '@/engine';
import { EFFECT_SPRITES } from '@/sprites/effects';

/** Upgrades and boss rewards: some options, of which the player takes one. */
const { run, phase } = defineProps<{ run: RunState; phase: Extract<Phase, { type: 'upgrade' | 'reward' }> }>();
const emit = defineEmits<{ choose: [choice: Choice] }>();

interface Option {
  id: UpgradeId | RewardId;
  name: string;
  kind: Rarity | RewardInfo['kind'];
  effects: EffectInfo[];
}

const TAGS: Record<Option['kind'], string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  special: 'Special',
  relic: 'Relic',
};

const title = computed(() => {
  if (phase.type === 'reward') return 'Choose your reward';
  return phase.source === 'level' ? `Level ${run.character.level}` : 'The altar accepts';
});
const options = computed((): Option[] => {
  if (phase.type === 'reward') return phase.options.map((id) => getRewardInfo(run, id));
  return phase.options.map((id) => {
    const { rarity, ...info } = getUpgradeInfo(run, id);
    return { ...info, kind: rarity };
  });
});

const selected = ref<Option['id'] | null>(null);
const selectedName = computed(() => options.value.find(({ id }) => id === selected.value)?.name);

function confirm(): void {
  if (!selected.value) return;
  if (phase.type === 'reward') emit('choose', { type: 'reward', rewardId: selected.value as RewardId });
  else emit('choose', { type: 'upgrade', upgradeId: selected.value as UpgradeId });
}
</script>

<style scoped>
.offer {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.5rem;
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

.rare,
.relic {
  color: var(--rare);
}

.special {
  color: var(--special);
}

/* Without this, a single word can end up alone on the last line. */
.effect {
  display: block;
  text-wrap: balance;
}

.change {
  white-space: nowrap;
  color: var(--bone-dim);
}

/* At the bottom, so that it stays in the same place for every offer. */
.owned {
  min-height: 2rem;
  margin-top: auto;
}

/* Three long upgrades and the list of the owned ones have to fit on a small phone. */
@media (max-height: 700px) and (max-width: 400px) {
  .offer {
    gap: 0.375rem;
  }

  h1 {
    font-size: 1.375rem;
  }

  .card {
    padding-block: 0.375rem;
  }

  .icon {
    top: 0.375rem;
  }
}
</style>
