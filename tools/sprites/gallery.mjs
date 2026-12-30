/**
 * Writes every class, enemy, event, status effect, upgrade, Special change, relic, wall, ground and piece of scenery to gallery/ as an enlarged PNG, together with one
 * page that shows them all. The folder is only for looking at the sprites. The game doesn't use it.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

import { FLOORS } from '../../src/content/floors.ts';

import { toPng } from './png.mjs';

const ROOT = new URL('../../gallery/', import.meta.url);
const BACKGROUND = '#2e2850'; // the wall of the dungeon, as in the game
const MARGIN = 2;

/** slimeKing → Slime King */
const toName = (id) => (id[0].toUpperCase() + id.slice(1)).replace(/([A-Z]|\d)/g, ' $1').trim();
const toFile = (...parts) => parts.join(' ').toLowerCase().replaceAll(' ', '-');

export function writeGallery({ classes, enemies, events, statuses, upgrades, specialChanges, relics, scenes, rooms }) {
  const sections = [
    { title: 'Classes', folder: 'classes', scale: 10, sprites: classes },
    // The floor comes first in the file name, so that a file manager shows them in the order of the game.
    ...FLOORS.map((floor, i) => ({
      title: `Enemies of floor ${i + 1}`,
      folder: 'enemies',
      scale: 10,
      prefix: `Floor ${i + 1}`,
      boss: floor.boss,
      sprites: Object.fromEntries([...floor.enemies, floor.boss].map((id) => [id, enemies[id]])),
    })),
    { title: 'Events', folder: 'events', scale: 10, sprites: events },
    { title: 'Status effects', folder: 'statuses', scale: 20, sprites: statuses },
    { title: 'Upgrades', folder: 'upgrades', scale: 20, sprites: upgrades },
    { title: 'Changes to the Special', folder: 'special-changes', scale: 20, sprites: specialChanges },
    { title: 'Relics', folder: 'relics', scale: 20, sprites: relics },
    { title: 'Walls and grounds', folder: 'scenes', scale: 6, sprites: scenes },
    { title: 'Scenery of the rooms', folder: 'rooms', scale: 6, sprites: rooms },
  ];

  let html = '';
  for (const { folder } of sections) rmSync(new URL(folder, ROOT), { recursive: true, force: true });
  for (const { title, folder, scale, prefix, boss, sprites } of sections) {
    mkdirSync(new URL(folder, ROOT), { recursive: true });
    html += `<h2>${title}</h2>\n<div>\n`;
    for (const [id, draw] of Object.entries(sprites)) {
      const name = toName(id);
      const rows = draw().toRows();
      const file = `${folder}/${toFile(...[prefix, id === boss && 'boss', name].filter(Boolean))}.png`;
      const [width, height] = [rows[0].length, rows.length].map((size) => (size + 2 * MARGIN) * scale);
      writeFileSync(new URL(file, ROOT), toPng(rows, scale, BACKGROUND, width, height));
      // Half the size of the file. All pictures of a section have the same pixel size, so bosses are larger.
      const label = id === boss ? `${name} (boss)` : name;
      html += `<a href="${file}"><img src="${file}" alt="" width="${width / 2}" height="${height / 2}">${label}</a>\n`;
    }
    html += '</div>\n';
  }

  writeFileSync(
    new URL('index.html', ROOT),
    `<!doctype html>
<!-- Written by tools/sprites/gallery.mjs. Run \`npm run sprites\` to update it. -->
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Sprite gallery</title>
<style>
  body { margin: 2rem; font: 1.125rem system-ui, sans-serif; color: #f3ead3; background: #211c38; }
  h2 { margin: 2.5rem 0 1rem; }
  div { display: flex; flex-wrap: wrap; gap: 1.25rem; align-items: end; }
  a { color: inherit; text-align: center; text-decoration: none; }
  a:hover, a:focus-visible { color: #ffb545; }
  img { display: block; margin-bottom: 0.5rem; image-rendering: pixelated; }
</style>
<h1>Sprite gallery</h1>
${html}</html>
`,
  );
}
