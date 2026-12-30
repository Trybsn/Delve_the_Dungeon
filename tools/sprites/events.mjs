/** Illustrations of the events, and other objects in the scenes. */
import { byColumn, Canvas, RAMPS } from './draw.mjs';

const { leather } = RAMPS;

function healingFountain() {
  const c = new Canvas(32);
  // Foot and column
  c.part((p) => {
    p.rect(8, 27, 16, 3, byColumn([12, 20], ['g', 's', 'S']));
    p.rect(13, 14, 6, 13, byColumn([15, 17], ['g', 's', 'S']));
  });
  // Large basin
  c.part((p) => {
    p.poly(
      [
        [2, 19],
        [29, 19],
        [25, 25],
        [6, 25],
      ],
      byColumn([9, 21], ['g', 's', 'S']),
    );
    p.rect(2, 18, 28, 2, byColumn([10, 24], ['h', 'g', 's']));
    p.rect(4, 18, 24, 1, 'C');
    p.stamp(12, 21, ['.S', 'S.', '.S', 'S.']); // the crack
  });
  // Small basin
  c.part((p) => {
    p.poly(
      [
        [9, 10],
        [22, 10],
        [19, 14],
        [12, 14],
      ],
      byColumn([13, 18], ['g', 's', 'S']),
    );
    p.rect(9, 10, 14, 1, 'c');
  });
  // Water
  for (const [x, y, height] of [
    [9, 11, 7],
    [22, 11, 7],
    [13, 5, 5],
    [18, 5, 5],
  ])
    stream(c, x, y, height);
  c.stamp(14, 2, ['.ww.', 'cccc', 'cwwc', 'cwwc', 'cwwc', 'CwwC', 'CwwC', '.ww.']);
  c.stamp(4, 18, ['cc..c...CC..cc....c..ccc']);
  // Glow
  for (const [x, y] of [
    [5, 7],
    [26, 5],
    [3, 13],
    [28, 12],
  ])
    c.stamp(x - 1, y - 1, ['.c.', 'cwc', '.c.']);
  return c;
}

function stream(c, x, y, height) {
  c.rect(x, y, 1, height, (_, py) => (py % 3 === 0 ? 'w' : 'c'));
}

function bloodAltar() {
  const c = new Canvas(32);
  // Steps
  c.part((p) => p.rect(2, 27, 28, 3, byColumn([9, 23], ['s', 'S', 'S'])));
  c.part((p) => p.rect(5, 24, 22, 3, byColumn([10, 22], ['g', 's', 'S'])));
  // Block with a rune
  c.part((p) => {
    p.rect(8, 16, 16, 8, byColumn([11, 20], ['g', 's', 'S']));
    p.stamp(13, 17, ['..rr..', '.r..r.', 'r.rr.r', '.r..r.', '..rr..']);
  });
  // Table with blood running down
  c.part((p) => {
    p.rect(5, 13, 22, 3, byColumn([10, 22], ['h', 'g', 's']));
    p.rect(9, 13, 14, 1, 'r');
    p.rect(10, 14, 2, 5, 'r');
    p.rect(20, 14, 2, 7, 'R');
    p.rect(14, 14, 1, 2, 'r');
  });
  // Bowl
  c.part((p) => {
    p.poly(
      [
        [11, 8],
        [20, 8],
        [18, 12],
        [13, 12],
      ],
      byColumn([14, 18], ['y', 'Y', 'Y']),
    );
    p.rect(11, 8, 10, 1, 'r');
  });
  // Candles
  for (const x of [6, 23]) {
    c.part((p) => p.rect(x, 8, 3, 5, byColumn([x + 1, x + 2], ['w', 'w', 'W'])));
    c.stamp(x, 3, ['.r.', '.Y.', 'YyY', 'yyy', '.w.']);
  }
  return c;
}

