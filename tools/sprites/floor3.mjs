/** The enemies of floor 3. All enemies face left. */
import { byColumn, Canvas, samplePath, shade } from './draw.mjs';

function golem() {
  const c = new Canvas(32);
  const light = ['h', 'g', 's'];
  const dark = ['g', 's', 'S'];
  /** A block of stone with worn corners, a light top and left side, and a dark bottom. */
  const block = (x, y, width, height, [top, main, shadow]) =>
    c.part((p) => {
      p.rect(x, y, width, height, main);
      p.rect(x, y, width, 1, top);
      p.rect(x, y, 1, height, top);
      p.rect(x + width - 2, y + 1, 2, height - 1, shadow);
      p.rect(x, y + height - 1, width, 1, shadow);
      for (const [cx, cy] of [
        [x, y],
        [x + width - 1, y],
        [x, y + height - 1],
        [x + width - 1, y + height - 1],
      ])
        p.set(cx, cy, '.');
    });
  const crack = (...points) => points.slice(1).forEach((point, i) => c.line(...points[i], ...point, 'N'));
  // The arm on the far side, behind the body
  block(1, 12, 6, 7, dark);
  block(1, 20, 6, 7, dark);
  crack([3, 14], [4, 16], [3, 17]);
  // Legs
  block(15, 24, 7, 6, dark);
  block(7, 24, 7, 6, light);
  crack([9, 26], [10, 28]);
  // Body
  c.part((p) => {
    p.poly([[6, 10], [23, 9], [25, 14], [21, 24], [8, 24], [5, 14]], byColumn([8, 16], light));
    p.rect(8, 23, 14, 1, 'S');
  });
  crack([12, 12], [10, 15], [12, 17], [10, 20]);
  crack([12, 17], [15, 18], [16, 21]);
  crack([6, 13], [8, 14]);
  c.stamp(7, 20, ['Ll..', 'LLl.', 'lld.']);
  c.stamp(14, 12, ['..Ll', '.lld', '..d.']);
  // Head, sunk between the shoulders
  c.part((p) => {
    p.ball(11.5, 6.5, 6.5, 5.5, ['h', 'g', 's', 'S']);
    p.fill((x, y) => p.get(x, y) !== '.' && y >= 11, 's');
    p.stamp(10, 1, ['LLLl..', '.LLlll', '...dld', '....d.']);
  });
  c.stamp(6, 5, ['kkkk.kkkk', 'kyyk.kyyk', '.kk...kk.', '.........', '.kkkkkk..']);
  crack([16, 6], [17, 8], [16, 9]);
  // The arm on the near side, in front of the body, with a huge fist
  block(20, 8, 9, 9, light);
  crack([22, 11], [24, 12], [24, 14], [26, 15]);
  c.stamp(21, 7, ['.LLLl...', 'LLLllld.', '.l.dl.d.', '...d....']);
  block(20, 18, 10, 9, light);
  for (const x of [23, 26]) c.line(x, 23, x, 25, 's');
  crack([22, 19], [23, 21], [25, 21]);
  c.stamp(25, 18, ['Lll.', '.ld.']);
  return c;
}

