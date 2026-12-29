/**
 * A tiny pixel canvas for drawing the game's sprites. Every pixel is one letter of the palette in
 * src/sprites/palette.ts, and a dot is empty. Coordinates are pixels, with 0,0 at the top left.
 */

/** Shades of one material, from light to dark. */
export const RAMPS = {
  steel: ['h', 'g', 's', 'S'],
  moss: ['L', 'l', 'd', 'D'],
  olive: ['O', 'o', 'q', 'q'],
  violet: ['V', 'v', 'p', 'p'],
  leather: ['t', 'b', 'B', 'B'],
  bone: ['w', 'w', 'W', 't'],
  red: ['r', 'r', 'R', 'A'],
  darkSteel: ['s', 'S', 'S', 'N'],
};

const LIGHT = [-0.5, -0.65, 0.57]; // from the upper left

export class Canvas {
  constructor(width, height = width) {
    this.width = width;
    this.height = height;
    this.rows = Array.from({ length: height }, () => Array(width).fill('.'));
  }

  get(x, y) {
    return this.rows[y]?.[x] ?? '.';
  }

  set(x, y, color) {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.rows[y][x] = color;
  }

  /** Paints every pixel for which `inside` is true. The colour can depend on the position. */
  fill(inside, color) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (inside(x, y)) this.set(x, y, typeof color === 'function' ? color(x, y) : color);
      }
    }
  }

  rect(x, y, width, height, color) {
    this.fill((px, py) => px >= x && px < x + width && py >= y && py < y + height, color);
  }

  /** A polygon through pixel centres, including its border. */
  poly(points, color) {
    const inside = (x, y) => {
      let odd = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
      }
      return odd;
    };
    this.fill(inside, color);
    points.forEach((point, i) => this.line(...point, ...points[(i + 1) % points.length], color));
  }

  line(x0, y0, x1, y1, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.set(x, y, typeof color === 'function' ? color(x, y) : color);
    }
  }

  /** A shaded ellipse. */
  ball(cx, cy, rx, ry, ramp) {
    this.fill((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, shade(cx, cy, rx, ry, ramp));
  }

  /**
   * A smooth tube through points of the form [x, y, radius], for necks, tails, arms and horns. The colour
   * is one colour, a ramp, or a function of where the pixel is: `side` goes from -1 to 1 across the tube,
   * `along` from 0 to 1 from its start to its end, and `tone` from 0 (light) to 3 (dark).
   */
  tube(points, color) {
    const samples = samplePath(points);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        let best = null;
        let distance = 1;
        samples.forEach((sample, i) => {
          const d = Math.hypot(x - sample.x, y - sample.y) / sample.r;
          if (d <= distance) [best, distance] = [i, d];
        });
        if (best === null) continue;
        const { x: cx, y: cy, r, along } = samples[best];
        const [from, to] = [samples[Math.max(best - 1, 0)], samples[Math.min(best + 1, samples.length - 1)]];
        const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const side = ((to.x - from.x) * (y - cy) - (to.y - from.y) * (x - cx)) / length / r;
        if (typeof color === 'string') this.set(x, y, color);
        else this.set(x, y, typeof color === 'function' ? color({ x, y, side, along, tone: shade(cx, cy, r, r, [0, 1, 2, 3])(x, y) }) : shade(cx, cy, r, r, color)(x, y));
      }
    }
  }

  /** Rows of letters at a position. Dots leave the pixels below unchanged. */
  stamp(x, y, rows) {
    rows.forEach((row, dy) =>
      [...row].forEach((color, dx) => {
        if (color !== '.') this.set(x + dx, y + dy, color);
      }),
    );
  }

  /** Draws something on its own layer, and puts it on top with an outline around it. */
  part(draw, outline = 'k') {
    const layer = new Canvas(this.width, this.height);
    draw(layer);
    this.fill((x, y) => layer.get(x, y) === '.' && layer.touches(x, y), outline);
    this.stamp(
      0,
      0,
      layer.rows.map((row) => row.join('')),
    );
  }

  touches(x, y) {
    return [this.get(x - 1, y), this.get(x + 1, y), this.get(x, y - 1), this.get(x, y + 1)].some((c) => c !== '.');
  }

  toRows() {
    return this.rows.map((row) => row.join(''));
  }
}

/** Points along a smooth curve through points of the form [x, y, radius]. */
export function samplePath(points) {
  const at = (i) => points[Math.min(Math.max(i, 0), points.length - 1)];
  const samples = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let step = 0; step <= 16; step++) {
      const t = step / 16;
      const [x, y, r] = [0, 1, 2].map((k) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return b + (t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))) / 2;
      });
      samples.push({ x, y, r: Math.max(r, 0.5), along: (i + t) / (points.length - 1) });
    }
  }
  return samples;
}

/** Vertical strips: the first colour up to the first limit, and so on. */
export const byColumn = (limits, colors) => (x) => colors[limits.findIndex((limit) => x < limit)] ?? colors.at(-1);

/** The colour of each pixel of a round surface, lit from the upper left. */
export function shade(cx, cy, rx, ry, ramp) {
  return (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const light = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    return ramp[light > 0.86 ? 0 : light > 0.4 ? 1 : light > -0.1 ? 2 : 3];
  };
}
