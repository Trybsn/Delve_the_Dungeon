<template>
  <button class="tile back" type="button" aria-label="Back" @click="router.navigate('/menu', 'back', 'pop')">
    <PixelIcon name="back" />
  </button>
</template>

<script setup lang="ts">
import { useIonRouter } from '@ionic/vue';

import PixelIcon from './PixelIcon.vue';

const router = useIonRouter();
</script>

<style scoped>
.back {
  display: grid;
  flex: none;
  place-items: center;
  width: 3rem;
  height: 3rem;
  margin-bottom: 1rem;
}
</style>
