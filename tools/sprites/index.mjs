/** Draws all sprites, and writes them to src/sprites and the Android icon. Run with `npm run sprites`. */
import { writeFileSync } from 'node:fs';

import { PALETTE } from '../../src/sprites/palette.ts';

import { SPRITES } from './characters.mjs';
import { EFFECT_SPRITES } from './effects.mjs';
import { EVENT_SPRITES, TORCH } from './events.mjs';

const write = (path, text) => writeFileSync(new URL(`../../${path}`, import.meta.url), text);
const list = (rows, indent) => rows.map((row) => `${indent}'${row}',\n`).join('');

/** Writes one TypeScript file with an object that has a sprite for each key. */
function writeSprites(file, tool, imports, constant, type, sprites, extra = '') {
  const entries = Object.entries(sprites).map(([name, draw]) => `  ${name}: [\n${list(draw().toRows(), '    ')}  ],\n`);
  write(
    `src/sprites/${file}.ts`,
    `import type { ${imports} } from '@/engine';

/** Drawn by tools/sprites/${tool}.mjs. Change the drawing there and run \`npm run sprites\`. */
export const ${constant}: Record<${type}, string[]> = {
${entries.join('')}};
${extra}`,
  );
}

writeSprites('characters', 'characters', 'ClassId, EnemyId', 'CHARACTER_SPRITES', 'ClassId | EnemyId', SPRITES);
writeSprites(
  'events',
  'events',
  'EventId',
  'EVENT_SPRITES',
  'EventId',
  EVENT_SPRITES,
  `\nexport const TORCH = [\n${list(TORCH(), '  ')}];\n`,
);
writeSprites('effects', 'effects', 'StatusId, UpgradeId', 'EFFECT_SPRITES', 'StatusId | UpgradeId', EFFECT_SPRITES);

// A draft of the Android icon: the Knight, 2dp for each pixel, inside the part that is never cut off.
const paths = {};
SPRITES.knight()
  .toRows()
  .forEach((row, y) => {
    for (const { 0: strip, index: x } of row.matchAll(/([^.])\1*/g)) {
      paths[strip[0]] = `${paths[strip[0]] ?? ''}M${x},${y}h${strip.length}v1h-${strip.length}z`;
    }
  });
const icon = Object.entries(paths).map(
  ([color, d]) => `        <path android:fillColor="${PALETTE[color]}" android:pathData="${d}" />\n`,
);
write(
  'android/app/src/main/res/drawable/ic_launcher_foreground.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<!-- Drawn by tools/sprites. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group android:translateX="22" android:translateY="22" android:scaleX="2" android:scaleY="2">
${icon.join('')}    </group>
</vector>
`,
);
