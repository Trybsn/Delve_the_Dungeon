import type { EventChoiceDef, EventDef, EventEffect, EventId } from '../engine/types';

/** A choice whose result is certain. */
function certain(id: string, name: string, ...effects: EventEffect[]): EventChoiceDef {
  return { id, name, outcomes: [{ chance: 100, effects }] };
}

/** A choice with a good and a bad result. */
function gamble(
  id: string,
  name: string,
  successChance: number,
  success: EventEffect,
  failure: EventEffect,
): EventChoiceDef {
  return {
    id,
    name,
    outcomes: [
      { chance: successChance, effects: [success] },
      { chance: 100 - successChance, effects: [failure] },
    ],
  };
}

export const EVENTS: Record<EventId, EventDef> = {
  healingFountain: {
    name: 'Healing Fountain',
    text: 'Clear water glows softly in a cracked stone basin.',
    choices: [
      certain('drink', 'Drink', { type: 'healPercent', percent: 35 }),
      certain('bathe', 'Bathe', { type: 'stats', change: { maxHp: 8 } }),
    ],
  },
  bloodAltar: {
    name: 'Blood Altar',
    text: 'A dark altar hums as you come closer. It is waiting for something.',
    choices: [
      certain('small', 'Small offering', { type: 'loseHp', amount: 8 }, { type: 'stats', change: { attack: 2 } }),
      certain('large', 'Large offering', { type: 'loseHp', amount: 10 }, { type: 'chooseUpgrade' }),
      certain('leave', 'Leave'),
    ],
  },
  gambler: {
    name: 'Gambler',
    text: 'A hooded figure rolls two bone dice and grins at you.',
    choices: [
      gamble('small', 'Small bet', 50, { type: 'gainXp', amount: 15 }, { type: 'loseHp', amount: 6 }),
      gamble('big', 'Big bet', 50, { type: 'stats', change: { attack: 4 } }, { type: 'loseHp', amount: 12 }),
      certain('leave', 'Leave'),
    ],
  },
  trappedChest: {
    name: 'Trapped Chest',
    text: 'A heavy chest stands alone. Thin wires run from its lid into the wall.',
    choices: [
      gamble('force', 'Force it open', 65, { type: 'randomUpgrade' }, { type: 'loseHp', amount: 10 }),
      certain('disarm', 'Disarm it', { type: 'loseHp', amount: 5 }, { type: 'stats', change: { maxHp: 5 } }),
      certain('leave', 'Leave'),
    ],
  },
  oldMaster: {
    name: 'Old Master',
    text: 'An old fighter sits between burning candles. They look at your hands and nod.',
    choices: [
      certain('learn', 'Learn a technique', { type: 'stats', change: { maxHp: -8 } }, { type: 'randomSpecialChange' }),
      certain('spar', 'Spar', { type: 'gainXp', amount: 10 }),
    ],
  },
  woundedTraveller: {
    name: 'Wounded Traveller',
    text: 'Someone leans against the wall, holding their side. Their pack lies open.',
    choices: [
      certain('help', 'Help', { type: 'loseHp', amount: 4 }, { type: 'randomUpgrade' }),
      certain('supplies', 'Take their supplies', { type: 'heal', amount: 12 }),
    ],
  },
  cursedIdol: {
    name: 'Cursed Idol',
    text: 'A small golden idol watches you with empty eyes. The door has locked behind you.',
    choices: [
      certain('take', 'Take it', { type: 'stats', change: { attack: 3, maxHp: -12 } }),
      gamble('smash', 'Smash it', 50, { type: 'gainXp', amount: 20 }, { type: 'loseHp', amount: 6 }),
    ],
  },
  trainingDummy: {
    name: 'Training Dummy',
    text: 'A worn training dummy stands in an old practice hall.',
    choices: [
      certain('strikes', 'Practise strikes', { type: 'stats', change: { attack: 1 } }),
      certain('guarding', 'Practise guarding', { type: 'stats', change: { block: 4 } }),
      certain('study', 'Study it', { type: 'gainXp', amount: 10 }),
    ],
  },
};
