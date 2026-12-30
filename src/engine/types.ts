/**
 * Shared types of the game engine.
 *
 * Everything in RunState must be plain JSON data, because the whole run is saved to the device.
 * All percentages are whole numbers (70 means 70%), which keeps damage calculations exact.
 */

export type ClassId = 'knight' | 'mage' | 'rogue';
export type SpecialId = 'retaliate' | 'arcaneBlast' | 'backstab';
export type EnemyId =
  | 'slime'
  | 'bat'
  | 'goblin'
  | 'slimeKing'
  | 'skeleton'
  | 'spider'
  | 'cultist'
  | 'necromancer'
  | 'golem'
  | 'wraith'
  | 'darkKnight'
  | 'dragon';
export type UpgradeId =
  | 'vitality'
  | 'might'
  | 'fortify'
  | 'balancedTraining'
  | 'fieldMedic'
  | 'firstStrike'
  | 'focusedStrike'
  | 'mastery'
  | 'thorns'
  | 'quickStart'
  | 'deepBreath'
  | 'adrenaline'
  | 'finisher'
  | 'guardBreaker'
  | 'clearMind'
  | 'glassEdge'
  | 'heavyArmour';
export type EventId =
  'healingFountain' | 'bloodAltar' | 'gambler' | 'trappedChest' | 'woundedTraveller' | 'cursedIdol' | 'trainingDummy';

export type Rarity = 'common' | 'uncommon' | 'rare';
export type ActionId = 'attack' | 'defend' | 'rest' | 'special';

// --- Content definitions ---

/** A one-time change to the character's stats. */
export interface StatChange {
  maxHp?: number;
  attack?: number;
  /** Percentage points. */
  block?: number;
  maxStamina?: number;
}

/** Lasting effects. The values from everything the player owns are added together. */
export interface Passives {
  /** HP healed after winning a fight. */
  healAfterFight: number;
  /** Extra damage of the first Attack in each fight. */
  firstAttackBonus: number;
  /** Extra damage of an Attack or Special used right after Rest. */
  afterRestBonus: number;
  specialPercent: number;
  /** Damage dealt back whenever the enemy attacks. */
  thorns: number;
  /** Number of Attacks per fight that cost no stamina. */
  freeAttacks: number;
  /** Extra stamina restored by Rest. */
  restBonus: number;
  /** How much of an attack is blocked while resting. */
  restBlock: number;
  /** If above 0, stamina is refilled the first time damage leaves the player below this % of HP in a fight. */
  staminaRefillBelowPercent: number;
  /** Extra damage of Attack and Special against enemies that are low on HP. */
  finisherPercent: number;
  /** If above 0, the enemy's guard increases your damage instead of reducing it. */
  guardReversed: number;
  /** Turns removed from Poison, Burn and Weaken on the player. */
  statusTurnsReduced: number;
}

export interface ClassDef {
  name: string;
  hp: number;
  attack: number;
  block: number;
  special: SpecialId;
}

export interface StatusEffect {
  damage: number;
  turns: number;
}

/** Everything that can be shown as active on a fighter. */
export type StatusId = 'guard' | 'strength' | 'enraged' | 'weaken' | 'poison' | 'burn';

export type EnemyMove = { name: string } & (
  | {
      type: 'attack';
      damage: number;
      /** The enemy heals for this % of the damage the player actually takes. */
      drainPercent?: number;
      poison?: StatusEffect;
      burn?: StatusEffect;
    }
  | { type: 'guard'; percent: number }
  | { type: 'weaken'; turns: number }
  | { type: 'drainStamina'; amount: number }
  | { type: 'strength'; amount: number }
  | { type: 'heal'; amount: number }
  | { type: 'charge' }
);

export interface EnemyDef {
  name: string;
  hp: number;
  /** Repeats from the first move to the last. */
  pattern: EnemyMove[];
  /** Extra damage while below half HP. */
  enragedPercent?: number;
}

export interface FloorDef {
  enemies: EnemyId[];
  boss: EnemyId;
}

export interface UpgradeDef {
  name: string;
  rarity: Rarity;
  /** What the lasting effects do. Stat changes are described from their numbers. */
  description?: string;
  /** How many times it can be owned. No value means no limit. */
  limit?: number;
  /** Has a real downside, so it is never given without a choice. */
  risky?: boolean;
  /** No longer offered once block is at its maximum. */
  mainlyBlock?: boolean;
  stats?: StatChange;
  passives?: Partial<Passives>;
}

