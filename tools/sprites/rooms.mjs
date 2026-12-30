/**
 * The scenery of the fights, which stands in front of the wall of its floor: a lot in the three boss rooms, and a
 * little in all others. Every piece is a picture with a transparent background. RoomScenery.vue places them. What
 * can be behind a name or HP is dark, so that the text stays readable.
 */
import { Texture } from './scenes.mjs';

/** A picture that doesn't continue on the opposite side, and is empty at first. */
class Piece extends Texture {
  constructor(width, height, seed = 1) {
    super(width, height, seed);
    this.rows = Array.from({ length: height }, () => Array(width).fill(null));
  }

  get(x, y) {
    return this.rows[y]?.[x] ?? null;
  }

  set(x, y, color) {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.rows[y][x] = color;
  }

  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  /** Fills an ellipse. `color` can depend on the position from -1 to 1 in both directions. */
  ellipse(cx, cy, rx, ry, color) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const [u, v] = [(x - cx) / rx, (y - cy) / ry];
        if (u * u + v * v <= 1) this.set(x, y, typeof color === 'function' ? color(u, v) : color);
      }
    }
  }

  line(x0, y0, x1, y1, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color);
    }
  }

  /** Rows of letters, with a colour for each letter. `flip` mirrors them. */
  stamp(x, y, rows, colors, flip = false) {
    rows.forEach((row, dy) =>
      [...(flip ? [...row].reverse() : row)].forEach((letter, dx) => {
        if (colors[letter]) this.set(x + dx, y + dy, colors[letter]);
      }),
    );
  }

  /** Puts a line of one pixel around everything that is drawn so far. */
  outline(color) {
    const isDrawn = this.rows.map((row) => row.map(Boolean));
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (isDrawn[y][x]) continue;
        if (isDrawn[y][x - 1] || isDrawn[y][x + 1] || isDrawn[y - 1]?.[x] || isDrawn[y + 1]?.[x]) this.set(x, y, color);
      }
    }
  }
}

// --- Floor 1: old, dry pipes. Slime is only in the room of the Slime King ---

const OLD_PIPE = { line: '#1e1939', dark: '#2c2650', base: '#3d3765', light: '#544d83', shine: '#6b6397', rust: '#5d3f58' };
const ACROSS = ['line', 'light', 'shine', 'base', 'base', 'dark', 'line'];

/** A thin pipe below the ceiling, which repeats to the left and right. */
function dryPipe() {
  const p = new Piece(80, 11, 3);
  ACROSS.forEach((tone, y) => p.rect(0, y + 2, 80, 1, OLD_PIPE[tone]));
  for (const x of [30, 70]) {
    p.rect(x, 1, 5, 9, OLD_PIPE.line);
    p.rect(x + 1, 2, 3, 7, OLD_PIPE.base);
    p.rect(x + 1, 2, 3, 2, OLD_PIPE.shine);
  }
  for (const [x, y] of [[12, 5], [13, 6], [14, 5], [51, 6], [52, 6], [53, 7]]) p.set(x, y, OLD_PIPE.rust);
  return p;
}

/** A pipe that comes down from the thin one, with a small wheel. It is cut off where the ground starts. */
function downPipe() {
  const p = new Piece(15, 170, 3);
  ACROSS.forEach((tone, x) => p.rect(x + 4, 0, 1, 170, OLD_PIPE[tone]));
  for (let y = 0; y < 170; y += 42) {
    p.rect(3, y, 9, 5, OLD_PIPE.line);
    p.rect(4, y + 1, 7, 3, OLD_PIPE.base);
    p.rect(4, y + 1, 7, 1, OLD_PIPE.shine);
  }
  for (const y of [31, 73, 74, 118]) p.rect(7, y, 2, 1, OLD_PIPE.rust);
  // The wheel
  p.ellipse(7, 20, 6, 6, OLD_PIPE.line);
  p.ellipse(7, 20, 5, 5, '#7a4a5c');
  p.ellipse(7, 20, 3, 3, OLD_PIPE.dark);
  p.rect(7, 16, 1, 9, '#7a4a5c');
  p.rect(3, 20, 9, 1, '#7a4a5c');
  p.set(7, 20, '#a56a74');
  p.set(4, 17, '#a56a74');
  return p;
}

