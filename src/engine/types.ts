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
  | 'heavyArmour'
  | 'endurance'
  | 'leech'
  | 'lastStand'
  | 'secondWind'
  | 'headStart'
  | 'bloodPrice'
  | 'bloodPact';
export type SpecialChangeId =
  | 'bloodShield'
  | 'grudge'
  | 'bulwark'
  | 'martyr'
  | 'residualMana'
  | 'frozenBlast'
  | 'focus'
  | 'bloodMagic'
  | 'shadowStep'
  | 'poisonedBlade'
  | 'exposedWeakness'
  | 'opportunist';
export type RelicId =
  | 'giantsBelt'
  | 'warBanner'
  | 'ironSkin'
  | 'endlessFlask'
  | 'phoenixFeather'
  | 'runedFocus'
  | 'frozenHourglass'
  | 'vampireFang'
  | 'executionersAxe'
  | 'berserkerMask'
  | 'glassCrown'
  | 'restlessHeart'
  | 'leadBoots'
  | 'demonContract'
  | 'monkeysPaw'
  | 'aegis';
/** Everything a boss can give. */
export type RewardId = SpecialChangeId | RelicId;
export type EventId =
  | 'healingFountain'
  | 'bloodAltar'
  | 'gambler'
  | 'trappedChest'
  | 'oldMaster'
  | 'woundedTraveller'
  | 'cursedIdol'
  | 'trainingDummy';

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
  /** % of the current value. */
  maxHpPercent?: number;
  blockPercent?: number;
  /** Sets block to this value, and ignores its limit. */
  blockTo?: number;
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
  /** HP healed by an Attack that deals damage. */
  healOnAttack: number;
  /** Extra damage of Attack and Special while the player is low on HP. */
  lastStandPercent: number;
  /** HP healed the first time HP falls low in a fight. */
  secondWindHeal: number;
  /** If above 0, each fight starts with the Special partly ready. */
  headStart: number;
  /** HP that replaces 1 missing stamina for Attack and Defend. 0 means that it isn't possible. */
  missingStaminaHp: number;

  // Special changes of the Knight
  /** Part of the damage of the Special that heals the player. */
  specialHealPercent: number;
  storedLimitBonus: number;
  /** Part of the stored damage that Retaliate keeps. */
  storedKeptPercent: number;
  /** If above 0, the Special also blocks like Defend. */
  specialBlocks: number;
  /** If above 0, damage taken from attacks is stored too. */
  storesDamageTaken: number;
  /** Percentage points that Defend blocks less. */
  defendBlockReduced: number;
  // Special changes of the Mage
  chargesKept: number;
  /** If above 0, Arcane Blast cancels the enemy's action. */
  freezingBlast: number;
  chargesFromRest: number;
  /** HP that replaces 1 missing charge. 0 means that it isn't possible. */
  missingChargeHp: number;
  // Special changes of the Rogue
  /** If above 0, Backstab restores this much stamina instead of costing any. */
  backstabStamina: number;
  backstabPoisonDamage: number;
  backstabPoisonTurns: number;
  /** Extra damage of the next Attack after a Backstab. */
  exposedPercent: number;
  /** Damage of Backstab against an attacking enemy, in % of the attack value. 0 means that it isn't possible. */
  attackedBackstabPercent: number;
  /** Extra damage of the enemy's attack after such a Backstab. */
  provokedPercent: number;

  // Relics
  /** Damage taken off every hit after blocking. */
  damageReduced: number;
  /** If above 0, Rest restores all stamina. */
  restFull: number;
  /** If above 0, the player returns with this % of HP instead of dying, once per run. */
  revivePercent: number;
  /** If above 0, the first action of each enemy is cancelled. */
  firstActionCancelled: number;
  /** Part of the damage of Attack and Special that heals the player. */
  healPercent: number;
  attackPercent: number;
  attackCostBonus: number;
  defendCostBonus: number;
  /** Extra damage of enemy attacks. */
  enemyDamagePercent: number;
  restHpCost: number;
  /** If above 0, level-ups don't heal. */
  noLevelHeal: number;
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
export type StatusId = 'guard' | 'strength' | 'enraged' | 'exposed' | 'weaken' | 'poison' | 'burn';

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
  /** Replaces a cancelled move. It is never part of a pattern. */
  | { type: 'frozen' }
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

