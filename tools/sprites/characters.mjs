/**
 * The classes and enemies.
 *
 * Classes face right and enemies face left. A class's head must be inside the 16×16 pixels from 8,1,
 * which are its portrait.
 */
import { Canvas, RAMPS, shade } from './draw.mjs';

const { steel, moss, olive, violet } = RAMPS;

function knight() {
  const c = new Canvas(32);
  // Plume, falling back from the top of the helmet
  c.part((p) => {
    p.poly(
      [
        [17, 3],
        [14, 1],
        [9, 1],
        [5, 4],
        [3, 9],
        [3, 14],
        [6, 12],
        [8, 8],
        [12, 5],
        [17, 5],
      ],
      'r',
    );
    p.poly(
      [
        [4, 13],
        [6, 11],
        [8, 7],
        [11, 5],
        [8, 6],
        [6, 9],
      ],
      'R',
    );
  });
  // Sword, in the far hand
  c.part((p) => {
    p.poly(
      [
        [27, 7],
        [28, 6],
        [29, 7],
        [29, 18],
        [27, 18],
      ],
      'g',
    );
    p.line(27, 7, 27, 18, 'h');
    p.line(29, 8, 29, 18, 's');
  });
  c.part((p) => {
    p.rect(25, 19, 6, 1, 'y');
    p.rect(27, 20, 2, 3, 'b');
  });
  // Legs
  for (const x of [12, 18]) {
    c.part((p) => {
      p.rect(x, 26, 4, 4, 's');
      p.rect(x, 28, 5, 2, 'g');
      p.rect(x + 3, 29, 2, 1, 's');
    });
  }
  // Breastplate and belt
  c.part((p) => {
    p.ball(17, 21, 7, 6.4, steel);
    p.rect(11, 24, 13, 2, 'b');
    p.rect(17, 24, 2, 2, 'y');
  });
  // Sword arm
  c.part((p) => {
    p.ball(24, 20, 2.6, 2.4, steel);
    p.rect(26, 20, 3, 2, 'g');
  });
  // Helmet: one smooth shape, with an opening and two bright eyes
  c.part((p) => {
    const inside = (x, y) =>
      y <= 11 ? ((x - 17) / 8.4) ** 2 + ((y - 11) / 8.4) ** 2 <= 1 : y <= 17 && Math.abs(x - 17) <= (y > 16 ? 7 : 8);
    p.fill(inside, shade(17, 11, 10, 10.5, steel));
    p.stamp(14, 10, ['.kkkkkkkkkk', 'kkkkkkkkkkk', 'kkkkkkkkkkk', 'kkkkkkkkkkk', '.kkkkkkkkkk']);
    p.stamp(17, 11, ['ww..ww', 'ww..ww', 'ww..ww']);
  });
  // Shield, in front
  c.part((p) => {
    const outer = [
      [3, 17],
      [12, 17],
      [12, 23],
      [10, 27],
      [8, 29],
      [7, 29],
      [5, 27],
      [3, 23],
    ];
    p.poly(outer, (x) => (x < 8 ? 'y' : 'Y'));
    p.poly(
      [
        [5, 19],
        [10, 19],
        [10, 23],
        [8, 26],
        [7, 26],
        [5, 23],
      ],
      (x) => (x < 8 ? 'r' : 'R'),
    );
    p.stamp(7, 20, ['yy', 'yy']);
  });
  return c;
}

function slimeBody(c, { cx, cy, rx, ry, bottom }) {
  const inside = (x, y) => {
    if (y > bottom) return false;
    if (y <= cy) return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    const corner = Math.max(0, y - (bottom - 2));
    return Math.abs(x - cx) <= rx + (y - cy) / 6 - corner * corner;
  };
  c.fill(inside, shade(cx, cy + ry * 0.15, rx * 1.12, ry * 1.25, moss));
  // Light shining through at the bottom right
  c.fill(
    (x, y) => inside(x, y) && inside(x + 2, y) && y >= bottom - 2 && y < bottom && x > cx && x < cx + rx * 0.7,
    'd',
  );
}