/** The end of a drain in the wall, dry and closed with bars. */
function drain() {
  const p = new Piece(21, 21, 3);
  p.ellipse(10, 10, 10, 10, OLD_PIPE.line);
  p.ellipse(10, 10, 9, 9, (u, v) => (u + v < -0.6 ? OLD_PIPE.shine : u + v < 0.3 ? OLD_PIPE.light : OLD_PIPE.base));
  p.ellipse(10, 10, 7, 7, OLD_PIPE.line);
  p.ellipse(10, 10, 6, 6, '#120e23');
  for (const x of [6, 10, 14]) {
    const half = x === 10 ? 6 : 4;
    p.rect(x, 10 - half, 1, half * 2 + 1, OLD_PIPE.light);
  }
  p.rect(4, 10, 13, 1, OLD_PIPE.base);
  return p;
}

// --- Slime King: a sewer ---

const SLIME = { edge: '#1c3a3b', dark: '#26524a', base: '#33704f', light: '#4d9458', shine: '#9ad67c' };
const PIPE = { line: '#17122b', dark: '#332d57', base: '#4b4576', light: '#6d679a', shine: '#928cbb' };

/** Slime that hangs down from `y`. `lengths` are the ends of its drops, [x, half width, length]. */
function hangingSlime(p, from, to, y, lengths) {
  const depth = (x) =>
    Math.max(
      2 + Math.round(Math.sin(x * 0.55) + Math.sin(x * 0.23)),
      ...lengths.map(([cx, half, length]) => {
        const d = Math.abs(x - cx) / (half + 0.5);
        return d >= 1 ? 0 : Math.round(length * (d < 0.5 ? 1 : 1 - (d - 0.5) * 1.5));
      }),
    );
  for (let x = from; x <= to; x++) {
    const length = depth(x);
    for (let i = 0; i < length; i++) {
      const isEdge = i === length - 1 || i >= depth(x + 1) || i >= depth(x - 1);
      p.set(x, y + i, isEdge ? SLIME.dark : i === 0 ? SLIME.light : SLIME.base);
    }
    p.set(x, y + length, SLIME.edge);
  }
  for (const [cx, half, length] of lengths) {
    if (half < 1) continue;
    for (let i = 2; i < length - 3; i++) p.set(cx - Math.floor(half / 2), y + i, SLIME.light);
    p.set(cx - Math.floor(half / 2), y + length - 4, SLIME.shine);
  }
}

/** A wide pipe along the wall, which repeats to the left and right. */
function sewerPipe() {
  const p = new Piece(96, 34, 4);
  const tones = [PIPE.line, PIPE.light, PIPE.shine, PIPE.light, PIPE.base, PIPE.base, PIPE.base, PIPE.base, PIPE.dark, PIPE.dark, PIPE.dark, PIPE.line];
  tones.forEach((color, y) => p.rect(0, y + 1, 96, 1, color));
  for (const x of [18, 66]) {
    p.rect(x, 0, 7, 14, PIPE.line);
    p.rect(x + 1, 1, 5, 12, PIPE.base);
    p.rect(x + 1, 1, 5, 2, PIPE.shine);
    p.rect(x + 1, 1, 1, 12, PIPE.light);
    p.rect(x + 1, 10, 5, 3, PIPE.dark);
  }
  // Rust
  for (const [x, y] of [[34, 7], [35, 8], [36, 7], [82, 9], [83, 9], [50, 6], [51, 7], [9, 8]]) p.set(x, y, '#6a4254');
  hangingSlime(p, 27, 60, 6, [[33, 2, 17], [41, 1, 9], [49, 3, 25], [56, 1, 13]]);
  hangingSlime(p, 76, 92, 8, [[80, 1, 8], [86, 2, 15]]);
  return p;
}

