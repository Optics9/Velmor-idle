# Create a Deep, Content-Rich Idle RPG

## 1. Game Concept

Create a comprehensive idle RPG inspired by Melvor Idle 2, using its core skilling, progression, mastery, gathering, production and combat systems as the foundation.

The game should be a single-player idle RPG with a large interconnected world, extensive progression, hundreds of hours of content and meaningful long-term goals.

The core gameplay should revolve around selecting an action within a skill, allowing time to pass, receiving XP and/or items upon completion, and automatically repeating the action until the player changes it or can no longer perform it.

The game must be designed around interconnected skills, where gathering resources feeds into production skills, production creates equipment and consumables, and combat provides access to rare resources and unique equipment.

Do not create a shallow prototype. Build a fully functioning progression system with substantial content at every stage.

## 2. Skill System – 30+ Skills

Implement at least 30 distinct skills, each with its own progression, unlocks, actions, items and mastery system.

Include the following skills:

**Gathering Skills**
- Mining
- Woodcutting
- Fishing
- Farming
- Foraging
- Hunting
- Archaeology
- Astrology

**Production Skills**
- Smithing
- Crafting
- Fletching
- Runecrafting
- Herblore
- Cooking
- Summoning
- Enchanting
- Construction
- Firemaking
- Alchemy
- Jewelcrafting
- Leatherworking

**Combat and Utility Skills**
- Attack
- Strength
- Defence
- Ranged
- Magic
- Hitpoints
- Prayer
- Slayer
- Thieving
- Agility
- Necromancy
- Sailing

You may introduce additional skills where they add meaningful gameplay depth.

Every skill must have:
- Levels 1–99, with meaningful progression throughout.
- Multiple actions to select and train.
- Unique XP rewards and action durations.
- Unlockable actions, resources and equipment.
- Skill-specific upgrades and progression milestones.
- Mastery progression for individual actions.
- Synergies with other skills.
- Rare and unique drops where appropriate.

Avoid having skills that are simply cosmetic or redundant. Every skill must have a practical purpose.

## 3. Core Idle Action System

Use the following gameplay loop across all gathering and production skills:

1. Player selects a skill.
2. Player selects an available action within that skill.
3. The action begins and takes a defined amount of time.
4. When the timer completes, award XP and/or items.
5. Automatically restart the action.
6. Continue indefinitely until the player changes the action or runs out of required resources.

Each action should have:
- Base completion time.
- XP awarded.
- Items produced or consumed.
- Level requirements.
- Mastery XP.
- Success or failure chances where appropriate.
- Critical success opportunities where appropriate.
- Rare drop chances.
- Potential skill-specific bonuses.

Allow players to queue actions where appropriate, but preserve the primary select-and-repeat gameplay loop.

Progress must continue while the player is offline. Calculate offline progress accurately, including action completions, resource consumption, XP, item production, mastery XP and rare drops.

Provide a clear summary of offline progress when the player returns.

## 4. Extensive Item Progression

Every gathering and production skill must contain at least 100 distinct obtainable or craftable items.

These should be distributed throughout levels 1–99, with meaningful progression rather than simply introducing hundreds of minor variations.

Examples:

**Mining**
- Multiple ore types and geological resources.
- Progressively rarer ores.
- Gemstones and precious minerals.
- Special materials for high-level crafting.
- Rare geological discoveries.

**Smithing**
- Ingots and metal components.
- Weapons across multiple equipment categories.
- Armour sets and individual armour pieces.
- Shields and accessories.
- Specialised high-level equipment.

**Fishing**
- 100+ fish and aquatic resources.
- Different fishing locations.
- Rare fish and legendary catches.
- Special ingredients for cooking and potions.
- Rare treasures and equipment.

**Crafting**
- Jewellery.
- Leather equipment.
- Accessories.
- Ranged equipment.
- Specialised crafting materials.
- Rare equipment components.

**Fletching**
- Multiple arrow and bolt types.
- Bows of progressively higher tiers.
- Crossbows.
- Special ammunition.
- Rare ranged equipment.

All items should have meaningful uses within the wider game.

Create a large interconnected item economy where resources are useful across multiple skills.

## 5. Mastery System