function gambler() {
  const c = new Canvas(32);
  // Cloak
  c.part((p) => {
    p.poly(
      [
        [10, 13],
        [21, 13],
        [27, 19],
        [29, 30],
        [2, 30],
        [4, 19],
      ],
      byColumn([8, 22], ['v', 'p', 'p']),
    );
    p.line(15, 16, 13, 30, 'v');
    p.line(6, 20, 5, 30, 'V');
  });
  // Hood
  c.part((p) => {
    p.poly(
      [
        [15, 1],
        [20, 3],
        [24, 9],
        [24, 15],
        [20, 18],
        [11, 18],
        [7, 15],
        [7, 9],
        [11, 3],
      ],
      byColumn([11, 20], ['V', 'v', 'p']),
    );
  });
  c.part((p) => p.ball(15.5, 11.5, 5.8, 5.6, ['k', 'k', 'k', 'k']), 'p');
  c.stamp(11, 9, ['yy.....yy', '.yy...yy.']);
  c.stamp(11, 13, ['w.......w', 'wwwwwwwww', '.wWwWwWw.']);
  // Table
  c.part((p) => {
    p.rect(1, 26, 30, 4, (x, y) => (y === 26 ? 't' : y === 29 ? 'B' : 'b'));
    p.line(8, 28, 14, 28, 'B');
    p.line(19, 27, 25, 27, 'B');
  });
  // Dice and hands
  for (const [x, rows] of [
    [9, ['wwwww', 'wkwkW', 'wwwwW', 'wkwkW', 'wWWWW']],
    [17, ['wwwww', 'wkwwW', 'wwkwW', 'wwwkW', 'wWWWW']],
  ]) {
    c.part((p) => p.stamp(x, 21, rows));
  }
  c.part((p) => p.stamp(3, 23, ['.WW.', 'WwwW', 'wwwW']));
  c.part((p) => p.stamp(25, 23, ['.WW.', 'WwwW', 'wwwW']));
  return c;
}

function trappedChest() {
  const c = new Canvas(32);
  // Wires into the wall
  c.line(1, 5, 8, 13, 'W');
  c.line(30, 3, 23, 13, 'W');
  c.line(30, 9, 25, 15, 'W');
  for (const [x, y] of [
    [0, 4],
    [29, 2],
    [29, 8],
  ])
    c.stamp(x, y, ['gs', 'sS']);
  // Lid
  c.part((p) => {
    p.poly(
      [
        [4, 18],
        [4, 14],
        [7, 11],
        [24, 11],
        [27, 14],
        [27, 18],
      ],
      (x, y) => (y < 13 ? 't' : x > 21 ? 'B' : 'b'),
    );
    p.line(4, 16, 27, 16, 'B');
    for (const x of [7, 22]) p.rect(x, 11, 3, 8, byColumn([x + 1, x + 2], ['y', 'Y', 'Y']));
  });
  // Box
  c.part((p) => {
    p.rect(4, 20, 24, 10, (x, y) => (y === 25 ? 'B' : x > 21 ? 'B' : y < 22 ? 't' : 'b'));
    for (const x of [7, 22]) p.rect(x, 20, 3, 10, byColumn([x + 1, x + 2], ['y', 'Y', 'Y']));
    p.rect(4, 29, 24, 1, 'B');
  });
  // Lock
  c.part((p) => p.stamp(13, 17, ['yyyyyY', 'yyyyyY', 'yykkyY', 'yykkyY', 'yyykYY', '.YYYY.']));
  return c;
}

function oldMaster() {
  const c = new Canvas(32);
  // Mat
  c.part((p) => p.rect(3, 28, 26, 2, byColumn([10, 22], ['r', 'R', 'A'])));
  // Candles
  for (const [x, height] of [
    [1, 7],
    [28, 5],
  ]) {
    c.part((p) => p.rect(x, 28 - height, 3, height, byColumn([x + 1, x + 2], ['w', 'w', 'W'])));
    c.stamp(x, 22 - height, ['.r.', '.Y.', 'YyY', 'yyy', '.w.']);
  }
  // Crossed legs
  c.part((p) => {
    p.ball(9.5, 25.5, 5, 2.8, ['C', 'C', 'e', 'e']);
    p.ball(21.5, 25.5, 5, 2.8, ['C', 'e', 'e', 'e']);
    p.rect(9, 26, 13, 2, 'e');
  });
  // Robe
  c.part((p) => {
    p.poly(
      [
        [12, 13],
        [19, 13],
        [23, 17],
        [22, 25],
        [9, 25],
        [8, 17],
      ],
      byColumn([12, 20], ['C', 'C', 'e']),
    );
    p.rect(9, 22, 14, 2, byColumn([17], ['y', 'Y'])); // belt
  });
  // Sleeves, and hands resting on the knees
  c.part((p) =>
    p.tube(
      [
        [9, 16, 2],
        [7, 20, 2.2],
        [8, 23, 1.8],
      ],
      'C',
    ),
  );
  c.part((p) =>
    p.tube(
      [
        [22, 16, 2],
        [24, 20, 2.2],
        [23, 23, 1.8],
      ],
      'e',
    ),
  );
  c.part((p) => p.rect(7, 24, 3, 2, 't'));
  c.part((p) => p.rect(22, 24, 3, 2, 't'));
  // Head
  c.part((p) => {
    p.ball(15.5, 7.5, 5, 5.6, ['t', 't', 't', 'b']);
    p.rect(9, 7, 1, 3, 't');
    p.rect(21, 7, 1, 3, 'b');
  });
  // Top knot, eyebrows, closed eyes, moustache and a long beard
  c.part((p) => p.ball(15.5, 1.8, 1.8, 1.6, ['w', 'w', 'W', 'W']));
  c.part((p) =>
    p.poly(
      [
        [11, 10],
        [20, 10],
        [19, 15],
        [16, 20],
        [15, 20],
        [12, 15],
      ],
      byColumn([14, 18], ['w', 'w', 'W']),
    ),
  );
  c.line(15, 14, 15, 18, 'W');
  c.stamp(11, 6, ['www..wwww', '.........', 'kkk..kkk.', '...tt....', '.wwttwww.', 'www..wwww']);
  c.rect(14, 12, 4, 1, 'R');
  return c;
}

