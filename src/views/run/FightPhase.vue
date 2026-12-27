<template>
  <section class="fight">
    <div class="stage" :style="{ '--enemy-columns': CHARACTER_SPRITES[fight.enemyId].length }">
      <FighterPanel
        side="enemy"
        :sprite="fight.enemyId"
        :elite="fight.elite"
        :name="`${fight.elite ? 'Elite ' : ''}${ENEMIES[fight.enemyId].name}`"
        :hp="fight.enemy.hp"
        :max-hp="fight.enemy.maxHp"
        :statuses="getEnemyStatuses(fight)"
        :effects="effects.enemy"
      >
        <template #above>
          <InfoTip :text="describeMove(intent.move, intent.damage)" align="end">
            <span class="tile intent" :class="intent.kind">
              <PixelIcon :name="intent.kind === 'guard' ? 'defend' : intent.kind" />
              <span v-if="intent.damage !== undefined" class="display amount">{{ intent.damage }}</span>
              <span>{{ intent.move.name }}</span>
            </span>
          </InfoTip>
        </template>
      </FighterPanel>
      <FighterPanel
        side="player"
        :sprite="run.character.classId"
        :name="CLASSES[run.character.classId].name"
        :hp="run.character.hp"
        :max-hp="run.character.maxHp"
        :statuses="getPlayerStatuses(fight)"
        :effects="effects.player"
      >
        <p class="stamina">
          <span>Stamina {{ fight.player.stamina }}/{{ run.character.maxStamina }}</span>
          <span class="pips" aria-hidden="true">
            <i v-for="n in run.character.maxStamina" :key="n" :class="{ full: n <= fight.player.stamina }" />
          </span>
        </p>
      </FighterPanel>
    </div>

    <p class="message" role="status">{{ message || 'Choose your first action.' }}</p>

    <div class="actions">
      <button
        v-for="{ info, name, lines } in buttons"
        :key="info.action"
        class="tile action"
        :class="info.action"
        type="button"
        :disabled="locked || !info.available"
        :data-unavailable="!info.available || undefined"
        @click="act(info.action)"
      >
        <span class="title"
          ><PixelIcon :name="info.action" /><span class="display">{{ name }}</span></span
        >
        <span v-for="line in lines" :key="line">{{ line }}</span>
        <span v-if="info.available && info.staminaCost > 0" class="cost">−{{ info.staminaCost }} stamina</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { getEnemyStatuses, getPlayerStatuses } from './fightTexts';

import FighterPanel from '@/components/FighterPanel.vue';
import InfoTip from '@/components/InfoTip.vue';
import PixelIcon from '@/components/PixelIcon.vue';
import type { SideEffects } from '@/composables/useFightPlayback';
import { CLASSES, SPECIALS } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { RULES } from '@/content/rules';
import type { ActionId, ActionInfo, Choice, FightState, RunState, Side } from '@/engine';
import { describeMove, getActions, getIntent } from '@/engine';
import { CHARACTER_SPRITES } from '@/sprites/characters';

const { run, fight } = defineProps<{
  run: RunState;
  fight: FightState;
  locked: boolean;
  effects: Record<Side, SideEffects>;
  message: string;
}>();
const emit = defineEmits<{ choose: [choice: Choice] }>();

const intent = computed(() => getIntent(fight));

const buttons = computed(() => {
  const { attack, defend, rest, special } = getActions(run, fight);
  const { stored } = fight.player;
  return [
    { info: attack, name: 'Attack', lines: [attack.reason ?? `Deals ${attack.damage} damage`] },
    { info: defend, name: 'Defend', lines: defendLines(defend) },
    { info: rest, name: 'Rest', lines: [rest.staminaGain ? `+${rest.staminaGain} stamina` : 'Stamina is full'] },
    {
      info: special,
      name: SPECIALS[CLASSES[run.character.classId].special].name,
      lines: [special.reason ?? `Deals ${special.damage} damage`, `Stored: ${stored}/${RULES.retaliateLimit}`],
    },
  ];
});