/** The end of a pipe in the wall. Slime falls out of it, down to the ground. */
function outlet(radius, height, seed) {
  const size = radius * 2 + 3;
  const p = new Piece(size, height, seed);
  const c = radius + 1;
  p.ellipse(c, c, radius + 1, radius + 1, PIPE.line);
  p.ellipse(c, c, radius, radius, (u, v) => (u + v < -0.7 ? PIPE.shine : u + v < 0.2 ? PIPE.light : u + v < 0.9 ? PIPE.base : PIPE.dark));
  p.ellipse(c, c, radius - 3, radius - 3, PIPE.line);
  p.ellipse(c, c + 1, radius - 4, radius - 4, '#0f0b1f');
  // Bolts on the ring
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * (Math.PI / 4);
    p.set(Math.round(c + Math.cos(angle) * (radius - 1.5)), Math.round(c + Math.sin(angle) * (radius - 1.5)), PIPE.line);
  }
  const half = radius - 5;
  for (let y = c + Math.floor(radius / 3); y < height; y++) {
    const isInside = y < c + radius - 4;
    const width = half + (isInside ? 0 : Math.round(Math.sin(y * 0.19) * 0.8));
    for (let x = -width; x <= width; x++) {
      const isTop = y === c + Math.floor(radius / 3);
      const wave = (y + Math.abs(x) * 2) % 17;
      p.set(c + x, y, isTop ? SLIME.light : x === -width || x === width ? SLIME.edge : x === width - 1 ? SLIME.dark : x === 1 - width + 1 ? SLIME.light : wave < 2 ? SLIME.dark : SLIME.base);
    }
  }
  for (let y = c + radius; y < height; y += 13) {
    p.set(c - half + 2, y, SLIME.shine);
    p.set(c - half + 2, y + 1, SLIME.shine);
  }
  return p;
}

/** Slime on the wall: a splash with drops that run down. */
function slimeSplash() {
  const p = new Piece(44, 40, 12);
  for (const [x, y, rx, ry] of [[20, 9, 12, 7], [10, 13, 7, 5], [31, 12, 8, 6]]) p.ellipse(x, y, rx, ry, (u, v) => (u + v < -0.75 ? SLIME.light : v > 0.55 ? SLIME.dark : SLIME.base));
  for (const [x, y, length] of [[8, 14, 12], [15, 14, 21], [23, 14, 11], [30, 14, 17], [36, 14, 8]]) {
    p.rect(x, y, 3, length, SLIME.base);
    p.rect(x + 2, y, 1, length, SLIME.dark);
    p.rect(x, y + length, 3, 1, SLIME.dark);
    p.set(x, y + length - 2, SLIME.shine);
  }
  for (const [x, y] of [[13, 7], [14, 6], [15, 6], [27, 9]]) p.set(x, y, SLIME.shine);
  for (const [x, y] of [[2, 5], [41, 5], [38, 2], [4, 21]]) p.rect(x, y, 2, 2, SLIME.base);
  p.outline(SLIME.edge);
  return p;
}

/** Slime that covers the ground, and repeats to the left and right. */
function slimeGround() {
  const p = new Piece(128, 40, 6);
  for (let x = 0; x < 128; x++) {
    const a = (x / 128) * Math.PI * 2;
    const top = Math.round(3 + Math.sin(a * 2) + Math.sin(a * 5 + 1));
    const bottom = Math.round(29 + Math.sin(a * 3 + 2) * 4 + Math.sin(a * 7) * 2);
    for (let y = top; y <= bottom; y++) p.set(x, y, y === top ? SLIME.light : y === bottom ? SLIME.edge : y > bottom - 3 ? '#1f463f' : '#25503f');
  }
  // Ripples and bubbles, darker than the slime on the wall
  for (const [x, y, w] of [[8, 10, 14], [40, 14, 20], [84, 9, 16], [104, 19, 14], [18, 22, 18], [66, 24, 15]]) {
    p.rect(x, y, w, 1, '#2f6349');
    p.rect(x + 3, y + 1, w - 5, 1, '#1f463f');
  }
  for (const [x, y] of [[30, 9], [74, 17], [118, 12], [54, 21]]) {
    p.ellipse(x, y, 2, 2, SLIME.base);
    p.set(x - 1, y - 1, SLIME.shine);
  }
  return p;
}

