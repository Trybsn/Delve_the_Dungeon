import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { ENEMIES } from '../../src/content/enemies';
import { EVENTS } from '../../src/content/events';
import { FLOORS } from '../../src/content/floors';
import { REWARDS } from '../../src/content/rewards';
import { UPGRADES } from '../../src/content/upgrades';
import type { Phase, RunState } from '../../src/engine/types';

/** Starts a run with a fixed seed, so that every test run plays the same game. */
async function startRun(page: Page, seed: number, className = 'Knight'): Promise<void> {
  await page.addInitScript((value) => {
    const original = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      if (array instanceof Uint32Array && array.length === 1) {
        array[0] = value;
        return array;
      }
      return original(array);
    };
  }, seed);
  await page.goto('menu');
  await page.getByRole('button', { name: 'New run' }).click();
  await page.getByRole('button', { name: new RegExp(`^${className}`) }).click();
  await page.getByRole('button', { name: `Start as ${className}` }).click();
  await expect(page.getByRole('heading', { name: 'Floor 1: choose where to start' })).toBeVisible();
}

const ACTION_CLASSES = { Attack: 'attack', Defend: 'defend', Rest: 'rest', Retaliate: 'special' };
const action = (page: Page, name: keyof typeof ACTION_CLASSES) =>
  page.locator(`.actions button.${ACTION_CLASSES[name]}`);

/** Plays one turn with a simple strategy. */
async function playTurn(page: Page): Promise<void> {
  const damage = Number(
    (await page
      .locator('.intent .amount')
      .textContent({ timeout: 500 })
      .catch(() => '0')) ?? 0,
  );
  const canUse = (name: keyof typeof ACTION_CLASSES) => action(page, name).isEnabled();
  if (damage >= 7 && (await canUse('Defend'))) await action(page, 'Defend').click();
  else if (await canUse('Attack')) await action(page, 'Attack').click();
  else await action(page, 'Rest').click();
}

const KNIGHT = {
  classId: 'knight',
  hp: 48,
  maxHp: 48,
  attack: 8,
  block: 65,
  maxStamina: 3,
  level: 1,
  xp: 0,
} as const;

/** Which phase is shown once nothing is playing. */
async function currentPhase(page: Page): Promise<string> {
  // Rest is always available, so it is only disabled while a turn is playing.
  const ready = page.locator('.action.rest:enabled, .map-phase, .event, .offer, .end');
  await ready.first().waitFor();
  const names = ['fight', 'map-phase', 'event', 'upgrade', 'reward', 'end'];
  for (const name of names) if ((await page.locator(`section.${name}`).count()) > 0) return name;
  throw new Error('No phase is shown');
}

async function playPhase(page: Page, phase: string): Promise<void> {
  if (phase === 'fight') {
    await playTurn(page);
    await page.locator('main.run').click({ position: { x: 4, y: 4 } }); // skips the animations
  }
  if (phase === 'map-phase') await page.locator('.room.open').first().click();
  if (phase === 'event' || phase === 'upgrade' || phase === 'reward') {
    await page.locator('.card:enabled').last().click();
    await page.locator('.confirm').click();
  }
}

test('a whole run can be played to its end', async ({ page }) => {
  test.setTimeout(90_000);
  // Without animations the numbers still change step by step, which is what players with this setting see.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startRun(page, 11);
  const seen = new Set<string>();
  for (let step = 0; step < 300; step++) {
    const phase = await currentPhase(page);
    seen.add(phase);
    if (phase === 'end') break;
    await playPhase(page, phase);
  }
  expect(seen).toEqual(new Set(['map-phase', 'fight', 'event', 'upgrade', 'end']));
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
});