/** A tall spirit in a long, torn robe. Under the hood there are only two glowing eyes. */
function wraith() {
  const c = new Canvas(32);
  // Robe, narrow at the waist, torn into long strips that end in nothing
  c.part((p) => {
    p.poly(
      [
        [12, 14],
        [20, 14],
        [21, 19],
        [23, 23],
        [28, 26],
        [30, 29],
        [25, 27],
        [26, 30],
        [22, 27],
        [21, 30],
        [19, 25],
        [18, 30],
        [16, 26],
        [15, 28],
        [14, 25],
        [12, 30],
        [11, 26],
        [8, 29],
        [10, 23],
        [12, 19],
      ],
      byColumn([15, 20], ['C', 'e', 'e']),
    );
    p.line(12, 20, 11, 25, 'c');
    p.line(14, 20, 13, 26, 'e');
    p.line(17, 20, 17, 27, 'N');
    p.line(19, 20, 21, 27, 'N');
    p.line(22, 23, 26, 27, 'N');
  });
  // Holes, and scraps that float away
  c.stamp(18, 22, ['k.', 'kk', '.k']);
  c.stamp(13, 22, ['k', 'k']);
  c.stamp(23, 25, ['k']);
  for (const [x, y] of [
    [15, 31],
    [24, 31],
    [7, 31],
    [30, 31],
  ])
    c.set(x, y, 'e');
  // Far arm, lowered, with a wide, frayed sleeve and long claws
  c.part((p) => {
    p.poly([[19, 14], [22, 15], [26, 19], [28, 20], [26, 21], [26, 25], [24, 22], [23, 25], [21, 20]], byColumn([25], ['e', 'N']));
    p.line(21, 16, 26, 20, 'C');
    p.line(22, 19, 23, 23, 'N');
  });
  c.part((p) => p.stamp(26, 20, ['CC..', 'CCC.', 'C.CC', 'C..C', '.C..']));
  // Near arm, raised against the player. The sleeve hangs down from the wrist in strips
  c.part((p) => p.stamp(1, 5, ['..c...', '..c..c', 'c.cc.c', '.c.cCc', '.ccCCC', '..cCCC', '...CC.', '...CC.']));
  c.part((p) => {
    p.poly(
      [[14, 14], [10, 14], [6, 12], [3, 13], [4, 17], [4, 24], [6, 20], [7, 26], [9, 21], [10, 23], [11, 19], [13, 19]],
      byColumn([7, 11], ['C', 'e', 'e']),
    );
    p.line(4, 13, 7, 13, 'c');
    p.line(8, 14, 13, 15, 'C');
    p.line(4, 14, 4, 19, 'c');
    p.line(8, 16, 8, 22, 'N');
    p.line(11, 17, 10, 20, 'N');
  });
  // Round hood over the shoulders
  c.part((p) => {
    p.ball(16, 8.5, 6.6, 7.4, ['c', 'C', 'e', 'e']);
    p.poly([[11, 13], [21, 13], [22, 16], [16, 18], [11, 16]], byColumn([14, 19], ['C', 'e', 'N']));
  });
  // Nothing inside but the eyes
  c.part((p) => p.fill((x, y) => ((x - 14.5) / 4.6) ** 2 + ((y - 9) / 5.4) ** 2 <= 1, 'k'), 'N');
  c.stamp(11, 8, ['c....c', 'wc..cw', '.w..w.']);
  return c;
}