function slime() {
  const c = new Canvas(32);
  c.part((p) => {
    slimeBody(p, { cx: 16, cy: 21, rx: 12.6, ry: 11.6, bottom: 29 });
    p.stamp(8, 12, ['..www', '.www.', 'www..', 'ww...', 'w....']);
    p.set(15, 11, 'w');
    // Bubbles
    p.stamp(22, 14, ['.L.', 'L.L', '.L.']);
    p.stamp(24, 23, ['LL', 'LL']);
    p.set(20, 26, 'l');
    // Face
    for (const x of [8, 16]) p.stamp(x, 18, ['.kk.', 'kwkk', 'kkkk', 'kkkk', '.kk.']);
    p.stamp(11, 24, ['k....k', '.kkkk.', '..rr..']);
  });
  return c;
}

function bat() {
  const c = new Canvas(32);
  const wing = (p, side) => {
    const x = (value) => (side < 0 ? value : 31 - value);
    const outline = [
      [13, 13],
      [9, 9],
      [6, 3],
      [3, 7],
      [1, 13],
      [1, 21],
      [4, 18],
      [6, 23],
      [9, 19],
      [13, 22],
    ];
    p.poly(
      outline.map(([a, b]) => [x(a), b]),
      'p',
    );
    p.line(x(6), 4, x(1), 14, 'v');
    p.line(x(6), 5, x(4), 17, 'v');
    p.line(x(7), 6, x(8), 18, 'v');
    p.line(x(6), 4, x(12), 13, 'V');
  };
  c.part((p) => wing(p, -1));
  c.part((p) => wing(p, 1));
  // Feet
  c.part((p) => {
    p.rect(13, 23, 2, 3, 'Y');
    p.rect(17, 23, 2, 3, 'Y');
  });
  // Head and body in one, with large ears
  c.part((p) => {
    p.poly(
      [
        [10, 14],
        [10, 6],
        [14, 11],
      ],
      'v',
    );
    p.poly(
      [
        [21, 14],
        [21, 6],
        [17, 11],
      ],
      'v',
    );
    p.line(11, 9, 12, 12, 'r');
    p.line(20, 9, 19, 12, 'r');
    p.ball(15.5, 17, 5.8, 6.6, violet);
    p.ball(14.5, 21, 3, 2, ['V', 'V', 'v', 'v']);
  });
  // Face
  c.stamp(11, 14, ['yy...yy', 'yk...yk', '.......', '.kkkkk.', '.wrrrw.', '.w...w.']);
  return c;
}

