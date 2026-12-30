# Delve the Dungeon

A short, turn-based roguelike for the phone and the browser. Pick a class, choose your path through three floors of random chambers, and beat the boss at the end of each one.

**[Play it in the browser](https://trybsn.github.io/Delve_the_Dungeon/)**. It's free, needs no account, and works offline after the first visit.

<p>
  <img src="docs/images/menu.png" width="200" alt="Main menu with the Knight and the Slime King" />
  <img src="docs/images/map.png" width="200" alt="Map of a floor with fights, Elites, events and the boss" />
  <img src="docs/images/fight.png" width="200" alt="Fight between the Mage and the Necromancer" />
  <img src="docs/images/reward.png" width="200" alt="Choice between two boss rewards" />
</p>

## How it plays

You always see what the enemy will do next. Each turn, you choose one of four actions:

- **Attack** costs 1 stamina and deals your attack damage.
- **Defend** costs 1 stamina and blocks part of the enemy's attack.
- **Rest** restores 2 stamina.
- **Special** is a unique move for each class.

Detailed information about the game is in [docs/gameplay.md](docs/gameplay.md).

## Install it

Open the game in the browser and choose "Install app" or "Add to Home screen". Your run and best results are saved on your device. When there is a new version, the main menu shows "Update the game".

The game can also be built as a native Android app, for Android 8.0 and newer.

## Development

Built with Ionic Vue, TypeScript, Vite, Pinia and Capacitor. You need Node.js 24 or newer.

```bash
npm install
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run build` | Production build |
| `npm run lint` | Code style and type checks |
| `npm run test:engine` | Tests of the game rules |
| `npm run test:app` | Browser tests, in Microsoft Edge |
| `npm run test:simulation` | Thousands of automatic runs, to check the balance |
| `npm run build:android` | Android app (on Windows, with Java 21 and the Android SDK) |

The rules in `src/engine` are plain TypeScript and don't depend on the interface. Classes, enemies, upgrades and events are data in `src/content`. Every push to `main` is tested and then published on GitHub Pages.

## About

This is a university course project. The code, text and graphics were made with AI tools. Third-party libraries and fonts are listed in [docs/credits.md](docs/credits.md).
