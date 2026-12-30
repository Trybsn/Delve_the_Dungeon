# Gameplay design

A short roguelike with turn-based combat, played in portrait on a phone or in a browser. The player picks a class, chooses a path through three floors, and fights a boss at the end of each one. A full run should take about 20–30 minutes.

The rules here are agreed. All numbers were tuned with automatic runs on December 29 and 30, 2026 (see [balance-report.md](balance-report.md)), and still have to be playtested. Items marked **(call)** are details filled in while writing this document, and can be changed freely.

## 1. A run

1. Choose a class: Knight, Mage or Rogue.
2. On each floor, choose a path through 5 rows of chambers. Each chamber is a fight or an event.
3. Beat the floor's boss. This heals the player to full HP and gives a boss reward.
4. Beat the third boss, the Dragon, to win the run.

If HP reaches 0, the run is over. There are no permanent unlocks between runs.

The game is hard, but fair to a player who thinks. Smart play should clear floor 1 in about 80% of the runs, with every class. A really good player should win more runs than they lose, which takes a good path, good choices of upgrades and rewards, and a little luck. Game knowledge and planning ahead must always pay off over playing rashly, for every class.

## 2. Combat

Every fight is the player against one enemy.

### Turn order

1. The enemy's intent is shown.
2. The player chooses an action, and it takes effect.
3. Burn deals its damage.
4. If the enemy is still alive, it performs the action it showed.
5. Poison deals its damage.
6. The next intent is shown.

The fight ends as soon as either side reaches 0 HP. When both sides have Burn or Poison, the enemy takes its damage first, so the player wins if both would die **(call)**.

### Player actions

