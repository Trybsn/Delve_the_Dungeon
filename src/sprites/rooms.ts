import bloodSign from './rooms/blood-sign.png';
import bonesLeft from './rooms/bones-left.png';
import bonesRight from './rooms/bones-right.png';
import clawMarks from './rooms/claw-marks.png';
import downPipe from './rooms/down-pipe.png';
import drain from './rooms/drain.png';
import dryPipe from './rooms/dry-pipe.png';
import goldEdge from './rooms/gold-edge.png';
import goldFrontLeft from './rooms/gold-front-left.png';
import goldFrontRight from './rooms/gold-front-right.png';
import goldHillLeft from './rooms/gold-hill-left.png';
import goldHillRight from './rooms/gold-hill-right.png';
import graves from './rooms/graves.png';
import largeOutlet from './rooms/large-outlet.png';
import looseCoins from './rooms/loose-coins.png';
import looseSkulls from './rooms/loose-skulls.png';
import lyingSkeleton from './rooms/lying-skeleton.png';
import ritualCircle from './rooms/ritual-circle.png';
import scatteredBones from './rooms/scattered-bones.png';
import sewerPipe from './rooms/sewer-pipe.png';
import skullHeap from './rooms/skull-heap.png';
import skullPile from './rooms/skull-pile.png';
import slimeGround from './rooms/slime-ground.png';
import slimePool from './rooms/slime-pool.png';
import slimeSplash from './rooms/slime-splash.png';
import smallOutlet from './rooms/small-outlet.png';

/** Drawn by tools/sprites/rooms.mjs. Change the drawing there and run `npm run sprites`. Sizes are in pixels. */
export const ROOM_PIECES = {
  clawMarks: { src: clawMarks, width: 46, height: 40 },
  dryPipe: { src: dryPipe, width: 80, height: 11 },
  downPipe: { src: downPipe, width: 15, height: 170 },
  drain: { src: drain, width: 21, height: 21 },
  sewerPipe: { src: sewerPipe, width: 96, height: 34 },
  largeOutlet: { src: largeOutlet, width: 27, height: 170 },
  smallOutlet: { src: smallOutlet, width: 19, height: 170 },
  slimeSplash: { src: slimeSplash, width: 44, height: 40 },
  slimeGround: { src: slimeGround, width: 128, height: 40 },
  slimePool: { src: slimePool, width: 76, height: 15 },
  graves: { src: graves, width: 50, height: 27 },
  bloodSign: { src: bloodSign, width: 40, height: 52 },
  skullPile: { src: skullPile, width: 72, height: 40 },
  ritualCircle: { src: ritualCircle, width: 88, height: 26 },
  lyingSkeleton: { src: lyingSkeleton, width: 58, height: 14 },
  looseSkulls: { src: looseSkulls, width: 44, height: 13 },
  scatteredBones: { src: scatteredBones, width: 48, height: 13 },
  skullHeap: { src: skullHeap, width: 38, height: 18 },
  bonesLeft: { src: bonesLeft, width: 32, height: 22 },
  bonesRight: { src: bonesRight, width: 30, height: 22 },
  goldHillLeft: { src: goldHillLeft, width: 124, height: 100 },
  goldHillRight: { src: goldHillRight, width: 132, height: 120 },
  goldEdge: { src: goldEdge, width: 128, height: 9 },
  goldFrontLeft: { src: goldFrontLeft, width: 70, height: 26 },
  goldFrontRight: { src: goldFrontRight, width: 134, height: 30 },
  looseCoins: { src: looseCoins, width: 128, height: 26 },
};
