/** The classes face right. Their head must be inside the 16×16 pixels from 8,1, which are the portrait. */
import { byColumn, Canvas, RAMPS, shade } from './draw.mjs';

const { steel, moss } = RAMPS;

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

function mage(staff = true) {
  const c = new Canvas(32);
  // Robe, with a golden hem and belt
  c.part((p) => {
    p.poly(
      [
        [12, 17],
        [21, 17],
        [23, 23],
        [25, 29],
        [8, 29],
        [10, 23],
      ],
      byColumn([12, 20], ['c', 'C', 'e']),
    );
    p.fill((x, y) => p.get(x, y) !== '.' && y === 28, byColumn([19], ['y', 'Y']));
    p.line(17, 23, 18, 27, 'e');
  });
  // Far sleeve, reaching for the staff
  c.part((p) => {
    p.poly(
      [
        [20, 17],
        [25, 18],
        [25, 23],
        [20, 22],
      ],
      (x, y) => (y < 20 ? 'C' : 'e'),
    );
  });
  // Head: white hair and a full beard, with the face inside
  c.part((p) => {
    p.poly(
      [
        [11, 9],
        [22, 9],
        [22, 17],
        [21, 21],
        [18, 25],
        [14, 22],
        [11, 17],
      ],
      byColumn([19], ['w', 'W']),
    );
    p.line(14, 18, 16, 22, 'W');
    p.line(19, 19, 18, 23, 'w');
  });
  c.stamp(14, 10, [
    'bbbbbbbbb',
    'bbbbbbbbb',
    'ttttttttb',
    'ttkkttkkb',
    'ttkkttkkb',
    'ttttttttb',
    'wwttttttW',
    'wwwwwwwWW',
    '...kkkk..',
  ]);
  // Near sleeve
  c.part((p) => {
    p.poly(
      [
        [9, 18],
        [12, 18],
        [13, 24],
        [7, 24],
      ],
      byColumn([10], ['c', 'C']),
    );
    p.rect(9, 25, 3, 2, 't');
  });
  // Hat: a cone with a bent tip. The front of the wide brim hangs over the forehead
  c.part((p) => {
    p.fill((x, y) => ((x - 17.5) / 12) ** 4 + ((y - 8.2) / 1.9) ** 2 <= 1, byColumn([12, 21], ['c', 'C', 'e']));
    p.poly(
      [
        [11, 7],
        [22, 7],
        [19, 3],
        [16, 1],
        [11, 1],
        [6, 4],
        [6, 5],
        [12, 4],
      ],
      byColumn([14, 19], ['c', 'C', 'e']),
    );
    p.line(8, 4, 12, 2, 'w');
    p.rect(11, 6, 12, 1, byColumn([18], ['y', 'Y']));
    p.stamp(15, 2, ['.y.', 'yyy', '.y.']);
  });
  if (!staff) return c;
  // Staff with a crystal, in front of the hat, and the far hand on it
  c.part((p) => {
    p.rect(24, 9, 2, 21, byColumn([25], ['t', 'b']));
    p.rect(23, 9, 4, 1, 'Y');
  });
  c.part((p) => {
    p.poly(
      [
        [24, 1],
        [25, 1],
        [27, 4],
        [25, 8],
        [24, 8],
        [22, 4],
      ],
      byColumn([24, 26], ['w', 'c', 'C']),
    );
  });
  c.part((p) => p.rect(23, 18, 4, 3, 't'));
  return c;
}

function rogue() {
  const c = new Canvas(32);
  // Cloak, blowing back
  c.part((p) => {
    p.poly(
      [
        [10, 16],
        [15, 16],
        [14, 28],
        [11, 29],
        [8, 28],
        [8, 21],
      ],
      byColumn([7, 11], ['l', 'd', 'D']),
    );
  });
  // Far dagger, held up
  c.part((p) => {
    p.poly(
      [
        [28, 9],
        [29, 11],
        [29, 17],
        [27, 17],
        [27, 11],
      ],
      byColumn([28, 29], ['h', 'g', 's']),
    );
  });
  c.part((p) => {
    p.rect(26, 18, 5, 1, 'Y');
    p.rect(27, 19, 2, 2, 'b');
  });
  // Legs, in a wide stance
  for (const x of [11, 19]) {
    c.part((p) => {
      p.rect(x, 24, 4, 3, 'S');
      p.rect(x, 27, 5, 3, (px, y) => (y === 27 ? 't' : 'b'));
    });
  }
  // Leather armour with a belt
  c.part((p) => {
    p.poly(
      [
        [12, 17],
        [21, 17],
        [22, 25],
        [11, 25],
      ],
      byColumn([14, 19], ['t', 'b', 'B']),
    );
    p.rect(11, 22, 12, 2, 'B');
    p.rect(17, 22, 2, 2, 'y');
    p.line(13, 17, 20, 21, 'B');
  });
  // Far arm
  c.part((p) => {
    p.poly(
      [
        [20, 17],
        [26, 19],
        [26, 22],
        [20, 21],
      ],
      (x, y) => (y < 20 ? 'd' : 'D'),
    );
    p.rect(26, 19, 3, 3, 't');
  });
  // Hood with a point at the back
  c.part((p) => {
    p.poly(
      [
        [16, 2],
        [10, 2],
        [4, 6],
        [9, 7],
        [9, 13],
      ],
      'd',
    );
    p.ball(16, 10, 8, 8.4, moss);
  });
  // The face in the dark, and the bandana that disappears under the hood on both sides
  const inFace = (x, y) => ((x - 18.4) / 5.2) ** 2 + ((y - 11) / 5.2) ** 2 <= 1;
  c.part((p) => {
    p.fill(inFace, 'k');
    p.fill((x, y) => inFace(x, y) && y >= 13, byColumn([15, 20, 22], ['A', 'r', 'R', 'A']));
  }, 'D');
  // The end of the bandana comes out below. It has no outline where it leaves the hood
  c.part(
    (p) => p.stamp(15, 16, ['rrrrrRRA', 'rrrrrRRA', 'rrrrrRRA', '.rrrrRR.', '..rrRR..', '...rR...']),
    (x, y) => (y > 18 || c.get(x, y) === '.' ? 'k' : c.get(x, y)),
  );
  c.stamp(16, 14, ['RR....', '..RR..', '......', 'RRR...', '...RR.']);
  // Where the bandana leaves the hood, placed by hand
  c.stamp(14, 14, ['ArRRrrRRAADk', '.RrrRRRRADk']);
  c.stamp(16, 10, ['ww..ww', 'ww..ww']);
  // Near arm, with a second dagger pointing down
  c.part((p) => {
    p.poly(
      [
        [5, 24],
        [7, 24],
        [7, 28],
        [6, 30],
        [5, 28],
      ],
      byColumn([6, 7], ['h', 'g', 's']),
    );
  });
  c.part((p) => p.rect(4, 23, 5, 1, 'Y'));
  c.part((p) => {
    p.poly(
      [
        [11, 17],
        [14, 18],
        [10, 23],
        [7, 21],
      ],
      'l',
    );
    p.line(13, 19, 10, 23, 'd');
    p.rect(5, 20, 3, 3, 't');
  });
  return c;
}

/** The Mage's head for the small box in the header, without the staff, which would be cut off at the edge. */
const magePortrait = () => ({
  toRows: () =>
    mage(false)
      .toRows()
      .slice(6, 22)
      .map((row) => row.slice(8, 24)),
});

export const CLASS_SPRITES = { knight, mage, rogue };
/** Only for classes whose head can't be cut out of the normal sprite. */
export const PORTRAITS = { mage: magePortrait };