/** A pool in front of the King, who sits in it. */
function slimePool() {
  const p = new Piece(76, 15, 2);
  p.ellipse(38, 8, 37, 6, SLIME.edge);
  p.ellipse(38, 7, 36, 5.5, (u, v) => (v > 0.5 ? SLIME.dark : SLIME.base));
  for (const [x, y, w] of [[8, 6, 12], [52, 7, 14], [26, 10, 16]]) p.rect(x, y, w, 1, SLIME.light);
  for (const [x, y, r] of [[14, 9, 2], [62, 5, 2], [47, 10, 1.5]]) {
    p.ellipse(x, y, r, r, SLIME.light);
    p.set(x - 1, y - 1, '#d3f5a8');
  }
  // The middle stays free for the King himself.
  p.ellipse(38, 1, 27, 5, null);
  return p;
}

// --- Necromancer: a place for rituals ---

const BONE = { w: '#cfc5b0', b: '#a39b8f', d: '#6d6a70', k: '#0d1018' };
const OLD_BONE = { w: '#8d8b8b', b: '#686a72', d: '#454a57', k: '#0d1018' };
const SKULL = [
  '.kkkkkkk.',
  'kwwwwwbbk',
  'kwwwwwbbk',
  'kwkkwkkbk',
  'kwkkwkkbk',
  'kwwwkwbdk',
  '.kwbwbdk.',
  '.kbkbkdk.',
  '..kkkkk..',
];
const SKULL_SIDE = ['..kkkkkk..', '.kwwwwwbk.', 'kwwwwwwbbk', 'kwkkwwwbbk', 'kwkkwwbbdk', 'kkwwwbbdk.', '.kwbkbkk..', '.kkkkk....'];
const BONE_LONG = ['.kk........kk.', 'kwwkkkkkkkkwwk', '.kwwwwbbbbbbk.', 'kwbkkkkkkkkbdk', '.kk........kk.'];
const RIBS = [
  '....kkkkkkkkkkkkkk....',
  '..kkwwkwwkwwkwwkbbkk..',
  '.kwwkkwkkwkkwkkbkkbbk.',
  'kwwkkwwkwwkwwkbbkkkbdk',
  'kwkkkwkkwkkwkkbkkkkkdk',
  'kbkkkbkkbkkbkkdkkkkkk.',
  '.k...k..k..k..k.......',
];

/** Skulls on a heap. */
function skullPile() {
  const p = new Piece(72, 40, 9);
  const rows = [
    [31, [2, 11, 20, 29, 38, 47, 56, 63]],
    [24, [8, 17, 26, 35, 44, 53]],
    [17, [14, 23, 32, 41, 48]],
    [10, [20, 29, 38]],
    [3, [27]],
  ];
  // The lower ones are in front.
  for (const [y, xs] of rows.reverse()) {
    for (const x of xs) p.stamp(x, y + p.int(-1, 1), p.random() < 0.35 ? SKULL_SIDE : SKULL, y < 12 ? BONE : OLD_BONE, p.random() < 0.5);
  }
  p.stamp(44, 34, BONE_LONG, BONE);
  p.stamp(6, 35, BONE_LONG, BONE);
  return p;
}

/** Two graves in the wall, with skulls on their shelves. */
function graves() {
  const p = new Piece(50, 27, 3);
  for (const x of [0, 26]) {
    for (let y = 0; y < 27; y++) {
      const inset = y < 5 ? [7, 4, 3, 2, 1][y] : 0;
      p.rect(x + inset, y, 24 - inset * 2, 1, '#2f394c');
    }
    for (let y = 2; y < 23; y++) {
      const inset = y < 7 ? [8, 5, 4, 3, 3][y - 2] : 2;
      p.rect(x + inset, y, 24 - inset * 2, 1, y < 9 ? '#090b12' : '#0e121b');
    }
    p.rect(x, 23, 24, 1, '#46536b');
    p.rect(x, 26, 24, 1, '#11151f');
  }
  p.stamp(3, 14, SKULL, OLD_BONE);
  p.stamp(12, 14, SKULL_SIDE, OLD_BONE);
  p.stamp(8, 7, SKULL, OLD_BONE);
  p.stamp(29, 16, RIBS, OLD_BONE);
  p.stamp(38, 9, SKULL_SIDE, OLD_BONE, true);
  return p;
}