function woundedTraveller() {
  const c = new Canvas(32);
  // Open pack with supplies
  c.part((p) => {
    p.ball(27, 24.5, 3.8, 5.2, leather);
    p.rect(23, 20, 8, 2, 'k');
    p.stamp(24, 17, ['.r..w.', 'rrr.ww', 'rrr.ww', '.r..ww']);
    p.rect(26, 24, 3, 3, 'B');
    p.set(27, 25, 'y');
  });
  // Cloak, behind the body
  c.part((p) =>
    p.poly(
      [
        [5, 14],
        [12, 14],
        [14, 20],
        [13, 29],
        [1, 29],
        [2, 19],
      ],
      byColumn([4, 8], ['l', 'd', 'D']),
    ),
  );
  // Far leg, with the knee up
  c.part((p) => {
    p.poly(
      [
        [10, 23],
        [16, 18],
        [18, 19],
        [18, 26],
        [16, 26],
        [15, 22],
        [11, 27],
      ],
      'S',
    );
    p.rect(16, 26, 5, 3, 'B');
  });
  // Tunic
  c.part((p) =>
    p.poly(
      [
        [7, 15],
        [12, 15],
        [14, 19],
        [13, 27],
        [6, 27],
        [6, 18],
      ],
      byColumn([12], ['W', 'b']),
    ),
  );
  // Near leg, stretched out from the hip
  c.part((p) => {
    p.poly(
      [
        [6, 25],
        [12, 24],
        [19, 26],
        [19, 29],
        [7, 29],
      ],
      (x, y) => (y < 27 ? 's' : 'S'),
    );
    p.rect(19, 24, 3, 6, 'b');
    p.rect(21, 24, 1, 6, 't');
  });
  // Arm, holding the side
  c.part((p) => {
    p.poly(
      [
        [6, 16],
        [8, 16],
        [8, 20],
        [11, 21],
        [11, 23],
        [6, 22],
      ],
      'd',
    );
    p.rect(11, 21, 2, 3, 't');
  });
  // Head with a bandage
  c.part((p) => {
    p.ball(10, 9, 5.6, 5.6, ['t', 't', 't', 'b']);
    p.fill((x, y) => p.get(x, y) !== '.' && (y < 6 || (x < 7 && y < 12)), 'B');
    p.fill((x, y) => p.get(x, y) !== '.' && (y === 6 || y === 7), 'w');
    p.stamp(11, 6, ['rr', 'rR']);
  });
  c.stamp(11, 9, ['kk.kk', '.....', '.....', '.kkk.']);
  return c;
}

