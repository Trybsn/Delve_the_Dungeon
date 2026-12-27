<template>
  <section class="event">
    <h1>{{ EVENTS[eventId].name }}</h1>
    <p>{{ EVENTS[eventId].text }}</p>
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
import { EVENTS } from '@/content/events';
import type { Choice, EventId, RunState } from '@/engine';
import { getEventChoices } from '@/engine';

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

.line {
  display: block;
}

.confirm {
  margin-top: auto;
}
</style>
