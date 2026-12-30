<template>
  <div class="fighter" :class="side">
    <!-- Scenery behind the fighter. It doesn't take any space. -->
    <slot name="behind" />
    <div class="above"><slot name="above" /></div>
    <div class="info">
      <h2>{{ name }}</h2>
      <StatBar label="HP" :value="hp" :max="maxHp" color="var(--attack)" />
      <slot />
      <!-- Keeps its space when it is empty, so that nothing moves when a status starts or ends. -->
      <div class="statuses">
        <InfoTip
          v-for="{ id, name: status, value, text } in statuses"
          :key="id"
          class="status"
          :label="value ? `${status} ${value}` : status"
          :align="side === 'enemy' ? 'end' : 'start'"
        >
          <PixelSprite :rows="EFFECT_SPRITES[id]" :scale="2" />{{ value }}
          <template #tip
            ><b>{{ status }}</b
            ><br />{{ text }}</template
          >
        </InfoTip>
      </div>
    </div>
    <div class="body" :class="{ acting: effects.acting, hit: effects.hit }">
      <CharacterSprite :name="sprite" :class="{ elite }" />
      <span v-if="effects.float" :key="effects.float.key" class="float" :class="effects.float.kind" aria-hidden="true">
        {{ effects.float.text }}
      </span>
    </div>
    <slot name="front" />
  </div>
</template>

<script setup lang="ts">
import CharacterSprite from './CharacterSprite.vue';
import InfoTip from './InfoTip.vue';
import PixelSprite from './PixelSprite.vue';
import StatBar from './StatBar.vue';

import type { SideEffects } from '@/composables/useFightPlayback';
import type { ClassId, EnemyId, Side, StatusId } from '@/engine';
import { EFFECT_SPRITES } from '@/sprites/effects';

export interface StatusInfo {
  id: StatusId;
  name: string;
  /** Its strength or the remaining turns, next to the icon. */
  value?: string;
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

  display: grid;
  grid-template-areas: 'above above' 'info body';
  /* A fixed width, because a long intent above would make an automatic column wider. */
  grid-template-columns: minmax(0, 18rem) auto;
  gap: 0.5rem 1.25rem;
  align-content: end;
  align-items: end;
  justify-content: end;
  padding: 0.5rem 1rem;
}

.player {
  --lunge: 1.5rem;

  grid-template-areas: 'body info';
  grid-template-columns: auto minmax(0, 18rem);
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

/* In front of the scenery. The outline keeps the text readable on everything that can be behind it. */
.info {
  position: relative;
  z-index: 1;
  grid-area: info;
  text-shadow: var(--text-outline);
}

/* The enemy's name, HP and statuses sit next to its sprite. */
.enemy .info {
  text-align: end;
}

/* The scenery is placed in it. */
.enemy {
  position: relative;
}

.enemy .statuses {
  justify-content: end;
}

.statuses :deep(.bubble) {
  max-width: min(15rem, 100%);
  text-align: start;
  text-shadow: none;
}

.body {
  position: relative;
  grid-area: body;
}

/* A shadow on the floor. Under the Bat, it shows that the Bat is flying. */
.body::before {
  position: absolute;
  right: 6%;
  bottom: calc(-1 * var(--pixel));
  left: 6%;
  height: calc(3 * var(--pixel));
  content: '';
  background: rgb(20 17 31 / 55%);
}

.body svg {
  position: relative;
}

.elite {
  filter: hue-rotate(-60deg) drop-shadow(var(--pixel) 0 0 var(--torch))
    drop-shadow(calc(-1 * var(--pixel)) 0 0 var(--torch));
}

.statuses {
  position: relative;
  display: flex;
  column-gap: 0.875rem;
  height: 1.75rem;
  white-space: nowrap;
}

.status {
  font-weight: 700;
  color: var(--torch);
}

/* A larger area to tap than the icon itself. */
.status :deep(button) {
  position: relative;
  display: flex;
  gap: 0.25rem;
  align-items: center;
  height: 1.75rem;
}

.statuses :deep(.bubble) {
  font-weight: 500;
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

/* All statuses at once fit next to the sprite of a normal enemy. */
@media (max-width: 400px) {
  .statuses {
    column-gap: 0.4375rem;
  }
}

@media (max-height: 700px) {
  .fighter {
    row-gap: 0.25rem;
    padding-block: 0.375rem;
  }
}
</style>
