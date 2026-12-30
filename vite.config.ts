import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  // GitHub Pages serves the game from a subfolder, see .github/workflows/pages.yml. Everything else uses the root.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    vue(),
    legacy(),
    VitePWA({
      // The app asks before it reloads, and the Android app doesn't use this at all. See useAppUpdate.
      registerType: 'prompt',
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,png}'],
        // Only for browsers that are too old for offline use.
        globIgnores: ['**/*-legacy*'],
      },
      manifest: {
        name: 'Delve the Dungeon',
        short_name: 'Delve the Dungeon',
        description: 'A turn-based roguelike with 3 classes, 3 floors and a boss on each floor',
        lang: 'en',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#151125',
        theme_color: '#151125',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    // The engine runs without a browser. Browser tests are in tests/app and use Playwright.
    environment: 'node',
    include: ['tests/engine/**/*.spec.ts', 'tests/store/**/*.spec.ts', 'tests/simulation/**/*.spec.ts'],
  },
});