test('a turn is played step by step, and a tap skips the rest of it', async ({ page }) => {
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await action(page, 'Attack').click();
  expect(await action(page, 'Rest').isDisabled()).toBe(true);

  // Tapping a locked button must also skip, but must not choose that action.
  const box = (await action(page, 'Defend').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(action(page, 'Rest')).toBeEnabled({ timeout: 300 });
  await expect(page.locator('.stamina')).toContainText('Stamina 2/3');
});

test('going back asks before leaving, and the run can be continued', async ({ page }) => {
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await action(page, 'Attack').click();
  const alert = page.getByRole('alertdialog');

  await page.goBack();
  await alert.getByRole('button', { name: 'Stay' }).click();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL(/\/run$/);
  await expect(page.locator('section.fight')).toBeVisible();

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await alert.getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/menu$/);

  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('section.fight')).toBeVisible();
  await expect(page.locator('.stamina')).toContainText('Stamina 2/3');
});

test('a run address without a run opens the menu', async ({ page }) => {
  await page.goto('run');
  await expect(page).toHaveURL(/\/menu$/);
});

test('a fight fits on a small phone without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await expect(action(page, 'Retaliate')).toBeInViewport({ ratio: 1 });
  for (const button of await page.locator('.actions button').all()) {
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  }
});

/** Replaces parts of the current run, to test states that are rare in a normal game. */
async function changeRun(page: Page, change: Partial<RunState>): Promise<void> {
  await page.evaluate((value) => {
    const { __vue_app__: app } = document.querySelector('#app') as any;
    const store = app.config.globalProperties.$pinia._s.get('run');
    store.run = { ...store.run, ...value };
  }, change);
}
const showPhase = (page: Page, phase: Phase) => changeRun(page, { phase });

// These tests use the production build, and it is only published if they pass.
test('the dev menu is not part of the published game', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', async (response) => {
    if (response.url().endsWith('.js')) scripts.push(await response.text().catch(() => ''));
  });
  await startRun(page, 1);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.dev-tab, .dev-menu')).toHaveCount(0);
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter((script) => /dev-menu|dev-tab|DevMenu/.test(script))).toEqual([]);
});

test('every floor has its own look, and the menu always has the first one', async ({ page }) => {
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  const lookOf = (selector: string) =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundImage);
  const looks = new Set<string>();
  for (const floor of [1, 2, 3]) {
    await changeRun(page, { floor });
    await expect(page.locator('html')).toHaveAttribute('data-floor', String(floor));
    await expect(page.locator('.fight .torch')).toHaveCount(floor === 1 ? 0 : 1);
    looks.add(await lookOf('.enemy'));
  }
  expect(looks.size).toBe(3);

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Leave' }).click();
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.locator('html')).toHaveAttribute('data-floor', '1');
});

/** Replaces parts of the current fight, to test states that are rare in a normal game. */
async function changeFight(
  page: Page,
  enemy: object,
  player: object = {},
  fight: object = {},
  runChange: object = {},
): Promise<void> {
  await page.evaluate(
    ([enemyChange, playerChange, fightChange, otherChange]) => {
      const { __vue_app__: app } = document.querySelector('#app') as any;
      const store = app.config.globalProperties.$pinia._s.get('run');
      const run = JSON.parse(JSON.stringify(store.run));
      Object.assign(run.phase.fight, { enemyId: 'slimeKing' }, fightChange);
      Object.assign(run.phase.fight.enemy, { hp: 25, maxHp: 55, moveIndex: 2 }, enemyChange);
      Object.assign(run.phase.fight.player, playerChange);
      store.run = Object.assign(run, otherChange);
    },
    [enemy, player, fight, runChange],
  );
}

