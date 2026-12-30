/**
 * The walls and grounds of floors 2 and 3, as pictures that repeat in both directions. Floor 1 has the bricks in
 * src/theme/variables.css instead. One pixel is as large as one of the torches. The colours are only used here,
 * so they aren't part of the palette of the sprites.
 */

/** Random numbers with a fixed seed, so that every run of the tool draws the same picture. */
const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** A canvas whose pixels are colours. What is drawn over an edge continues on the opposite side. */
export class Texture {
  constructor(width, height, seed) {
    this.width = width;
    this.height = height;
    this.rows = Array.from({ length: height }, () => Array(width).fill('#000000'));
    this.random = createRandom(seed);
  }

  toRows() {
    return this.rows;
  }

  get(x, y) {
    return this.rows[wrap(y, this.height)][wrap(x, this.width)];
  }

  set(x, y, color) {
    this.rows[wrap(y, this.height)][wrap(x, this.width)] = color;
  }

  rect(x, y, width, height, color) {
    for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) this.set(x + dx, y + dy, color);
  }

  int(min, max) {
    return min + Math.floor(this.random() * (max - min + 1));
  }

  /** Rows of large stones. Each row is [height, x of the first stone, ...widths]. */
  stones(rows, { joint, tones, light, dark }) {
    let y = 0;
    for (const [height, start, ...widths] of rows) {
      let x = start;
      for (const width of widths) {
        this.rect(x, y, width, height, tones[Math.floor(this.random() * tones.length)]);
        this.rect(x, y, width - 1, 1, light);
        this.rect(x, y, 1, height - 1, light);
        this.rect(x, y + height - 2, width - 1, 1, dark);
        this.rect(x + width - 2, y + 1, 1, height - 2, dark);
        this.rect(x, y + height - 1, width, 1, joint);
        this.rect(x + width - 1, y, 1, height, joint);
        x += width;
      }
      y += height;
    }
  }

  /** A soft line in marble, which wanders downwards. It doesn't cover the colour `except`. */
  vein(x, y, length, color, except, dx = 1) {
    for (let i = 0; i < length; i++) {
      if (this.get(x, y) !== except && this.random() > 0.12) this.set(x, y, color);
      const step = this.random();
      if (step < 0.55) x += dx;
      if (step > 0.35) y += 1;
      if (this.random() < 0.06) dx = -dx;
    }
  }

  /** A small random crack. `light` is the lit edge next to it. */
  crack(x, y, length, dark, light) {
    let dx = this.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < length; i++) {
      this.set(x, y, dark);
      if (light && this.random() < 0.7) this.set(x + 1, y, light);
      const step = this.random();
      if (step < 0.6) y += 1;
      if (step > 0.4) x += dx;
      if (this.random() < 0.22) dx = -dx;
    }
  }

  /** A large crack through these points, jagged between them. */
  split(points, color, isWide) {
    points.slice(1).forEach(([toX, toY], i) => {
      const [fromX, fromY] = points[i];
      const [width, height] = [toX - fromX, toY - fromY];
      const isFlat = Math.abs(width) > Math.abs(height);
      const steps = Math.max(Math.abs(width), Math.abs(height));
      for (let step = 0; step <= steps; step++) {
        const jag = step % 3 === 1 ? this.int(-1, 1) : 0;
        const x = Math.round(fromX + (width * step) / steps) + (isFlat ? 0 : jag);
        const y = Math.round(fromY + (height * step) / steps) + (isFlat ? jag : 0);
        this.set(x, y, color);
        if (isWide && i === 0) this.set(x + 1, y, color);
      }
    });
  }

  specks(count, color) {
    for (let i = 0; i < count; i++) this.set(this.int(0, this.width), this.int(0, this.height), color);
  }
}

const wrap = (value, size) => ((value % size) + size) % size;

/** Two rows of slabs, seen from above. */
function slabs(seed, { base, joint, light }) {
  const t = new Texture(128, 48, seed);
  t.rect(0, 0, 128, 48, base);
  for (const [y, height, joints] of [
    [14, 13, [20, 58, 96]],
    [33, 18, [4, 44, 84, 122]],
  ]) {
    t.rect(0, y, 128, 1, joint);
    t.rect(0, y + 1, 128, 1, light);
    for (const x of joints) t.rect(x, y - height, 1, height, joint);
  }
  return t;
}

