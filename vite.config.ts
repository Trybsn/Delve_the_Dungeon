import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), legacy()],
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
