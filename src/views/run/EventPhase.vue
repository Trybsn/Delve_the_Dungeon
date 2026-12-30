<template>
  <section class="event">
    <div class="intro">
      <WallScene class="picture" :floor="run.floor"><PixelSprite :rows="EVENT_SPRITES[eventId]" /></WallScene>
      <div>
        <h1>{{ EVENTS[eventId].name }}</h1>
        <p>{{ EVENTS[eventId].text }}</p>
      </div>
    </div>
    <ChoiceCard
      v-for="choice in choices"
      :key="choice.id"
      :selected="selected === choice.id"
      :disabled="!choice.available"
      @click="selected = choice.id"
    >
      <span class="display">{{ choice.name }}</span>
      <EffectText v-for="(parts, i) in choice.description" :key="i" :parts="parts" />
      <span v-if="choice.reason" class="line">{{ choice.reason }}</span>
      <span v-if="choice.canKill" class="line bad">Failing would end your run</span>
    </ChoiceCard>
    <ion-button class="confirm" expand="block" :disabled="!selected" @click="confirm">
      {{ selectedName ?? 'Select a choice' }}
    </ion-button>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { computed, ref } from 'vue';

import ChoiceCard from '@/components/ChoiceCard.vue';
import EffectText from '@/components/EffectText.vue';
import PixelSprite from '@/components/PixelSprite.vue';
import WallScene from '@/components/WallScene.vue';
import { EVENTS } from '@/content/events';
import type { Choice, EventId, RunState } from '@/engine';
import { getEventChoices } from '@/engine';
import { EVENT_SPRITES } from '@/sprites/events';

const { run, eventId } = defineProps<{ run: RunState; eventId: EventId }>();
const emit = defineEmits<{ choose: [choice: Choice] }>();

const selected = ref<string | null>(null);
const choices = computed(() => getEventChoices(run, eventId));
const selectedName = computed(() => choices.value.find(({ id }) => id === selected.value)?.name);

function confirm(): void {
  if (selected.value) emit('choose', { type: 'event', choiceId: selected.value });
}
</script>

<style scoped>
.event {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
}

.intro {
  display: grid;
  gap: 0.75rem;
}

.picture {
  --floor: 1.5rem;

  height: 8rem;
  margin-inline: -1rem;
  padding-bottom: 0.5rem;
}

/* Tall phones have space for a larger picture. */
@media (min-height: 800px) and (max-width: 699px) {
  .picture {
    --pixel: 0.25rem;
    --floor: 2rem;

    height: 11rem;
    padding-bottom: 0.75rem;
  }
}

/* On small phones, a small picture is next to the text. */
@media (max-height: 700px) {
  .intro {
    grid-template-columns: 1fr auto;
  }

  .picture {
    --pixel: 0.125rem;
    --floor: 1rem;

    order: 1;
    width: 5rem;
    height: 5rem;
    margin: 0;
    padding: 0 0 0.25rem;
  }

  .picture :deep(.torch) {
    display: none;
  }
}

.line {
  display: block;
}

.confirm {
  margin-top: auto;
}
</style>
