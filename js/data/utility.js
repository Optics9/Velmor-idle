/* Velmor Idle - combat and utility skills content:
 * Attack, Strength, Defence, Ranged, Magic, Hitpoints, Prayer, Slayer, Thieving, Agility, Sailing. */
(function () {
  'use strict';
  const { slug } = R;
  let SK = null;
  function I(name, icon, c1, c2, sell, extra) { return R.item(Object.assign({ name, icon, c1, c2, sell, skill: SK }, extra || {})); }
  const tm = (lvl, base, step) => +(base + lvl * step).toFixed(2);
  const val = id => (R.items[id] ? R.items[id].sell : 1);
  const inVal = inputs => Object.entries(inputs).reduce((a, [k, n]) => a + val(k) * n, 0);

  // ------------------------------------------------------------- combat skills (trained through combat)
  [['attack', 'Attack', 'Melee accuracy. Unlocks melee weapons.'], ['strength', 'Strength', 'Melee max hit.'], ['defence', 'Defence', 'Evasion and armour requirements.'],
    ['hitpoints', 'Hitpoints', 'Your health: 10 HP per level.', 10], ['ranged', 'Ranged', 'Bows and crossbows. Accuracy and max hit with ranged weapons.'],
    ['magic', 'Magic', 'Combat spells powered by runes, plus utility spells.']].forEach(([id, name, desc, start]) => {
    R.skill({ id, name, group: 'Combat', kind: 'combat', type: id === 'magic' ? 'action' : 'combat', layout: 'recipes', bg: 'bg-arena', desc, startLevel: start, page: id === 'magic' ? null : 'combat', cats: id === 'magic' ? ['Superheat', 'Conjuration'] : [] });
  });

  // ------------------------------------------------------------- PRAYER
  SK = 'prayer';
  R.skill({ id: 'prayer', name: 'Prayer', group: 'Combat', kind: 'produce', layout: 'recipes', bg: 'bg-arcane', verb: 'Bury', page: 'prayer',
    desc: 'Bury bones for XP and prayer points, then activate prayers in combat for powerful bonuses.', cats: ['Bones'] });
  R.BONES = [['Bones', '#e9e2d0', 1, 5], ['Big Bones', '#d8ccb0', 15, 15], ['Wyrm Bones', '#b0a080', 30, 40], ['Frost Bones', '#d8eef4', 45, 60], ['Drowned Bones', '#8aa0a0', 55, 80],
    ['Ashen Bones', '#6a6a6a', 65, 110], ['Abyssal Bones', '#5a3a6a', 75, 150], ['Giant Bones', '#efe6cc', 82, 180], ['Celestial Bones', '#f6f0ff', 95, 260]];
  R.BONES.forEach(([name, c, lvl, xp]) => {
    const id = I(name, 'bones', c, null, Math.round(2 + xp / 3), { cat: 'Bones', desc: `Bury for ${xp} Prayer XP and ${Math.round(xp / 5)} prayer points.`, prayerPoints: Math.round(xp / 5) });
    R.action('prayer', { id: 'bury_' + id, name: 'Bury ' + name, cat: 'Bones', sub: 'Bones', level: lvl, time: 1.5, inputs: { [id]: 1 }, outputs: [], xp, prayerPoints: Math.round(xp / 5) });
  });
  R.prayers = [
    ['Steady Hand', 1, 1, { combatAcc: 5 }], ['Iron Skin', 4, 1, { dr: 2 }], ['Keen Eye', 8, 1, { rangedDmg: 5 }], ['Inner Spark', 9, 1, { magicDmg: 5 }], ['Burst of Might', 13, 1, { meleeDmg: 5 }],
    ['Rapid Mending', 18, 1, { hpRegen: 50 }], ['Stone Skin', 25, 2, { dr: 4 }], ['Eagle Eye', 32, 2, { rangedDmg: 10, combatAcc: 3 }], ['Arcane Surge', 34, 2, { magicDmg: 10, combatAcc: 3 }],
    ['Warrior\'s Fury', 40, 2, { meleeDmg: 10, combatAcc: 3 }], ['Ward of Steel', 46, 2, { dr: 3, mdr: 3, rdr: 3 }], ['Bountiful Harvest', 52, 2, { 'gold:all': 10 }],
    ['Soul Siphon', 60, 3, { lifesteal: 5 }], ['Smite', 70, 3, { meleeDmg: 15, rangedDmg: 15, magicDmg: 15 }], ['Divine Aegis', 80, 3, { dr: 6, mdr: 6, rdr: 6 }], ['Ascendant', 95, 4, { meleeDmg: 20, rangedDmg: 20, magicDmg: 20, combatAcc: 8 }],
  ].map(([name, level, cost, mods]) => ({ id: slug(name), name, level, cost, mods }));

  // ------------------------------------------------------------- MAGIC (utility actions + combat spells)
  SK = 'magic';
  R.METALS.concat([{ id: 'silver', name: 'Silver', level: 15, ores: { silver_ore: 1 }, coal: 0 }, { id: 'gold', name: 'Gold', level: 35, ores: { gold_ore: 1 }, coal: 0 }, { id: 'platinum', name: 'Platinum', level: 65, ores: { platinum_ore: 1 }, coal: 0 }]).forEach(m => {
    const inputs = Object.assign({}, m.ores, { fire_rune: 4, nature_rune: 1 }); if (m.coal) inputs.coal = m.coal;
    R.action('magic', { id: 'superheat_' + m.id, name: `Superheat ${m.name}`, cat: 'Superheat', sub: 'Superheat', level: Math.max(1, Math.min(118, m.level + 5)), time: 2, inputs, outputs: [{ item: m.id + '_bar', qty: 1 }], xp: Math.round(15 + m.level * 1.3) });
  });
  [['Conjure Essence', 10, { air_rune: 3, earth_rune: 3 }, 'plain_essence', 4], ['Conjure Charged Essence', 45, { law_rune: 2, nature_rune: 2 }, 'charged_essence', 3],
    ['Conjure Arcane Essence', 75, { soul_rune: 2, astral_rune: 2 }, 'arcane_essence', 2], ['Bones to Compost', 20, { bones: 2, earth_rune: 2, nature_rune: 1 }, 'compost', 3],
    ['Stardust Condensation', 60, { astral_rune: 3, stardust: 5 }, 'golden_stardust', 1]].forEach(([name, lvl, inputs, out, q]) =>
    R.action('magic', { id: slug(name), name, cat: 'Conjuration', sub: 'Conjuration', level: lvl, time: 2.5, inputs, outputs: [{ item: out, qty: q }], xp: Math.round(15 + lvl * 1.4) }));
  const SPELLS = [['Air Bolt', 1, { air_rune: 1, mind_rune: 1 }], ['Water Bolt', 5, { water_rune: 1, air_rune: 1, mind_rune: 1 }], ['Earth Bolt', 9, { earth_rune: 1, air_rune: 1, mind_rune: 1 }],
    ['Fire Bolt', 13, { fire_rune: 2, air_rune: 1, mind_rune: 1 }], ['Air Blast', 20, { air_rune: 2, chaos_rune: 1 }], ['Water Blast', 25, { water_rune: 2, air_rune: 2, chaos_rune: 1 }],
    ['Earth Blast', 30, { earth_rune: 3, air_rune: 2, chaos_rune: 1 }], ['Fire Blast', 35, { fire_rune: 3, air_rune: 2, chaos_rune: 1 }], ['Storm Lance', 42, { air_rune: 4, death_rune: 1 }],
    ['Tidal Lance', 48, { water_rune: 4, air_rune: 2, death_rune: 1 }], ['Quake Lance', 54, { earth_rune: 4, air_rune: 2, death_rune: 1 }], ['Inferno Lance', 60, { fire_rune: 5, air_rune: 3, death_rune: 1 }],
    ['Blood Rite', 70, { blood_rune: 2, death_rune: 2 }], ['Soul Rend', 78, { soul_rune: 2, blood_rune: 2 }], ['Astral Nova', 86, { astral_rune: 3, soul_rune: 2 }],
    ['Void Collapse', 94, { void_rune: 3, astral_rune: 2 }], ['Celestial Judgement', 105, { celestial_rune: 3, void_rune: 2 }]];
  R.spells = SPELLS.map(([name, level, runes], i) => ({ id: slug(name), name, level, runes, maxHit: Math.round(20 + level * 3.2 + level * level * 0.07), element: ['air', 'water', 'earth', 'fire'][i % 4] }));

  // ------------------------------------------------------------- SLAYER (task-based, combat page)
  R.skill({ id: 'slayer', name: 'Slayer', group: 'Combat', kind: 'combat', type: 'combat', bg: 'bg-arena', page: 'slayer', desc: 'Take hunt contracts from the Brinwick Huntmaster. Kills on task give Slayer XP and Slayer coins, and unlock Slayer-only areas.' });
  SK = 'slayer';
  I('Slayer Coins', 'coin2', '#a02a3a', '#e9e2d0', 0, { cat: 'Currency', desc: 'Earned from Slayer tasks. Spend them in the Slayer shop.' });

  // ------------------------------------------------------------- THIEVING
  SK = 'thieving';
  R.skill({ id: 'thieving', name: 'Thieving', group: 'Utility', kind: 'chance', layout: 'cards', bg: 'bg-town', verb: 'Pickpocket', noun: 'target',
    desc: 'Pickpocket the folk of Velmor for coins, seeds, runes and stolen goods. Failing stuns you briefly.', cats: ['Brinwick Village', 'Mosswater Hamlet', 'Saltmarsh Docks', 'Hollowpine Camp', 'Velmor City', 'Cindercrag Mines', 'Bandit Hideout', 'Frostfjord Harbour', 'High Court', 'Shadow Market', 'Starfall Observatory'] });
  I('Coin Pouch', 'pouch', '#6a4a2a', null, 0, { cat: 'Openables', type: 'open', open: { gold: [20, 150] }, desc: 'Jingles nicely.' });
  I('Velvet Purse', 'pouch', '#6a2a5a', '#c9a24a', 0, { cat: 'Openables', type: 'open', open: { gold: [300, 1500] }, desc: 'A noble\'s purse.' });
  [['Silk Scarf', 'cloth', '#d6304a', 40], ['Forged Papers', 'scroll', '#e9d9b0', 80], ['Sealed Letter', 'scroll', '#c9a24a', 60], ['Signet Ring', 'ring', '#f2c443', 400], ['Guild Key', 'key', '#c9a24a', 250],
    ['Lockpick Set', 'key', '#8e98a3', 120], ['Pocket Watch', 'coin2', '#c9a24a', 600], ['Jewelled Brooch', 'amulet', '#d6304a', 1200], ['Ducal Seal', 'coin2', '#6a2a5a', 2500], ['Spellbook Page', 'scroll', '#8a5cf0', 1800]]
    .forEach(([n, ic, c, s]) => I(n, ic, c, null, s, { cat: 'Stolen Goods', desc: 'Stolen goods. Sell them or keep them for your collection.' }));
  // Each target is named for what it carries and drops a pool of themed goods, plus gold.
  // [id kept from older saves or null, name, level, area, colour, gold range, loot [item, qty, chance],
  //  unique rare (name, icon, colours, mods) or null]
  const NPCS = [
    // Brinwick Village
    ['brinwick_farmhand', 'Seed Farmer', 1, 'Brinwick Village', '#7a8a3a', [1, 12], [['potato_seed', 3, 0.15], ['onion_seed', 2, 0.1], ['cabbage_seed', 2, 0.06], ['flax_seed', 2, 0.06], ['potato', 3, 0.08], ['compost', 1, 0.04], ['coin_pouch', 1, 0.01]],
      ['Weathered Seed Pouch', 'pouch', '#8a6a3a', '#6fae4b', { 'yield:farming': 4, 'growth:farming': 3 }]],
    ['fishwife', 'Fishmonger', 5, 'Brinwick Village', '#3a6a8a', [3, 18], [['raw_reedfin', 2, 0.15], ['raw_brook_trout', 2, 0.08], ['raw_mudskipper', 1, 0.06], ['kelp', 2, 0.06], ['spiral_shell', 1, 0.04], ['coin_pouch', 1, 0.02]],
      ['Fishmonger\'s Scale Charm', 'charm', '#5a9ac0', '#d8eef4', { 'double:fishing': 3, 'xp:fishing': 2 }]],
    [null, 'Village Miller', 7, 'Brinwick Village', '#d8ccb8', [4, 20], [['potato', 2, 0.1], ['sweetcorn', 2, 0.08], ['flax', 2, 0.08], ['sweetcorn_seed', 1, 0.05], ['bone_meal', 2, 0.04], ['coin_pouch', 1, 0.02]],
      ['Millstone Pendant', 'amulet', '#a8a098', '#e9e2d0', { 'xp:farming': 3, 'speed:cooking': 2 }]],
    ['market_trader', 'Greengrocer', 13, 'Brinwick Village', '#a0482a', [8, 35], [['cabbage', 2, 0.1], ['tomato', 2, 0.08], ['carrot', 2, 0.06], ['strawberry', 2, 0.04], ['tomato_seed', 2, 0.05], ['carrot_seed', 1, 0.03], ['coin_pouch', 1, 0.05]],
      ['Greengrocer\'s Ladle', 'spoon', '#c9a24a', '#8a6a3a', { 'double:cooking': 3, 'preserve:cooking': 2 }]],
    ['town_crier', 'Village Scribe', 25, 'Brinwick Village', '#c9a24a', [12, 50], [['sealed_letter', 1, 0.08], ['forged_papers', 1, 0.03], ['vial', 2, 0.06], ['linen_cloth', 1, 0.05], ['lens', 1, 0.01], ['spellbook_page', 1, 0.002], ['coin_pouch', 1, 0.04]],
      ['Scribe\'s Silver Quill', 'feather', '#d8dde6', '#8a5cf0', { 'xp:enchanting': 3, 'preserve:enchanting': 2 }]],
    // Mosswater Hamlet
    ['peat_cutter', 'Willow Lumberjack', 4, 'Mosswater Hamlet', '#5a4a2a', [2, 14], [['pale_birch_log', 3, 0.15], ['mirewillow_log', 2, 0.08], ['mirewillow_bark', 1, 0.05], ['pale_birch_sap', 1, 0.04], ['pale_birch_seed', 1, 0.01], ['bird_nest', 1, 0.01], ['coin_pouch', 1, 0.01]],
      ['Lumberjack\'s Whetstone', 'stone', '#8e98a3', '#c9d2dc', { 'speed:woodcutting': 2, 'double:woodcutting': 2 }]],
    [null, 'Bog Herbalist', 11, 'Mosswater Hamlet', '#5a8a5a', [5, 26], [['brightleaf', 2, 0.12], ['marshwort', 2, 0.08], ['thistlebloom', 1, 0.05], ['brightleaf_seed', 1, 0.04], ['marshwort_seed', 1, 0.03], ['vial', 2, 0.08]],
      ['Herbalist\'s Pestle', 'misc', '#7a8a6a', '#c9d8a0', { 'preserve:herblore': 3, 'xp:herblore': 2 }]],
    [null, 'Eel Trapper', 15, 'Mosswater Hamlet', '#3a5a4a', [7, 30], [['raw_mire_eel', 2, 0.12], ['raw_spotted_carp', 2, 0.06], ['raw_glass_minnow', 2, 0.06], ['kelp', 2, 0.05], ['rope', 1, 0.04], ['coin_pouch', 1, 0.03]],
      ['Eel-Skin Gloves', 'gloves', '#3a5a4a', '#8ac0a0', { 'speed:fishing': 2, 'rare:fishing': 10 }]],
    [null, 'Mire Smuggler', 19, 'Mosswater Hamlet', '#4a3a2a', [10, 40], [['forged_papers', 1, 0.04], ['silk_scarf', 1, 0.04], ['sealed_letter', 1, 0.03], ['saltpeter', 2, 0.03], ['lockpick_set', 1, 0.01], ['coin_pouch', 1, 0.06]],
      ['Smuggler\'s False-Bottom Bag', 'pouch', '#4a3a2a', '#c9a24a', { 'success:thieving': 2, 'gold:thieving': 5 }]],
    // Saltmarsh Docks
    ['drunken_sailor', 'Rope-Coiling Deckhand', 9, 'Saltmarsh Docks', '#2a4a6a', [5, 25], [['rope', 1, 0.08], ['linen_cloth', 1, 0.06], ['kelp', 2, 0.06], ['spiral_shell', 1, 0.04], ['sea_glass', 1, 0.02], ['coin_pouch', 1, 0.03]],
      ['Sailor\'s Knotted Cord', 'string', '#c9b48a', '#3a6a8a', { 'speed:sailing': 2, 'xp:sailing': 2 }]],
    ['saltmarsh_dockhand', 'Catch Unloader', 21, 'Saltmarsh Docks', '#3a5f8a', [10, 40], [['raw_moonpike', 2, 0.1], ['raw_lily_snapper', 1, 0.06], ['raw_saltmarsh_mackerel', 1, 0.04], ['rope', 1, 0.04], ['sealed_letter', 1, 0.02], ['sunken_chest', 1, 0.003]],
      ['Unloader\'s Cargo Hook', 'rod', '#6a7686', '#c9a24a', { 'double:sailing': 3, 'rare:sailing': 10 }]],
    [null, 'Net Mender', 24, 'Saltmarsh Docks', '#6a8aa0', [11, 45], [['raw_saltmarsh_mackerel', 2, 0.12], ['raw_tidecrab', 1, 0.05], ['rope', 2, 0.06], ['kelp', 3, 0.06], ['spiral_shell', 1, 0.04], ['pearl', 1, 0.01]],
      ['Net Mender\'s Needle', 'nail', '#d8dde6', '#6a8aa0', { 'xp:crafting': 3, 'speed:crafting': 2 }]],
    [null, 'Harbour Master', 36, 'Saltmarsh Docks', '#1d3f6a', [22, 85], [['sealed_letter', 1, 0.08], ['pirate_doubloon', 1, 0.02], ['navigators_chart', 1, 0.01], ['treasure_map', 1, 0.004], ['pirate_cache', 1, 0.003], ['coin_pouch', 1, 0.08]],
      ['Harbour Master\'s Spyglass', 'lens', '#c9a24a', '#3a6a8a', { 'rare:sailing': 15, 'speed:sailing': 2 }]],
    [null, 'Spice Trader', 63, 'Saltmarsh Docks', '#e0602a', [70, 240], [['peppercorn', 3, 0.1], ['sunspice', 2, 0.08], ['cinnamon_bark', 2, 0.06], ['tea_leaves', 2, 0.05], ['cocoa_beans', 2, 0.04], ['exotic_silk', 1, 0.02]],
      ['Spice Trader\'s Grinder', 'spice', '#8a4a2a', '#e0602a', { 'double:cooking': 3, 'xp:cooking': 3 }]],
    // Hollowpine Camp
    ['camp_woodcutter', 'Pine Lumberjack', 12, 'Hollowpine Camp', '#7a5a3a', [6, 28], [['thornpine_log', 2, 0.12], ['duskoak_log', 2, 0.08], ['thornpine_bark', 1, 0.05], ['thornpine_sap', 1, 0.04], ['thornpine_seed', 1, 0.01], ['bird_nest', 1, 0.01]],
      ['Lumberjack\'s Flannel', 'cloth', '#c2404f', '#2a2a2a', { 'xp:woodcutting': 3, 'rare:woodcutting': 15 }]],
    [null, 'Fur Trapper', 18, 'Hollowpine Camp', '#8a6a4a', [9, 36], [['raw_rabbit', 2, 0.1], ['feather', 6, 0.1], ['boar_hide', 1, 0.08], ['rabbit_fur', 1, 0.08], ['wolf_hide', 1, 0.05], ['fox_fur', 1, 0.05]],
      ['Trapper\'s Snare Wire', 'string', '#8e98a3', '#5a4a2a', { 'success:hunting': 3, 'double:hunting': 2 }]],
    ['ranger_scout', 'Bowyer Scout', 27, 'Hollowpine Camp', '#3a6a3a', [13, 55], [['feather', 10, 0.12], ['arrow_shaft', 15, 0.1], ['bowstring', 2, 0.08], ['headless_arrow', 10, 0.05], ['iron_arrows', 10, 0.04], ['lockpick_set', 1, 0.01]],
      ['Fletcher\'s Bracer', 'gloves', '#7a5a3a', '#3fae4b', { 'speed:fletching': 3, 'double:fletching': 2 }]],
    [null, 'Hermit Druid', 34, 'Hollowpine Camp', '#4a8a4a', [18, 70], [['nature_rune', 4, 0.1], ['field_cap', 2, 0.06], ['puffball', 1, 0.04], ['thistlebloom_seed', 1, 0.04], ['emberroot_seed', 1, 0.02], ['moonmoss', 1, 0.02]],
      ['Druid\'s Mossy Totem', 'idol', '#5a8a4a', '#c9d8a0', { 'double:foraging': 3, 'growth:farming': 4 }]],
    // Velmor City
    [null, 'Apprentice Mage', 17, 'Velmor City', '#5a3a8a', [6, 30], [['air_rune', 10, 0.2], ['mind_rune', 10, 0.2], ['water_rune', 6, 0.1], ['earth_rune', 6, 0.08], ['plain_essence', 5, 0.08], ['spellbook_page', 1, 0.002]],
      ['Apprentice\'s Focus Stone', 'orb', '#8a5cf0', '#d8c8ff', { 'xp:runecrafting': 3, 'double:runecrafting': 2 }]],
    ['travelling_bard', 'Silk Weaver', 29, 'Velmor City', '#3fae4b', [15, 60], [['linen_cloth', 2, 0.1], ['cotton_boll', 3, 0.06], ['cotton_cloth', 1, 0.06], ['bowstring', 2, 0.05], ['silk_scarf', 1, 0.04], ['silk_cloth', 1, 0.03]],
      ['Weaver\'s Golden Shuttle', 'misc', '#c9a24a', '#e9e2d0', { 'preserve:crafting': 3, 'double:crafting': 2 }]],
    ['city_watchman', 'Smithy Apprentice', 33, 'Velmor City', '#4a5a6a', [20, 80], [['bronze_bar', 2, 0.1], ['iron_bar', 1, 0.08], ['coal', 3, 0.06], ['bronze_nails', 15, 0.06], ['iron_nails', 10, 0.06], ['steel_dagger', 1, 0.01]],
      ['Apprentice\'s Tongs', 'misc', '#5a5f6a', '#c9d2dc', { 'preserve:smithing': 3, 'speed:smithing': 2 }]],
    [null, 'Gem Merchant', 38, 'Velmor City', '#d6304a', [25, 90], [['rough_amber', 1, 0.06], ['rough_jade', 1, 0.05], ['rough_topaz', 1, 0.04], ['rough_sapphire', 1, 0.02], ['cut_jade', 1, 0.02], ['coin_pouch', 1, 0.05]],
      ['Merchant\'s Appraising Glass', 'lens', '#c9a24a', '#d6304a', { 'double:jewelcrafting': 3, 'xp:jewelcrafting': 3 }]],
    [null, 'Guild Banker', 43, 'Velmor City', '#c9a24a', [40, 150], [['coin_pouch', 2, 0.08], ['silver_bar', 1, 0.05], ['gold_bar', 1, 0.04], ['guild_key', 1, 0.02], ['pocket_watch', 1, 0.005], ['velvet_purse', 1, 0.005]],
      ['Banker\'s Ledger', 'scroll', '#6a2a3a', '#c9a24a', { 'gold:thieving': 8, 'success:thieving': 2 }]],
    [null, 'Temple Acolyte', 48, 'Velmor City', '#e9e2d0', [30, 110], [['bones', 3, 0.1], ['law_rune', 5, 0.08], ['body_rune', 6, 0.06], ['ashes', 3, 0.06], ['big_bones', 1, 0.05], ['vial', 2, 0.05]],
      ['Acolyte\'s Prayer Beads', 'amulet', '#e9e2d0', '#8a6a3a', { 'xp:prayer': 3, prayerSave: 2 }]],
    // Cindercrag Mines
    [null, 'Tunnel Miner', 31, 'Cindercrag Mines', '#6a5a4a', [15, 60], [['copper_ore', 3, 0.1], ['tin_ore', 3, 0.1], ['iron_ore', 3, 0.1], ['coal', 3, 0.08], ['rough_amber', 1, 0.02], ['small_geode', 1, 0.01]],
      ['Miner\'s Lucky Lamp', 'lantern', '#c9a24a', '#ffd76a', { 'speed:mining': 2, 'rare:mining': 15 }]],
    [null, 'Mine Foreman', 41, 'Cindercrag Mines', '#8a6a3a', [30, 110], [['coal', 4, 0.08], ['silver_ore', 2, 0.08], ['gold_ore', 2, 0.06], ['cobalt_ore', 1, 0.05], ['sealed_letter', 1, 0.03], ['coin_pouch', 1, 0.06]],
      ['Foreman\'s Hard Hat', 'helmet', '#e0a02a', '#6a5a4a', { 'double:mining': 3, 'xp:mining': 2 }]],
    [null, 'Forge Smelter', 46, 'Cindercrag Mines', '#a0482a', [32, 120], [['iron_bar', 2, 0.1], ['coal', 4, 0.1], ['steel_bar', 1, 0.06], ['cobalt_bar', 1, 0.03], ['silver_bar', 1, 0.03], ['ember_shard', 1, 0.02]],
      ['Smelter\'s Bellows Charm', 'charm', '#a0482a', '#ffb05a', { 'double:smithing': 3, 'xp:smithing': 3 }]],
    [null, 'Ember Prospector', 52, 'Cindercrag Mines', '#e0602a', [45, 160], [['cobalt_ore', 2, 0.1], ['sulfur', 2, 0.06], ['verdite_ore', 1, 0.05], ['emberroot', 1, 0.03], ['rough_ruby', 1, 0.02], ['large_geode', 1, 0.01]],
      ['Prospector\'s Divining Rod', 'rod', '#8a6a3a', '#e0602a', { 'rare:mining': 20, 'xp:mining': 3 }]],
    // Bandit Hideout
    [null, 'Bandit Lookout', 39, 'Bandit Hideout', '#6a4a3a', [25, 95], [['bronze_arrows', 15, 0.1], ['coin_pouch', 1, 0.08], ['feather', 8, 0.06], ['iron_arrows', 10, 0.05], ['rope', 1, 0.04], ['lockpick_set', 1, 0.03]],
      ['Lookout\'s Tinderbox', 'chest', '#6a4a3a', '#ff9a3a', { 'xp:firemaking': 4, 'double:firemaking': 3 }]],
    [null, 'Bandit Fence', 50, 'Bandit Hideout', '#5a4a5a', [40, 150], [['silk_scarf', 1, 0.08], ['coin_pouch', 1, 0.06], ['forged_papers', 1, 0.05], ['sealed_letter', 1, 0.04], ['pocket_watch', 1, 0.01], ['signet_ring', 1, 0.008]],
      ['Fence\'s Hidden Pocket', 'pouch', '#5a4a5a', '#c9a24a', { 'gold:thieving': 10 }]],
    [null, 'Bandit Lieutenant', 53, 'Bandit Hideout', '#5a3a2a', [50, 170], [['coin_pouch', 2, 0.1], ['forged_papers', 1, 0.05], ['cobalt_arrows', 10, 0.05], ['wolf_leather', 1, 0.04], ['lockpick_set', 1, 0.02], ['duskiron_dagger', 1, 0.01]],
      ['@bandits_lucky_coin', 15000]],
    [null, 'Bandit Queen', 61, 'Bandit Hideout', '#8a2a4a', [65, 230], [['silk_scarf', 1, 0.06], ['gold_bar', 1, 0.04], ['velvet_purse', 1, 0.03], ['cut_sapphire', 1, 0.03], ['cut_ruby', 1, 0.02], ['jewelled_brooch', 1, 0.006]],
      ['Queen\'s Silent Slippers', 'boots', '#2a2232', '#8a2a4a', { 'success:thieving': 3, 'speed:thieving': 3 }]],
    // Frostfjord Harbour
    [null, 'Ice Fisher', 57, 'Frostfjord Harbour', '#9fd3e6', [50, 180], [['raw_frostcod', 2, 0.12], ['raw_icefin_salmon', 1, 0.06], ['frostberry', 2, 0.06], ['raw_glacier_crab', 1, 0.04], ['frostmint', 1, 0.04], ['coin_pouch', 1, 0.06]],
      ['Ice Fisher\'s Auger', 'rod', '#9fd3e6', '#5a7a9a', { 'speed:fishing': 3, 'double:fishing': 2 }]],
    [null, 'Fjord Fur Trader', 64, 'Frostfjord Harbour', '#d8eef4', [70, 240], [['bear_hide', 1, 0.08], ['stag_hide', 1, 0.08], ['fox_fur', 1, 0.05], ['lynx_pelt', 1, 0.04], ['bear_leather', 1, 0.03], ['velvet_purse', 1, 0.01]],
      ['Fur Trader\'s Skinning Knife', 'dagger', '#c9d2dc', '#6a4a2a', { 'preserve:leatherworking': 3, 'double:leatherworking': 3 }]],
    [null, 'Rune Carver', 70, 'Frostfjord Harbour', '#6a8ad6', [80, 280], [['death_rune', 4, 0.1], ['chaos_rune', 6, 0.08], ['law_rune', 4, 0.06], ['charged_essence', 5, 0.06], ['blood_rune', 2, 0.05], ['spellbook_page', 1, 0.008]],
      ['Rune Carver\'s Chisel', 'misc', '#6a8ad6', '#d8dde6', { 'double:runecrafting': 3, 'speed:runecrafting': 2 }]],
    [null, 'Jarl\'s Steward', 76, 'Frostfjord Harbour', '#c8d8f0', [110, 360], [['silver_bar', 2, 0.08], ['gold_bar', 1, 0.05], ['glacite_ore', 1, 0.04], ['whale_ivory', 1, 0.03], ['velvet_purse', 1, 0.03], ['signet_ring', 1, 0.01]],
      ['Steward\'s Frost Seal', 'coin2', '#c8d8f0', '#3a5a8a', { 'xp:sailing': 3, 'double:sailing': 2 }]],
    // High Court
    [null, 'Velmor Noble', 58, 'High Court', '#8a2a3a', [80, 260], [['silk_cloth', 1, 0.04], ['velvet_purse', 1, 0.02], ['signet_ring', 1, 0.02], ['cut_emerald', 1, 0.02], ['exotic_silk', 1, 0.01], ['pearl_ring', 1, 0.01]],
      ['Noble\'s Perfumed Kerchief', 'cloth', '#e9b0c8', '#8a2a3a', { 'success:thieving': 2, 'gold:thieving': 6 }]],
    [null, 'Court Wizard', 68, 'High Court', '#3a3ad6', [90, 300], [['death_rune', 5, 0.1], ['blood_rune', 3, 0.05], ['astral_rune', 3, 0.05], ['arcane_essence', 4, 0.05], ['glass_orb', 1, 0.03], ['spellbook_page', 1, 0.01]],
      ['Court Wizard\'s Enchanted Ink', 'vial', '#3a3ad6', '#8a5cf0', { 'double:enchanting': 3, 'xp:enchanting': 3 }]],
    [null, 'Royal Guard', 74, 'High Court', '#6a7686', [110, 360], [['coin_pouch', 2, 0.08], ['steel_bar', 2, 0.06], ['velmorite_bar', 1, 0.03], ['pocket_watch', 1, 0.02], ['velmorite_sword', 1, 0.005]],
      ['@kingsguard_signet', 60000]],
    [null, 'Grand Duke', 87, 'High Court', '#6a2a5a', [200, 600], [['velvet_purse', 1, 0.05], ['platinum_bar', 1, 0.03], ['exotic_silk', 1, 0.03], ['pocket_watch', 1, 0.02], ['cut_diamond', 1, 0.01], ['ducal_seal', 1, 0.01]],
      ['Duke\'s Gilded Snuffbox', 'chest', '#c9a24a', '#6a2a5a', { 'gold:thieving': 12, 'double:thieving': 2 }]],
    [null, 'Arch-Magister', 95, 'High Court', '#8a5cf0', [250, 750], [['astral_rune', 8, 0.1], ['soul_rune', 4, 0.06], ['void_rune', 3, 0.05], ['primal_essence', 3, 0.05], ['spellbook_page', 1, 0.03], ['star_essence', 1, 0.02]],
      ['Magister\'s Astral Orrery', 'orb', '#8fb0ff', '#c9a24a', { 'xp:astrology': 4, 'double:astrology': 3 }]],
    // Shadow Market
    [null, 'Master Jeweller', 80, 'Shadow Market', '#f2c443', [140, 420], [['platinum_bar', 1, 0.05], ['pearl', 1, 0.03], ['cut_diamond', 1, 0.02], ['cut_onyx', 1, 0.01], ['jewelled_brooch', 1, 0.01], ['diamond_ring', 1, 0.005]],
      ['Jeweller\'s Steady Hand', 'gloves', '#e9e2d0', '#f2c443', { 'preserve:jewelcrafting': 3, 'double:jewelcrafting': 3 }]],
    [null, 'Black Market Dealer', 84, 'Shadow Market', '#3a3a4a', [160, 480], [['forged_papers', 2, 0.1], ['quicksilver', 1, 0.03], ['exotic_silk', 1, 0.03], ['philosophers_salt', 1, 0.02], ['kraken_ink', 1, 0.02], ['ducal_seal', 1, 0.008]],
      ['Dealer\'s Alembic Flask', 'vial', '#3a3a4a', '#3fae4b', { 'double:alchemy': 3, 'preserve:alchemy': 3 }]],
    [null, 'Guild Assassin', 91, 'Shadow Market', '#2a2232', [200, 620], [['death_rune', 8, 0.1], ['lockpick_set', 1, 0.05], ['nightberry', 2, 0.05], ['bloodthorn', 1, 0.04], ['shadow_fang', 1, 0.02], ['shadow_hide', 1, 0.02]],
      ['Assassin\'s Shadow Step', 'boots', '#2a2232', '#6a5a8a', { 'speed:agility': 3, 'success:agility': 3 }]],
    [null, 'Smuggler King', 99, 'Shadow Market', '#4a2a2a', [280, 850], [['velvet_purse', 1, 0.06], ['pirate_doubloon', 2, 0.05], ['storm_pearl', 1, 0.02], ['comet_shard', 1, 0.01], ['pirate_cache', 1, 0.01], ['leviathan_hoard', 1, 0.001]],
      ['Smuggler King\'s Compass', 'compass', '#c9a24a', '#4a2a2a', { 'rare:sailing': 20, 'double:sailing': 3 }]],
    [null, 'Shadow Broker', 105, 'Shadow Market', '#2a2232', [400, 1200], [['velvet_purse', 1, 0.06], ['forged_papers', 2, 0.05], ['guild_key', 1, 0.03], ['ducal_seal', 1, 0.02], ['jewelled_brooch', 1, 0.01]],
      ['@shadow_cloak', 40000]],
    // Starfall Observatory
    [null, 'Stargazer', 82, 'Starfall Observatory', '#8fb0ff', [150, 450], [['stardust', 4, 0.12], ['astral_rune', 4, 0.08], ['glass_orb', 1, 0.03], ['starbloom', 1, 0.03], ['lens', 1, 0.02], ['spellbook_page', 1, 0.01]],
      ['Stargazer\'s Brass Sextant', 'compass', '#c9a24a', '#8fb0ff', { 'speed:astrology': 3, 'xp:astrology': 3 }]],
    [null, 'Celestial Archivist', 100, 'Starfall Observatory', '#c8d8ff', [300, 900], [['golden_stardust', 2, 0.08], ['celestial_rune', 3, 0.06], ['sealed_letter', 1, 0.05], ['starlit_sand', 1, 0.03], ['star_essence', 1, 0.02], ['celestial_shard', 1, 0.005]],
      ['Archivist\'s Star Chart', 'map', '#e9e2d0', '#3a3ad6', { 'rare:archaeology': 20, 'xp:archaeology': 4 }]],
    [null, 'High Astronomer', 110, 'Starfall Observatory', '#f0e6ff', [450, 1400], [['velvet_purse', 1, 0.08], ['starfruit', 2, 0.05], ['celestial_shard', 1, 0.03], ['starlily', 1, 0.03], ['comet_shard', 1, 0.02], ['rough_starstone', 1, 0.01]],
      ['Astronomer\'s Comet Lens', 'lens', '#f0e6ff', '#8fb0ff', { 'double:astrology': 4, 'rare:astrology': 25 }]],
  ];
  // Most common drops are materials other skills use, and their tier follows the target's level:
  // low-level targets carry low-tier materials, harder ones carry higher-tier materials.
  // Sellable stolen goods (purses, papers, seals) stay as uncommon finds. These replace the first lists above.
  const MATS = {
    'Village Scribe': [['linen_cloth', 2, 0.15], ['vial', 3, 0.1], ['cotton_cloth', 1, 0.08], ['sealed_letter', 1, 0.05], ['forged_papers', 1, 0.02], ['lens', 1, 0.01], ['spellbook_page', 1, 0.002]],
    'Mire Smuggler': [['salt', 3, 0.12], ['sulfur', 2, 0.08], ['rope', 1, 0.06], ['forged_papers', 1, 0.04], ['silk_scarf', 1, 0.03], ['coin_pouch', 1, 0.04]],
    'Harbour Master': [['thornpine_plank', 2, 0.12], ['steel_bar', 2, 0.1], ['rope', 3, 0.08], ['sealed_letter', 1, 0.05], ['coin_pouch', 1, 0.05], ['pirate_doubloon', 1, 0.02], ['navigators_chart', 1, 0.01], ['treasure_map', 1, 0.004]],
    'Gem Merchant': [['rough_sapphire', 1, 0.08], ['rough_emerald', 1, 0.06], ['rough_topaz', 1, 0.05], ['cut_topaz', 1, 0.04], ['rough_ruby', 1, 0.02], ['coin_pouch', 1, 0.05]],
    'Guild Banker': [['gold_bar', 1, 0.12], ['silver_bar', 2, 0.1], ['verdite_bar', 1, 0.06], ['coin_pouch', 2, 0.06], ['guild_key', 1, 0.02], ['pocket_watch', 1, 0.005], ['velvet_purse', 1, 0.005]],
    'Tunnel Miner': [['iron_ore', 3, 0.12], ['coal', 3, 0.1], ['silver_ore', 2, 0.08], ['cobalt_ore', 1, 0.05], ['rough_topaz', 1, 0.02], ['small_geode', 1, 0.01]],
    'Mine Foreman': [['verdite_ore', 2, 0.1], ['gold_ore', 2, 0.08], ['coal', 4, 0.08], ['silver_ore', 2, 0.05], ['coin_pouch', 1, 0.05], ['sealed_letter', 1, 0.03]],
    'Forge Smelter': [['cobalt_bar', 2, 0.1], ['verdite_bar', 1, 0.08], ['coal', 4, 0.1], ['steel_bar', 2, 0.06], ['ember_shard', 1, 0.02]],
    'Ember Prospector': [['dusk_ore', 2, 0.1], ['verdite_ore', 2, 0.08], ['sulfur', 2, 0.06], ['emberroot', 1, 0.04], ['rough_amethyst', 1, 0.03], ['large_geode', 1, 0.01]],
    'Bandit Lookout': [['verdite_arrows', 10, 0.12], ['cobalt_arrows', 10, 0.1], ['feather', 8, 0.08], ['rope', 2, 0.06], ['coin_pouch', 1, 0.05], ['lockpick_set', 1, 0.03]],
    'Bandit Fence': [['bear_leather', 1, 0.1], ['silk_cloth', 2, 0.08], ['cut_ruby', 1, 0.06], ['coin_pouch', 1, 0.05], ['silk_scarf', 1, 0.05], ['forged_papers', 1, 0.04], ['pocket_watch', 1, 0.01], ['signet_ring', 1, 0.008]],
    'Bandit Lieutenant': [['duskiron_bar', 2, 0.1], ['duskiron_arrows', 10, 0.08], ['drake_leather', 1, 0.06], ['coin_pouch', 2, 0.06], ['forged_papers', 1, 0.04], ['lockpick_set', 1, 0.02], ['duskiron_dagger', 1, 0.01]],
    'Bandit Queen': [['velmorite_bar', 1, 0.1], ['gold_bar', 1, 0.07], ['cut_amethyst', 1, 0.06], ['cut_diamond', 1, 0.04], ['velvet_purse', 1, 0.03], ['silk_scarf', 1, 0.03], ['jewelled_brooch', 1, 0.006]],
    'Fjord Fur Trader': [['drake_hide', 2, 0.1], ['bear_leather', 2, 0.08], ['drake_leather', 1, 0.06], ['lynx_pelt', 1, 0.04], ['basilisk_hide', 1, 0.02], ['velvet_purse', 1, 0.01]],
    'Rune Carver': [['blood_rune', 3, 0.1], ['soul_rune', 3, 0.08], ['death_rune', 4, 0.06], ['charged_essence', 5, 0.06], ['arcane_essence', 3, 0.04], ['spellbook_page', 1, 0.008]],
    "Jarl's Steward": [['glacite_bar', 1, 0.1], ['emberite_bar', 1, 0.08], ['platinum_bar', 1, 0.05], ['frostyew_plank', 2, 0.06], ['whale_ivory', 1, 0.03], ['velvet_purse', 1, 0.03], ['signet_ring', 1, 0.01]],
    'Velmor Noble': [['spellcloth_cloth', 2, 0.1], ['silk_cloth', 2, 0.08], ['cut_diamond', 1, 0.04], ['velvet_purse', 1, 0.03], ['signet_ring', 1, 0.02], ['exotic_silk', 1, 0.01]],
    'Royal Guard': [['velmorite_bar', 2, 0.1], ['emberite_bar', 1, 0.08], ['drake_leather', 1, 0.06], ['coin_pouch', 2, 0.05], ['pocket_watch', 1, 0.02], ['velmorite_sword', 1, 0.005]],
    'Master Jeweller': [['cut_moonstone', 1, 0.08], ['platinum_bar', 1, 0.06], ['cut_diamond', 1, 0.04], ['pearl', 1, 0.03], ['cut_onyx', 1, 0.02], ['jewelled_brooch', 1, 0.01], ['diamond_ring', 1, 0.005]],
    'Grand Duke': [['aetherium_bar', 1, 0.1], ['platinum_bar', 2, 0.08], ['cut_sunstone', 1, 0.05], ['velvet_purse', 1, 0.05], ['exotic_silk', 1, 0.04], ['pocket_watch', 1, 0.02], ['ducal_seal', 1, 0.01]],
    'Black Market Dealer': [['voidbloom', 2, 0.1], ['wyrmtongue', 2, 0.08], ['aetherium_ore', 2, 0.06], ['forged_papers', 2, 0.06], ['kraken_ink', 1, 0.04], ['exotic_silk', 1, 0.03], ['ducal_seal', 1, 0.008]],
    'Guild Assassin': [['void_rune', 4, 0.1], ['voidbloom', 1, 0.08], ['shadow_hide', 1, 0.06], ['nightberry', 2, 0.05], ['lockpick_set', 1, 0.04], ['shadow_fang', 1, 0.02]],
    'Smuggler King': [['voidsteel_bar', 1, 0.1], ['void_ore', 2, 0.08], ['aether_cedar_log', 2, 0.06], ['pirate_doubloon', 2, 0.05], ['velvet_purse', 1, 0.05], ['storm_pearl', 1, 0.02], ['comet_shard', 1, 0.01], ['pirate_cache', 1, 0.01], ['leviathan_hoard', 1, 0.001]],
    'Shadow Broker': [['celestine_bar', 1, 0.1], ['celestine_ore', 1, 0.08], ['starmetal_bar', 1, 0.06], ['crownleaf', 1, 0.05], ['velvet_purse', 1, 0.05], ['forged_papers', 1, 0.04], ['guild_key', 1, 0.03], ['ducal_seal', 1, 0.02], ['jewelled_brooch', 1, 0.01]],
    'Celestial Archivist': [['celestial_rune', 3, 0.1], ['golden_stardust', 2, 0.08], ['star_essence', 1, 0.04], ['starlit_sand', 1, 0.03], ['sealed_letter', 1, 0.03], ['celestial_shard', 1, 0.005]],
    'High Astronomer': [['celestial_rune', 4, 0.1], ['starfruit', 2, 0.08], ['celestial_shard', 1, 0.06], ['starlily', 1, 0.05], ['velvet_purse', 1, 0.03], ['comet_shard', 1, 0.02], ['rough_starstone', 1, 0.01]],
  };
  R.thievingUniques = [];
  NPCS.forEach(([oldId, name, lvl, cat, c, gold, drops, uniq]) => {
    const rare = [];
    if (uniq && uniq[0][0] === '@') rare.push({ item: uniq[0].slice(1), chance: 1 / uniq[1] }); // one of the older Thieving rares
    else if (uniq) {
      const [un, ic, c1, c2, mods] = uniq;
      const iid = I(un, ic, c1, c2, 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods }, desc: '', thievingFrom: name });
      R.thievingUniques.push(iid);
      // one in a few thousand at low level, one in tens of thousands at the top
      rare.push({ item: iid, chance: 1 / Math.round(4000 + lvl * 250) });
    }
    R.action('thieving', { id: oldId || slug(name), name, cat, level: lvl, time: 3, success: 0.6, stun: 3000, gold,
      table: null, outputs: [], loot: (MATS[name] || drops).filter(d => d[1] > 0).map(d => ({ item: d[0], qty: d[1], chance: d[2] })), art: { type: 'npc', color: c },
      xp: Math.round(6 + lvl * 1.25), rare, pick: true });
  });
  I('Bandit\'s Lucky Coin', 'coin2', '#f2c443', '#2a2a2a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'success:thieving': 4, 'gold:thieving': 10 } }, desc: 'Passive: +4% Thieving success, +10% Thieving gold.' });
  I('Shadow Cloak', 'cape', '#2a2232', '#6a5a8a', 0, { cat: 'Rare', rare: true, equip: { slot: 'cape', stats: { def: 20, rdef: 20, mdef: 20 }, req: { thieving: 50 }, mods: { 'success:thieving': 5, 'speed:thieving': 5 } }, desc: 'Cape: +5% Thieving success and speed.' });
  I('Kingsguard Signet', 'ring', '#ffd76a', '#8a2a3a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'gold:all': 10, 'success:thieving': 5 } }, desc: 'Chase item. Passive: +10% gold from every source, +5% Thieving success.' });

  // ------------------------------------------------------------- AGILITY
  SK = 'agility';
  R.skill({ id: 'agility', name: 'Agility', group: 'Utility', kind: 'chance', layout: 'cards', bg: 'bg-forest', verb: 'Run', noun: 'course', page: 'upgrades',
    desc: 'Run courses for XP and coins, and build obstacles that grant permanent bonuses across Velmor.', cats: ['Courses'] });
  I('Agility Token', 'coin2', '#3fae4b', '#e9e2d0', 25, { cat: 'Currency', desc: 'Found on agility courses. Used to build obstacles.' });
  [['Brinwick Rooftops', 1], ['Mosswater Logs', 10], ['Hollowpine Canopy', 20], ['Saltmarsh Docks', 30], ['Cindercrag Cliffs', 40], ['Frostfjord Glacier', 50], ['Sunken Spires', 60],
    ['Throne Ramparts', 70], ['Sky Bridges', 80], ['Starfall Peaks', 90], ['Celestial Steps', 105]].forEach(([name, lvl], i) =>
    R.action('agility', { id: slug(name), name, cat: 'Courses', level: lvl, time: tm(lvl, 6, 0.06), success: 0.7, stun: 2000, gold: [lvl * 2, lvl * 5 + 10],
      outputs: [], loot: [{ item: 'agility_token', qty: 1 + Math.floor(i / 3), chance: 0.25 }], art: { type: 'course', color: R.TIER_COLORS[i] },
      rare: [{ item: 'featherlight_boots', chance: 1 / 25000 }] }));
  I('Featherlight Boots', 'boots', '#e6e2d8', '#3fae4b', 0, { cat: 'Rare', rare: true, equip: { slot: 'boots', stats: { def: 10, rdef: 12, mdef: 10 }, req: { agility: 40 }, mods: { 'speed:agility': 5, 'speed:all': 1 } }, desc: 'Boots: Agility 5% faster, every skill 1% faster.' });
  const OBST = [['Balance Beam', { 'speed:all': 1 }], ['Rope Swing', { 'xp:agility': 5 }], ['Stepping Stones', { 'success:thieving': 3 }], ['Climbing Wall', { 'speed:mining': 3, 'speed:woodcutting': 3 }],
    ['Monkey Bars', { 'xp:all': 1 }], ['Zip Line', { 'speed:fishing': 3, 'speed:hunting': 3 }], ['Pit Jump', { dr: 2 }], ['Tightrope', { combatAcc: 3 }], ['Log Roll', { 'double:woodcutting': 3 }],
    ['Cargo Net', { 'speed:sailing': 4 }], ['Water Crossing', { 'double:fishing': 3 }], ['Fire Hoops', { 'xp:firemaking': 6 }], ['Spike Run', { meleeDmg: 3, rangedDmg: 3, magicDmg: 3 }],
    ['Wall Run', { 'speed:all': 1 }], ['Ledge Shimmy', { 'gold:all': 4 }], ['Glide Platform', { 'speed:archaeology': 4, 'speed:astrology': 4 }], ['Pendulum Blades', { hpRegen: 30 }],
    ['Cloud Leap', { 'xp:all': 1 }], ['Star Vault', { 'double:all': 1 }], ['Celestial Bound', { 'speed:all': 2, 'xp:all': 1 }]];
  OBST.forEach(([name, mods], i) => R.upgrade('agility', { id: slug(name), name, group: 'Obstacles', level: Math.min(110, 1 + i * 5),
    costs: { gold: Math.round(500 * Math.pow(1.45, i)), items: { agility_token: 5 + i * 5, [R.TREES[Math.min(13, Math.floor(i * 0.7))].id + '_plank']: 10 + i * 4, rope: 2 + i } }, mods, xp: 100 + i * 150 }));

  // ------------------------------------------------------------- SAILING
  SK = 'sailing';
  R.skill({ id: 'sailing', name: 'Sailing', group: 'Utility', kind: 'gather', layout: 'cards', bg: 'bg-water', verb: 'Set Sail', noun: 'voyage', page: 'upgrades',
    desc: 'Sail voyages to distant shores for exotic goods, treasure and rare materials. Upgrade your ship to reach further waters.', cats: ['Voyages'] });
  const GOODS = [['Sunspice', 'spice', '#ff9a3a', 30], ['Peppercorn', 'seed', '#2a2a2a', 20], ['Cinnamon Bark', 'bark', '#a0602a', 35], ['Exotic Silk', 'cloth', '#d6304a', 120], ['Whale Ivory', 'horn', '#f6f0e0', 200],
    ['Coconut', 'fruit', '#8a5a3a', 15], ['Cocoa Beans', 'seed', '#5a3a2a', 40], ['Tea Leaves', 'herb', '#3a6a3a', 30], ['Indigo Dye', 'vialc', '#3a3a9a', 60], ['Crimson Dye', 'vialc', '#a01a2a', 60],
    ['Sea Silk', 'cloth', '#3fd6b0', 220], ['Pirate Doubloon', 'coin2', '#f2c443', 300], ['Ship in a Bottle', 'vial', '#8ad6e6', 500], ['Navigator\'s Chart', 'scroll', '#e9d9b0', 350],
    ['Mermaid Scale', 'shell', '#3fd6b0', 700], ['Storm Pearl', 'pearl', '#6a8aff', 900], ['Leviathan Tooth', 'claw', '#e6e2d8', 1200], ['Spirit Coral', 'crystal', '#c8a8ff', 1000],
    ['Starlit Sand', 'stone', '#e6e0ff', 1500], ['Comet Shard', 'crystal', '#6ab0ff', 2500], ['Ironwood Log', 'log', '#4a3a2a', 180]];
  GOODS.forEach(([n, ic, c, s]) => I(n, ic, c, null, s, { cat: 'Exotic Goods', desc: 'Exotic goods from distant shores.' }));
  I('Treasure Map', 'map', '#e9d9b0', '#a02a2a', 0, { cat: 'Openables', type: 'open', open: { gold: [2000, 9000], table: [{ item: 'pirate_doubloon', qty: [2, 6], weight: 20 }, { item: 'rough_diamond', qty: [1, 1], weight: 6 }, { item: 'storm_pearl', qty: [1, 1], weight: 6 }] }, desc: 'X marks the spot.' });
  I('Exotic Fruit Crate', 'chest', '#a0602a', '#3fae4b', 0, { cat: 'Openables', type: 'open', open: { table: [{ item: 'coconut', qty: [3, 8], weight: 20 }, { item: 'starfruit', qty: [1, 3], weight: 5 }, { item: 'sunpeach_sapling', qty: [1, 1], weight: 3 }, { item: 'starapple_sapling', qty: [1, 1], weight: 1 }] } });
  const g = id => slug(id);
  const VOY = [['Coastal Run', 1, 0, ['coconut', 'kelp', 'spiral_shell', 'peppercorn']], ['Fishing Banks', 8, 0, ['raw_lake_bream', 'raw_sand_flounder', 'kelp', 'pearl']],
    ['Saltmarsh Trade Route', 15, 1, ['peppercorn', 'tea_leaves', 'cinnamon_bark', 'exotic_fruit_crate']], ['Isle of Gulls', 22, 1, ['feather', 'bird_egg', 'coconut', 'storm_feather']],
    ['Amber Archipelago', 30, 2, ['rough_amber', 'amberdrop_resin', 'sunspice', 'cocoa_beans']], ['Spice Coast', 38, 2, ['sunspice', 'cinnamon_bark', 'indigo_dye', 'crimson_dye', 'exotic_silk']],
    ['Frostfjord Passage', 46, 3, ['raw_frostcod', 'whale_ivory', 'glacite_ore', 'navigators_chart']], ['Pirate Haven', 54, 3, ['pirate_doubloon', 'treasure_map', 'ship_in_a_bottle', 'exotic_silk']],
    ['Sunken City Salvage', 62, 4, ['coral_fragment', 'mermaid_scale', 'sea_silk', 'drowned_bones']], ['Abyssal Crossing', 72, 4, ['kraken_ink', 'storm_pearl', 'leviathan_tooth', 'ambergris']],
    ['Leviathan Grounds', 82, 5, ['leviathan_tooth', 'whale_ivory', 'spirit_coral', 'black_pearl']], ['Edge of the World', 95, 5, ['ironwood_log', 'spirit_coral', 'comet_shard', 'treasure_map']],
    ['Starlit Voyage', 108, 6, ['starlit_sand', 'comet_shard', 'celestial_shard', 'raw_starfin']]];
  VOY.forEach(([name, lvl, hull, loot], i) => R.action('sailing', { id: g(name), name, cat: 'Voyages', level: lvl, time: tm(lvl, 15, 0.35), needUpgrade: hull ? 'hull_' + hull : null,
    table: loot.map((it, k) => ({ item: it, qty: [1, 2 + Math.floor(i / 3)], weight: 10 - k * 2 })), gold: [lvl * 10, lvl * 30], art: { type: 'ship', color: R.TIER_COLORS[i % 13] },
    rare: [{ item: 'captains_spyglass', chance: 1 / 4000 }, { item: 'compass_of_the_endless_sea', chance: 1 / 60000 }] }));
  I('Captain\'s Spyglass', 'lens', '#c9a24a', '#3a6a8a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:sailing': 5, 'rare:sailing': 25 } }, desc: 'Passive: Sailing 5% faster, +25% Sailing rare chance.' });
  I('Compass of the Endless Sea', 'compass', '#ffd76a', '#3fd6b0', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:sailing': 8, 'double:sailing': 8, 'gold:all': 5 } }, desc: 'Chase item. Passive: Sailing 8% faster, +8% double cargo, +5% gold.' });
  [1, 2, 3, 4, 5, 6].forEach(t => R.upgrade('sailing', { id: 'hull_' + t, name: `Hull ${['I', 'II', 'III', 'IV', 'V', 'VI'][t - 1]}`, group: 'Hull', level: Math.min(110, t * 14), requires: t > 1 ? 'hull_' + (t - 1) : null,
    costs: { gold: 2000 * t * t, items: { [R.TREES[Math.min(13, t * 2)].id + '_plank']: 40 * t, [R.METALS[Math.min(12, t * 2)].id + '_nails']: 60 * t, rope: 10 * t } }, mods: {}, xp: 400 * t, desc: 'Unlocks further voyages.' }));
  [1, 2, 3, 4].forEach(t => R.upgrade('sailing', { id: 'sails_' + t, name: `Sails ${['I', 'II', 'III', 'IV'][t - 1]}`, group: 'Sails', level: Math.min(110, 10 + t * 20), requires: t > 1 ? 'sails_' + (t - 1) : null,
    costs: { gold: 1500 * t * t, items: { [R.CLOTHS[Math.min(7, t)].cloth]: 20 * t, rope: 15 * t } }, mods: { 'speed:sailing': 5 }, xp: 300 * t }));
  [1, 2, 3].forEach(t => R.upgrade('sailing', { id: 'cargo_' + t, name: `Cargo Hold ${['I', 'II', 'III'][t - 1]}`, group: 'Cargo', level: 20 + t * 25, requires: t > 1 ? 'cargo_' + (t - 1) : null,
    costs: { gold: 3000 * t * t, items: { [R.TREES[3 + t * 3].id + '_plank']: 50 * t, [R.METALS[2 + t * 3].id + '_bar']: 20 * t } }, mods: { 'double:sailing': 5 }, xp: 500 * t }));
  R.upgrade('sailing', { id: 'crows_nest', name: 'Crow\'s Nest', group: 'Rigging', level: 40, costs: { gold: 20000, items: { lens: 2, frostyew_plank: 40, rope: 30 } }, mods: { 'rare:sailing': 30 }, xp: 2000 });

  // descriptions for the Thieving uniques (written here, once every skill is registered)
  const nm = s => (R.skills[s] ? R.skills[s].name : s);
  const ML = { speed: (s, v) => `${nm(s)} ${v}% faster`, xp: (s, v) => `+${v}% ${nm(s)} XP`, double: (s, v) => `+${v}% chance to double ${nm(s)} output`,
    preserve: (s, v) => `+${v}% chance to preserve ${nm(s)} materials`, rare: (s, v) => `+${v}% ${nm(s)} rare find chance`, success: (s, v) => `+${v}% ${nm(s)} success`,
    gold: (s, v) => `+${v}% ${nm(s)} gold`, yield: (s, v) => `+${v}% Farming yield`, growth: (s, v) => `crops grow ${v}% faster`, prayerSave: (s, v) => `${v}% chance to save prayer points` };
  R.thievingUniques.forEach(id => {
    const it = R.items[id], mods = it.equip.mods;
    const skills = Array.from(new Set(Object.keys(mods).filter(k => k.includes(':')).map(k => k.split(':')[1]).filter(s => R.skills[s] && R.skills[s].group !== 'Combat')));
    const txt = Object.entries(mods).map(([k, v]) => { const [t, s] = k.split(':'); return ML[t] ? ML[t](s, v) : `${k} ${v}`; }).join(', ');
    it.desc = `Very rare find from the ${it.thievingFrom}. ${txt}. Equip in a passive slot${skills.length ? ` or in the ${skills.map(nm).join(' or ')} loadout` : ''}.`;
  });
})();