/** A sign on the wall, painted with blood. */
function bloodSign() {
  const p = new Piece(40, 52, 7);
  const [blood, dry] = ['#a5333f', '#6b2434'];
  const c = 19;
  const at = (angle, r) => [Math.round(c + Math.cos(angle) * r), Math.round(c + Math.sin(angle) * r)];
  for (let i = 0; i < 220; i++) {
    const angle = (i / 220) * Math.PI * 2;
    if (p.random() < 0.94) p.set(...at(angle, 17.5), blood);
    if (p.random() < 0.7) p.set(...at(angle, 16.6), dry);
    if (p.random() < 0.8) p.set(...at(angle, 11), dry);
  }
  // A star with seven points
  for (let i = 0; i < 7; i++) {
    const [from, to] = [i, i + 3].map((n) => at(-Math.PI / 2 + (n * Math.PI * 2) / 7, 16.5));
    p.line(...from, ...to, i % 2 ? dry : blood);
  }
  // An eye in the middle
  p.ellipse(c, c, 6, 3.6, '#121620');
  p.ellipse(c, c, 5, 2.6, blood);
  p.ellipse(c, c, 1.5, 2.6, '#121620');
  for (const [x, y, length] of [[8, 31, 9], [14, 35, 14], [19, 36, 6], [25, 35, 11], [31, 30, 7]]) {
    p.rect(x, y, 1, length, blood);
    p.set(x, y + length, dry);
  }
  return p;
}

/** A glowing circle on the ground around the Necromancer. */
function ritualCircle() {
  const p = new Piece(88, 26, 5);
  const [glow, line, bright] = ['#1b3d38', '#35a368', '#a6f08f'];
  const [cx, cy] = [43.5, 12.5];
  p.ellipse(cx, cy, 43, 12, (u, v) => (u * u + v * v > 0.72 ? glow : '#182a30'));
  const ring = (rx, ry) => {
    for (let i = 0; i < 500; i++) {
      const angle = (i / 500) * Math.PI * 2;
      p.set(Math.round(cx + Math.cos(angle) * rx), Math.round(cy + Math.sin(angle) * ry), i % 41 < 6 ? bright : line);
    }
  };
  ring(41, 11);
  ring(32, 8);
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    return [Math.round(cx + Math.cos(angle) * 32), Math.round(cy + Math.sin(angle) * 8)];
  });
  points.forEach((point, i) => p.line(...point, ...points[(i + 2) % 6], '#2a7d56'));
  // Runes between the two rings
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + 0.2;
    const [x, y] = [Math.round(cx + Math.cos(angle) * 36.5), Math.round(cy + Math.sin(angle) * 9.5)];
    for (const [dx, dy] of [[[0, 0], [1, 0], [2, -1]], [[0, 0], [1, -1], [2, 0]], [[0, -1], [1, 0], [0, 0]]][i % 3]) p.set(x + dx, y + dy, bright);
  }
  return p;
}

const CANDLE = ['..y...', '.yLy..', '.LwL..', '..l...', '.kkkk.', '.wwbk.', '.wwbk.', '.bwbk.'];

/** A candle with green fire, on a skull or on the ground. */
function drawCandle(p, x, bottom, height) {
  const colors = { y: '#5fd06a', L: '#a6f08f', w: BONE.w, l: '#0d1018', b: BONE.b, k: BONE.k };
  for (let y = bottom - height; y <= bottom; y++) p.stamp(x, y, ['kwwbk'], colors);
  p.stamp(x - 1, bottom - height - 5, CANDLE.slice(0, 5), { ...colors, w: '#f4ffe0' });
  p.set(x + 1, bottom - height + 2, '#f3ead3');
  p.set(x, bottom - height + 1, BONE.w);
}

