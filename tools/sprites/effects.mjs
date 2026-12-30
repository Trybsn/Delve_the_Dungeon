/**
 * Icons of the status effects, upgrades, relics and Special changes: 10×10 pixels, plus an outline that is added when they are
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
  exposed: `
rrr....rrr
r........r
r...rr...r
....rr....
..rrwwrr..
..rrwwrr..
....rr....
r...rr...r
r........r
rrr....rrr`,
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

  // Rare
  endurance: `
.....rrr..
.....rr...
.....w....
....www...
...wwwww..
..gwwgwWs.
..ggggsss.
.gggggssss
ggggggsssS
gggggssssS`,
  leech: `
..rrrr....
.rfffrR...
rffrrffR..
rfR..rfrR.
.R....rfR.
......rfR.
.www.rffR.
.wAArrfR..
.wwwrrR...
...RR.....`,
  lastStand: `
....tb....
....tb....
..yYYYYY..
....hg....
....hg....
....hg....
....hg....
..o.hg.o..
.ooohgooo.
qqqqqqqqqq`,
  secondWind: `
.rr.rr....
rrrrrrr...
rrrrrrR.cc
.rrrrR...c
..rrR.cccc
...R......
ccccccc...
.......c..
CCCC..cc..
....CC....`,
  headStart: `
t.........
twwkkwwkk.
twwkkwwkk.
tkkwwkkww.
tkkwwkkww.
twwkkwwkk.
twwkkwwkk.
t.........
b.........
b.........`,
  bloodPrice: `
..yyyyyy..
.yYYYYYYy.
yYYYrrYYYy
yYYYrrYYYy
yYYrrrrYYy
yYYrwrRYYy
yYYrrrRYYy
yYYYRRYYYy
.yYYYYYYy.
..yyyyyy..`,
  bloodPact: `
...t.t....
..tt.t.t..
..tt.t.t..
t.tttttt..
tttttttb..
.trrtttb..
.ttrrrtb..
..tttrrr..
..bttbbr..
...bbb.r..`,
};

const SPECIAL_CHANGES = {
  // Knight
  bloodShield: `
gggggggggg
grrrrRRRRs
grwwrwwRRs
grwwwwwRRs
grwwwwwRRs
grrwwwRRRs
.grrwRRRs.
.grrrRRRs.
..grrRRs..
....ss....`,
  grudge: `
..........
.tt.tt.tt.
ttttttttt.
tbttbttbtt
tbttbttbtb
ttttttttbb
.tttttttb.
..tttttb..
..gggggs..
..gyygys..`,
  bulwark: `
.hhhhhhhh.
hgggggggsS
hgYYYYYYsS
hgYggggYsS
hgYgyygYsS
hgYgyygYsS
hgYggggYsS
hgYYYYYYsS
hgggggggsS
.SSSSSSSS.`,
  martyr: `
h........h
hg.rr.rrgh
.hgrrrrgh.
.rhgrrghr.
.rrhgghrR.
..rrggrR..
..rhgghR..
..hg..gh..
.yy....yy.
yb......by`,

  // Mage
  residualMana: `
...bbbb...
....cc....
....cc....
...c..c...
..c....c..
.c......c.
.cVvVvvvc.
.cvvvvvpc.
.cvvvvppc.
..cccccc..`,
  frozenBlast: `
....cc....
.c..cc..c.
..c.cc.c..
...cVVc...
cccVwwVccc
CCCVwwVCCC
...CVVC...
..C.CC.C..
.C..CC..C.
....CC....`,
  focus: `
...VVVV...
..VwVvvv..
.VwVvvvvp.
.VVvvvvvp.
.Vvvvvvpp.
.vvvvvvpp.
..vvvppp..
...YYYY...
..YyyyyY..
.YYYYYYYY.`,
  bloodMagic: `
.RRRRRRRR.
RrrrrrrrRw
RrrryrrrRw
RrryyyrrRw
RryyyyyrRw
RrryyyrrRw
RrrryrrrRw
RrrrrrrrRw
RRRRRRRRRW
.wwwwwwwW.`,

  // Rogue
  shadowStep: `
....VVVV..
....Vvvp..
vv..Vvvp..
....Vvvp..
.vv.Vvvpp.
....VvvvvV
vv..Vvvvvv
....vvvvvv
.vv.pppppp
..........`,
  poisonedBlade: `
........LL
.......Lld
......Lld.
.....Lld..
....Lld...
y..Lld....
yyLld...l.
.yyd...lL.
.byy...ll.
b..yy.....`,
  exposedWeakness: `
gg......ss
gggg..ssss
gggggsssss
.ggrrrrss.
.grrwwrrs.
.grrwwrrs.
.ggrrrrss.
.gggggsss.
.gggggsss.
..ggg.ss..`,
  opportunist: `
h........h
hg......gh
.hg....gh.
..hg..gh..
...hggh...
....gg....
.y.ghhg.y.
..yy..yy..
..by..yb..
.b.y..y.b.`,
};

const RELICS = {
  giantsBelt: `
..........
BBBBBBBBBB
ttyyyyyytt
ttyBBBBytt
btyBttBytb
btyBttBytb
ttyBBBBytt
ttyyyyyytt
BBBBBBBBBB
..........`,
  warBanner: `
y.........
trrrrrrrrR
trrryyrrrR
trryyyyrR.
trryyyyrR.
trrryyrrrR
trrrrrrrrR
t.........
b.........
b.........`,
  ironSkin: `
hggshggshg
ggsSggsSgg
gsSSgsSSgs
SShggSShgg
Sgggsgggsg
SggsSggsSg
.gsSSgsSS.
.ShggShgg.
..ggsSgs..
...sSSs...`,
  endlessFlask: `
...tttb...
....cc....
...cwcc...
..cwCCCc..
.cwCCCCCc.
.ccwccwcc.
.cCCCCCCc.
.cCCCCCec.
.cCCCCeec.
..cccccc..`,
  phoenixFeather: `
.......rr.
.....rrfr.
....rffyr.
...rffyfr.
..rffyffr.
..rfyffr..
.rfyffr...
.rfyrr....
.Yr.......
Y.........`,
  runedFocus: `
..gggggg..
.gggggggs.
ggVVVgggss
ggVggVggss
ggVVVgggss
ggVgVgggss
ggVggVggss
gggggggsss
.gggggsss.
..SSSSSS..`,
  frozenHourglass: `
YyyyyyyyyY
.cCCCCCCc.
.cCCwCCCc.
..cCCCCc..
...cCCc...
...c.Cc...
..c..C.c..
.c.CCCC.c.
.cCCwCCCc.
YyyyyyyyyY`,

  // Risky
  vampireFang: `
b........b
.b......b.
..bb..bb..
...yyyy...
...wwwW...
...wwwW...
...wwW....
....wW....
....wr....
.....r....`,
  executionersAxe: `
.hgg.tt...
hgggstt...
hgggstts..
hgggsttsr.
hgggstt...
.hgg.tt...
.r...bt...
.....bt...
.....bt...
.....bb...`,
  berserkerMask: `
w........w
wW.tttt.Ww
.Wttttttb.
.tkkttkkb.
.tkyttykb.
.rrttttrr.
.ttkkkktb.
.twkkkkwb.
..ttrrtb..
...trrb...`,
  glassCrown: `
..........
c...cc...c
cc..cc..cc
cwc.cc.cwc
cwcccccccc
cwccrrccCc
cccCrrCccc
cwCCCCCCCc
cccccccccc
.CCCCCCCC.`,
  restlessHeart: `
.rrr..rrr.
rrrrrrrrrr
rrrrwrrrrr
rrrrwwrrrr
wwrwrwrwww
rrwwrrwrrR
.rrwrrrRR.
..rrrrRR..
...rrRR...
....RR....`,
  leadBoots: `
...ggsS...
...gssS...
...gssS...
...gssS...
..ggssS...
..gsssSS..
.ggsssssSS
.gsssssssS
NNNNNNNNNN
NNNNNNNNNN`,
  demonContract: `
R........R
RR.wwww.RR
.RRwwwwRR.
..wwwwww..
..wkkkkw..
..wwwwww..
..wkkwrr..
..wwwwrr..
..WwwwwW..
..ffyyff..`,
  monkeysPaw: `
.b.b.b....
.b.b.b.b..
.B.B.B.b..
.bbbbbbb.b
.bbttbbbbb
.bbttbbbB.
..bbbbbB..
..bbbbB...
..yyYyY...
..bbbbB...`,
  aegis: `
..yyyyyy..
.yYYYYYYy.
yYYyyyyYYy
yYywwwwyYy
yYywccwyYy
yYywcCwyYy
yYywwwwyYy
yYYyyyyYYy
.yYYYYYYy.
..yyyyyy..`,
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
export const SPECIAL_CHANGE_SPRITES = toSprites(SPECIAL_CHANGES);
export const RELIC_SPRITES = toSprites(RELICS);
