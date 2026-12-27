<template>
  <div class="fighter" :class="side">
    <div class="above"><slot name="above" /></div>
    <div class="info">
      <h2>{{ name }}</h2>
      <StatBar label="HP" :value="hp" :max="maxHp" color="var(--attack)" />
      <slot />
      <!-- Keeps its space when it is empty, so that nothing moves when a status starts or ends. -->
      <div class="statuses">
        <InfoTip
          v-for="{ label, text } in statuses"
          :key="label"
          class="status"
          :text="text"
          :align="side === 'enemy' ? 'end' : 'start'"
          >{{ label }}</InfoTip
        >
      </div>
    </div>
    <div class="body" :class="{ acting: effects.acting, hit: effects.hit }">
      <CharacterSprite :name="sprite" :class="{ elite }" />
      <span v-if="effects.float" :key="effects.float.key" class="float" :class="effects.float.kind" aria-hidden="true">
        {{ effects.float.text }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import CharacterSprite from './CharacterSprite.vue';
import InfoTip from './InfoTip.vue';
import StatBar from './StatBar.vue';

import type { SideEffects } from '@/composables/useFightPlayback';
import type { ClassId, EnemyId, Side } from '@/engine';

export interface StatusInfo {
  label: string;
  /** Explains what the status does. */
  text: string;
}

defineProps<{
  side: Side;
  sprite: ClassId | EnemyId;
  name: string;
  elite?: boolean;
  hp: number;
  maxHp: number;
  statuses: StatusInfo[];
  effects: SideEffects;
}>();
</script>

<style scoped>
.fighter {
  --lunge: -1.5rem;

  /* Characters grow on tall screens. Whole steps of 1rem keep their pixels even. */
  --sprite: 6rem;
  --sprite: clamp(6rem, round(down, (100dvh - 28rem) / 2, 1rem), 10rem);

  display: grid;
  grid-template-areas: 'above above' 'info body';
  /* A fixed width, because a long intent above would make an automatic column wider. */
  grid-template-columns: minmax(0, 18rem) var(--sprite);
  gap: 0.5rem 1.25rem;
  align-content: end;
  align-items: end;
  justify-content: end;
  padding: 0.5rem 1rem;
}

.player {
  --lunge: 1.5rem;

  grid-template-areas: 'body info';
  grid-template-columns: var(--sprite) minmax(0, 18rem);
  align-content: center;
  justify-content: start;
}

.above {
  position: relative;
  grid-area: above;
  justify-self: end;
}

.above :deep(button) {
  display: block;
}

.player .above {
  display: none;
}

.info {
  grid-area: info;
}

/* The enemy's name, HP and statuses sit next to its sprite. */
.enemy .info {
  text-align: end;
}

.enemy .statuses {
  justify-content: end;
}

.statuses :deep(.bubble) {
  max-width: min(15rem, 100%);
  text-align: start;
}

.body {
  position: relative;
  grid-area: body;
  width: var(--sprite);
}

.elite {
  filter: hue-rotate(-60deg) drop-shadow(0.1875rem 0 0 var(--torch)) drop-shadow(-0.1875rem 0 0 var(--torch));
}

.statuses {
  position: relative;
  display: flex;
  column-gap: 0.875rem;
  height: 1.75rem;
  white-space: nowrap;
}

.status {
  color: var(--torch);
}

/* A larger area to tap than the text itself. */
.status :deep(button) {
  position: relative;
  min-height: 1.75rem;
  text-decoration: underline dotted;
  text-underline-offset: 0.25rem;
}

.status :deep(button)::after {
  position: absolute;
  inset: -0.375rem;
  content: '';
}

.acting {
  animation: lunge 280ms steps(5);
}

.hit {
  animation: shake 280ms steps(6);
}

.float {
  position: absolute;
  top: -0.5rem;
  left: 50%;
  font-family: var(--display-font);
  font-size: 3rem;
  line-height: 1;
  text-shadow:
    0.1875rem 0 #151125,
    -0.1875rem 0 #151125,
    0 0.1875rem #151125,
    0 -0.1875rem #151125;
  pointer-events: none;
  transform: translateX(-50%);
  animation: float 900ms steps(12) forwards;
}

.damage {
  color: var(--bad);
}

.heal {
  color: var(--good);
}

@keyframes lunge {
  50% {
    transform: translateX(var(--lunge));
  }
}

@keyframes shake {
  20%,
  60% {
    filter: brightness(2.5);
    transform: translateX(-0.375rem);
  }

  40%,
  80% {
    transform: translateX(0.375rem);
  }
}

@keyframes float {
  60% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -2rem);
  }
}

@media (max-height: 700px) {
  .fighter {
    row-gap: 0.25rem;
    padding-block: 0.375rem;
  }
}
</style>