Implement an individual mastery system for every action within every skill, following the mastery philosophy of Melvor Idle.

Each action should have its own mastery level from 1–99.

Mastery XP should be earned whenever the player completes that specific action.

Mastery levels should provide progressively stronger bonuses relevant to the action and its skill.

Examples:

**Mining Mastery**
- Increased mining speed.
- Increased chance of receiving additional ore.
- Reduced resource consumption where applicable.
- Increased chance of discovering rare materials.

**Fishing Mastery**
- Increased catch quantity.
- Increased rare fish chance.
- Improved fishing efficiency.
- Increased chance of obtaining special treasures.

**Smithing Mastery**
- Reduced resource requirements.
- Increased production quantity.
- Improved crafting efficiency.
- Chance to produce higher-quality items.

**Combat Mastery**
- Increased damage.
- Improved accuracy.
- Increased critical hit chance.
- Improved defensive effectiveness.

Include important mastery milestones at levels 10, 25, 50, 75 and 99.

Also implement an overall skill mastery progression system that rewards players for training multiple actions within a skill.

Mastery should provide a meaningful reason to revisit lower-level actions rather than abandoning them permanently.

## 6. Rare and Unique Items

Every skill should have opportunities to obtain rare and unique items through its normal actions.

These should be exceptionally rare, creating excitement when discovered.

Examples:
- Mining: Ancient Pickaxe Head, Dwarven Mining Charm.
- Fishing: Ring of the Deep, Lucky Fisherman's Charm.
- Woodcutting: Enchanted Axe Handle, Ancient Tree Seed.
- Smithing: Masterwork Hammer, Forgemaster's Token.
- Thieving: Shadow Cloak, Bandit's Lucky Coin.
- Astrology: Celestial Compass, Astral Pendant.
- Runecrafting: Arcane Focus, Ancient Rune Fragment.

Rare items should:
- Have low drop rates.
- Be obtainable from specific actions.
- Provide small but meaningful permanent or passive bonuses.
- Improve relevant skills without making normal progression irrelevant.
- Have unique names, descriptions and artwork.
- Be tracked in a collection or discovery log.

Some items should be tradeable between skills through crafting or dismantling systems, while others should be unique passive equipment.

Include extremely rare chase items for dedicated long-term players.

## 7. Combat System

Combat should be a major progression system rather than a basic secondary feature.

Include:
- Melee combat.
- Ranged combat.
- Magic combat.
- Prayer abilities.
- Slayer assignments.
- Boss encounters.
- Dungeons.
- Multi-stage combat challenges.

Include at least 10 complete armour sets, distributed across different progression tiers.

Each armour set should contain:
- Helmet.
- Chestplate.
- Leggings.
- Gloves.
- Boots.
- Optional shield or set-specific accessories.

Create a broad selection of weapons, including swords, axes, daggers, bows, crossbows, staffs, wands and magical weapons.

Equipment should have meaningful statistics:
- Attack bonuses.
- Strength bonuses.
- Defence bonuses.
- Ranged bonuses.
- Magic bonuses.
- Special effects.
- Set bonuses.

Include rare boss drops, unique weapons, accessories and equipment upgrades.

Combat should use the same action-based idle philosophy, allowing players to select an enemy or encounter and automatically repeat combat.

Enemies should drop resources used by gathering and production skills, creating a strong connection between combat and skilling.

## 8. Interconnected Skill Progression

Make skills heavily dependent on one another.

Examples:
- Mining produces ore for Smithing.
- Smithing produces tools used by Mining and Woodcutting.
- Woodcutting produces logs for Firemaking and Construction.
- Fishing provides ingredients for Cooking.
- Cooking creates food used in Combat.
- Farming produces ingredients for Herblore.
- Herblore creates combat potions.
- Crafting produces armour and accessories.
- Fletching creates ranged weapons and ammunition.
- Runecrafting produces runes used by Magic.
- Astrology provides bonuses to other skills.
- Thieving provides coins and rare materials.
- Slayer unlocks unique monsters and resources.

Create dependencies that encourage players to develop multiple skills rather than focusing exclusively on one.

Higher-level content should increasingly require resources from several different skills.

## 9. Equipment, Upgrades and Passive Bonuses

