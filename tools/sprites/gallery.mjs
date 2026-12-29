/**
 * Writes every class, enemy, event and status effect to gallery/ as an enlarged PNG, together with one
 * page that shows them all. The folder is only for looking at the sprites. The game doesn't use it.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

import { FLOORS } from '../../src/content/floors.ts';
import { PALETTE } from '../../src/sprites/palette.ts';

const ROOT = new URL('../../gallery/', import.meta.url);
const BACKGROUND = '#2e2850'; // the wall of the dungeon, as in the game
const MARGIN = 2;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const result = Buffer.alloc(body.length + 8);
  result.writeUInt32BE(data.length, 0);
  body.copy(result, 4);
  result.writeUInt32BE(crc32(body), body.length + 4);
  return result;
}

/** A PNG in which every pixel of the sprite is a square of `scale` pixels. */
function toPng(rows, scale) {
  const [width, height] = [rows[0].length, rows.length].map((size) => (size + 2 * MARGIN) * scale);
  const line = (y) => {
    const row = rows[Math.floor(y / scale) - MARGIN] ?? '';
    const colors = Array.from({ length: width }, (_, x) =>
      rgb(PALETTE[row[Math.floor(x / scale) - MARGIN]] ?? BACKGROUND),
    );
    return [0, ...colors.flat()]; // each line starts with its filter, which is none
  };
  const pixels = Buffer.from(Array.from({ length: height }, (_, y) => line(y)).flat());
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits for each of red, green and blue
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** slimeKing → Slime King */
const toName = (id) => (id[0].toUpperCase() + id.slice(1)).replace(/([A-Z])/g, ' $1').trim();
const toFile = (...parts) => parts.join(' ').toLowerCase().replaceAll(' ', '-');

export function writeGallery({ classes, enemies, events, statuses }) {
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
  ];

  let html = '';
  for (const folder of ['classes', 'enemies', 'events', 'statuses']) rmSync(new URL(folder, ROOT), { recursive: true, force: true });
  for (const { title, folder, scale, prefix, boss, sprites } of sections) {
    mkdirSync(new URL(folder, ROOT), { recursive: true });
    html += `<h2>${title}</h2>\n<div>\n`;
    for (const [id, draw] of Object.entries(sprites)) {
      const name = toName(id);
      const rows = draw().toRows();
      const file = `${folder}/${toFile(...[prefix, id === boss && 'boss', name].filter(Boolean))}.png`;
      writeFileSync(new URL(file, ROOT), toPng(rows, scale));
      // Half the size of the file. All pictures of a section have the same pixel size, so bosses are larger.
      const [width, height] = [rows[0].length, rows.length].map((size) => ((size + 2 * MARGIN) * scale) / 2);
      const label = id === boss ? `${name} (boss)` : name;
      html += `<a href="${file}"><img src="${file}" alt="" width="${width}" height="${height}">${label}</a>\n`;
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
