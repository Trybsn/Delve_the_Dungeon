/** The enemies of floor 2. All enemies face left. */
import { byColumn, Canvas, RAMPS } from './draw.mjs';

const { bone, leather } = RAMPS;

function skeleton() {
  const c = new Canvas(32);
  // Round shield, in the far hand
  c.part((p) => {
    p.ball(26, 21, 5, 6.4, leather);
    p.fill((x, y) => p.get(x, y) !== '.' && ((x - 26) / 5) ** 2 + ((y - 21) / 6.4) ** 2 > 0.62, 's');
    p.stamp(25, 20, ['gg', 'gs', 'ss']);
  });
  // Legs
  for (const x of [12, 18]) {
    c.part((p) => {
      p.rect(x, 24, 2, 5, byColumn([x + 1], ['w', 'W']));
      p.rect(x - 2, 28, 4, 2, 'w');
    });
  }
  // Spine, ribs and hips
  c.part((p) => {
    p.rect(15, 16, 2, 8, 'W');
    for (const y of [17, 19, 21]) p.rect(11, y, 10, 1, byColumn([17], ['w', 'W']));
    p.rect(12, 23, 8, 2, byColumn([17], ['w', 'W']));
    p.fill((x, y) => p.get(x, y) === '.' && x > 11 && x < 20 && y > 17 && y < 22, 'k');
  });
  // Axe
  c.part((p) => p.rect(5, 10, 2, 19, byColumn([6], ['t', 'b'])));
  c.part((p) => {
    p.poly(
      [
        [7, 10],
        [3, 8],
        [1, 11],
        [1, 15],
        [3, 18],
        [7, 16],
      ],
      byColumn([2, 4], ['h', 'g', 's']),
    );
    p.set(4, 12, 'R');
    p.set(3, 13, 'R');
    p.set(4, 14, 'r');
  });
  // Arm with the axe
  c.part((p) => {
    p.line(11, 18, 8, 22, 'w');
    p.line(12, 18, 9, 22, 'W');
    p.rect(4, 21, 4, 3, 'w');
    p.rect(4, 23, 4, 1, 'W');
  });
  // Skull
  c.part((p) => {
    p.ball(16, 8, 7.8, 6.6, bone);
    p.rect(11, 13, 9, 3, byColumn([17], ['w', 'W']));
  });
  c.stamp(10, 7, ['.kkk..kkk.', 'kkkk.kkkkk', 'krkk.krkkk', 'krkk.krkkk', '.kk.k.kkk.', '....k.....']);
  c.stamp(11, 13, ['k.k.k.k.k', '.........']);
  c.line(19, 3, 21, 5, 'W');
  c.line(20, 4, 20, 6, 't');
  return c;
}

function spider() {
  const c = new Canvas(32);
  const leg = (points, color) =>
    c.part((p) => points.slice(1).forEach((point, i) => p.line(...points[i], ...point, color)));
  // Far legs
  for (const points of [
    [[13, 19], [9, 9], [4, 13], [2, 20]],
    [[16, 18], [15, 8], [11, 5], [8, 7]],
    [[18, 18], [21, 7], [26, 5], [29, 10]],
    [[20, 20], [27, 12], [30, 17], [31, 24]],
  ])
    leg(points, 'S');
  // Abdomen with a red mark
  c.part((p) => {
    p.ball(21.5, 18, 7.6, 7, ['g', 's', 'S', 'N']);
    p.stamp(20, 13, ['rrrr', '.rr.', '.rr.', 'rrrr', 'RRRR']);
  });
  // Near legs, in front of the body
  for (const points of [
    [[12, 22], [7, 17], [3, 22], [2, 29]],
    [[14, 23], [11, 20], [8, 25], [8, 30]],
    [[17, 23], [21, 21], [23, 26], [22, 30]],
    [[19, 22], [26, 19], [29, 25], [28, 30]],
  ])
    leg(points, 's');
  // Head with many eyes, and fangs that drip poison
  c.part((p) => p.ball(11, 20.5, 5.6, 5, ['g', 's', 's', 'S']));
  c.part((p) => {
    p.poly([[7, 24], [9, 24], [8, 27]], 'w');
    p.poly([[11, 24], [13, 24], [12, 27]], 'w');
  });
  c.set(8, 28, 'L');
  c.set(8, 29, 'l');
  c.stamp(7, 17, ['.r..r...', 'rrrkrrr.', 'rwrkrwr.', '.rk.rr..']);
  return c;
}

/** A priest behind the skull of a goat, with a blood red gem on a staff. */
function cultist() {
  const c = new Canvas(32);
  c.part((p) => p.rect(2, 9, 2, 21, byColumn([3], ['b', 'B'])));
  c.part((p) => p.stamp(1, 3, ['.rr.', 'rwrR', 'rrrR', 'rrRR', '.RR.']));
  c.part((p) => p.rect(1, 9, 4, 1, 'Y'));
  c.part((p) => {
    p.poly([[11, 16], [21, 16], [25, 23], [27, 30], [8, 30], [9, 22]], byColumn([12, 20], ['p', 'P', 'P']));
    p.poly([[13, 18], [18, 18], [18, 30], [13, 30]], byColumn([16], ['r', 'R']));
    p.stamp(14, 23, ['y..y', '.yy.', '.yy.', 'y..y']);
    p.line(22, 22, 24, 29, 'k');
  });
  c.part((p) => p.poly([[20, 17], [24, 19], [27, 26], [21, 26]], byColumn([23], ['p', 'P'])));
  c.part((p) => p.stamp(22, 27, ['WWW', '.W.']));
  c.part((p) => p.poly([[11, 17], [13, 21], [8, 24], [4, 22], [5, 20]], (x, y) => (y < 21 ? 'v' : 'p')));
  c.part((p) => p.rect(1, 19, 4, 3, 'W'));
  // Hood
  c.part((p) => p.ball(16.5, 10.5, 7, 8, ['v', 'p', 'P', 'P']));
  // Curled horns with rings
  for (const side of [-1, 1]) {
    const x = (value) => 15.5 + side * value;
    c.part((p) =>
      p.tube(
        [[x(3.6), 6, 1.6], [x(6.6), 2.8, 1.5], [x(9), 5, 1.2], [x(8.8), 9, 0.9], [x(6.8), 10.6, 0.5]],
        ({ along }) => (Math.floor(along * 13) % 3 === 0 ? 'B' : side < 0 ? 't' : 'b'),
      ),
    );
  }
  // Skull
  c.part((p) => {
    p.stamp(10, 4, [
      '..wwwwwww..',
      '.wwwwwwwwW.',
      'wwwwwwwwwWW',
      'wkkkwwwkkkW',
      'wkrkkwkkrkW',
      '.wkkwwwkkW.',
      '..wwwwwWW..',
      '..wwwwwWW..',
      '...wwwWW...',
      '...wkwkW...',
      '...wkwkW...',
      '...wwwWW...',
      '....www....',
    ]);
  });
  return c;
}

