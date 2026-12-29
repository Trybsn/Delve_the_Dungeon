<template>
  <section class="map-phase">
    <h2>{{ run.visited.length === 0 ? `Floor ${run.floor}: choose where to start` : 'Choose the next chamber' }}</h2>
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
        @click="$emit('choose', { type: 'enterChamber', chamberId: chamber.id })"
      >
        <PixelIcon :name="state === 'visited' ? 'visited' : chamber.type" />
        <span>{{ LABELS[chamber.type] }}</span>
      </button>
    </div>
    <UpgradeList :run="run" />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import PixelIcon from '@/components/PixelIcon.vue';
import UpgradeList from '@/components/UpgradeList.vue';
import type { Chamber, ChamberType, Choice, RunState } from '@/engine';
import { getReachableChambers } from '@/engine';

const { run } = defineProps<{ run: RunState }>();
defineEmits<{ choose: [choice: Choice] }>();

type RoomState = 'open' | 'visited' | 'closed';
const LABELS: Record<ChamberType, string> = { fight: 'Fight', elite: 'Elite', event: 'Event', boss: 'Boss' };
const STATE_LABELS: Record<RoomState, string> = {
  open: 'can be entered',
  visited: 'visited',
  closed: 'not reachable now',
};

const rooms = computed(() => {
  const reachable = new Set(getReachableChambers(run).map(({ id }) => id));
  const stateOf = ({ id }: Chamber): RoomState =>
    run.visited.includes(id) ? 'visited' : reachable.has(id) ? 'open' : 'closed';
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
      const walked = run.visited[run.visited.indexOf(from.chamber.id) + 1] === nextId && from.state === 'visited';
      const open = from.chamber.id === currentId;
      return { id: `${from.chamber.id}>${nextId}`, from, to, state: walked ? 'walked' : open ? 'open' : '' };
    }),
  );
  // Lit corridors are drawn last, so that dark ones never cover them.
  return list.sort((a, b) => Number(a.state !== '') - Number(b.state !== ''));
});
</script>

<style scoped>
.map-phase {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.5rem;
}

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
  stroke: #151125;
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