export type EventEffect =
  | { type: 'heal'; amount: number }
  | { type: 'healPercent'; percent: number }
  | { type: 'loseHp'; amount: number }
  | { type: 'gainXp'; amount: number }
  | { type: 'stats'; change: StatChange }
  | { type: 'chooseUpgrade' }
  | { type: 'randomUpgrade' };

export interface EventOutcome {
  /** The chances of all outcomes of a choice add up to 100. */
  chance: number;
  effects: EventEffect[];
}

export interface EventChoiceDef {
  id: string;
  name: string;
  outcomes: EventOutcome[];
}

export interface EventDef {
  name: string;
  text: string;
  choices: EventChoiceDef[];
}

// --- Run state ---

export interface RngState {
  seed: number;
  /** How many random numbers have been used. */
  position: number;
}

export interface Character {
  classId: ClassId;
  hp: number;
  maxHp: number;
  attack: number;
  block: number;
  maxStamina: number;
  level: number;
  xp: number;
}

export type ChamberType = 'fight' | 'elite' | 'event' | 'boss';

export interface Chamber {
  id: string;
  /** Starts at 1. The boss is in the row after the last one. */
  row: number;
  type: ChamberType;
  /** IDs of the chambers that can be entered from this one. */
  next: string[];
}

/** Rows from the first to the last, followed by a row with only the boss. */
export type FloorMap = Chamber[][];

export interface FightState {
  enemyId: EnemyId;
  elite: boolean;
  /** Completed turns. */
  turn: number;
  enemy: {
    hp: number;
    maxHp: number;
    moveIndex: number;
    strength: number;
    /** Reduces the damage of the player's next action by this %. */
    guard: number;
    poison: StatusEffect | null;
    burn: StatusEffect | null;
  };
  player: {
    stamina: number;
    /** Damage stored for Retaliate. */
    stored: number;
    /** Charges for Arcane Blast. */
    charges: number;
    /** The number of coming actions that are weakened. */
    weaken: number;
    poison: StatusEffect | null;
    burn: StatusEffect | null;
    attacksMade: number;
    restedLastTurn: boolean;
    staminaRefillUsed: boolean;
  };
}

export type Phase =
  | { type: 'map' }
  | { type: 'fight'; fight: FightState }
  | { type: 'event'; eventId: EventId }
  | { type: 'upgrade'; source: 'level' | 'event'; options: UpgradeId[] }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface RunState {
  version: number;
  rng: RngState;
  floor: number;
  map: FloorMap;
  /** IDs of the chambers entered on this floor, in order. */
  visited: string[];
  phase: Phase;
  character: Character;
  upgrades: Partial<Record<UpgradeId, number>>;
  summary: { enemiesDefeated: number; damageDealt: number; turns: number };
}

// --- Player choices and results ---

export type Choice =
  | { type: 'enterChamber'; chamberId: string }
  | { type: 'action'; action: ActionId }
  | { type: 'event'; choiceId: string }
  | { type: 'upgrade'; upgradeId: UpgradeId };

export type Side = 'player' | 'enemy';
export type DamageSource = 'attack' | 'special' | 'enemyAttack' | 'thorns' | 'poison' | 'burn' | 'event';

/** Things that happened, in order. The screen plays them as animations. */
export type GameEvent =
  | { type: 'fightStarted'; enemyId: EnemyId; elite: boolean }
  | { type: 'eventStarted'; eventId: EventId }
  | { type: 'playerActed'; action: ActionId }
  | { type: 'enemyActed'; move: EnemyMove }
  | { type: 'damage'; target: Side; amount: number; blocked: number; source: DamageSource }
  | { type: 'healed'; target: Side; amount: number }
  | { type: 'staminaChanged'; amount: number }
  | { type: 'damageStored'; amount: number }
  | { type: 'chargesGained'; amount: number }
  | { type: 'guardStarted'; percent: number }
  | { type: 'guardEnded' }
  | { type: 'statusApplied'; target: Side; status: 'poison' | 'burn' | 'weaken'; damage?: number; turns: number }
  | { type: 'strengthGained'; amount: number }
  | { type: 'fightWon' }
  | { type: 'xpGained'; amount: number }
  | { type: 'levelUp'; level: number }
  | { type: 'upgradeGained'; upgradeId: UpgradeId }
  | { type: 'statsChanged'; change: StatChange }
  | { type: 'eventOutcome'; outcomeIndex: number }
  | { type: 'floorReached'; floor: number }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface StepResult {
  run: RunState;
  events: GameEvent[];
}
