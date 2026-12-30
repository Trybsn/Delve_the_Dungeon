<template>
  <section class="fight">
    <div class="stage" :class="[room, { wide }]" :style="{ '--enemy-columns': columns, '--enemy-rows': rows }">
      <FighterPanel
        class="dungeon-wall"
        side="enemy"
        :sprite="fight.enemyId"
        :elite="fight.elite"
        :name="`${fight.elite ? 'Elite ' : ''}${ENEMIES[fight.enemyId].name}`"
        :hp="fight.enemy.hp"
        :max-hp="fight.enemy.maxHp"
        :statuses="getEnemyStatuses(fight, passives)"
        :effects="effects.enemy"
      >
        <template #behind>
          <RoomScenery :room="room" layer="back" />
          <!-- Not on floor 1, and not in the final fight, which needs the whole wall. -->
          <div v-if="run.floor > 1 && !wide" class="light"><WallTorch :floor="run.floor" /></div>
        </template>
        <template #front>
          <RoomScenery :room="room" layer="front" />
        </template>
        <template #above>
          <InfoTip :text="describeMove(intent.move, intent.damage, passives.guardReversed > 0)" align="end">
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
        v-for="{ info, name, lines, cost } in buttons"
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
        <span v-if="cost" class="cost">{{ cost }}</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { getEnemyStatuses, getPlayerStatuses } from './fightTexts';

import RoomScenery, { getRoom } from '@/components/RoomScenery.vue';
import FighterPanel from '@/components/FighterPanel.vue';
import InfoTip from '@/components/InfoTip.vue';
import PixelIcon from '@/components/PixelIcon.vue';
import WallTorch from '@/components/WallTorch.vue';
import type { SideEffects } from '@/composables/useFightPlayback';
import { CLASSES, SPECIALS } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { RULES } from '@/content/rules';
import type { ActionId, ActionInfo, Choice, FightState, RunState, Side, SpecialId } from '@/engine';
import { describeMove, getActions, getIntent, getPassives, getStoredLimit } from '@/engine';
import { CHARACTER_SPRITES } from '@/sprites/characters';

const { run, fight } = defineProps<{
  run: RunState;
  fight: FightState;
  locked: boolean;
  effects: Record<Side, SideEffects>;
  message: string;
}>();
const emit = defineEmits<{ choose: [choice: Choice] }>();

const intent = computed(() => getIntent(run, fight));
const passives = computed(() => getPassives(run));
const rows = computed(() => CHARACTER_SPRITES[fight.enemyId].length);
const columns = computed(() => CHARACTER_SPRITES[fight.enemyId][0].length);
const room = computed(() => getRoom(fight.enemyId, run.floor));
const wide = computed(() => columns.value > rows.value);

/** Each button has space for two lines below its name, so a line holds up to two things. */
const buttons = computed(() => {
  const { attack, defend, rest, special } = getActions(run, fight);
  const { special: specialId } = CLASSES[run.character.classId];
  return [
    { info: attack, name: 'Attack', lines: [attack.reason ?? `Deals ${attack.damage} damage`], cost: costOf(attack) },
    { info: defend, name: 'Defend', lines: defendLines(defend), cost: costOf(defend) },
    { info: rest, name: 'Rest', lines: restLines(rest), cost: '' },
    { info: special, name: SPECIALS[specialId].name, ...specialTexts(specialId, special) },
  ];
});

const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(', ');

function costOf({ available, staminaCost, hpCost }: ActionInfo): string {
  return available ? join(staminaCost > 0 && `−${staminaCost} stamina`, hpCost > 0 && `−${hpCost} HP`) : '';
}

/** What the Special does, and what the class has collected for it. */
function specialTexts(id: SpecialId, info: ActionInfo): { lines: string[]; cost: string } {
  const { stored, charges } = fight.player;
  const { reason, damage, blocked, staminaGain, hpCost } = info;
  const extra = join(blocked !== undefined && `blocks ${blocked}`, info.available && hpCost > 0 && `−${hpCost} HP`);
  const deals = reason ?? (extra ? `Deals ${damage}, ${extra}` : `Deals ${damage} damage`);
  switch (id) {
    case 'retaliate':
      return { lines: [deals, `Stored: ${stored}/${getStoredLimit(run)}`], cost: '' };
    case 'arcaneBlast':
      return { lines: [deals, `Charges: ${charges}/${RULES.maxCharges}`], cost: '' };
    case 'backstab':
      return { lines: [deals], cost: staminaGain && !reason ? `+${staminaGain} stamina` : costOf(info) };
  }
}

function defendLines({ reason, blocked }: ActionInfo): string[] {
  if (reason) return [reason];
  return [blocked === undefined ? 'No attack to block' : `Blocks ${blocked} damage`];
}