/** Floor 2: dark bricks with moss that hangs from the joints. */
function cryptWall() {
  const [light, dark, moss, mossEnd] = ['#2a3344', '#121620', '#2a5a4a', '#1e3f3a'];
  const t = new Texture(64, 48, 5);
  t.rect(0, 0, 64, 48, '#1c2230');
  for (const [x, y, width, height] of [
    [5, 3, 14, 5],
    [43, 11, 14, 5],
    [22, 22, 13, 5],
    [51, 34, 11, 5],
    [7, 38, 10, 5],
    [30, 42, 9, 4],
    [27, 6, 8, 4],
  ]) {
    t.rect(x, y, width, 1, light);
    t.rect(x - 1, y, 1, height, dark);
    t.rect(x - 1, y + height, width + 1, 1, dark);
  }
  for (const [x, y, width] of [
    [4, 8, 9],
    [44, 16, 7],
    [50, 39, 8],
    [22, 27, 6],
  ]) {
    for (let dx = 0; dx < width; dx++) {
      const length = t.int(0, 3);
      t.set(x + dx, y, moss);
      for (let dy = 1; dy <= length; dy++) t.set(x + dx, y + dy, dy === length ? mossEnd : moss);
    }
  }
  t.crack(36, 28, 9, dark, light);
  return t;
}

function cryptGround() {
  const t = slabs(9, { base: '#161b27', joint: '#0f131c', light: '#1f2636' });
  t.specks(14, '#1e3f3a');
  return t;
}

/** The glowing cracks of floor 3. In a fight on a phone, they stay clear of the enemy's name. */
const CRACKS = [
  { isWide: true, points: [[38, 0], [44, 7], [42, 12], [52, 19], [56, 27]] },
  { points: [[44, 7], [51, 5], [55, 8]] },
  { points: [[52, 19], [47, 24], [48, 28]] },
  { isWide: true, points: [[104, 0], [109, 5], [118, 7], [123, 12]] },
  { points: [[109, 5], [106, 10]] },
  { points: [[90, 50], [84, 60], [89, 70], [80, 80], [82, 90]] },
  { isWide: true, points: [[84, 60], [76, 64]] },
  { points: [[24, 55], [30, 63], [27, 71]] },
  { points: [[30, 63], [38, 65]] },
];

/** Floor 3: black marble with grey veins, split by cracks with embers in them. */
function emberWall(cracks = CRACKS) {
  const [joint, ember, hot] = ['#100d13', '#ef8a3d', '#ffd36e'];
  const t = new Texture(128, 96, 33);
  t.stones(
    [
      [24, 0, 40, 52, 36],
      [24, -20, 48, 38, 42],
      [24, 8, 36, 44, 48],
      [24, -30, 50, 46, 32],
    ],
    { joint, tones: ['#25212a', '#2a252f', '#211d26'], light: '#3a343f', dark: '#1a171e' },
  );
  for (const [x, y, length, dx] of [
    [6, 0, 50, 1],
    [66, 6, 60, 1],
    [110, 20, 50, -1],
    [40, 50, 40, -1],
  ]) {
    t.vein(x, y, length, '#4b4551', joint, dx);
    t.vein(x + 1, y + 2, Math.floor(length / 3), '#6b6570', joint, dx);
  }
  for (const { points, isWide } of cracks) t.split(points, ember, isWide);

  // The stone glows next to the embers, in two steps.
  const isEmber = t.rows.map((row) => row.map((color) => color === ember));
  const touches = (x, y, distance) => {
    for (let dy = -distance; dy <= distance; dy++) {
      const dx = distance - Math.abs(dy);
      if ([x - dx, x + dx].some((nx) => isEmber[wrap(y + dy, t.height)][wrap(nx, t.width)])) return true;
    }
    return false;
  };
  for (let y = 0; y < t.height; y++) {
    for (let x = 0; x < t.width; x++) {
      if (isEmber[y][x]) {
        if (t.random() < 0.35) t.set(x, y, hot);
      } else if (touches(x, y, 1)) t.set(x, y, '#7a2a30');
      else if (touches(x, y, 2)) t.set(x, y, '#3d1c28');
    }
  }
  return t;
}

function emberGround() {
  const t = slabs(3, { base: '#1b181f', joint: '#100d13', light: '#2b2630' });
  t.crack(48, 16, 12, '#4a1f2b'); // dark, because the player's name and HP are in front of it
  t.vein(92, 16, 14, '#302b35');
  t.crack(110, 35, 9, '#4a1f2b');
  return t;
}

export const SCENES = {
  floor2Wall: cryptWall,
  floor2Ground: cryptGround,
  floor3Wall: () => emberWall(),
  // In normal fights, the claw marks are where the cracks on the left would be
  floor3FightWall: () => emberWall(CRACKS.filter(({ points: [[x]] }) => x > 60)),
  floor3Ground: emberGround,
};