| Action | Stamina | Effect |
|---|---|---|
| Attack | −1 | Deals the player's attack value as damage |
| Defend | −1 | Reduces the damage of the enemy's action this turn by the player's block % |
| Rest | +2 | Restores stamina, up to the maximum. Gives no protection, except with the Deep Breath upgrade |
| Special | Depends on class | See [Classes](#3-classes) |

- Maximum stamina is 3. Every fight starts at full stamina.
- At 0 stamina, only Rest and Specials that cost no stamina can be used.
- Unavailable actions are greyed out and show the reason.

The main decision is when to be greedy with an extra attack, and when to rest early so there is stamina left to defend against a big hit.

### Enemy intent

- Attacks show an icon and the exact damage before blocking, for example `⚔ 12`.
- Other moves show an icon for their type (guard, buff, debuff, charging, healing) without exact numbers.
- An attack with an extra effect, such as a poisonous bite, counts as an attack. Its explanation only names Poison or Burn. The icon of the status explains what it does.
- If something changes the damage of a shown attack, the number updates immediately **(call)**.

### Enemy guard

The enemy acts second, so its guard protects it during the player's **next** action. Guard reduces the damage of that action by a value that depends on the enemy (never less than half, see [Enemies](#5-enemies)), then ends, whatever the action was. A guard intent therefore means "attack now, because next turn it is protected".

### Status effects

| Status | Effect |
|---|---|
| Poison | Deals damage each turn, after the enemy's action |
| Burn | Deals damage each turn, after the player's action and before the enemy's |
| Weaken | The player's Attacks and Specials deal 25% less damage for a number of their actions |
| Strength | Adds a fixed amount to every enemy attack until the fight ends. It stacks |
| Exposed | The player's next Attack in the fight deals 150% more damage. Only from the Rogue's Exposed Weakness |

Poison and Burn cannot be blocked. A duration of 3 turns means the damage happens 3 times. Applying Poison, Burn or Weaken again resets its duration and does not stack **(call)**. Weaken counts every player action, including Rest and Defend **(call)**.

### Damage rounding (call)

- Damage dealt by the player: fixed bonuses are added first, then all percentage bonuses are added together and applied, then Weaken and guard. The result is rounded to the nearest whole number.
- Damage taken by the player: Strength and percentage increases are applied first, then block. The result is rounded up, and the blocked amount is the rest. Fixed reductions such as Iron Skin come last.
- The damage shown in an intent is also rounded up. The blocked amount is the shown damage minus the damage taken.
- Percentage bonuses to enemy damage, such as Elite and the Slime King's, are added together.
- Healing from Drain Bite and other healing from damage is rounded down, and only counts HP that is really lost.
- Healing by a percentage of max HP, percentage changes of max HP and block, and Elite HP are rounded to the nearest whole number.
- "Double damage" is a bonus of 100% and is added to the others. Executioner's Axe and Exposed together make an Attack 3.5 times as strong.

## 3. Classes

| Class | HP | Attack | Block | Special |
|---|---|---|---|---|
| Knight | 48 | 8 | 65% | Retaliate |
| Mage | 28 | 12 | 40% | Arcane Blast |
| Rogue | 44 | 6 | 50% | Backstab |

The Knight always has the highest block, because blocking is its play style. The Mage is a glass cannon: it kills every normal enemy on floor 1 with 2 Attacks, but has the least HP and block.

### Knight: Retaliate

- **Requirement:** at least 1 stored damage. Costs no stamina.
- Damage blocked with Defend is stored, up to 30.
- Retaliate deals all stored damage to the enemy and empties the store.
- **Play style:** block the biggest hits, then return them.

### Mage: Arcane Blast

- **Requirement:** at least 3 charges. Costs no stamina.
- Each Attack adds 1 charge, up to 5.
- Arcane Blast uses all charges and deals attack × charges: 3× at 3, 4× at 4, 5× at 5.
- **Play style:** on floor 1, kill normal enemies with 2 Attacks before they do much. Save Arcane Blast for Elites, bosses and tougher enemies, and decide whether to release now or survive long enough for more.

### Rogue: Backstab

- **Requirement:** the enemy's current intent is not an attack. Costs 1 stamina.
- Deals 2× attack +4 and ignores guard. A higher multiplier would make every attack upgrade too strong.
- **Play style:** keep stamina ready for openings.

Stored damage and charges reset to 0 at the start of each fight.

## 4. Map

- Each floor has 5 rows with 2–3 chambers each, followed by the boss.
- Paths connect each chamber to one or more chambers in the next row. The player can only move forward along these paths.
- All chamber types on the floor are visible from the start: fight, Elite fight or event.
- The first row contains only regular fights.
- Every other chamber is rolled separately: 50% regular fight, 35% event, 15% Elite. Elites only appear from the third row onwards **(call)**.
- There is no guaranteed number of fights or events on a path. One path can be almost all fights and another almost all events. Paths with few fights are safer but give less XP before the boss.
- Each floor has at least one Elite, and at least one path that avoids Elites **(call)**.
- The map is generated randomly for each run.

## 5. Enemies

Each enemy repeats its pattern from left to right, then starts again. Every enemy except the Spider has at least one non-attack move, which gives the Rogue openings. The Spider only attacks and counters Backstab: against it, the Rogue has to win with Attack and Defend. The percentage after Guard is how much it reduces the damage of the player's next action **(call)**.

Every enemy has its own names for its attacks, never just "Attack". The number after a name is its damage.

### Floor 1

| Enemy | HP | Pattern |
|---|---|---|
| Slime | 24 | Slam 6 → Slam 6 → Guard 50% |
| Bat | 20 | Drain Bite 5 → Drain Bite 5 → Screech (Weaken, 2 turns) |
| Goblin | 22 | Stab 6 → Lunge 9 → Steal 1 stamina |

Drain Bite heals the Bat for half of the damage the player actually takes.

### Floor 2

| Enemy | HP | Pattern |
|---|---|---|
| Skeleton | 40 | Axe Swing 9 → Guard 60% → Skull Splitter 16 |
| Spider | 34 | Venom Bite 5 (Poison: 2 damage, 3 turns) → Pounce 9 → Leg Stab 6 |
| Cultist | 40 | Ritual (+3 Strength) → Dark Bolt 7 → Dark Bolt 7 |

### Floor 3

| Enemy | HP | Pattern |
|---|---|---|
| Golem | 72 | Stone Fist 11 → Charge up → Smash 29 → Guard 75% |
| Wraith | 60 | Drain 2 stamina → Soul Rend 14 → Soul Rend 14 |
| Dark Knight | 68 | Guard 65% → Sword Cut 14 → Battle Cry (+3 Strength) → Execute 20 |

### Bosses

| Floor | Boss | HP | Pattern |
|---|---|---|---|
| 1 | Slime King | 56 | Crown Bash 7 → Guard 50% → Royal Crush 12 |
| 2 | Necromancer | 94 | Curse (Weaken, 2 turns) → Bone Spear 16 → Heal 6 → Bone Spear 16 → Dark Pact (+3 Strength) |
| 3 | Dragon | 138 | Claw 11 → Ember Breath 5 (Burn: 3 damage, 3 turns) → Inhale → Fire Breath 29 → Guard 60% |

The Slime King deals 50% more damage while below half HP. Dark Pact makes a long fight against the Necromancer more and more dangerous, so waiting behind a high block doesn't work. The Dragon's Burn does the same, because it can't be blocked.

### Elites

An Elite is a regular enemy from the same floor with 40% more HP and 25% more attack damage. It gives double XP and is clearly marked.

## 6. HP, XP and levels

- HP carries over between chambers. The player heals only by levelling up, by finishing a floor, or through certain events, upgrades and rewards.
- A regular enemy gives 10 XP and an Elite gives 20 XP. Bosses give a boss reward instead of XP **(call)**.
- Every 20 XP is a level, and leftover XP carries over **(call)**. This means about one level every two regular fights.
- A level-up heals 30% of max HP and offers 3 different random upgrades, of which the player picks 1. It used to heal to full HP, which undid all damage after every second fight. If several levels are gained at once, they are resolved one after another.

### Upgrades

Upgrades have three rarities. Each of the 3 options in an offer rolls its rarity separately, and an offer never contains the same upgrade twice.

| Rarity | Chance per option | What it contains |
|---|---|---|
| Common | 65% | Basic stat increases and small bonuses |
| Uncommon | 27% | Stronger effects and trade-offs |
| Rare | 8% | Effects that change how the player fights |

Rarity is shown with both a colour and a label. Upgrades marked **Risky** have a real downside, which is always shown on the card in red. "Risky" is only a term in this document. The game doesn't show the word.

Upgrades that have reached their limit are no longer offered. If a rarity has nothing left to offer, the option uses the next lower rarity, or a higher one if there is none **(call)**.

**Common**

| Upgrade | Effect | Limit |
|---|---|---|
| Vitality | +10 max HP | None |
| Might | +2 attack value | None |
| Fortify | +4 percentage points of block, +4 max HP | Until 75% block |
| Balanced Training | +5 max HP, +1 attack value, +2 percentage points of block | None |
| Field Medic | Heal 5 HP after winning a fight | None |
| First Strike | The first Attack of each fight deals 6 more damage | None |
| Focused Strike | An Attack or Special used right after Rest deals 7 more damage | None |

**Uncommon**

| Upgrade | Effect | Limit |
|---|---|---|
| Mastery | Special deals 25% more damage | None |
| Thorns | Every enemy attack deals 2 damage back to the enemy, also without Defend | None |
| Quick Start | The first 2 Attacks of each fight cost no stamina | 1 |
| Deep Breath | Rest restores 1 more stamina and blocks 30% of an attack. Retaliate doesn't store that damage | 1 |
| Adrenaline | The first time damage leaves you below 50% HP in a fight, stamina is fully restored. This also works if you were already below it | 1 |
| Finisher | Attack and Special deal 30% more damage to enemies below 50% HP | 1 |
| Guard Breaker | Enemy guard increases the damage of your hit instead of reducing it. This includes Backstab | 1 |
| Clear Mind | Poison, Burn and Weaken last 2 turns less on you, +5 max HP | 1 |
| Glass Edge (**Risky**) | +3 attack value, −8 max HP | None |
| Heavy Armour (**Risky**) | +8 percentage points of block, +8 max HP, −2 attack value | Until 75% block |

**Rare**

| Upgrade | Effect | Limit |
|---|---|---|
| Endurance | +1 max stamina, +6 max HP | 2 |
| Leech | Attack heals 2 HP when it deals damage | 2 |
| Last Stand | Attack and Special deal 50% more damage while you are below 40% HP | 1 |
| Second Wind | The first time HP falls below 30% in a fight, heal 10 HP | 1 |
| Head Start | Start each fight with your Special partly ready: the Knight has 10 stored damage, the Mage has 1 charge, and the Rogue's first Backstab ignores the intent requirement | 1 |
| Blood Price (**Risky**) | You can Attack or Defend without enough stamina, paying 2 HP for each missing point | 1 |
| Blood Pact (**Risky**) | +2 max stamina, −25% max HP | 1 |

### How stat changes work (call)

- In the game, attack value is called "attack damage", and percentage points of block are written as "+5% block".
- The **attack value** is the class stat. **Attack** is the action. Effects that say "Attack deals more damage" don't affect Specials.
- Changes to max HP, attack value and block happen once, when the upgrade or relic is gained. Halving max HP therefore doesn't affect max HP gained later.
- When max HP increases, current HP increases by the same amount. When max HP decreases, current HP only drops if it is above the new maximum.
- Max HP can't go below 10, attack value below 1, or max stamina below 2. A choice that would do so is unavailable.
- Block can't go above 75%, and anything over the limit is lost. The Aegis relic is the only exception.
- At the limit, rewards whose main benefit is block (Fortify, Heavy Armour and Lead Boots) are no longer offered.
- Healing never goes above max HP. HP paid as a cost in combat can't reduce HP to 0; the action is unavailable instead.
- Upgrades given at random, without a choice, are never Risky ones.

### Details of the Rare upgrades (call)

- Second Wind works when HP falls from 30% or more to below it, also through an HP cost. It doesn't work when Phoenix Feather just saved the player.
- Adrenaline ignores HP that is paid as a cost.
- Head Start's first Backstab deals its full damage, also with Opportunist, and then doesn't make the enemy stronger.
- Blood Price also covers the second stamina point of Executioner's Axe and Aegis. It doesn't cover Backstab.
- The damage shown on a button is calculated before HP is paid.

## 7. Boss rewards

The rewards are meant to feel strong, so floors 2 and 3 are made for a player who has them. How good a reward is depends on the class: Berserker Mask is one of the best relics for the Mage and the Rogue, and the worst for the Knight.

After the first and second bosses, the player is healed to full and then chooses 1 of 2 rewards: a change to their Special, or a relic. Both are picked at random from those the player doesn't have. If the player already has every change for their class, two relics are offered instead, at most one of them Risky **(call)**.

### Special changes

| Class | Change | Effect |
|---|---|---|
| Knight | Blood Shield | Retaliate heals for 25% of the damage it deals |
| Knight | Grudge | The store holds up to 60, and Retaliate keeps half of the stored damage |
| Knight | Bulwark | Using Retaliate also blocks the enemy's action that turn, as if you had used Defend, but the blocked damage isn't stored |
| Knight | Martyr (**Risky**) | All damage you take from attacks is also stored, but Defend blocks 15 percentage points less |
| Mage | Residual Mana | Arcane Blast leaves 2 charges behind |
| Mage | Frozen Blast | Arcane Blast also cancels the enemy's action that turn |
| Mage | Focus | Rest also adds 2 charges |
| Mage | Blood Magic (**Risky**) | Arcane Blast can be used with fewer than 3 charges. Each missing charge costs 5 HP and counts as a charge |
| Rogue | Shadow Step | Backstab restores 1 stamina instead of costing 1 |
| Rogue | Poisoned Blade | Backstab also applies Poison (6 damage, 3 turns) |
| Rogue | Exposed Weakness | After a Backstab, your next Attack in that fight deals 150% more damage |
| Rogue | Opportunist (**Risky**) | Backstab can also be used against attack intents, but then deals 1.5× attack and the enemy's attack deals 25% more damage that turn |

With Grudge, Retaliate still deals the full stored amount. A cancelled enemy action is skipped, and the enemy continues with the next move in its pattern.

More details **(call)**:

- Grudge keeps half of the stored damage, rounded down.
- Blood Magic works from 0 charges, for 15 HP.
- With Opportunist, a Backstab against an attack doesn't get the +4 damage.

### Relics

A relic can be owned only once. Risky relics are stronger than the others but always take something away.

| Relic | Effect |
|---|---|
| Giant's Belt | +25 max HP |
| War Banner | +5 attack value |
| Iron Skin | Take 2 less damage from every hit, after blocking |
| Endless Flask | +1 max stamina, and Rest restores all stamina |
| Phoenix Feather | Once per run, return with 30% HP instead of dying |
| Runed Focus | Special deals 40% more damage |
| Frozen Hourglass | The enemy's first action in each fight is cancelled |

| Risky relic | Benefit | Downside |
|---|---|---|
| Vampire Fang | Attack and Special heal for 35% of the damage they deal | Max HP is halved |
| Executioner's Axe | Attack deals double damage | Attack costs 2 stamina |
| Berserker Mask | +9 attack value | Block is halved |
| Glass Crown | Special deals double damage | Enemy attacks deal 25% more damage to you |
| Restless Heart | +3 max stamina | Each Rest costs 2 HP |
| Lead Boots | +20 percentage points of block, +10 max HP | −1 max stamina |
| Demon Contract | +8 attack value and +15 max HP | Level-ups no longer heal you |
| Monkey's Paw | Immediately gain 3 random upgrades | −30% max HP |
| Aegis (Knight only) | Block is set to 100%, ignoring the 75% limit | Defend costs 2 stamina |

If the player can't pay the HP for Restless Heart, Rest still works and leaves them at 1 HP, so they can always act.

More details **(call)**:

- Iron Skin's reduction isn't blocked damage, so Retaliate doesn't store it. It doesn't help against Poison and Burn.
- Phoenix Feather also works in events and against Poison and Burn. While it is unused, a gamble doesn't warn that it can end the run.
- With Frozen Hourglass, the first intent is shown as "Frozen". This isn't an attack, so it is an opening for Backstab.
- Monkey's Paw takes the max HP first and then gives the upgrades.
- Aegis stays at 100% when another upgrade changes block.
- A relic that would push a stat below its minimum isn't offered.

## 8. Events

- Choices show their costs, rewards and chances before the player decides **(call)**. Good changes are green and bad ones are red.
- A choice with a fixed HP cost is unavailable if it would reduce HP to 0 **(call)**.
- HP lost through a failed gamble can kill the player and end the run. The choice shows a warning when this is possible.
- Only some events can be left without choosing anything: Blood Altar, Gambler and Trapped Chest. The others force a decision, but at least one of their choices is always available.
- The same event can appear more than once in a run.
- Upgrades gained from events use the same rarities as level-ups.
- XP from events can cause a level-up.

| Event | Choices |
|---|---|
| Healing Fountain | **Drink:** heal 35% of max HP<br>**Bathe:** +8 max HP |
| Blood Altar | **Small offering:** lose 8 HP, +2 attack<br>**Large offering:** lose 10 HP, choose 1 of 3 upgrades<br>**Leave** |
| Gambler | **Small bet:** 50% gain 15 XP, 50% lose 6 HP<br>**Big bet:** 50% gain +4 attack, 50% lose 12 HP<br>**Leave** |
| Trapped Chest | **Force it open:** 65% gain a random upgrade, 35% lose 10 HP<br>**Disarm it:** lose 5 HP, +5 max HP<br>**Leave** |
| Old Master | **Learn a technique:** lose 8 max HP, gain a random change to your Special<br>**Spar:** gain 10 XP |
| Wounded Traveller | **Help:** lose 4 HP, gain a random upgrade<br>**Take their supplies:** heal 12 HP |
| Cursed Idol | **Take it:** +3 attack, −12 max HP<br>**Smash it:** 50% gain 20 XP, 50% lose 6 HP |
| Training Dummy | **Practise strikes:** +1 attack<br>**Practise guarding:** +4 percentage points of block<br>**Study it:** gain 10 XP. Less than 10 would almost never bring the next level a fight closer |

If the player already has every change for their Special, the Old Master only offers Spar. The change it teaches can also be a Risky one **(call)**.

## 9. Saving and results

- The run is saved after every chamber and every reward choice, and can be continued after closing the app.
- Closing the app during a fight restarts that fight from the beginning **(call)**.
- There is one saved run at a time. Starting a new run replaces it, after a confirmation **(call)**.
- The game keeps the player's best results: wins and furthest chamber reached for each class. They are updated when a chamber is entered, so an abandoned run counts too **(call)**.
- Everything is stored on the device, and the game works offline.

## 10. Screens

1. **Main menu:** continue, new run, best results
2. **Class selection:** the three classes with stats and Special
3. **Map:** current floor, available paths, HP, level and XP. It can also be looked at during a fight, an event or an upgrade choice
4. **Combat**
5. **Event**
6. **Level-up:** three upgrades with their rarity, and the current upgrades
7. **Boss reward:** two rewards, and the current upgrades
8. **End of run:** victory or defeat, with a short summary
9. **Best results:** wins and furthest chamber for each class

Combat layout sketch:

```text
+------------------------------+
| Floor 1            Lv 2      |
|                              |
|            ⚔ 12              |
|          [ENEMY]             |
|      HP ██████░░ 14/20       |
|                              |
|   [PLAYER]                   |
|   HP ███████░ 41/50          |
|   Stamina ● ● ○              |
|   Stored damage 12/30        |
|                              |
|  [ Attack ]    [ Defend ]    |
|  [  Rest  ]    [ Special ]   |
+------------------------------+
```

The visual style is simple pixel art: small sprites, a limited colour palette, and basic animation such as shaking on a hit and floating damage numbers. Game text is in English **(call)**.

## 11. Not included

- Permanent unlocks or upgrades between runs
- Fights against several enemies at once
- Gold, shops, or an inventory of usable items
- Accounts, online features or multiplayer