for (const [className, special] of [
  ['Knight', { stored: 12 }],
  ['Mage', { charges: 3 }],
  ['Rogue', {}],
] as const) {
  test(`the ${className} can fight every enemy on a small phone without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await startRun(page, 1, className);
    await page.locator('.room.open').first().click();
    for (const [enemyId, { name, pattern }] of Object.entries(ENEMIES)) {
      for (const [moveIndex, move] of pattern.entries()) {
        await changeFight(page, { moveIndex, hp: 55 }, { ...special, weaken: 3 }, { enemyId, elite: true });
        await expect(page.locator('.enemy h2')).toHaveText(`Elite ${name}`);
        await expect(page.locator('.intent')).toContainText(move.name);
        const problems = await page.evaluate(() => {
          const isCut = (element: Element) =>
            element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth;
          const isOutside = (element: Element) => {
            const { left, right, bottom } = element.getBoundingClientRect();
            return left < 0 || right > innerWidth || bottom > innerHeight;
          };
          return [
            ...[...document.querySelectorAll('.actions button')].filter((button) => isCut(button) || isOutside(button)),
            ...[...document.querySelectorAll('.fighter h2, .fighter .status, .intent')].filter(isOutside),
          ].map((element) => element.textContent);
        });
        expect(problems, `${name}: ${move.name}`).toEqual([]);
      }
    }
  });
}

test('beating a boss gives a reward and opens the next floor with full HP', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1, 'Rogue');
  const before = await page.locator('.map').boundingBox();
  await page.locator('.room.open').first().click();
  await changeFight(page, { hp: 1, moveIndex: 0 });
  await action(page, 'Attack').click();
  await expect(page.getByRole('heading', { name: 'Choose your reward' })).toBeVisible();
  await expect(page.locator('.result')).toContainText('Slime King defeated');
  await expect(page.locator('.result')).toContainText('Fully healed');
  expect(await page.locator('.result .effects').evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(24);
  await expect(page.locator('.reward .card')).toHaveCount(2);

  await showPhase(page, { type: 'reward', options: ['shadowStep', 'ironSkin'] });
  await page.getByRole('button', { name: /^Iron Skin/ }).click();
  await page.getByRole('button', { name: 'Take Iron Skin' }).click();
  await expect(page.getByRole('heading', { name: 'Floor 2: choose where to start' })).toBeVisible();
  await expect(page.locator('.result')).toContainText('You gain Iron Skin');
  await expect(page.getByRole('button', { name: 'Iron Skin' })).toBeVisible();
  await expect(page.locator('.stat-bar').first()).toContainText('44/44');
  // The message fits on its line, so the map is where it was on floor 1.
  expect(await page.locator('.result .effects').evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(24);
  expect(await page.locator('.map').boundingBox()).toEqual(before);
});

test('normal fights share the scenery of the floor, bosses have their own, and it covers no text', async ({ page }) => {
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  for (const [width, height] of [
    [360, 640],
    [412, 915],
    [1366, 720],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [index, { enemies, boss }] of FLOORS.entries()) {
      for (const enemyId of [...enemies, boss]) {
        const room = enemyId === boss ? boss : `floor${index + 1}`;
        await changeFight(page, { moveIndex: 0, strength: 2 }, {}, { enemyId }, { floor: index + 1 });
        await expect(page.locator(`.scenery.${room}`)).toHaveCount(2);
        // The scenery ignores the pointer, except during this check.
        const covered = await page.evaluate(() => {
          const pieces = [...document.querySelectorAll<HTMLElement>('.scenery i')];
          pieces.forEach((element) => (element.style.pointerEvents = 'auto'));
          const texts = document.querySelectorAll(
            '.fighter h2, .stat-bar, .statuses button, .stamina, .intent, .message',
          );
          const result = [...texts].filter((element) => {
            const { x, y, width: w, height: h } = element.getBoundingClientRect();
            return !!document.elementFromPoint(x + w / 2, y + h / 2)?.closest('.scenery');
          });
          pieces.forEach((element) => (element.style.pointerEvents = ''));
          return result.map((element) => element.className || element.textContent);
        });
        expect(covered, `${enemyId} at ${width}×${height}`).toEqual([]);
      }
    }
  }
});

test('beating the Dragon wins the run', async ({ page }) => {
  await startRun(page, 1, 'Mage');
  await page.locator('.room.open').first().click();
  await changeFight(page, { hp: 1, moveIndex: 2 }, {}, { enemyId: 'dragon' }, { floor: 3 });
  await action(page, 'Attack').click();
  await expect(page.getByRole('heading', { name: 'The Dragon has fallen' })).toBeVisible();
  await expect(page.getByText('You cleared all 3 floors as the Mage.')).toBeVisible();
});

test('a boss fight with many effects still fits on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await changeFight(page, { guard: 50 }, { stored: 12, weaken: 2, burn: { damage: 2, turns: 3 } });
  await expect(page.getByRole('button', { name: 'Weakened 2' })).toBeVisible();
  await expect(action(page, 'Retaliate')).toBeInViewport({ ratio: 1 });
});

test('statuses and the intent are explained on tap and on hover, inside the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await changeFight(page, { guard: 50 }, { weaken: 2, burn: { damage: 2, turns: 3 } });
  const tip = page.getByRole('tooltip');

  for (const [name, text] of [
    ['Guard 50%', '50% less damage'],
    ['Enraged', 'below half HP'],
    ['Weakened', '25% less damage for 2 more turns'],
    ['Burn', '2 damage after your action each turn, for 3 more turns'],
    ['Royal Crush', 'Deals 18 damage.'],
  ]) {
    await page.getByRole('button', { name }).tap();
    await expect(tip).toContainText(text);
    const box = (await tip.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    await page.locator('.fight .message').tap();
    await expect(tip).toHaveCount(0);
  }

  // The enemy's texts end next to its sprite.
  const sprite = (await page.locator('.enemy .body').boundingBox())!;
  for (const part of ['h2', '.stat-bar', '.status:last-child']) {
    const box = (await page.locator(`.enemy ${part}`).boundingBox())!;
    expect(sprite.x - box.x - box.width).toBeLessThanOrEqual(24);
  }
  const alignment = await page.locator('.enemy h2').evaluate((element) => getComputedStyle(element).textAlign);
  expect(alignment).toBe('end');

  await page.getByRole('button', { name: 'Guard 50%' }).hover();
  await expect(tip).toBeVisible();
  await page.locator('.fight .message').hover();
  await expect(tip).toHaveCount(0);
});

for (const [width, height] of [
  [360, 640],
  [360, 800],
  [412, 915],
  [768, 1024],
  [1366, 650],
  [1366, 720],
  [1920, 950],
]) {
  test(`the Dragon fits with all its statuses (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    await page.locator('.room.open').first().click();
    const dragon = { hp: 110, maxHp: 110, guard: 60 };
    await changeFight(page, dragon, {}, { enemyId: 'dragon' });
    const name = page.locator('.enemy h2');
    await expect(name).toHaveText('Dragon');
    const before = (await name.boundingBox())!;
    const damage = { damage: 2, turns: 3 };
    await changeFight(page, { ...dragon, poison: damage, burn: damage }, {}, { enemyId: 'dragon' });
    await expect(page.locator('.enemy .status')).toHaveCount(3);
    expect(await name.boundingBox()).toEqual(before);

    const sprite = (await page.locator('.enemy .body').boundingBox())!;
    const player = (await page.locator('.player .body').boundingBox())!;
    if (width < 700) expect(sprite.width / player.width).toBeCloseTo(94 / 32, 1);
    expect(sprite.x).toBeGreaterThanOrEqual(0);
    // It fills the width of a normal phone, and more than half of the room on a computer.
    const stage = (await page.locator('.stage').boundingBox())!;
    if (width >= 700) expect(sprite.width).toBeGreaterThan(stage.width * (width > 1000 && height > 700 ? 0.55 : 0.43));
    else if (height > 700) expect(sprite.width).toBeGreaterThan(width * 0.75);
    expect(sprite.y + sprite.height).toBeLessThanOrEqual(stage.y + stage.height);
    if (width >= 700) {
      // The player is in front of it, lower and to the left. The HP bar ends before its feet.
      expect(player.y + player.height).toBeGreaterThan(sprite.y + sprite.height);
      const own = (await page.locator('.player .stat-bar').boundingBox())!;
      expect(own.x + own.width).toBeLessThan(sprite.x + sprite.width * 0.21);
    }
    // A longer intent doesn't change the HP bar.
    const bar = page.locator('.enemy .stat-bar');
    const barBox = await bar.boundingBox();
    await changeFight(page, { ...dragon, moveIndex: 1, poison: damage, burn: damage }, {}, { enemyId: 'dragon' });
    await expect(page.locator('.intent')).toContainText('Ember Breath');
    expect(await bar.boundingBox()).toEqual(barBox);
    const intent = (await page.locator('.intent').boundingBox())!;
    expect(intent.y + intent.height).toBeLessThanOrEqual(sprite.y);
    await expect(action(page, 'Rest')).toBeInViewport({ ratio: 1 });
    for (const status of await page.locator('.enemy .status').all()) {
      const box = (await status.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(intent.y + intent.height);
      // On a short screen they are next to the sprite, whose first columns are empty at the top.
      if (width >= 700) expect(box.x + box.width).toBeLessThanOrEqual(sprite.x);
      else if (height > 700) expect(box.y + box.height).toBeLessThanOrEqual(sprite.y);
      else expect(box.x + box.width).toBeLessThanOrEqual(sprite.x + sprite.width * 0.09);
      await status.getByRole('button').tap();
      const tip = (await page.getByRole('tooltip').boundingBox())!;
      expect(tip.x).toBeGreaterThanOrEqual(0);
      expect(tip.x + tip.width).toBeLessThanOrEqual(width);
      expect(tip.width).toBeGreaterThan(150);
      await page.locator('.fight .message').tap();
    }
  });
}

for (const [width, height] of [
  [1920, 1080],
  [1366, 720],
  [412, 915],
]) {
  test(`a fight uses the space of a ${width}×${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    await page.locator('.room.open').first().click();
    await expect(action(page, 'Retaliate')).toBeInViewport({ ratio: 1 });
    const stage = (await page.locator('.stage').boundingBox())!;
    const intent = (await page.locator('.intent').boundingBox())!;
    const enemy = (await page.locator('.enemy .body').boundingBox())!;
    // No large empty area above the enemy, and the game is not a thin column in a wide window.
    expect(intent.y - stage.y).toBeLessThan(height * 0.12);
    expect(stage.width / height).toBeGreaterThan(width > 700 ? 0.8 : 0.4);
    // The intent is above the enemy, on the right.
    expect(intent.y + intent.height).toBeLessThanOrEqual(enemy.y);
    expect(Math.abs(intent.x + intent.width - (enemy.x + enemy.width))).toBeLessThan(2);
  });
}

for (const [width, height] of [
  [360, 640],
  [412, 915],
  [1920, 1080],
]) {
  test(`nothing in a fight moves when the numbers and statuses change (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    await page.locator('.room.open').first().click();
    await changeFight(page, { hp: 55 });
    const selector = '.portrait, .stage, .fighter, .fighter h2, .stat-bar, .stamina, .body, .message, .actions button';
    const measure = () =>
      page.locator(selector).evaluateAll((elements) =>
        elements.map((element) => {
          const { x, y, width: w, height: h } = element.getBoundingClientRect();
          return [element.className, ...[x, y, w, h].map(Math.round)].join(' ').replace(/ \(.*\)/, '');
        }),
      );
    // The fight name and the unavailable state are part of class names, so only positions are compared.
    const positions = async () => (await measure()).map((text) => text.split(' ').slice(-4).join(' '));
    const expected = await positions();
    expect(expected).toHaveLength(16);

    const states: [object, object][] = [
      [
        { hp: 5, guard: 50 },
        { weaken: 2, burn: { damage: 2, turns: 3 }, stored: 30 },
      ],
      [
        { hp: 55, moveIndex: 1, strength: 3 },
        { stamina: 0, stored: 0, weaken: 0, burn: null },
      ],
      [
        { hp: 55, moveIndex: 0 },
        { stamina: 1, poison: { damage: 2, turns: 3 } },
      ],
    ];
    for (const [enemy, player] of states) {
      await changeFight(page, enemy, player);
      await expect.poll(positions).toEqual(expected);
    }

    // Also after a real turn, with its message.
    await action(page, 'Defend').click();
    await expect(action(page, 'Rest')).toBeEnabled();
    await expect.poll(positions).toEqual(expected);

    const heights = new Set<number>();
    for (const button of await page.locator('.actions button').all()) {
      const box = (await button.boundingBox())!;
      heights.add(Math.round(box.height));
      expect(await button.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    }
    expect(heights.size).toBe(1);
  });
}

for (const [width, height] of [
  [360, 640],
  [412, 915],
  [1366, 720],
]) {
  test(`every event fits without scrolling (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    for (const id of Object.keys(EVENTS)) {
      await page.evaluate((eventId) => {
        const { __vue_app__: app } = document.querySelector('#app') as any;
        const store = app.config.globalProperties.$pinia._s.get('run');
        store.run = { ...store.run, phase: { type: 'event', eventId } };
      }, id);
      await expect(page.getByRole('heading', { name: EVENTS[id as keyof typeof EVENTS].name })).toBeVisible();
      await expect(page.locator('.event .picture')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.confirm')).toBeInViewport({ ratio: 1 });
    }
  });
}

for (const [width, height] of [
  [360, 640],
  [412, 915],
]) {
  test(`all upgrades and rewards fit without scrolling (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    const groups = <T extends string>(content: Record<T, { name: string }>, size: number) => {
      const ids = Object.keys(content) as T[];
      return ids.flatMap((_, i) => (i % size === 0 ? [ids.slice(-size - i, ids.length - i)] : []));
    };
    // The longest texts together, and then everything once.
    const offers: Phase[] = [
      { type: 'upgrade', source: 'level', options: ['heavyArmour', 'balancedTraining', 'clearMind'] },
      { type: 'upgrade', source: 'level', options: ['adrenaline', 'secondWind', 'lastStand'] },
      { type: 'upgrade', source: 'level', options: ['bloodPrice', 'bloodPact', 'heavyArmour'] },
      { type: 'reward', options: ['grudge', 'demonContract'] },
      { type: 'reward', options: ['grudge', 'leadBoots'] },
      ...groups(UPGRADES, 3).map((options): Phase => ({ type: 'upgrade', source: 'level', options })),
      ...groups(REWARDS, 2).map((options): Phase => ({ type: 'reward', options })),
    ];
    // As many different upgrades as a long run gives, which need two rows.
    const upgrades = Object.fromEntries(
      Object.keys(UPGRADES)
        .slice(0, 11)
        .map((id) => [id, 1]),
    );
    // "Arcane Blast" makes the texts of the Mage the longest.
    for (const classId of ['knight', 'mage'] as const) {
      await changeRun(page, { character: { ...KNIGHT, classId, hp: 100, maxHp: 100 }, upgrades });
      for (const phase of offers) {
        if (phase.type !== 'upgrade' && phase.type !== 'reward') continue;
        await showPhase(page, phase);
        const { name } = { ...UPGRADES, ...REWARDS }[phase.options[0]];
        await expect(page.locator('.offer .card').first()).toContainText(name);
        await expect(page.locator('.confirm'), phase.options.join()).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.offer .upgrade')).toHaveCount(11);
        // The next floor has a new map, so there is nothing to look at after a boss.
        await expect(page.getByRole('button', { name: 'Map', exact: true })).toHaveCount(
          phase.type === 'upgrade' ? 1 : 0,
        );
      }
    }
  });
}

test('a fight explains what Guard Breaker and Deep Breath change', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  const upgrades = { guardBreaker: 1, deepBreath: 1 };
  await changeFight(page, { guard: 50, moveIndex: 0 }, { stamina: 0 }, {}, { upgrades });
  await expect(action(page, 'Rest')).toContainText('+3 stamina');
  await expect(action(page, 'Rest')).toContainText(/Blocks \d+ damage/);
  await page.getByRole('button', { name: 'Guard 50%' }).tap();
  await expect(page.getByRole('tooltip')).toContainText('50% more damage');
});

test('the map stays in place when results and upgrades appear', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  const before = await page.locator('.map').boundingBox();
  await page.evaluate(() => {
    const { __vue_app__: app } = document.querySelector('#app') as any;
    const store = app.config.globalProperties.$pinia._s.get('run');
    const upgrades = { might: 2, glassEdge: 1, fieldMedic: 1, balancedTraining: 1 };
    store.run = { ...store.run, phase: { type: 'event', eventId: 'trainingDummy' }, upgrades };
  });
  await page.getByRole('button', { name: 'Study it' }).click();
  await page.locator('.confirm').click();
  await expect(page.locator('.result')).toContainText('+10 XP');
  expect(await page.locator('.map').boundingBox()).toEqual(before);

  await page.getByRole('button', { name: 'Glass Edge' }).tap();
  await expect(page.getByRole('tooltip')).toContainText('+3 attack damage');
  await page.getByRole('button', { name: 'Knight: show stats' }).tap();
  await expect(page.getByRole('tooltip')).toHaveCount(1);
  await expect(page.getByRole('tooltip')).toContainText('Block: 65%');
  expect(await page.locator('.map').boundingBox()).toEqual(before);
});

