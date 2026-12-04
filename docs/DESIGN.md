# Velmor Idle design

This document covers the five design steps from section 14 of the development plan. The code follows it; when one changes, update the other.

## 1. Skill architecture

There are 33 skills, grouped the way the plan groups them.

| Group | Skills |
| --- | --- |
| Gathering | Mining, Woodcutting, Fishing, Farming, Foraging, Hunting, Archaeology, Astrology |
| Production | Smithing, Crafting, Fletching, Runecrafting, Herblore, Cooking, Summoning, Enchanting, Construction, Firemaking, Alchemy, Jewelcrafting, Leatherworking |
| Combat and utility | Attack, Strength, Defence, Ranged, Magic, Hitpoints, Prayer, Slayer, Thieving, Agility, Sailing |

Every non-combat skill except Farming runs on one generic **action engine**. A skill is a data record. Its actions are data records with:

- `level`, `time` (seconds), `xp`, `masteryXp`
- `inputs` (items consumed) and `outputs` (items produced), or a weighted `table` for loot-style skills
- `success` (base chance) and `stun` (failure penalty), for Thieving, Hunting, Agility and Sailing
- `crit` (chance of a critical success: double output and +50% XP)
- `rare` (list of rare drops with chances), `gold` (coin range)
- `req` (other-skill level requirements), `tool` (tool category it uses)

Skill-specific behaviour is expressed as data, never as per-item code:

- **Farming** uses plots that grow in real time (so offline growth is exact).
- **Astrology** produces no items. Each study gives insight (1 + floor(level/15), doubled by double chance) and may discover one of the constellation's 8 stars: the first study always does, then the chance is rareMult / (50 + 40 × stars found). Each linked skill has three bonuses of 5 ranks: XP (1 star), speed or a special combat bonus (3 stars), double chance or a second special (6 stars). Rank r costs base × r insight, base = (40 + 6 × level) × (1, 2, 3). Stardust is now a Mining resource (Starfall).
- **Construction, Agility, Sailing** have one-time **upgrades** (rooms, obstacles, ship parts) that cost items and grant permanent modifiers.
- **Summoning** makes familiars that sit in companion slots and grant modifiers while they have charges.
- **Herblore** potions sit in a per-skill potion slot and grant modifiers while they have charges.
- **Prayer** buries bones for XP and prayer points; prayers are toggled in combat.
- **Slayer** is task-based and gates Slayer areas.
- **Magic** has utility spells (run as actions) and combat spells (consume runes per cast).

## 2. Item economy and cross-skill dependencies

| Producer | Consumers |
| --- | --- |
| Mining: ores, coal, stone, clay, sand, gems, essence, minerals, stardust (Starfall) | Smithing, Jewelcrafting, Crafting, Runecrafting, Construction, Alchemy |
| Woodcutting: logs, bark, sap, tree seeds, nests | Firemaking, Fletching, Construction, Crafting (staves), Leatherworking (tannin), Alchemy, Farming |
| Fishing: raw fish, pearls, shells, kelp | Cooking, Jewelcrafting, Herblore, Alchemy |
| Farming: crops, herbs, fibres, fruit | Cooking, Herblore, Crafting |
| Foraging: herbs, berries, mushrooms, flowers, roots | Herblore, Cooking, Alchemy, Summoning |
| Hunting: hides, meat, feathers, furs, horns | Leatherworking, Cooking, Fletching, Summoning |
| Archaeology: artefacts, fossils, relic fragments | Alchemy, Enchanting, Collection log |
| Smithing: bars, melee gear, tools, arrowheads, bolt tips, nails | Combat, Mining/Woodcutting/Fishing (tools), Fletching, Construction, Jewelcrafting |
| Crafting: string, cloth, robes, staves, glass, vials | Fletching, Magic combat, Herblore |
| Fletching: arrows, bolts, bows, crossbows, javelins | Ranged combat |
| Runecrafting: runes | Magic, Enchanting |
| Herblore: potions | All skills and combat |
| Cooking: food | Combat |
| Jewelcrafting: cut gems, rings, amulets | Combat, Enchanting |
| Enchanting: enchanted jewellery | Combat and skilling (passive bonuses) |
| Leatherworking: leather armour | Ranged combat |
| Combat: bones, hides, seeds, herbs, gems, rare gear | Prayer, Leatherworking, Farming, Herblore |
| Thieving and Sailing: coins, exotic goods | Shop, Alchemy, Cooking |

Higher tiers of production need inputs from more skills (for example top-tier robes need cloth, a cut gem and runes).

### Skill upgrades (shop)

Every skill has a line of 20 small upgrades in the Shop (`R.skillShop`, data in `js/data/meta.js`, state in `S.skillShop[skill] = ranks bought`). They are bought in order. Rank r (0-based) needs:

- that skill at level `1 + 6r` (1 to 115);
- `250 * 1.55^r` gold, rounded (250 up to about 1M; about 2.9M for a whole line);
- `15 + 10r` of a material made by another skill, from the best item that skill makes at or below the rank's level. Each skill draws on two other skills, alternating rank by rank (`SHOP_POOLS`), so every line pulls on two other skills.

Each rank gives one small bonus from a four-step cycle, so a full line adds roughly: gathering +5% XP, 5% faster, +5% double, +25% rare chance; production +5% XP, +5% preserve, +5% double, 5% faster; chance skills +5% XP, +5% success, +15% gold, +5% double; farming +5% XP, +10% growth, +15% yield; combat skills +5% XP and a few percent of their main combat stat.

## 3. Formulas

- **XP curve:** each level costs `round(60 * 1.105^l + 8l)` XP. Level 99 needs about 11.2M XP. Levels go to 120 (post-99 content).
- **Action XP:** `round(time * (4 + level * 0.75))` unless an action overrides it.
- **Action time:** gathering 3 to 9 seconds, rising with level; production 2 to 4 seconds.
- **Mastery XP per action:** half of the action's XP. Mastery uses the skill curve divided by 10 (mastery 99 is about 1.1M mastery XP).
- **Mastery milestones** (per action) at 10, 25, 50, 75 and 99, defined per skill type in data:
  - gathering: double chance, speed, rare chance, more double chance, +1 item
  - production: preserve chance, speed, double output, more preserve, speed and double
  - chance-based: success, speed, rare chance, more success, double loot