/** Bones and candles in front of the Necromancer, on both sides of the robe. */
function bonesLeft() {
  const p = new Piece(32, 22, 8);
  p.stamp(9, 13, SKULL, BONE);
  p.stamp(18, 16, BONE_LONG, BONE);
  drawCandle(p, 3, 20, 8);
  return p;
}

function bonesRight() {
  const p = new Piece(30, 22, 8);
  p.stamp(0, 16, BONE_LONG, BONE, true);
  p.stamp(10, 13, SKULL_SIDE, BONE);
  drawCandle(p, 24, 20, 10);
  drawCandle(p, 19, 21, 4);
  return p;
}

/** Skulls that lie on the ground between the two fighters. */
function looseSkulls() {
  const p = new Piece(44, 13, 4);
  p.stamp(1, 3, SKULL, OLD_BONE);
  p.stamp(11, 7, BONE_LONG, OLD_BONE);
  p.stamp(27, 2, SKULL_SIDE, OLD_BONE);
  return p;
}

/** Bones below the enemies of floor 2, without a whole skeleton. */
function scatteredBones() {
  const p = new Piece(48, 13, 4);
  p.stamp(3, 5, BONE_LONG, OLD_BONE);
  p.stamp(21, 1, SKULL_SIDE, OLD_BONE, true);
  p.stamp(33, 7, BONE_LONG, OLD_BONE, true);
  return p;
}

/** A few skulls at the foot of the wall. */
function skullHeap() {
  const p = new Piece(38, 18, 6);
  p.stamp(11, 1, SKULL, OLD_BONE);
  p.stamp(4, 8, SKULL_SIDE, OLD_BONE);
  p.stamp(14, 9, SKULL, OLD_BONE);
  p.stamp(22, 13, BONE_LONG, OLD_BONE);
  return p;
}

/** A skeleton that lies on its back. */
function lyingSkeleton() {
  const p = new Piece(58, 14, 2);
  p.stamp(30, 6, BONE_LONG, OLD_BONE);
  p.stamp(42, 8, BONE_LONG, OLD_BONE);
  p.stamp(9, 4, RIBS, OLD_BONE);
  p.stamp(12, 9, BONE_LONG, OLD_BONE);
  p.stamp(0, 3, SKULL_SIDE, OLD_BONE);
  return p;
}

// --- Floor 3: the Dragon was here ---

/** Three gashes in the wall, with embers in them like in its cracks. */
function clawMarks() {
  const p = new Piece(46, 40, 5);
  for (const [x0, y0, x1, y1, size] of [[17, 2, 3, 27, 1.7], [29, 1, 12, 34, 2.3], [40, 3, 24, 36, 2.1]]) {
    // Every point of the gash, with its distance from the middle and half of the width there
    const points = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const half = size * Math.sin(Math.PI * Math.min(1, t * 0.88 + 0.1)) ** 0.8;
      const [x, y] = [x0 + (x1 - x0) * t + Math.sin(Math.PI * t) * 3, y0 + (y1 - y0) * t];
      for (let d = -Math.round(half); d <= Math.round(half); d++) points.push([Math.round(x + d), Math.round(y), Math.abs(d), half]);
    }
    for (const [x, y] of points) if (!p.get(x + 1, y)) p.set(x + 1, y, '#554d5c'); // the lit edge of the stone
    for (const [x, y] of points) p.set(x, y, '#0d0a10');
    for (const [x, y, d, half] of points) if (d === 0 && half > 1.2) p.set(x, y, p.random() < 0.3 ? '#ef8a3d' : '#a8432f');
    for (const [x, y, d, half] of points) if (d === 1 && half > 1.6) p.set(x, y, '#4a1c26');
  }
  return p;
}

// --- Dragon: its hoard ---

const GOLD = ['#fff3bf', '#ffd36e', '#e3a63f', '#b87431', '#7c4a29', '#4a2b22', '#1a1014'];

/**
 * A pile of coins below a line through `points` ([x, y], from left to right). The light comes from the upper
 * left. `shade` makes everything darker, for what is farther away.
 */