test('a run continues after the app is closed, and a fight starts again', async ({ page }) => {
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  const enemy = await page.locator('.enemy h2').textContent();
  await action(page, 'Attack').click();
  await expect(action(page, 'Rest')).toBeEnabled();
  await page.reload();
  await expect(page.locator('.enemy h2')).toHaveText(enemy!);
  await expect(page.locator('.stamina')).toContainText('Stamina 3/3');

  await page.goto('menu');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('section.fight')).toBeVisible();
});

test('a damaged save is explained, and a new run can be started', async ({ page }) => {
  await page.goto('menu');
  await page.evaluate(() => localStorage.setItem('CapacitorStorage.run', '{"version":0}'));
  await page.reload();
  await expect(page.getByRole('status')).toContainText("Your saved run can't be continued");
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await startRun(page, 1);
});

test('the best results show the furthest chamber', async ({ page }) => {
  await startRun(page, 1, 'Mage');
  await page.locator('.room.open').first().click();
  await expect(page.locator('section.fight')).toBeVisible();
  await page.goto('results');
  await expect(page.locator('.result').nth(1)).toContainText('Furthest: floor 1, chamber 1');
  await expect(page.locator('.result').nth(0)).toContainText('Not played yet');
});

test('the game can be opened and played offline', async ({ page, context }) => {
  await page.goto('menu');
  await page.evaluate(async () => {
    const { active } = await navigator.serviceWorker.ready;
    if (active?.state === 'activated') return;
    await new Promise((resolve) => active?.addEventListener('statechange', resolve, { once: true }));
  });
  await context.setOffline(true);
  await page.reload();
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  await expect(page.locator('section.fight')).toBeVisible();
});

