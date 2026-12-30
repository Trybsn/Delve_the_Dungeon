/** Draws all sprites, and writes them to src/sprites, the Android icon, the icons of the PWA and gallery/. Run with `npm run sprites`. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

import { PALETTE } from '../../src/sprites/palette.ts';

import { ROOMS } from './rooms.mjs';
import { CLASS_SPRITES, ENEMY_SPRITES, PORTRAITS } from './characters.mjs';
import { RELIC_SPRITES, SPECIAL_CHANGE_SPRITES, STATUS_SPRITES, UPGRADE_SPRITES } from './effects.mjs';
import { EVENT_SPRITES, TORCHES } from './events.mjs';
import { writeGallery } from './gallery.mjs';
import { toPng } from './png.mjs';
import { SCENES } from './scenes.mjs';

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

const portraits = Object.entries(PORTRAITS).map(([name, draw]) => `  ${name}: [\n${list(draw().toRows(), '    ')}  ],\n`);
writeSprites(
  'characters',
  'characters',
  'ClassId, EnemyId',
  'CHARACTER_SPRITES',
  'ClassId | EnemyId',
  { ...CLASS_SPRITES, ...ENEMY_SPRITES },
  `\n/** Small heads, for classes whose head can't be cut out of the sprite. */\nexport const PORTRAITS: Partial<Record<ClassId | EnemyId, string[]>> = {\n${portraits.join('')}};\n`,
);
const torches = Object.entries(TORCHES).map(([floor, rows]) => `  ${floor}: [\n${list(rows, '    ')}  ],\n`);
writeSprites(
  'events',
  'events',
  'EventId',
  'EVENT_SPRITES',
  'EventId',
  EVENT_SPRITES,
  `\n/** The torches on the walls of each floor. */\nexport const TORCHES: Record<number, string[]> = {\n${torches.join('')}};\n`,
);
writeSprites('effects', 'effects', 'RewardId, StatusId, UpgradeId', 'EFFECT_SPRITES', 'StatusId | UpgradeId | RewardId', {
  ...STATUS_SPRITES,
  ...UPGRADE_SPRITES,
  ...SPECIAL_CHANGE_SPRITES,
  ...RELIC_SPRITES,
});
writeGallery({
  classes: CLASS_SPRITES,
  enemies: ENEMY_SPRITES,
  events: EVENT_SPRITES,
  statuses: STATUS_SPRITES,
  upgrades: UPGRADE_SPRITES,
  specialChanges: SPECIAL_CHANGE_SPRITES,
  relics: RELIC_SPRITES,
  scenes: SCENES,
  rooms: ROOMS,
});

// The walls and grounds of floors 2 and 3, for src/theme/floors.css. floor2Wall → floor-2-wall.png
mkdirSync(new URL('../../src/sprites/scenes/', import.meta.url), { recursive: true });
const toFileName = (name) => name.replace(/\d|[A-Z]/g, '-$&').toLowerCase();
for (const [name, draw] of Object.entries(SCENES)) {
  const { width, height, rows } = draw();
  write(`src/sprites/scenes/${toFileName(name)}.png`, toPng(rows, 1, '#000000', width, height));
}

// The scenery of the fights, with a list of its sizes
rmSync(new URL('../../src/sprites/rooms/', import.meta.url), { recursive: true, force: true });
mkdirSync(new URL('../../src/sprites/rooms/', import.meta.url), { recursive: true });
const pieces = Object.entries(ROOMS).map(([name, draw]) => {
  const { width, height, rows } = draw();
  write(`src/sprites/rooms/${toFileName(name)}.png`, toPng(rows, 1, undefined, width, height));
  return { name, width, height };
});
write(
  'src/sprites/rooms.ts',
  `${pieces.map(({ name }) => [`${toFileName(name)}.png`, name]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([file, name]) => `import ${name} from './rooms/${file}';\n`).join('')}
/** Drawn by tools/sprites/rooms.mjs. Change the drawing there and run \`npm run sprites\`. Sizes are in pixels. */
export const ROOM_PIECES = {
${pieces.map(({ name, width, height }) => `  ${name}: { src: ${name}, width: ${width}, height: ${height} },\n`).join('')}};
`,
);

// Drafts of the icons of the PWA. A device can cut off the corners of the maskable one, down to a circle.
for (const [name, size, scale] of [
  ['icon-192', 192, 5],
  ['icon-512', 512, 14],
  ['icon-maskable-512', 512, 9],
]) {
  write(`public/${name}.png`, toPng(CLASS_SPRITES.knight().toRows(), scale, '#2e2850', size, size));
}

// The icon of the browser tab: only the head of the Knight, because a whole sprite is too small to recognise there.
const head = CLASS_SPRITES.knight()
  .toRows()
  .slice(0, 19)
  .map((row) => row.slice(6, 27));
write('public/favicon.png', toPng(head, 3, '#2e2850', 64, 64));

// A draft of the Android icon: the Knight, 2dp for each pixel, inside the part that is never cut off.
const paths = {};
CLASS_SPRITES.knight()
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
