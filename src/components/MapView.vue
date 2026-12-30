<template>
  <div class="map">
    <svg class="corridors" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <g v-for="layer in ['edge', 'floor']" :key="layer" :class="layer">
        <line
          v-for="{ id, from, to, state } in corridors"
          :key="id"
          :class="state"
          :x1="from.x"
          :y1="from.y"
          :x2="to.x"
          :y2="to.y"
          vector-effect="non-scaling-stroke"
        />
      </g>
    </svg>
    <button
      v-for="{ chamber, x, y, state } in rooms"
      :key="chamber.id"
      class="tile room"
      :class="[state, chamber.type]"
      :style="{ left: `${x}%`, top: `${y}%` }"
      type="button"
      :disabled="state !== 'open'"
      :aria-label="`${LABELS[chamber.type]}, row ${chamber.row}, ${STATE_LABELS[state]}`"
      @click="$emit('choose', chamber.id)"
    >
      <PixelIcon :name="state === 'visited' ? 'visited' : chamber.type" />
      <span>{{ state === 'here' ? 'You' : LABELS[chamber.type] }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import PixelIcon from './PixelIcon.vue';

import type { Chamber, ChamberType, RunState } from '@/engine';
import { getNextChambers } from '@/engine';

/** The map of the current floor. Chambers can only be entered while the run is in the phase "map". */
const { run } = defineProps<{ run: RunState }>();
defineEmits<{ choose: [chamberId: string] }>();

/** `here` and `next` are only used while the current chamber isn't finished. */
type RoomState = 'open' | 'here' | 'next' | 'visited' | 'closed';
const LABELS: Record<ChamberType, string> = { fight: 'Fight', elite: 'Elite', event: 'Event', boss: 'Boss' };
const STATE_LABELS: Record<RoomState, string> = {
  open: 'can be entered',
  here: 'you are here',
  next: 'can be entered next',
  visited: 'visited',
  closed: 'not reachable now',
};

const rooms = computed(() => {
  const canEnter = run.phase.type === 'map';
  const next = new Set(getNextChambers(run).map(({ id }) => id));
  const stateOf = ({ id }: Chamber): RoomState => {
    if (!canEnter && id === run.visited.at(-1)) return 'here';
    if (run.visited.includes(id)) return 'visited';
    if (next.has(id)) return canEnter ? 'open' : 'next';
    return 'closed';
  };
  return run.map.flatMap((row, rowIndex) =>
    row.map((chamber, column) => ({
      chamber,
      // The first row is at the bottom and the boss at the top.
      x: ((column + 0.5) / row.length) * 100,
      y: 100 - ((rowIndex + 0.5) / run.map.length) * 100,
      state: stateOf(chamber),
    })),
  );
});

const corridors = computed(() => {
  const byId = new Map(rooms.value.map((room) => [room.chamber.id, room]));
  const currentId = run.visited.at(-1);
  const list = rooms.value.flatMap((from) =>
    from.chamber.next.map((nextId) => {
      const to = byId.get(nextId)!;
      const walked =
        run.visited[run.visited.indexOf(from.chamber.id) + 1] === nextId && run.visited.includes(from.chamber.id);
      const open = from.chamber.id === currentId;
      return { id: `${from.chamber.id}>${nextId}`, from, to, state: walked ? 'walked' : open ? 'open' : '' };
    }),
  );
  // Lit corridors are drawn last, so that dark ones never cover them.
  return list.sort((a, b) => Number(a.state !== '') - Number(b.state !== ''));
});
</script>

<style scoped>
.map {
  position: relative;
  flex: 1;
  min-height: 22rem;
}

.corridors {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.edge line {
  stroke: var(--shade);
  stroke-width: 1.375rem;
}

.floor line {
  stroke: var(--wall);
  stroke-width: 0.875rem;
}

.floor line.walked {
  stroke: #7a5a32;
}

.floor line.open {
  stroke: var(--torch);
}

.room {
  position: absolute;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.125rem;
  width: 4.875rem;
  height: 3.375rem;
  line-height: 1;
  transform: translate(-50%, -50%);
}

.closed {
  color: var(--bone-dim);
  background: var(--wall);
  box-shadow: inset 0 0 0 0.25rem var(--stone);
}

.visited {
  color: var(--torch);
  background: #46362c;
  box-shadow: none;
}

.open {
  color: #2a1c08;
  background: var(--torch);
  box-shadow: inset 0 -0.25rem 0 rgb(0 0 0 / 25%);
}

/* Only for looking: light, but without the filled colour of what can be tapped. */
.here,
.next {
  color: var(--torch);
  background: var(--wall);
  box-shadow: inset 0 0 0 0.25rem var(--torch);
}

.here {
  color: var(--bone);
  background: #7a5a32;
  box-shadow: inset 0 0 0 0.25rem var(--bone);
}

.closed.elite {
  color: #ff9a9f;
  box-shadow: inset 0 0 0 0.25rem var(--attack);
}

.boss {
  width: 7rem;
  height: 3.75rem;
  font-size: 1.125rem;
}
</style>
