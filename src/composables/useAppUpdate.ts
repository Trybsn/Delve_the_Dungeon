import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import type { Ref } from 'vue';
import { readonly, ref } from 'vue';

const isUpdateReady = ref(false);
let reload: (() => Promise<void>) | null = null;

/** Stores the app on the device, so that it works offline. The files of the Android app are always there. */
export function startOfflineUse(): void {
  if (Capacitor.isNativePlatform()) return;
  reload = registerSW({
    onNeedRefresh() {
      isUpdateReady.value = true;
    },
  });
}

/** A new version waits until the player asks for it, so it never interrupts a run. */
export function useAppUpdate(): { isUpdateReady: Readonly<Ref<boolean>>; update: () => void } {
  return { isUpdateReady: readonly(isUpdateReady), update: () => void reload?.() };
}