function necromancer() {
  const c = new Canvas(48);
  // Staff: twisted roots that hold a green soul
  c.part((p) => {
    p.tube(
      [
        [7, 46, 1.1],
        [5, 38, 1.1],
        [7, 30, 1.2],
        [5, 23, 1.2],
        [6, 17, 1.6],
      ],
      ({ side }) => (side > 0.2 ? 'B' : side > -0.5 ? 'b' : 't'),
    );
    p.tube([[6, 17, 1.3], [1.6, 13, 1.1], [1.4, 7, 0.9], [4, 2.5, 0.5]], ({ side }) => (side > 0 ? 'b' : 't'));
    p.tube([[6, 17, 1.3], [10.4, 13, 1.1], [10.8, 7, 0.9], [8.6, 3, 0.5]], ({ side }) => (side > 0 ? 'b' : 'B'));
    for (const y of [20, 36]) p.fill((x, py) => py === y && p.get(x, y) !== '.', 'y');
  });
  c.part((p) => {
    p.ball(6, 9.5, 2.9, 3.9, ['w', 'L', 'l', 'd']);
  }, 'D');
  for (const [x, y] of [
    [6, 1],
    [12, 3],
    [1, 20],
    [10, 21],
  ])
    c.stamp(x, y, ['L']);
  // Robe, open over nothing but darkness
  c.part((p) => {
    p.poly(
      [
        [18, 23],
        [32, 23],
        [38, 32],
        [42, 46],
        [34, 44],
        [30, 46],
        [24, 44],
        [19, 46],
        [11, 45],
        [14, 32],
      ],
      byColumn([18, 30], ['v', 'p', 'P']),
    );
    p.line(20, 30, 17, 44, 'V');
    p.poly([[23, 24], [28, 24], [30, 44], [21, 44]], 'k');
    // Golden seam along the opening
    p.line(22, 26, 20, 44, 'Y');
    p.line(29, 26, 31, 44, 'Y');
  });
  // Near sleeve, holding the staff
  c.part((p) => {
    p.poly([[15, 27], [20, 31], [13, 35], [8, 33], [9, 28]], (x, y) => (y < 30 ? 'V' : y < 33 ? 'v' : 'p'));
    p.stamp(4, 28, ['www.', 'Wwww', 'www.', 'Wwww', '.ww.']);
  });
  // Far sleeve, with a green flame in the open hand
  c.part((p) => {
    p.poly([[33, 28], [37, 27], [44, 31], [43, 36], [35, 35]], (x, y) => (y < 31 ? 'p' : 'P'));
    p.stamp(41, 28, ['w.w.w', 'w.w.W', 'wwwWW', '.wWW.']);
  });
  c.part((p) => {
    p.stamp(39, 15, ['....l...', '...ll...', '.l.lll..', '.llLLl.l', 'llLLLlll', 'lLLwLLl.', 'lLwwwLl.', '.lLwwLl.', '..lLLl..']);
  }, 'D');
  // Hood
  c.part((p) => {
    p.poly(
      [
        [25, 2],
        [32, 5],
        [37, 12],
        [37, 21],
        [32, 27],
        [18, 27],
        [13, 21],
        [13, 12],
        [18, 5],
      ],
      byColumn([19, 31], ['V', 'v', 'p']),
    );
  });
  c.part((p) => p.fill((x, y) => ((x - 23.5) / 8.4) ** 2 + ((y - 15.5) / 9.4) ** 2 <= 1, 'k'), 'P');
  // Skull
  c.part((p) => {
    p.ball(23, 14.5, 7, 6.6, bone);
    p.rect(18, 20, 10, 4, byColumn([25], ['w', 'W']));
  });
  c.stamp(17, 12, ['.kkkk..kkkk.', 'kkkkk.kkkkkk', 'kkLLk.kkLLkk', 'kkLLk.kkLLkk', '.kkkk..kkkk.', '.....k......', '....kk......']);
  c.stamp(18, 20, ['k.k.k.k.k.', '..........', 'k.k.k.k.k.']);
  // Crown of thorns
  c.part((p) => {
    p.rect(16, 7, 16, 2, byColumn([26], ['y', 'Y']));
    for (const x of [16, 21, 26, 31]) p.poly([[x - 1, 7], [x, 2], [x + 1, 7]], x < 26 ? 'y' : 'Y');
    p.stamp(23, 7, ['LL', 'lL']);
  });
  return c;
}

export const FLOOR_2 = { skeleton, spider, cultist, necromancer };