function cursedIdol() {
  const c = new Canvas(32);
  // Pedestal
  c.part((p) => p.rect(6, 26, 20, 4, byColumn([11, 21], ['g', 's', 'S'])));
  c.part((p) => p.rect(9, 23, 14, 3, byColumn([13, 19], ['h', 'g', 's'])));
  // Body with folded arms
  c.part((p) => {
    p.poly(
      [
        [10, 15],
        [21, 15],
        [22, 22],
        [9, 22],
      ],
      byColumn([18], ['y', 'Y']),
    );
    p.rect(9, 18, 14, 1, 'Y');
    p.rect(12, 20, 8, 1, 'k');
  });
  // Horns
  c.part((p) =>
    p.poly(
      [
        [8, 7],
        [4, 2],
        [4, 7],
        [8, 11],
      ],
      'y',
    ),
  );
  c.part((p) =>
    p.poly(
      [
        [23, 7],
        [27, 2],
        [27, 7],
        [23, 11],
      ],
      'Y',
    ),
  );
  // Head
  c.part((p) => {
    p.poly(
      [
        [9, 3],
        [22, 3],
        [24, 7],
        [23, 14],
        [20, 16],
        [11, 16],
        [8, 14],
        [7, 7],
      ],
      byColumn([19], ['y', 'Y']),
    );
    p.line(9, 4, 9, 9, 'w');
    p.stamp(14, 3, ['.rr.', 'rrrR', '.RR.']);
    for (const x of [10, 17]) p.stamp(x, 7, ['kkkk.', 'kkkkk', 'kkkkk', '.kkk.']);
    p.stamp(10, 13, ['kkkkkkkkkkk', 'kwkwkwkwkwk']);
  });
  // A curse in the air
  for (const [x, y] of [
    [2, 13],
    [29, 14],
    [4, 21],
    [27, 20],
  ])
    c.stamp(x - 1, y - 1, ['.V.', 'V.v', '.v.']);
  return c;
}

function trainingDummy() {
  const c = new Canvas(32);
  // Post and foot
  c.part((p) => p.rect(8, 28, 16, 2, byColumn([12, 20], ['t', 'b', 'B'])));
  c.part((p) => p.rect(14, 22, 4, 6, byColumn([15, 17], ['t', 'b', 'B'])));
  // Arms
  c.part((p) => {
    p.rect(2, 14, 28, 3, (x, y) => (y === 14 ? 't' : y === 16 ? 'B' : 'b'));
    for (const x of [4, 26]) p.rect(x, 14, 2, 3, 'W');
  });
  // Straw body with a target
  c.part((p) => {
    p.poly(
      [
        [10, 12],
        [21, 12],
        [23, 23],
        [8, 23],
      ],
      byColumn([12, 20], ['w', 'W', 't']),
    );
    p.ball(15.5, 17.5, 4.6, 4.6, ['r', 'r', 'r', 'r']);
    p.ball(15.5, 17.5, 2.8, 2.8, ['w', 'w', 'w', 'w']);
    p.ball(15.5, 17.5, 1.3, 1.3, ['r', 'r', 'r', 'r']);
    p.line(20, 13, 21, 22, 'b');
  });
  for (const x of [8, 11, 14, 18, 21]) c.set(x, 24, 'Y');
  // Head with stitched eyes
  c.part((p) => {
    p.ball(15.5, 6.5, 5.4, 5.6, ['w', 'W', 'W', 't']);
    p.rect(12, 11, 8, 1, 'b');
  });
  c.stamp(12, 5, ['k.k..k.k', '.k....k.', 'k.k..k.k', '........', '.kkkkkk.']);
  return c;
}

/** A torch for the wall. The canvas is square, so it is cut to its own width. */
function torch() {
  const c = new Canvas(24);
  c.part((p) => {
    p.stamp(3, 1, [
      '....r.....',
      '...rr..r..',
      '...rrr.r..',
      '.r.rYYrr..',
      '.rrYYYYrr.',
      '.rYYyyYYr.',
      '.rYyyyyYr.',
      '.rYyywyYr.',
      '..rYwwYr..',
    ]);
  }, 'R');
  c.part((p) => {
    p.rect(4, 10, 8, 2, byColumn([7], ['g', 's']));
    p.poly(
      [
        [6, 12],
        [9, 12],
        [8, 21],
        [7, 21],
      ],
      byColumn([8], ['b', 'B']),
    );
    p.rect(5, 16, 6, 2, byColumn([8], ['s', 'S']));
  });
  return c;
}

export const EVENT_SPRITES = {
  healingFountain,
  bloodAltar,
  gambler,
  trappedChest,
  oldMaster,
  woundedTraveller,
  cursedIdol,
  trainingDummy,
};
const TORCH = torch()
  .toRows()
  .map((row) => row.slice(0, 16));

/** The same torch with another fire. The flame ends where the holder starts, in row 9. */
const withFire = (colors) =>
  TORCH.map((row, y) => (y < 9 ? row.replace(/[RrYyw]/g, (color) => colors['RrYyw'.indexOf(color)]) : row));

/** The torches of each floor: a normal fire, green fire in the crypt, and a low, dark one between the embers. */
export const TORCHES = { 1: TORCH, 2: withFire('DdlLw'), 3: withFire('ARrfy') };