/** What upgrades, relics and Special changes have in common. */
export interface EffectDef {
  name: string;
  /** What the lasting effects do. Stat changes are described from their numbers. It can depend on the class. */
  description?: string | Record<ClassId, string>;
  /** The bad side of the lasting effects. */
  drawback?: string;
  /** Has a real downside. Risky upgrades are never given without a choice. */
  risky?: boolean;
  /** No longer offered once block is at its maximum. */
  mainlyBlock?: boolean;
  stats?: StatChange;
  passives?: Partial<Passives>;
}

export interface UpgradeDef extends EffectDef {
  rarity: Rarity;
  /** How many times it can be owned. No value means no limit. */
  limit?: number;
}

export interface SpecialChangeDef extends EffectDef {
  classId: ClassId;
}

export interface RelicDef extends EffectDef {
  /** Only offered to this class. */
  classId?: ClassId;
  /** Random upgrades gained at once. */
  randomUpgrades?: number;
}

export type EventEffect =
  | { type: 'heal'; amount: number }
  | { type: 'healPercent'; percent: number }
  | { type: 'loseHp'; amount: number }
  | { type: 'gainXp'; amount: number }
  | { type: 'stats'; change: StatChange }
  | { type: 'chooseUpgrade' }
  | { type: 'randomUpgrade' }
  | { type: 'randomSpecialChange' };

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
    /** Its current action is cancelled. */
    frozen: boolean;
    /** The player's next Attack deals more damage. */
    exposed: boolean;
    /** Its current attack deals more damage. */
    provoked: boolean;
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
    specialsMade: number;
    restedLastTurn: boolean;
    staminaRefillUsed: boolean;
    secondWindUsed: boolean;
  };
}

export type Phase =
  | { type: 'map' }
  | { type: 'fight'; fight: FightState }
  | { type: 'event'; eventId: EventId }
  | { type: 'upgrade'; source: 'level' | 'event'; options: UpgradeId[] }
  | { type: 'reward'; options: RewardId[] }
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
  relics: RelicId[];
  specialChanges: SpecialChangeId[];
  /** The Phoenix Feather only works once per run. */
  phoenixUsed: boolean;
  summary: { enemiesDefeated: number; damageDealt: number; turns: number };
}

// --- Player choices and results ---

export type Choice =
  | { type: 'enterChamber'; chamberId: string }
  | { type: 'action'; action: ActionId }
  | { type: 'event'; choiceId: string }
  | { type: 'upgrade'; upgradeId: UpgradeId }
  | { type: 'reward'; rewardId: RewardId };

export type Side = 'player' | 'enemy';
export type DamageSource = 'attack' | 'special' | 'enemyAttack' | 'thorns' | 'poison' | 'burn' | 'event' | 'cost';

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
  /** What is left of the stored damage and charges after a Special. */
  | { type: 'specialSpent'; stored: number; charges: number }
  /** The enemy's current action is cancelled. */
  | { type: 'enemyFrozen' }
  | { type: 'enemyExposed' }
  | { type: 'enemyProvoked' }
  /** The Phoenix Feather returned the player with this HP. */
  | { type: 'revived'; hp: number }
  | { type: 'guardStarted'; percent: number }
  | { type: 'guardEnded' }
  | { type: 'statusApplied'; target: Side; status: 'poison' | 'burn' | 'weaken'; damage?: number; turns: number }
  | { type: 'strengthGained'; amount: number }
  | { type: 'fightWon' }
  | { type: 'xpGained'; amount: number }
  | { type: 'levelUp'; level: number }
  | { type: 'upgradeGained'; upgradeId: UpgradeId }
  | { type: 'rewardOffered' }
  | { type: 'rewardGained'; rewardId: RewardId }
  | { type: 'statsChanged'; change: StatChange }
  | { type: 'eventOutcome'; outcomeIndex: number }
  | { type: 'floorReached'; floor: number }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface StepResult {
  run: RunState;
  events: GameEvent[];
}