function defendLines({ reason, blocked }: ActionInfo): string[] {
  if (reason) return [reason];
  return [blocked === undefined ? 'No attack to block' : `Blocks ${blocked} damage`];
}

function act(action: ActionId): void {
  emit('choose', { type: 'action', action });
}
</script>

<style scoped>
.fight {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
}

.stage {
  /* Everything in a fight except the two sprites. */
  --other-height: calc(27.25rem + var(--ion-safe-area-top, 0px) + var(--ion-safe-area-bottom, 0px));
  --other-width: 13.25rem;

  /*
   * One pixel of a sprite. It is the same for both fighters, so a boss is larger and not only finer.
   * It grows with the free space, in whole steps that keep the pixels even.
   */
  --pixel: 0.1875rem;

  display: flex;
  flex: 1;
  flex-direction: column;
  margin-inline: -1rem;
}

/* Older Android versions can't round, and keep the fixed size. */
@supports (width: round(down, 1px, 1px)) {
  .stage {
    --pixel: clamp(
      0.125rem,
      round(
        down,
        min(
          (100dvh - var(--other-height)) / (32 + var(--enemy-columns)),
          (100vw - var(--other-width)) / var(--enemy-columns)
        ),
        0.0625rem
      ),
      0.3125rem
    );
  }
}

/* Both stand on the same floor. It starts behind the enemy, and the player is closer. */
.stage .enemy {
  --floor: 2.25rem;

  flex: 1;
  background:
    linear-gradient(transparent 0 calc(100% - var(--floor)), #383160 0 calc(100% - var(--floor) + 0.375rem), #2a2446 0),
    var(--bricks) var(--wall);
}

.stage .player {
  flex: 1;
  background: #2a2446;
}

.intent {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  height: 3rem;
  padding: 0.375rem 0.75rem;
}

.intent.attack {
  background: #8c2f3b;
  box-shadow: inset 0 0.25rem 0 var(--attack);
}

.amount {
  font-size: 2rem;
  line-height: 1;
}

.stamina {
  display: flex;
  gap: 0.625rem;
  align-items: center;
}

.pips {
  display: flex;
  gap: 0.25rem;
}

.pips i {
  width: 0.75rem;
  height: 0.75rem;
  background: #151125;
  border: 0.125rem solid var(--stone-light);
}

.pips i.full {
  background: var(--torch);
  border-color: var(--torch);
}

/* Always two lines, so that the buttons below never move. */
.message {
  height: 2.7em;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: 1fr;
  gap: 0.625rem;
}

.action {
  --color: var(--stone-light);

  display: flex;
  flex-direction: column;
  /* The title and two lines of text, also when there is only one. */
  height: 5.75rem;
  padding: 0.75rem 0.75rem 0.625rem;
  line-height: 1.2;
  box-shadow:
    inset 0 0.3125rem 0 var(--color),
    inset 0 -0.25rem 0 rgb(0 0 0 / 30%);
}

.title {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 0.125rem;
}

/* Lets a tap on a locked button reach the page, where it skips the animations. */
.action:disabled {
  pointer-events: none;
}

.action svg {
  color: var(--color);
}

.action.attack {
  --color: var(--attack);
}

.action.defend {
  --color: var(--defend);
}

.action.rest {
  --color: var(--rest);
}

.action.special {
  --color: var(--special);
}

.action:active {
  background: var(--stone-light);
}

.action[data-unavailable] {
  --color: var(--stone-light);

  color: var(--bone-dim);
  background: var(--wall);
}

.cost {
  color: var(--bone-dim);
}

/* Very small phones: everything stays visible without scrolling. */
@media (max-height: 700px) {
  .stage {
    --other-height: calc(24.5rem + var(--ion-safe-area-top, 0px) + var(--ion-safe-area-bottom, 0px));
  }

  .fight {
    gap: 0.5rem;
    margin-bottom: -0.5rem;
  }

  .intent {
    height: 2.5rem;
  }

  .actions {
    gap: 0.5rem;
  }

  .action {
    height: 5.25rem;
    padding-block: 0.5625rem 0.375rem;
  }
}
</style>