- **Skill mastery** (`R.skillAch`, `R.skillBuffs`, `R.skillStep` in meta.js): each skill has 18 challenge ladders x 6 tiers = 108 achievements (Summoning 114). Tier points are Beginner 1, Novice 2, Intermediate 3, Advanced 5, Expert 8, Elite 12, so 558 points per skill. Plain training (levels, action counts, XP, mastery levels, rare drops) never counts. Skilling ladders: potion actions (total, while away, distinct actions, per level band), potions drunk, companion actions, full-kit actions (total, distinct, per band, while away, lucky rewards), familiar charges, speed/XP/rare/double bonus builds (`G.buildValue`, excluding the skill's own mastery buffs), Astrology ranks for the skill and stars of its constellation. Combat ladders (per style): flawless kills at or above your level, boss, world boss and flawless boss kills, kills 10+ levels above you (also flawless), kills with a potion, a prayer or both, distinct monsters killed flawlessly, kills in a full armour set, Slayer task kills, dungeon runs and distinct dungeons, a bonus build and a gear stat total (scaled from the best gear in the game). Every 20 points gives `R.skillStep` (+0.5% skill XP and a small main bonus); six bigger buffs sit at 6%, 19%, 39%, 61%, 81% and 100% of the points. `G.sachValue(check)` returns the progress number for any ladder.
- **Mastery pool** per skill: average mastery level across actions. It is now one of the achievement ladders and gives no bonus by itself. All actions at 99 unlocks that skill's **relic** (a permanent passive).
- **Progress bars** for the running action and combat attack timers update every animation frame (`UI.fast`) with a CSS transform, so they fill smoothly.
- **Success chance:** `base + (level - required) * 1%` plus modifiers, capped at 98%.
- **Interval:** `time * (1 - speed modifiers)`, never below 25% of base.

## 4. Combat and equipment progression

- Three combat styles with a triangle: melee beats ranged, ranged beats magic, magic beats melee (+15% damage, and 15% less damage taken from the weak style).
- Accuracy rating `(level + 8) * (accuracy bonus + 64)`; evasion the same from Defence (magic evasion blends Defence and Magic). Hit chance compares the two.
- Melee max hit from Strength and strength bonus; ranged from Ranged and ammo strength; magic from the spell's base and magic damage bonus.
- Equipment slots: helmet, body, legs, gloves, boots, cape, amulet, ring, weapon, shield, ammo, plus three passive slots for rare items, a tool slot per gathering skill, a potion slot per skill and two companion slots.
- Armour sets: 13 metal tiers (melee, Smithing), 8 leather tiers (ranged, Leatherworking) and 8 robe tiers (magic, Crafting). Each set has helmet, body, legs, gloves and boots, and wearing all five gives a set bonus.
- Weapons: daggers, swords, scimitars, longswords, maces, battleaxes, warhammers, spears, shortbows, longbows, crossbows, javelins, staves and wands.
- Areas, Slayer areas, dungeons (a chain of monsters ending in a boss) and world bosses. Monsters drop materials for skilling.

## 5. Offline progression

- The game saves every 10 seconds and on close, storing a timestamp.
- On load, elapsed time (capped at 24 hours) is simulated with the same `tick()` code used live, so results match online play exactly: completions, inputs consumed, XP, mastery XP, rare drops, potion and companion charges, combat kills and food use.
- Ticks are event driven: a tick of any length processes every completion inside it, so simulation runs in large steps.
- Farming plots store their planting time and grow by wall clock.
- A summary modal lists time away, XP per skill, items gained and used, kills and anything that stopped the action.

## Integrity rules

- Inventory changes go through `addItem` and `removeItem`; `removeItem` refuses to go negative, and inputs are checked before anything is consumed.
- All content is registered through the data registry; on boot a validator checks every referenced item, skill and monster id exists.

## Online save

`js/cloud.js` uses the artifact `db` and `user` capabilities (declare `{db: {}, user: {}}` when publishing). Each player's save is one document, `data/users/<id>/velmor_save`, private to that player by the platform's default rules. The body is the gzip+base64 state (`z`, or plain `json` if the browser lacks CompressionStream) plus `savedAt`, `device` and `totalLevel`.

- The browser save stays the working copy; the game runs the same without the capability.
- Uploads happen every 30 s when the save changed, when the tab is hidden, and from Settings.
- On load: if the online save changed since this device last synced (another device wrote it) and this device has had under a minute of play since that sync (play time measured before the offline catch-up), the online save is loaded and offline progress runs from its own timestamp. If both have progress, the player picks one.
- While open, a snapshot listener spots uploads from another device, pauses uploads and asks the player which save to keep.
- An online save with no play in it (no actions or kills) never replaces a device that has progress; the device's save is uploaded instead.
- Before any save is replaced (loading the online save, keeping this device over the online save, import, reset), the replaced save is kept in this browser under `velmor_save_backup_v1`. Settings shows "Restore earlier save", which swaps it back (the current save becomes the backup) and uploads it.
- The top bar has a "Sync now" button (always visible, icon only on phones). Its dot shows the state (green synced, blue syncing, orange retrying or choose a save, red error, grey off) and its label shows when the last sync happened. Clicking it uploads at once and confirms with a toast.

## Thieving targets and skilling loadouts

- Each Thieving target is named for what it carries (Seed Farmer: seeds and crops; Willow and Pine Lumberjacks: logs, bark, sap; Tunnel Miner: ores) and rolls a pool of 5 to 7 themed drops plus gold. Older target ids are kept so mastery carries over. Cards show the three most common drops and a "Possible drops" button lists everything with chances.
- Every target has exactly one unique rare item and no target shares one. 47 are new (`R.thievingUniques`) at `1 / (4000 + 250 x level)`, with small skill-specific bonuses tied to the target's theme that can go in a passive slot or a skilling loadout. The three older rares are now one target each: Bandit's Lucky Coin (Bandit Lieutenant, 1 in 15,000), Kingsguard Signet (Royal Guard, 1 in 60,000) and Shadow Cloak (Shadow Broker, 1 in 40,000).
- Every non-combat skill (including Farming) has a loadout of 3 slots (`S.loadouts[skill]`). Any item whose bonuses name that skill can be equipped there (tools and ammo excluded). Only the item's skill-specific bonuses apply from a loadout, never `:all` or combat-wide stats, and each copy can only be in one place.

- Necromancy has been removed from the game, along with its items (bone dust, soul fragments, thrall sigils and so on) and every reference to it.
- Thieving common drops are materials for other skills, tiered by target level (logs, ores, bars, hides, runes and so on). Low-level targets give low-level materials and harder targets give higher-level ones. Sellable stolen goods are uncommon finds, and each target keeps a single unique.
- Thieving drop mechanic: a successful pickpocket makes one roll for the unique rare, and if that misses it makes a single weighted roll for one common item. The listed chances are each item's share of that roll, so they add up to 100%.
- Bank: selecting an item opens a popup with its info, equip and sell buttons (no scrolling). Each skill's loadout lists everything equipped for that skill, including worn uniques, marked Unique.
- Skills with several sections (Mining, Fishing, Foraging, Hunting, Archaeology, Thieving) list them as a vertical bar down the left with icons and names, on mobile too. Recipe skills already had a left category list.
- Recipe skills (Smithing, Cooking, Fletching, Crafting and the rest) use the same left-side section bar, with names beside icons, on desktop and mobile.
- Non-combat sidebar order groups related skills: Woodcutting, Firemaking, Fletching, Construction; Mining, Smithing, Crafting, Jewelcrafting; Runecrafting, Enchanting, Astrology, Archaeology; Fishing, Cooking, Sailing; Foraging, Herblore, Alchemy; Hunting, Leatherworking, Summoning; Thieving, Agility.
- Recipe skills show the selected recipe's craft panel directly under the selected recipe card instead of at the bottom of the page.