function goblin() {
  const c = new Canvas(32);
  // A tied loot sack, carried over the shoulder
  const cloth = ['w', 'W', 't', 'b'];
  c.part((p) => {
    p.poly(
      [
        [22, 12],
        [24, 14],
        [26, 12],
        [27, 14],
        [25, 17],
        [23, 17],
        [21, 14],
      ],
      'W',
    );
    p.ball(25, 22.5, 5.4, 6, cloth);
  });
  c.part((p) => p.rect(23, 17, 3, 1, 'r'), 'B');
  c.stamp(25, 21, ['.yy.', 'yyyY', 'yyyY', '.YY.']);
  // Legs
  for (const x of [11, 17]) {
    c.part((p) => {
      p.rect(x, 25, 3, 4, 'o');
      p.rect(x - 2, 28, 5, 2, 'q');
      p.rect(x - 2, 28, 3, 1, 'o');
    });
  }
  // Tunic
  c.part((p) => {
    p.poly(
      [
        [11, 18],
        [19, 18],
        [20, 26],
        [10, 26],
      ],
      (x) => (x < 13 ? 't' : x > 17 ? 'B' : 'b'),
    );
    p.rect(10, 22, 11, 1, 'B');
    p.rect(13, 22, 2, 1, 'y');
  });
  // A short dagger, well below the ear
  c.part((p) => {
    p.poly(
      [
        [3, 16],
        [4, 17],
        [4, 20],
        [3, 20],
      ],
      'g',
    );
    p.line(3, 16, 3, 20, 'h');
  });
  c.part((p) => p.rect(2, 21, 4, 1, 'Y'));
  // Arm
  c.part((p) => {
    p.poly(
      [
        [12, 19],
        [13, 21],
        [7, 25],
        [6, 23],
      ],
      'o',
    );
    p.rect(3, 22, 4, 3, 'o');
    p.rect(3, 22, 3, 1, 'O');
  });
  // Ears
  c.part((p) => {
    p.poly(
      [
        [8, 9],
        [1, 5],
        [3, 10],
        [8, 13],
      ],
      'o',
    );
    p.line(3, 7, 8, 11, 'q');
  });
  c.part((p) => {
    p.poly(
      [
        [20, 9],
        [30, 4],
        [27, 10],
        [20, 14],
      ],
      'o',
    );
    p.line(21, 11, 28, 6, 'r');
  });
  // Head
  c.part((p) => {
    p.ball(14, 10, 7.6, 7, olive);
    p.fill((x, y) => p.get(x, y) !== '.' && y >= 15, 'q');
  });
  // Both eyes, with the nose between them
  c.stamp(7, 6, ['kk.......kk.', 'kkkk...kkkk.', 'yyyy...yyyyy', 'ykky...ykkyy', '.kk.....kk..']);
  c.stamp(11, 14, ['kkkkkkkk', '.kwkkwk.']);
  c.part((p) => p.stamp(9, 9, ['...OO', '...Oo', '..OOo', 'OOOoo', 'OOoo.']), 'B');
  return c;
}

function slimeKing() {
  const c = new Canvas(48);
  c.part((p) => {
    slimeBody(p, { cx: 24, cy: 32, rx: 20, ry: 19, bottom: 45 });
    // A swallowed skull
    p.stamp(34, 25, ['.LLLLL.', 'LLLLLLL', 'LDDLDDL', 'LDDLDDL', 'LLLDLLL', '.LLLLL.', '.LDLDL.']);
    p.stamp(9, 20, ['....www', '..wwww.', '.www...', 'www....', 'ww.....', 'w......']);
    p.stamp(37, 37, ['.L.', 'L.L', '.L.']);
    p.stamp(7, 38, ['LL', 'LL']);
    // Angry eyes
    p.stamp(10, 24, ['kk......', 'kkkk....', '.kkkkk..', '.kwwkk..', '.kykkw..', '.wykkw..', '..www...']);
    p.stamp(21, 24, ['......kk', '....kkkk', '..kkkkk.', '..kwwkk.', '..wykkk.', '..wykkw.', '...www..']);
    // Mouth
    p.poly(
      [
        [10, 34],
        [28, 34],
        [25, 40],
        [19, 42],
        [13, 40],
      ],
      'k',
    );
    p.poly(
      [
        [15, 40],
        [22, 39],
        [23, 40],
        [19, 41],
        [16, 41],
      ],
      'r',
    );
    for (const x of [11, 15, 22, 26]) p.stamp(x, 34, ['ww', 'wW']);
    p.stamp(18, 34, ['www', 'www', '.w.']);
  });
  // Crown
  c.part((p) => {
    p.poly(
      [
        [13, 15],
        [11, 4],
        [17, 9],
        [23, 1],
        [29, 9],
        [35, 4],
        [33, 15],
      ],
      (x) => (x > 27 ? 'Y' : 'y'),
    );
    p.line(12, 6, 14, 13, 'w');
    p.rect(13, 13, 21, 3, (x, y) => (y === 15 || x > 29 ? 'Y' : 'y'));
    p.rect(13, 12, 21, 1, 'Y');
    p.stamp(22, 7, ['.r.', 'rrr', 'rRR', '.R.']);
    for (const x of [16, 23, 30]) p.stamp(x, 13, ['rr', 'RR']);
  });
  return c;
}

export const SPRITES = { knight, slime, bat, goblin, slimeKing };