function goldPile(width, height, seed, points, shade) {
  const p = new Piece(width, height, seed);
  const bumps = Array.from({ length: width + 8 }, () => p.int(0, 1));
  const topAt = (x) => {
    const i = Math.max(1, points.findIndex(([px]) => px >= x));
    const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
    const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    return y0 + (y1 - y0) * ((1 - Math.cos(t * Math.PI)) / 2) + bumps[Math.max(0, x >> 1)];
  };
  const gold = (tone) => GOLD[Math.min(GOLD.length - 1, Math.max(0, tone + shade))];
  for (let x = 0; x < width; x++) for (let y = Math.round(topAt(x)); y < height; y++) p.set(x, y, gold(3));
  // Coins in rows from the back to the front, each a small disc with a lit top and a dark edge
  for (let y = -2; y < height + 2; y += 2) {
    for (let x = -4 + ((y >> 1) % 2) * 3; x < width + 4; x += 5) {
      const [cx, cy] = [x + p.int(-1, 1), y + p.int(0, 1)];
      const top = topAt(Math.min(width - 1, Math.max(0, cx + 2)));
      if (cy < top - 1) continue;
      const slope = topAt(Math.min(width - 1, Math.max(0, cx + 7))) - topAt(Math.min(width - 1, Math.max(0, cx - 3)));
      const depth = Math.min(1, (cy - top) / 26);
      const tone = Math.round(2 + depth * 0.8 + (slope > 2 ? 1 : slope < -2 ? -1 : 0) + p.random() * 1.1 - 0.5);
      p.rect(cx, cy + 1, 5, 2, gold(tone + 2));
      p.rect(cx + 1, cy, 3, 1, gold(tone - 1));
      p.rect(cx, cy + 1, 4, 1, gold(tone));
      if (p.random() < 0.06) p.set(cx + 1, cy, GOLD[Math.max(0, shade)]);
    }
  }
  return p;
}

/**
 * The treasure has the colours of the coins, and dark gold instead of a black outline. Only the Dragon has one, so
 * that it stays the main thing in the picture.
 */
const TREASURE = {
  G: '#ffd36e', g: '#e3a63f', o: '#b87431', D: '#7c4a29', k: '#7c4a29', h: '#d9cdb0', s: '#b3a68f', S: '#85755f',
  c: '#93b9a8', C: '#5f8f8a', v: '#b78a9c', V: '#8a5f78', l: '#a3ad5c', d: '#737a40', b: '#96602e', B: '#6b4026', w: '#fff3bf',
};
const CUP = ['kkkkkkkkk', 'kwGGgggok', 'kGwGgcgok', '.kGGggok.', '..kGgok..', '...kgk...', '...kGk...', '..kGgok..', '.kkkkkkk.'];
const CROWN = ['.k...k...k.', 'kvk.kck.kvk', 'kGkkGgkkGok', 'kGGGGgggook', 'kGcGgvggcok', 'kwGGGgggook', '.kkkkkkkkk.'];
const SWORD = ['....k....', '...kGk...', '...kok...', '.kkkbkkk.', 'kGGgggook', '.kkkkkkk.', '..khsSk..', '..khsSk..', '..khsSk..', '..khsSk..', '..khsSk..', '..khsSk..', '..khsSk..', '..khsSk..'];
const CHEST = [
  '..kkkkkkkkkkkkkkkk..',
  '.kbbbbbGobbbbbbbbBk.',
  'kbbbbbbGobbbbbbbbbBk',
  'kBBBBBBGoBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkkkkkk',
  'kwGcGGgGGvGgGGgGlgok',
  'kGGgGGGgGGGGgGGGggok',
  'kkkkkkkkkkkkkkkkkkkk',
  'kbbbbbkGGokbbbbbbBBk',
  'kbbbbbkGkokbbbbbbBBk',
  'kbbbbbkGGokbbbbbbBBk',
  'kBBBBBBkkkBBBBBBBBBk',
  'kGGgggggggggggggoook',
  'kkkkkkkkkkkkkkkkkkkk',
];
const GEM = ['.kkk.', 'k12.k', 'k122k', '.k2k.', '..k..'];
const stampGem = (p, x, y, light, dark) => p.stamp(x, y, GEM.map((row) => row.replace('.k', '2k').replace(/^2/, '.')), { k: TREASURE.k, 1: light, 2: dark });

