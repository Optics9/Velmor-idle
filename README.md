# Velmor Idle

An original idle RPG set in the realm of Velmor. Gather, craft, steal and fight your way from the river town of Brinwick to the Hollow Throne of Varkhul, the Ashen Warden.

The game is a static web app with no build step and no backend. Open `index.html` in a browser, or serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Progress saves to the browser's localStorage every 10 seconds, and the game simulates up to 24 hours of offline progress when you return. Saves can be exported and imported from the menu in the top right.

## What is in v0.1.0

| Area | Contents |
| --- | --- |
| Gathering | Woodcutting (8 trees), Mining (9 rocks), Fishing (8 spots), each with rare finds |
| Production | Smithing (8 bars and 6 tiers of 9-piece gear), Cooking (with burn chance), Firemaking |
| Thieving | 7 pickpocket targets with success chance, stuns and loot tables |
| Combat | Attack, Strength, Defence and Hitpoints; 3 combat styles; 5 areas; 12 monsters; the boss Varkhul, challenged with Warden's Sigils |
| Systems | Bank with slots and selling, equipment (9 slots), food and auto eat, mastery for every action, tool upgrades, 8 quests, completion log, unlocks, statistics, guide |
| UI | Sidebar of skills grouped Combat / Passive / Non-Combat, top bar (Bank, Shop, Quests, Completion, current skill XP, Unlocks, Mastery, Statistics, Guide), bottom action bar, toasts |

All art is drawn procedurally as SVG in `js/icons.js`. All names, items, creatures and lore are original to Velmor.

## Project layout

```
index.html       page shell
css/style.css    all styling (dark theme, layouts per page type)
js/icons.js      procedural SVG art for items, trees, rocks, NPCs, monsters and UI glyphs
js/data.js       game content: skills, items, actions, recipes, monsters, areas, shop, quests, lore
js/engine.js     state, XP curve, bank, actions, mastery, equipment, shop, quests, save/load, offline progress
js/combat.js     combat formulas and the combat loop
js/ui.js         rendering of every page, tooltips, toasts and modals
js/main.js       boot and main loop
docs/            development plan and roadmap
```

## Development plan

The master plan lives in [`docs/Velmor_Idle_master_development_plan.md`](docs/Velmor_Idle_master_development_plan.md). The roadmap of what is built and what is next is in [`docs/ROADMAP.md`](docs/ROADMAP.md).
