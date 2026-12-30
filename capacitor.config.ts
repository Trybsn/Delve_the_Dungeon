import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.trybsn.roguegame',
  appName: 'Delve the Dungeon',
  webDir: 'dist',
  // Shown until the first screen is ready, and the same as behind the game.
  backgroundColor: '#151125',
  plugins: {
    SystemBars: {
      // Light text and icons, because the game is always dark.
      style: 'DARK',
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