/** The left hill of gold, behind the Dragon. */
function goldHillLeft() {
  const p = goldPile(124, 100, 17, [[0, 9], [20, 2], [44, 20], [62, 25], [82, 16], [104, 44], [123, 70]], 1);
  p.stamp(24, 0, SWORD, TREASURE);
  p.stamp(4, 22, CROWN, TREASURE);
  p.stamp(66, 26, CUP, TREASURE);
  stampGem(p, 38, 30, TREASURE.c, TREASURE.C);
  stampGem(p, 14, 44, TREASURE.l, TREASURE.d);
  stampGem(p, 84, 36, TREASURE.v, TREASURE.V);
  return p;
}

/** The right one, which is higher. */
function goldHillRight() {
  const p = goldPile(132, 120, 23, [[0, 78], [22, 50], [46, 30], [64, 34], [92, 8], [108, 3], [131, 18]], 1);
  p.stamp(97, 1, SWORD, TREASURE);
  p.stamp(46, 34, CHEST, TREASURE);
  p.stamp(116, 24, CUP, TREASURE);
  stampGem(p, 78, 38, TREASURE.c, TREASURE.C);
  stampGem(p, 104, 40, TREASURE.v, TREASURE.V);
  return p;
}

/** Takes coins away at the bottom of a pile, so that it doesn't end in a straight line. */
function scatterEnd(p, from) {
  for (let x = 0; x < p.width; x += 4) {
    const end = from + p.int(0, p.height - from - 1);
    p.rect(x, end, 4, p.height - end, null);
    if (end > from) p.rect(x, end - 1, 4, 1, GOLD[5]);
  }
  return p;
}

/** Gold in front of the Dragon's feet, on both sides. */
function goldFrontLeft() {
  const p = goldPile(70, 26, 31, [[0, 10], [12, 5], [34, 13], [54, 20], [69, 26]], 0);
  p.stamp(12, 9, CROWN, TREASURE);
  stampGem(p, 32, 16, TREASURE.v, TREASURE.V);
  return scatterEnd(p, 21);
}

function goldFrontRight() {
  const p = goldPile(134, 30, 32, [[0, 29], [24, 22], [58, 20], [82, 19], [104, 9], [120, 4], [133, 8]], 0);
  p.stamp(98, 11, CHEST, TREASURE);
  p.stamp(82, 14, CUP, TREASURE);
  stampGem(p, 92, 20, TREASURE.c, TREASURE.C);
  stampGem(p, 40, 21, TREASURE.l, TREASURE.d);
  return scatterEnd(p, 25);
}

/** The lower end of the hills on a computer, where the ground below them is free. It repeats. */
function goldEdge() {
  return scatterEnd(goldPile(128, 9, 37, [[0, -20], [127, -20]], 1), 2);
}

/** Single coins that rolled away over the ground. */
function looseCoins() {
  const p = new Piece(128, 26, 41);
  for (let i = 0; i < 30; i++) {
    const [x, y] = [p.int(0, 123), Math.floor(p.random() ** 1.6 * 22)];
    p.rect(x, y + 1, 5, 2, '#5b3825');
    p.rect(x + 1, y, 3, 1, '#c98a3a');
    p.rect(x, y + 1, 4, 1, '#96602e');
  }
  return p;
}

export const ROOMS = {
  clawMarks,
  dryPipe,
  downPipe,
  drain,
  sewerPipe,
  largeOutlet: () => outlet(12, 170, 3),
  smallOutlet: () => outlet(8, 170, 5),
  slimeSplash,
  slimeGround,
  slimePool,
  graves,
  bloodSign,
  skullPile,
  ritualCircle,
  lyingSkeleton,
  looseSkulls,
  scatteredBones,
  skullHeap,
  bonesLeft,
  bonesRight,
  goldHillLeft,
  goldHillRight,
  goldEdge,
  goldFrontLeft,
  goldFrontRight,
  looseCoins,
};