/** Faces the front, and is larger and more jagged than the Knight, but wears a helmet of the same shape. */
function darkKnight() {
  const c = new Canvas(32);
  const plate = ['g', 's', 'S', 'N'];
  // Cape, hanging from both shoulders
  c.part((p) => {
    p.poly(
      [
        [10, 16],
        [25, 16],
        [30, 20],
        [30, 30],
        [28, 27],
        [26, 30],
        [23, 28],
        [17, 27],
        [11, 28],
        [9, 30],
        [7, 27],
        [5, 30],
        [6, 21],
      ],
      byColumn([9, 26], ['r', 'R', 'A']),
    );
    p.line(27, 22, 28, 28, 'R');
    p.line(8, 22, 7, 28, 'R');
  });
  // Legs, wide apart, with pointed knees
  for (const x of [12, 20]) {
    c.part((p) => {
      p.rect(x, 25, 5, 5, byColumn([x + 2, x + 4], ['s', 'S', 'N']));
      p.rect(x, 29, 5, 1, 'S');
      p.stamp(x + 1, 25, ['.g.', 'gss']);
    });
  }
  // Breastplate with a burning rune
  c.part((p) => {
    p.poly([[11, 17], [24, 17], [23, 22], [21, 25], [14, 25], [12, 22]], byColumn([14, 20], ['s', 'S', 'N']));
    p.rect(13, 24, 10, 1, 'N');
  });
  c.stamp(16, 23, ['r..r', '.rr.']);
  // The collar of the cape, around his neck
  c.part((p) => p.poly([[9, 16], [26, 16], [24, 19], [18, 21], [17, 21], [11, 19]], byColumn([14, 21], ['r', 'R', 'A'])));
  // Horns
  for (const side of [-1, 1]) {
    const x = (value) => 17.5 + side * value;
    c.part((p) =>
      p.tube([[x(5), 7, 2.4], [x(8.6), 6, 1.9], [x(10.4), 1.6, 0.5]], ({ along }) =>
        along > 0.8 ? 's' : side < 0 ? 'S' : 'N',
      ),
    );
  }
  // Helmet with a sharp visor and slanted eyes
  c.part((p) => {
    const inside = (x, y) =>
      y <= 10
        ? ((x - 17.5) / 7.6) ** 2 + ((y - 10) / 7.6) ** 2 <= 1
        : y <= 18 && Math.abs(x - 17.5) <= (y <= 14 ? 7.5 : 7.5 - (y - 14) * 1.1);
    p.fill(inside, shade(17.5, 10, 9, 10, plate));
    p.stamp(11, 9, [
      'kk..........kk',
      'kkkk......kkkk',
      'krrkkk..kkkrrk',
      'kkryrkkkkryrkk',
      '.kkrrkkkkrrkk.',
      '...kkkkkkkk...',
      '....kSkkSk....',
      '....kSkkSk....',
      '.....kkkk.....',
    ]);
    // Crest
    p.stamp(17, 3, ['gs', 'gs', 'gs', 'gs', 'gs', 'gs', 'sS']);
  });
  // Shoulders with two spikes each
  for (const side of [-1, 1]) {
    const x = (value) => Math.round(17.5 + side * value);
    c.part((p) => {
      p.poly([[x(7), 17], [x(9), 12], [x(9.5), 17]], side < 0 ? 's' : 'S');
      p.poly([[x(9), 17], [x(12.5), 14], [x(11.5), 19]], side < 0 ? 's' : 'S');
      p.ball(17.5 + side * 9, 18.5, 3, 2.6, side < 0 ? plate : ['s', 'S', 'S', 'N']);
    });
  }
  // The free hand, a fist at his side
  c.part((p) => p.rect(24, 21, 3, 3, byColumn([26], ['S', 'N'])));
  c.part((p) => p.stamp(23, 24, ['sssS', 'sSsS', '.S.S']));
  // Greatsword, in front of everything
  c.part((p) => {
    p.poly([[3, 1], [5, 4], [5, 20], [2, 20], [2, 4]], byColumn([3, 4], ['h', 'g', 's']));
    p.stamp(3, 6, ['r', 'r', '.', 'r', '.', 'r', 'r', '.', 'r']);
  });
  c.part((p) => p.rect(6, 20, 4, 4, byColumn([8], ['s', 'S'])));
  c.part((p) => {
    p.stamp(1, 20, ['S....S', 'sSrrSS', '..BB..', '..BB..', '..BB..', '..BB..', '..rR..']);
  });
  c.part((p) => p.stamp(2, 23, ['gsssS', 'sSsSS', 'sSsSS']));
  return c;
}

// --- Dragon ---

const NEAR = ['r', 'R', 'A', 'M'];
const FAR = ['R', 'A', 'M', 'M'];
const HORN = ['W', 't', 'b', 'B'];

/** A neck and body, with plates that glow like embers around one point. Behind the front leg they are in the shadow. */
const body =
  (plates, [gx, gy, reach]) =>
  ({ x, y, side, along }) => {
    if (side > -0.32) return side > 0.74 ? 'r' : side > 0.02 ? 'R' : side > -0.2 ? 'A' : 'M';
    if (x > 46 || y > 48) return 'M';
    const gap = (along * plates) % 1 < 0.34;
    const heat = Math.hypot(x - gx, y - gy) / reach;
    if (heat < 0.22) return gap ? 'y' : 'w';
    if (heat < 0.7) return gap ? 'f' : 'y';
    if (heat < 1.1) return gap ? 'R' : 'f';
    return gap ? 'B' : side < -0.7 ? 'b' : 't';
  };

