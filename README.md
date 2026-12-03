# Velmor Idle

An original idle RPG in the style of classic browser idle games, built from
[the master development plan](docs/Velmor_Idle_master_development_plan.md).
All names, lore and art are original; every icon is drawn in code as SVG.

## Play

Open `index.html` in a browser. There is no build step and no dependencies.
Progress saves to the browser every 10 seconds, and time away (up to 24 hours,
more with Shop upgrades) is simulated when you return.

When the game is opened as a claude.ai artifact while signed in, progress is
also saved online to the player's private space in the artifact's database
(`js/cloud.js`), so it can be continued on another device. See Settings.

## What is in it

| Content | Count |
| --- | --- |
| Skills | 33 (8 gathering, 13 production, 12 combat and utility) |
| Items | 1,663 |
| Actions and recipes | 1,428 |
| Monsters | 154, across 24 combat areas, 8 Slayer areas, 6 dungeons and 3 world bosses |
| Armour sets | 35 (13 metal, 8 leather, 8 robe, 6 boss sets) |
| Permanent upgrades | 64 rooms, obstacles and ship parts, plus 99 Astrology bonuses |
| Achievements | 3,706 (3,570 skill mastery achievements in 6 tiers, plus 136 general) |

Systems:

- One data-driven action engine for every skill except Farming and combat.
  Actions can have inputs, outputs, loot tables, success chance and stuns,
  critical successes, gold and rare drops.
- Skill mastery: every skill has 108 challenge achievements, 18 in each of
  six tiers (Beginner, Novice, Intermediate, Advanced, Expert, Elite) worth 1,
  2, 3, 5, 8 and 12 points (558 per skill). Plain training (levels, action
  counts, XP) never counts: the challenges are potion and companion use,
  bonus builds, Astrology charting, flawless and boss kills, fights above your
  level, dungeon runs and gear. Points fill the skill's mastery bar; every 20
  points gives a small buff and six milestones give bigger ones.
- Per-action mastery 1 to 99 with milestones at 10, 25, 50, 75 and 99, and a
  relic for every skill when all its actions reach 99.
- Thieving has 11 areas and Archaeology 16 dig sites in 3 regions.
- Tool slots, a potion slot per skill, two companion slots (Summoning
  familiars and Necromancy thralls), three passive slots, set bonuses.
- Farming plots that grow in real time.
- Astrology produces no items: studying a constellation earns insight and
  discovers its 8 stars over time, and insight buys permanent bonuses for the
  skills it watches. More stars unlock stronger bonuses.
- Combat with melee, ranged (ammo) and magic (runes), a style triangle,
  prayers, food and auto eat, Slayer tasks and shop, dungeons and world bosses.
- Skill upgrades in the shop: 20 small ranks per skill, each needing a higher level, more gold
  and better materials from two other skills.
- Collection log, achievements, completion tracking, statistics, a shop and
  an offline summary.

## Layout

```
index.html
css/style.css
js/icons.js            procedural SVG icons and art
js/data/registry.js    the content registry and validator
js/data/gathering.js   Mining, Woodcutting, Fishing, Foraging, Hunting, Archaeology, Astrology, Farming
js/data/production.js  Smithing, Crafting, Fletching, Runecrafting, Herblore, Cooking, Summoning,
                       Enchanting, Construction, Firemaking, Alchemy, Jewelcrafting, Leatherworking
js/data/utility.js     combat skills, Prayer, Magic, Slayer, Thieving, Agility, Sailing, Necromancy
js/data/combat.js      monsters, areas, dungeons, bosses, boss gear, Slayer shop
js/data/meta.js        mastery milestones, skill mastery tiers and buffs, relics, shop, achievements
css/finish.css         detailed finish: bevels, textures, gilded trims, motion (layered on style.css)
js/engine.js           state, XP, modifiers, bank, action engine, farming, upgrades, save and offline
js/combat.js           event-driven combat engine
js/ui.js, js/pages.js  the interface
js/main.js             boot and game loop
```

Content is registered through `R.item`, `R.action`, `R.upgrade` and
`R.monster`. On boot `R.validate()` checks that every referenced item and
monster exists. See [docs/DESIGN.md](docs/DESIGN.md) for formulas and
architecture.