Implement:
- Equipment slots.
- Tool progression.
- Skill-specific equipment.
- Passive item slots.
- Upgradeable tools.
- Permanent account upgrades.
- Consumable boosts.
- Skill-specific buffs.
- Global efficiency bonuses.

Players should gradually build specialised equipment setups for different activities.

Rare passive items should provide small bonuses that stack with other progression systems without becoming overpowered.

## 10. Long-Term Progression

Create a substantial progression structure with:
- Early game: levels 1–30.
- Mid game: levels 31–60.
- Late game: levels 61–99.
- Endgame: post-99 content, mastery completion, rare collections and challenging bosses.

Include:
- Skill milestones.
- Achievement systems.
- Collection logs.
- Rare item hunting.
- Boss progression.
- Equipment completion.
- Mastery completion.
- Account-wide upgrades.
- Long-term unlockable areas.

Level 99 should be a milestone, not the end of the game.

Introduce additional endgame challenges and rewards that give experienced players meaningful goals.

## 11. Interface and User Experience

Use a clean, organised interface inspired by Melvor Idle.

Include:
- Dedicated skill selection screen.
- Individual skill pages.
- Action selection menus.
- Progress bars and timers.
- XP and mastery XP tracking.
- Item inventory.
- Equipment management.
- Bank/storage.
- Combat interface.
- Offline progress summaries.
- Collection log.
- Achievements.
- Global progression overview.

Clearly display:
- Current action.
- Time remaining.
- XP per completion.
- XP per hour.
- Items gained per hour.
- Mastery progression.
- Drop rates where appropriate.
- Level requirements for locked content.

Allow players to easily compare available actions and identify the most efficient progression methods.

## 12. Balance and Content Quality

Progression must be carefully balanced.

- Avoid making early-game content obsolete too quickly.
- Ensure every skill has useful unlocks throughout levels 1–99.
- Avoid excessive resource requirements that make progression frustrating.
- Ensure rare items are exciting but not mandatory.
- Make higher-level actions more rewarding without making lower-level activities completely useless.
- Ensure all 30+ skills have sufficient content and meaningful interactions.
- Make mastery bonuses powerful enough to matter but not game-breaking.

Use a consistent XP curve, action duration scaling and item progression system.

## 13. Technical Requirements

Build the game with a modular architecture.

Every skill, action, item, enemy, equipment piece and mastery reward should be data-driven rather than hardcoded individually.

This will allow additional content to be introduced easily.

Implement:
- Reliable offline progression calculations.
- Persistent save systems.
- Automatic action repetition.
- Accurate resource tracking.
- Proper inventory management.
- Save/load functionality.
- Responsive UI.
- Efficient background calculations.
- No item duplication or negative resource bugs.
- Clear progression feedback.

## 14. Development Approach

Build this as a complete game, not a superficial demonstration.

Prioritise the underlying systems first, followed by content expansion and visual polish.

Before implementation:
1. Design the full skill architecture.
2. Define the item economy and cross-skill dependencies.
3. Establish XP, action duration and mastery formulas.
4. Design the combat and equipment progression.
5. Define the offline progression architecture.

Then implement the systems and populate them with substantial content.

Do not simplify the game by reducing the number of skills, items, actions or mastery systems.

**Final objective:** Create a highly addictive, deep idle RPG that captures the satisfying skilling, mastery and progression loop of Melvor Idle, but expands it with 30+ interconnected skills, thousands of potential progression goals, extensive item discovery, rare drops, deep combat and substantial endgame content.

---

## Additional Recommendations

1. **Skill-specific mastery completion rewards:** Completing all actions to 99 mastery in Mining, for example, unlocks a permanent Mining relic or special passive bonus. This gives players a reason to complete entire skills rather than just reaching level 99.

2. **Rare item collection log:** Every rare item discovered gets recorded, with drop rates, discovery locations and completion percentages. This creates a long-term collection goal.

3. **Specialisation equipment:** Allow players to build dedicated setups for different activities. For example, a Mining setup that maximises speed versus one that maximises rare ore discovery.

4. **Post-99 progression:** Introduce level 100+ content, mastery extensions, special resources and increasingly challenging bosses. This prevents the game from running out of meaningful progression.