/** Spikes along the back of a body, larger in the middle. Draw them before the body. */
function ridge(c, points, count, size, from = 0, to = 1) {
  const samples = samplePath(points);
  for (let i = 0; i < count; i++) {
    const part = i / (count - 1);
    const at = Math.round((from + (to - from) * part) * (samples.length - 3)) + 1;
    const [a, b, s] = [samples[at - 1], samples[at + 1], samples[at]];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [tx, ty] = [(b.x - a.x) / length, (b.y - a.y) / length];
    const [nx, ny] = [-ty, tx];
    const h = size * (0.65 + 0.35 * Math.sin(Math.PI * part));
    const base = s.r - 1;
    const point = (along, out) => [Math.round(s.x + tx * along + nx * out), Math.round(s.y + ty * along + ny * out)];
    c.part((p) => p.poly([point(2, base), point(-2, base), point(-h * 0.7, s.r + h)], (x) => (x < s.x + nx * s.r ? 'W' : 't')));
  }
}

/**
 * A wing with an arm through the joints, and fingers from the last joint, the wrist, to the tips. Every
 * panel of skin, also the last one next to the body, is light behind its upper finger and dark below.
 */
function wing(c, joints, tips, end, [light, dark, bone], ramp) {
  const wrist = joints.at(-1);
  c.part((p) => {
    const edge = [];
    [...tips, end].forEach((to, i, all) => {
      if (i === 0) return edge.push(to);
      const from = all[i - 1];
      const bend = [0, 1].map((k) => ((from[k] + to[k]) / 2) * 0.72 + wrist[k] * 0.28);
      for (let t = 0.1; t <= 1.01; t += 0.1)
        edge.push([0, 1].map((k) => Math.round((1 - t) ** 2 * from[k] + 2 * t * (1 - t) * bend[k] + t ** 2 * to[k])));
    });
    const angleTo = ([x, y]) => Math.atan2(y - wrist[1], x - wrist[0]);
    const start = angleTo(tips[0]);
    const turn = (angle) => Math.abs(Math.atan2(Math.sin(angle - start), Math.cos(angle - start)));
    const turns = [...tips, end].map((point) => turn(angleTo(point)));
    p.poly([...joints.map(([x, y]) => [x, y]), ...edge], (x, y) => {
      const angle = turn(angleTo([x, y]));
      const panel = turns.findIndex((limit) => angle < limit);
      if (panel < 1) return dark;
      return (angle - turns[panel - 1]) / (turns[panel] - turns[panel - 1]) < 0.45 ? light : dark;
    });
    for (const [x, y] of tips) p.line(wrist[0], wrist[1], x, y, bone);
    p.tube(joints, ramp);
  });
  c.part((p) => p.stamp(Math.round(wrist[0]) - 1, wrist[1] - 3, ['w..', 'ww.', '.wW']));
}

/** A foot with three claws that point to the left. */
function foot(c, x, y, ramp) {
  c.part((p) => {
    p.rect(x + 2, y, 8, 3, (px, py) => ramp[py === y ? 0 : px > x + 7 ? 2 : 1]);
    p.stamp(x, y + 1, ['ww.ww.ww', 'w..w..w.']);
  });
}

/** The horns, swept back. */
function crown(c, x, y) {
  const horn = (points) => c.part((p) => p.tube(points.map(([dx, dy, r]) => [x + dx, y + dy, r]), HORN));
  horn([[21, 12, 1.5], [26, 14, 1.1], [29, 14, 0.5]]);
  horn([[23, 9, 1.5], [28, 10, 1.1], [32, 9, 0.5]]);
  horn([[23, 6, 1.7], [29, 5, 1.3], [34, 6, 0.5]]);
  horn([[19, 3, 2.1], [26, -1, 1.7], [35, -2, 0.5]]);
}