test('the app can be installed', async ({ page, request }) => {
  await page.goto('menu');
  const link = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(link!)).json();
  expect(manifest).toMatchObject({ name: 'Delve the Dungeon', display: 'standalone', orientation: 'portrait' });
  // The addresses of the pictures also have to be right when the game is in a subfolder.
  const inPage = await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((el) => (el as HTMLLinkElement).href));
  expect(inPage).toHaveLength(2);
  for (const src of [...inPage, ...manifest.icons.map((icon: { src: string }) => icon.src)])
    expect((await request.get(src)).headers()['content-type'], src).toBe('image/png');
});

for (const [width, height] of [
  [360, 640],
  [412, 915],
  [1366, 720],
]) {
  test(`the map can be looked at outside of the map screen (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startRun(page, 1);
    await expect(page.getByRole('button', { name: 'Map', exact: true })).toHaveCount(0);
    await page.locator('.room.open').first().click();
    await action(page, 'Attack').click();
    await expect(action(page, 'Rest')).toBeEnabled();
    const modal = page.locator('.map-modal');
    const readRun = () =>
      page.evaluate(() => {
        const { __vue_app__: app } = document.querySelector('#app') as any;
        return JSON.stringify(app.config.globalProperties.$pinia._s.get('run').run);
      });

    const others: [string, Phase][] = [
      ['offer', { type: 'upgrade', source: 'level', options: ['vitality', 'might', 'mastery'] }],
      ['event', { type: 'event', eventId: 'oldMaster' }],
    ];
    for (const [phase, state] of [['fight', null], ...others] as const) {
      if (state) await showPhase(page, state);
      const before = await readRun();
      await page.getByRole('button', { name: 'Map', exact: true }).click();
      await expect(modal.locator('.room.here')).toHaveCount(1);
      expect(await modal.locator('.room.next').count()).toBeGreaterThan(0);
      // Nothing can be entered.
      await expect(modal.locator('.room:enabled')).toHaveCount(0);
      for (const room of await modal.locator('.room').all()) await expect(room).toBeInViewport({ ratio: 1 });
      await modal.getByRole('button', { name: 'Close' }).click();
      await expect(modal).toBeHidden();
      await expect(page.locator(`section.${phase}`)).toBeVisible();
      expect(await readRun()).toBe(before);
    }

    // Going back only closes the map.
    await page.getByRole('button', { name: 'Map', exact: true }).click();
    await expect(modal.locator('.room.here')).toBeVisible();
    await page.goBack();
    await expect(modal).toBeHidden();
    await expect(page.locator('section.event')).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  });
}

for (const [className, runChange, special] of [
  [
    'Knight',
    {
      relics: ['restlessHeart', 'executionersAxe', 'aegis'],
      specialChanges: ['bulwark', 'grudge'],
      upgrades: { bloodPrice: 1, deepBreath: 1 },
    },
    'Deals 45, blocks 18',
  ],
  [
    'Mage',
    { relics: ['restlessHeart'], specialChanges: ['bloodMagic', 'focus'], upgrades: { bloodPrice: 1, deepBreath: 1 } },
    'Deals 24, −15 HP',
  ],
  ['Rogue', { relics: ['executionersAxe'], specialChanges: ['shadowStep'], upgrades: { bloodPrice: 1 } }, '+1 stamina'],
] as const) {
  test(`the buttons of the ${className} have space for every cost and effect`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await startRun(page, 1, className);
    await page.locator('.room.open').first().click();
    for (const [stamina, moveIndex] of [
      [0, 2],
      [1, 2],
      [1, 3],
      [11, 3],
    ]) {
      const player = { stamina, stored: 45, charges: 0 };
      const character = { ...KNIGHT, classId: className.toLowerCase(), maxStamina: 11 };
      await changeFight(
        page,
        { moveIndex, hp: 138, maxHp: 138 },
        player,
        { enemyId: 'dragon' },
        { ...runChange, character },
      );
      const cut = await page
        .locator('.actions button, .stamina')
        .evaluateAll((elements) =>
          elements
            .filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth)
            .map((el) => el.textContent),
        );
      expect(cut, `stamina ${stamina}, move ${moveIndex}`).toEqual([]);
    }
    // Three digits of damage, and everything on one line.
    if (className === 'Knight') {
      await changeFight(
        page,
        { moveIndex: 3 },
        { stamina: 1, stored: 60 },
        { enemyId: 'dragon' },
        { relics: ['restlessHeart', 'glassCrown'] },
      );
      await expect(page.locator('.action.special')).toContainText(/Deals \d{3}, blocks \d{2}/);
      const cut = await page
        .locator('.action.special')
        .evaluate((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth);
      expect(cut).toBe(false);
      await changeFight(page, { moveIndex: 3 }, { stored: 45 }, { enemyId: 'dragon' }, { relics: runChange.relics });
    }
    // The Rogue needs an opening, which is the Ritual of the Cultist.
    if (className === 'Rogue') await changeFight(page, { moveIndex: 0 }, { stamina: 1 }, { enemyId: 'cultist' });
    await expect(page.locator('.action.special')).toContainText(special);
  });
}

test('the header and every status of an enemy fit on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startRun(page, 1);
  await page.locator('.room.open').first().click();
  const poison = { damage: 4, turns: 3 };
  const enemy = { hp: 40, maxHp: 62, moveIndex: 0, guard: 65, strength: 3, exposed: true, poison };
  await changeFight(page, enemy, {}, { enemyId: 'darkKnight' }, { character: { ...KNIGHT, level: 12 } });
  await expect(page.locator('.enemy .status')).toHaveCount(4);
  for (const status of await page.locator('.enemy .status').all()) await expect(status).toBeInViewport({ ratio: 1 });

  const parts = page.locator('header .line > *');
  await expect(parts).toHaveCount(4);
  for (const part of await parts.all()) await expect(part).toBeInViewport({ ratio: 1 });
  for (const text of ['Floor 1', 'Level 12']) {
    expect((await page.getByText(text, { exact: true }).boundingBox())!.height).toBeLessThan(30);
  }
});
