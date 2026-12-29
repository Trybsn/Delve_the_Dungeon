/**
 * Icons of the status effects and upgrades: 10×10 pixels, plus an outline that is added when they are
 * drawn.
 */
import { Canvas } from './draw.mjs';

const STATUSES = {
  guard: `
gggggggggg
gccccCCCCs
gccccCCCCs
gccccCCCCs
gccccCCCCs
gccccCCCCs
.gcccCCCs.
.gcccCCCs.
..gccCCs..
....ss....`,
  strength: `
....rr....
...rrrr...
..rrrrrr..
.rrr..rrr.
rrr.yy.rrr
...yyyy...
..yyyyyy..
.yyy..yyy.
yyy....yyy
..........`,
  enraged: `
..rrrrrr..
.rrrrrrrr.
rkkrrrrkkr
rrkkrrkkrr
rrwkrrkwrr
rrrrrrrrrr
rrkkkkkkrr
rkwkwwkwkR
.rkkkkkkR.
..RRRRRR..`,
  weaken: `
.......hh.
......hgs.
.....hgs..
......s...
..h.......
.hgs......
yhgs......
.yy.......
.byy......
b.........`,
  poison: `
..llllll..
.lLLlllld.
lLLllllldd
lkkkllkkkd
lkkkllkkkd
llllkkllld
.lllllldd.
..lkldkd..
..lkldkd..
..........`,
  burn: `
....r.....
....rr....
..r.rrr...
..rrrrrr..
.rrrYYrrr.
.rrYYYYrr.
rrYYyyYYrr
rrYyyyyYrr
.rYyyyyYr.
..rYyyYr..`,
};

const UPGRADES = {
  // Common
  vitality: `
.rrr..rrr.
rrwrrrrrrr
rwwrrrrrrr
rrrrrrrrrR
rrrrrrrrRR
.rrrrrrRR.
..rrrrRR..
...rrRR...
....RR....
..........`,
  might: `
........hh
.......hgs
......hgs.
.....hgs..
....hgs...
y..hgs....
yyhgs.....
.yys......
.byy......
b..yy.....`,
  fortify: `
gg..gg..gg
gg..gg..gg
gggggggggg
sssSssssSs
gggggggggg
sSssssSsss
gggggggggg
sssSkkSsss
gggkkkkggg
ssskkkksss`,
  balancedTraining: `
..........
.gs....gs.
.gs....gs.
ggs....ggs
ggsttttggs
ggsbbbbggs
ggs....ggs
.gs....gs.
.gs....gs.
..........`,
  fieldMedic: `
...bbbb...
...b..b...
wwwwwwwwwW
wwwwrrwwwW
wwwwrrwwwW
wwrrrrrrwW
wwrrrrrrwW
wwwwrrwwwW
wwwwrrwwwW
WWWWWWWWWW`,
  firstStrike: `
....yyyyy.
...yyyyy..
..yyyyy...
.yyyyy....
.yyyyyyyy.
....yyyY..
...yyyY...
..yyY.....
.yyY......
.yY.......`,
  focusedStrike: `
..rrrrrr..
.rwwwwwwr.
rwwrrrrwwr
rwrrwwrrwr
rwrwrrwrwr
rwrwrrwrwr
rwrrwwrrwr
rwwrrrrwwr
.rwwwwwwr.
..rrrrrr..`,

  // Uncommon
  mastery: `
....VV....
....VV....
...VVvv...
VVVVVvvvvv
.VVVVvvvv.
..VVVvvv..
..VVVvvv..
.VVVvvvvv.
.VVv..vvp.
.Vv....vp.`,
  thorns: `
....LL....
.L..ll..d.
..lllllD..
..lLLlld..
LllLllldDD
LllllllDDD
..llllldD.
..dlldDD..
.d..DD..D.
....DD....`,
  quickStart: `
...tttt...
...tttb...
ww.tttb...
.wwtttb...
wwwwttbb..
.wwwttttb.
..wtttttbb
..tttttttb
..BBBBBBBB
..BB......`,
  deepBreath: `
....ccc...
......cc..
cccccccc..
..........
cccccccccc
.........c
CCCCCC..cc
.....CC...
....CC....
..........`,
  adrenaline: `
.rrr..rrr.
rrrrryyrrr
rrrryyrrrr
rrryyrrrrR
rryyyyyrRR
.rrryyrRR.
..ryyrRR..
...yrRR...
....RR....
..........`,
  finisher: `
..wwwwww..
.wwwwwwwW.
wwwwwwwwwW
wkkkwwkkkW
wkrkwwkrkW
wwwwkkwwWW
.wwwwwwWW.
..wkwwkW..
..wkwwkW..
..........`,
  guardBreaker: `
gggggggggg
gccckCCCCs
gcccckCCCs
gccckkCCCs
gcckCCCCCs
gccckkCCCs
.gccckCCs.
.gccckCCs.
..gckCCs..
....ss....`,
  clearMind: `
..........
...wwww...
.wwwCCwww.
wwwCccCwww
wwwCkkCwww
wwwCkkCwww
.wwwCCwww.
...wwww...
..........
..........`,
  glassEdge: `
........cw
.......cwC
......cwC.
.....cwC..
....ckC...
...cwC....
Y.cwC.....
.YYC......
.bYY......
b..Y......`,
  heavyArmour: `
gg......ss
hggg..ggss
hgggggggss
.ggggggss.
.hggggSgs.
.hggggggs.
.hggggggs.
.BBByyBBB.
.hggggggs.
.gggs.ggs.`,
};

const toSprites = (icons) =>
  Object.fromEntries(
    Object.entries(icons).map(([name, text]) => [
      name,
      () => {
        const c = new Canvas(12);
        c.part((p) => p.stamp(1, 1, text.trim().split('\n')));
        return c;
      },
    ]),
  );

export const STATUS_SPRITES = toSprites(STATUSES);
export const UPGRADE_SPRITES = toSprites(UPGRADES);