/** The head: a long, low snout, a slit pupil and bared teeth. */
function dragonHead(c, x, y) {
  crown(c, x, y);
  c.part((p) =>
    p.stamp(x, y, [
      '..................RR........',
      '...............rrRRRA.......',
      '...........rrrrrrRRRRAA.....',
      '.......rrrrrrrrrkkkkkRRAA...',
      '.rrr.rrrrRRRRRkkkkyykRRRAAA.',
      'rkkrrrRRRRRRRkYyykyYkRRRAAAA',
      'rRRRRRRRRRRRRAkkYkYkRRRAAAMM',
      'RRRRRRRRRRRRRAAAkkkARRRAAAM.',
      'AwkAAwkAAwkAAwkAAARRRRAAAMM.',
      '.wkkwwkkkwkkkwkkkARRRAAAMMM.',
      '..kkkkwkkwkkwkkfyfRRRAAAMM..',
      '..wkkwwkwwkwwkkkkRRRAAAMM...',
      '..RRRRRRRRRRRRRRRRRAAAMM....',
      '...AARRRRRRRRRRRAAAMMM......',
      '.....MAAAAAAAAAMMMM.........',
    ]),
  );
}

/** The final boss prowls forward, low on the ground. It is wider than high, and fills the width of a phone. */
function dragon() {
  const c = new Canvas(94, 64);
  wing(c, [[47, 33, 2.8], [46, 15, 2.4], [36, 4, 1.6]], [[12, 2], [3, 10], [4, 21], [16, 28], [30, 30]], [42, 32], ['A', 'M', 'R'], FAR);
  // The tail goes around behind the legs, and ends at the first one.
  c.part((p) => p.tube([[80, 55, 4], [66, 58, 3.6], [50, 57, 3.1], [36, 56, 2.5], [25, 55, 1.8], [19, 52, 0.9]], ['R', 'R', 'A', 'M']));
  c.part((p) => p.poly([[20, 53], [13, 53], [8, 45], [17, 47]], (x, y) => (10 * y - 7 * x < 390 ? 'W' : 't')));
  // Far legs
  c.part((p) => p.tube([[66, 49, 5], [70, 53, 3.4], [74, 58, 2.6]], FAR));
  foot(c, 68, 58, FAR);
  c.part((p) => p.tube([[43, 46, 5.4], [34, 50, 4.2], [29, 57, 3]], FAR));
  foot(c, 20, 59, FAR);
  const spine = [[71, 47, 7.4], [60, 44, 8.8], [50, 41, 9], [42, 34, 7], [35, 29, 5.6], [27, 29, 4.8]];
  ridge(c, spine, 5, 7, 0.4, 0.76);
  c.part((p) => {
    p.tube([[72, 47, 6.8], [82, 49, 5.4], [87, 54, 4.4], [80, 58, 4]], NEAR);
    p.tube(spine, body(13, [40, 43, 15]));
  });
  // The near wing grows out of the torso, behind the shoulder.
  wing(c, [[62, 42, 3.6], [68, 21, 2.8], [59, 4, 1.8]], [[81, 2], [92, 10], [92, 23], [89, 34], [80, 42]], [71, 47], ['R', 'A', 'r'], NEAR);
  // Near legs, bent like those of a crocodile
  c.part((p) => p.tube([[71, 50, 7.2], [62, 54, 4.6], [67, 59, 3]], NEAR));
  foot(c, 58, 60, NEAR);
  c.part((p) => p.tube([[51, 45, 5.4], [53, 53, 4], [45, 59, 2.8]], NEAR));
  foot(c, 36, 60, NEAR);
  dragonHead(c, 1, 22);
  return c;
}

export const FLOOR_3 = { golem, wraith, darkKnight, dragon };