function restLines({ staminaGain, blocked, hpCost }: ActionInfo): string[] {
  const gain = staminaGain ? `+${staminaGain} stamina` : hpCost > 0 ? 'Stamina full' : 'Stamina is full';
  const charges = Math.min(passives.value.chargesFromRest, RULES.maxCharges - fight.player.charges);
  const charge = charges > 0 && `+${charges} ${charges === 1 ? 'charge' : 'charges'}`;
  const second =
    blocked === undefined ? join(charge) : charge ? `${charge}, block ${blocked}` : `Blocks ${blocked} damage`;
  return [join(gain, hpCost > 0 && `−${hpCost} HP`), ...(second ? [second] : [])];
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
  /* The height of both sprites, which stand below each other. */
  --rows: calc(32 + var(--enemy-rows));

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

/*
 * The final boss is wider than high, and gets the full width. Its name, HP and statuses are above it, next
 * to the intent, which has a fixed width so that a longer name doesn't change the HP bar.
 */
.wide {
  --other-width: 2rem;
  --info-height: 3rem;
}

.wide .enemy {
  grid-template-areas: 'info above' 'body body';
  grid-template-columns: minmax(0, 1fr) 11rem;
  justify-content: stretch;
}

.wide .enemy :deep(.info),
.wide .enemy :deep(.above) {
  align-self: start;
}

.wide .enemy :deep(.info) {
  text-align: start;
}

.wide .enemy :deep(.body) {
  justify-self: end;
}

.wide .enemy :deep(.statuses) {
  justify-content: start;
}

.wide .enemy :deep(.statuses .bubble) {
  right: auto;
  left: 0;
  max-width: 15rem;
}

/* Older Android versions can't round, and keep the fixed size. */
@supports (width: round(down, 1px, 1px)) {
  .stage {
    --pixel: clamp(
      0.125rem,
      round(
        down,
        min(
          (100dvh - var(--other-height) - var(--info-height, 0rem)) / var(--rows),
          (min(100vw, 40rem) - var(--other-width)) / var(--enemy-columns)
        ),
        0.0625rem
      ),
      0.3125rem
    );
  }
}

/* Both stand on the same floor. It starts behind the enemy, and the player is closer. */
.stage {
  --floor: 2.25rem;

  position: relative;
}

/* Cuts off the light of the torch where the wall ends. */
.light {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

/* In the free corner next to the intent. Its size doesn't change with the fighters. */
.torch {
  --pixel: 0.1875rem;

  top: 1.5rem;
  left: 1.375rem;
}

.stage .enemy {
  flex: 1;
}

.stage .player {
  flex: 1;
  /* Continues the ground behind the enemy. */
  background: var(--ground) 0 calc(0.375rem - var(--floor)) / 24rem 9rem;
  image-rendering: var(--picture-rendering);
}

/* The wall without the cracks where the claw marks are. */
.floor3 {
  --bricks: var(--fight-bricks);
}

/* Above the slime and the ritual circle on the ground. The other enemies keep their HP bar next to the feet. */
.slimeKing .enemy :deep(.info) {
  margin-bottom: 0.5rem;
}

.necromancer .enemy :deep(.info) {
  margin-bottom: 0.875rem;
}

.intent {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  height: 3rem;
  padding: 0.375rem 0.75rem;
}

/* Lighter than a tile, because it is in front of the wall. */
.intent {
  background: var(--intent);
  box-shadow:
    inset 0 0.25rem 0 var(--intent-edge),
    inset 0 -0.25rem 0 rgb(0 0 0 / 30%);
}

.intent.attack {
  background: #8c2f3b;
  box-shadow: inset 0 0.25rem 0 var(--attack);
}

.intent.frozen {
  background: #2b5590;
  box-shadow: inset 0 0.25rem 0 #8fd8f0;
}

.amount {
  font-size: 2rem;
  line-height: 1;
}

.stamina {
  display: flex;
  white-space: nowrap;
  gap: 0.625rem;
  align-items: center;
}

/* They become narrower when upgrades and relics add many. */
.pips {
  display: flex;
  flex: 1;
  gap: 0.25rem;
}

.pips i {
  flex: 0 1 0.75rem;
  height: 0.75rem;
  background: var(--shade);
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
  gap: 0.375rem;
  align-items: center;
  margin-bottom: 0.125rem;
  white-space: nowrap;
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

/* The longest line, such as "Deals 120, blocks 16", fits in half of the narrowest phone. */
@media (max-width: 400px) {
  .action {
    padding-inline: 0.375rem 0.25rem;
  }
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

/* The final boss is small here, and moves up next to its statuses. */
@media (max-height: 700px) and (max-width: 699px) {
  .wide .enemy :deep(.body) {
    margin-top: -1.75rem;
  }

  .wide .enemy :deep(.statuses) {
    column-gap: 0.5rem;
  }
}

/*
 * On a computer there is much more width than height. The final boss is as high as the room here: its name
 * and HP are on its left, and its feet are just above the player's HP bar. The player keeps a small size.
 */
@media (min-width: 700px) {
  .wide {
    --other-width: 14rem;
    --info-height: 0rem;
    --other-height: 29rem;
    --rows: var(--enemy-rows);
    /* From the floor under the boss to the bottom of the room. */
    --front: 4.25rem;
    --floor: calc(var(--front) + 3rem);

    position: relative;
  }

  .wide .enemy {
    grid-template: 'info above' minmax(0, 1fr) / minmax(0, 1fr) calc(var(--enemy-columns) * var(--pixel));
    column-gap: 1rem;
    align-content: stretch;
    padding-block: 0.25rem var(--front);
  }

  .wide .enemy :deep(.body) {
    grid-area: above;
  }

  .wide .player {
    --pixel: 0.125rem;

    position: absolute;
    inset: auto 0 0;
    /* The HP bar ends before the feet of the boss. */
    grid-template-columns: auto minmax(0, 12.75rem);
    align-items: end;
    background: none;
  }
}

/* A low window on a computer. */
@media (min-width: 700px) and (max-height: 700px) {
  .wide {
    --other-height: 26rem;
  }
}
</style>
