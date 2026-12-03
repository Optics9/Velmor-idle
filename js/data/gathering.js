/* Velmor Idle - gathering skills content:
 * Mining, Woodcutting, Fishing, Foraging, Hunting, Archaeology, Astrology, Farming. */
(function () {
  'use strict';
  const { slug } = R;
  let SK = null; // skill whose items are being registered
  function I(name, icon, c1, c2, sell, extra) {
    return R.item(Object.assign({ name, icon, c1, c2, sell, skill: SK }, extra || {}));
  }
  const tm = (lvl, base, step) => +(base + lvl * step).toFixed(2);

  // =============================================================== MINING
  SK = 'mining';
  R.skill({ id: 'mining', name: 'Mining', group: 'Gathering', kind: 'gather', layout: 'cards', tool: 'pickaxe', bg: 'bg-cave', verb: 'Start Mining', noun: 'rock',
    desc: 'Mine ores, stone, gems, essence and crystals that feed Smithing, Jewelcrafting, Runecrafting, Crafting and Construction.',
    cats: ['Ores', 'Stone', 'Gems', 'Essence', 'Minerals', 'Crystals'] });
  const ORES = [
    ['copper', 'Copper Ore', '#d07a3a', 1], ['tin', 'Tin Ore', '#c8ccd2', 1], ['iron', 'Iron Ore', '#a86a4a', 10], ['silver', 'Silver Ore', '#e9eef6', 15],
    ['coal', 'Coal', '#26272b', 20], ['cobalt', 'Cobalt Ore', '#3a6fd6', 30], ['gold', 'Gold Ore', '#f2c443', 35], ['verdite', 'Verdite Ore', '#3fae6a', 40],
    ['dusk', 'Dusk Ore', '#6a5a8a', 50], ['velmorite', 'Velmorite Ore', '#2fbf9a', 60], ['platinum', 'Platinum Ore', '#dfe6ee', 65], ['emberite', 'Emberite Ore', '#e0602a', 70],
    ['glacite', 'Glacite Ore', '#9fd3e6', 78], ['aetherium', 'Aetherium Ore', '#c56cf0', 85], ['starmetal', 'Starmetal Ore', '#f2e27a', 92], ['void', 'Void Ore', '#4a3a6a', 99],
    ['celestine', 'Celestine Ore', '#e6f0ff', 108],
  ];
  const geodes = lvl => {
    const r = [{ item: 'small_geode', chance: 1 / 150 }];
    if (lvl >= 40) r.push({ item: 'large_geode', chance: 1 / 400 });
    if (lvl >= 70) r.push({ item: 'crystal_geode', chance: 1 / 600 });
    if (lvl >= 95) r.push({ item: 'ancient_geode', chance: 1 / 1500 });
    if (lvl >= 60) r.push({ item: 'meteorite_fragment', chance: 1 / 5000 });
    r.push({ item: 'ancient_pickaxe_head', chance: 1 / 20000 }, { item: 'dwarven_mining_charm', chance: 1 / 30000 }, { item: 'heart_of_the_mountain', chance: 1 / 250000 });
    return r;
  };
  ORES.forEach(([id, name, c, lvl]) => {
    const item = I(name, 'ore', c, null, Math.round(2 + lvl * lvl * 0.04), { id: id === 'coal' ? 'coal' : id + '_ore', cat: 'Ores', desc: `Raw ${name.toLowerCase()}. Smelt it at the forge.` });
    R.action('mining', { id, name, cat: 'Ores', level: lvl, time: tm(lvl, 3, 0.03), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c }, gem: true, rare: geodes(lvl) });
  });
  const STONES = [['Stone', '#8a8a86', 1], ['Clay', '#b47a5a', 5], ['Sand', '#e6d29a', 8], ['Limestone', '#d8d4c4', 14], ['Sandstone', '#d6a86a', 22], ['Granite', '#9a8a8a', 32],
    ['Slate', '#4a5560', 44], ['Marble', '#efeae0', 55], ['Basalt', '#3a3a3e', 68], ['Obsidian', '#1a1420', 80]];
  const FOSSILS = ['Fern Fossil', 'Spiral Shell Fossil', 'Trilobite Fossil', 'Raptor Claw Fossil', 'Amber Insect', 'Wyrm Skull Fossil'];
  STONES.forEach(([name, c, lvl]) => {
    const item = I(name, 'stone', c, null, Math.round(1 + lvl * 0.4), { cat: 'Stone', desc: `${name} for building, glassmaking and pottery.` });
    R.action('mining', { id: slug(name) + '_deposit', name, cat: 'Stone', level: lvl, time: tm(lvl, 2.6, 0.025), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c },
      rare: FOSSILS.map(f => ({ item: slug(f), chance: 1 / 900 })).concat(geodes(lvl)) });
  });
  R.GEMS.forEach(g => {
    const item = I('Rough ' + g.name, 'gem', g.c, null, Math.round(20 + g.level * g.level * 0.3), { id: g.rough, cat: 'Gems', desc: 'An uncut gemstone. Cut it with Jewelcrafting.' });
    R.action('mining', { id: g.id + '_vein', name: g.name + ' Vein', cat: 'Gems', level: Math.max(1, g.level + 3), time: tm(g.level, 4, 0.03), outputs: [{ item, qty: 1 }],
      art: { type: 'rock', color: g.c }, success: 0.75, rare: geodes(g.level) });
  });
  [['Plain Essence', '#cfd8e2', 1], ['Charged Essence', '#6ad6ff', 40], ['Arcane Essence', '#b46af0', 70], ['Primal Essence', '#ffe27a', 95]].forEach(([name, c, lvl]) => {
    const item = I(name, 'essence', c, null, Math.round(2 + lvl * 0.5), { cat: 'Essence', desc: 'Raw magical stone. Runecrafting binds it into runes.' });
    R.action('mining', { id: slug(name) + '_node', name, cat: 'Essence', level: lvl, time: tm(lvl, 2.4, 0.02), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c }, rare: geodes(lvl) });
  });
  [['Salt', '#f2f2f2', 12], ['Sulfur', '#e6d23a', 25], ['Saltpeter', '#e6e0cc', 38], ['Quartz', '#f0eef8', 48], ['Mica', '#c8b48a', 62], ['Graphite', '#3a3c40', 75]].forEach(([name, c, lvl]) => {
    const item = I(name, 'stone', c, null, Math.round(5 + lvl * 0.8), { cat: 'Minerals', desc: 'A useful mineral for Alchemy, Cooking and Smithing.' });
    R.action('mining', { id: slug(name) + '_seam', name, cat: 'Minerals', level: lvl, time: tm(lvl, 3, 0.03), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c },
      rare: FOSSILS.map(f => ({ item: slug(f), chance: 1 / 700 })).concat(geodes(lvl)) });
  });
  [['Clear Crystal', '#e6f4ff', 52], ['Rose Crystal', '#f0a8c8', 63], ['Smoky Crystal', '#6a6470', 73], ['Azure Crystal', '#5ab4ff', 83], ['Prism Crystal', '#f6e6ff', 94], ['Void Crystal', '#5a2a8a', 105]].forEach(([name, c, lvl]) => {
    const item = I(name, 'crystal', c, null, Math.round(30 + lvl * 2), { cat: 'Crystals', desc: 'A focusing crystal used by Enchanting, Magic and Summoning.' });
    R.action('mining', { id: slug(name) + '_formation', name, cat: 'Crystals', level: lvl, time: tm(lvl, 4.5, 0.03), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c }, rare: geodes(lvl) });
  });
  FOSSILS.forEach((f, i) => I(f, 'fossil', ['#a8946a', '#c8b48a', '#8a7a5a', '#d8c8a8', '#e7a33a', '#b4a48a'][i], null, 150 + i * 60, { cat: 'Fossils', rare: true, desc: 'A preserved remnant of ancient Velmor. Archaeologists and alchemists prize them.' }));
  const gemTable = (min, max) => R.GEMS.slice(min, max).map((g, i) => ({ item: g.rough, qty: [1, 2], weight: (max - min - i) * 3 }));
  I('Small Geode', 'geode', '#8a8a8a', '#6ad6ff', 0, { cat: 'Openables', type: 'open', open: { table: gemTable(0, 5).concat([{ item: 'quartz', qty: [1, 3], weight: 6 }, { item: 'salt', qty: [2, 5], weight: 6 }]) }, desc: 'Crack it open for gems and minerals.' });
  I('Large Geode', 'geode', '#7a7a8a', '#3a6fd6', 0, { cat: 'Openables', type: 'open', open: { table: gemTable(2, 8).concat([{ item: 'clear_crystal', qty: [1, 2], weight: 5 }, { item: 'mica', qty: [1, 3], weight: 5 }]) } });
  I('Crystal Geode', 'geode', '#6a6a8a', '#c56cf0', 0, { cat: 'Openables', type: 'open', open: { table: gemTable(5, 11).concat([{ item: 'azure_crystal', qty: [1, 2], weight: 5 }, { item: 'rose_crystal', qty: [1, 2], weight: 5 }]) } });
  I('Ancient Geode', 'geode', '#4a3a5a', '#ffe27a', 0, { cat: 'Openables', type: 'open', rare: true, open: { table: gemTable(8, 12).concat([{ item: 'prism_crystal', qty: [1, 2], weight: 6 }, { item: 'meteorite_fragment', qty: [1, 1], weight: 1 }]) } });
  I('Meteorite Fragment', 'stone', '#3a2a4a', '#ff6ad6', 2500, { cat: 'Rare', rare: true, desc: 'A shard of fallen sky-iron. Starmetal smiths would give anything for it.' });
  I('Ancient Pickaxe Head', 'pickaxe', '#c9a24a', null, 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:mining': 3, 'double:mining': 3 } }, desc: 'A head of forgotten alloy. Equip in a passive slot: Mining 3% faster, +3% double ore.' });
  I('Dwarven Mining Charm', 'charm', '#c27a3a', '#f2c443', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'rare:mining': 25, 'xp:mining': 3 } }, desc: 'Passive: +25% Mining rare find chance, +3% Mining XP.' });
  I('Heart of the Mountain', 'gem', '#ff4a2a', null, 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:mining': 5, 'double:mining': 5, 'xp:smithing': 5 } }, desc: 'Chase item. It still beats. Passive: Mining 5% faster, +5% double ore, +5% Smithing XP.' });

  // =============================================================== WOODCUTTING
  SK = 'woodcutting';
  R.skill({ id: 'woodcutting', name: 'Woodcutting', group: 'Gathering', kind: 'gather', layout: 'wide', tool: 'hatchet', bg: 'bg-forest', verb: 'Cut', noun: 'tree',
    desc: 'Cut logs for Firemaking, Fletching and Construction, and gather bark, sap and seeds for Leatherworking, Alchemy and Farming.', cats: ['Trees'] });
  R.TREES.forEach(t => {
    const sell = Math.round(1 + t.level * t.level * 0.02);
    I(t.name + ' Log', 'log', t.trunk, t.crown, sell, { id: t.log, cat: 'Logs', tier: t.tier, desc: `${t.name} logs. Burn, fletch or saw them into planks.` });
    I(t.name + ' Bark', 'bark', t.trunk, null, Math.round(sell * 1.5 + 2), { id: t.id + '_bark', cat: 'Bark', desc: 'Rich in tannin. Leatherworkers use it to cure hides.' });
    I(t.name + ' Sap', 'resin', t.crown, null, Math.round(sell * 2 + 5), { id: t.id + '_sap', cat: 'Sap', desc: 'Sticky sap used in Alchemy and Fletching.' });
    I(t.name + ' Seed', 'seed', t.crown, null, Math.round(10 + t.level * 3), { id: t.id + '_seed', cat: 'Seeds', desc: 'Plant it in a tree plot.' });
    R.action('woodcutting', { id: t.id, name: t.name, kind: 'Tree', cat: 'Trees', level: t.level, time: tm(t.level, 3, 0.05), outputs: [{ item: t.log, qty: 1 }],
      art: { type: 'tree', style: t.style, crown: t.crown, trunk: t.trunk },
      extra: [{ item: t.id + '_bark', chance: 0.1 }, { item: t.id + '_sap', chance: 0.03 }],
      rare: [{ item: t.id + '_seed', chance: 1 / 200 }, { item: 'bird_nest', chance: 1 / 250 }, { item: 'amberdrop_resin', chance: 1 / 500 },
        { item: 'golden_nest', chance: 1 / 2000 }, { item: 'enchanted_axe_handle', chance: 1 / 20000 }, { item: 'ancient_tree_seed', chance: 1 / 30000 },
        { item: 'woodland_spirit_charm', chance: 1 / 40000 }, { item: 'heartwood_of_velmor', chance: 1 / 300000 }] });
  });
  I('Bird Nest', 'nest', '#8a6a3a', '#e9e2d0', 0, { cat: 'Openables', type: 'open', open: { table: R.TREES.slice(0, 8).map((t, i) => ({ item: t.id + '_seed', qty: [1, 1], weight: 10 - i })).concat([{ item: 'bird_egg', qty: [1, 2], weight: 8 }]) }, desc: 'A fallen nest. Something might be inside.' });
  I('Golden Nest', 'nest', '#c9a24a', '#f2c443', 0, { cat: 'Openables', type: 'open', rare: true, open: { gold: [200, 1500], table: R.TREES.slice(6).map(t => ({ item: t.id + '_seed', qty: [1, 2], weight: 5 })).concat([{ item: 'rough_ruby', qty: [1, 1], weight: 3 }]) } });
  I('Amberdrop Resin', 'resin', '#e7a33a', null, 300, { cat: 'Rare', rare: true, desc: 'Golden resin prized by alchemists.' });
  I('Enchanted Axe Handle', 'axe', '#8a5cf0', null, 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:woodcutting': 3, 'double:woodcutting': 3 } }, desc: 'Passive: Woodcutting 3% faster, +3% double logs.' });
  I('Ancient Tree Seed', 'seed', '#d6a83a', '#3fae4b', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'yield:farming': 10, 'xp:farming': 3 } }, desc: 'Passive: +10% Farming yield, +3% Farming XP.' });
  I('Woodland Spirit Charm', 'charm', '#3fae4b', '#d6ff7a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'rare:woodcutting': 30, 'xp:woodcutting': 3, 'xp:firemaking': 3 } }, desc: 'Passive: +30% Woodcutting rare chance, +3% Woodcutting and Firemaking XP.' });
  I('Heartwood of Velmor', 'log', '#7a3a2a', '#ffd76a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:woodcutting': 5, 'xp:fletching': 5, 'xp:construction': 5 } }, desc: 'Chase item. Passive: Woodcutting 5% faster, +5% Fletching and Construction XP.' });

  // =============================================================== FISHING
  SK = 'fishing';
  const SPOTS = [
    ['Brinwick River', 1, [['Reedfin', '#9fbf7a'], ['Brook Trout', '#c98a6a'], ['Mudskipper', '#7a6a4a'], ['River Perch', '#8aa04a'], ['Silver Dace', '#cfd8e2'], ['Bluegill Chub', '#4a7aa0']]],
    ['Willowmere Lake', 18, [['Lake Bream', '#a0a06a'], ['Glass Minnow', '#d8eef4'], ['Spotted Carp', '#d09a4a'], ['Mire Eel', '#5f6e3a'], ['Moonpike', '#a8b8d8'], ['Lily Snapper', '#5aa06a']]],
    ['Saltmarsh Coast', 34, [['Sand Flounder', '#c8a87a'], ['Saltmarsh Mackerel', '#4a8aa0'], ['Tidecrab', '#d0503a'], ['Barnacle Bass', '#6a7a6a'], ['Ribbon Eel', '#d8c84a'], ['Sea Lantern', '#3a5f8a']]],
    ['Cindercrag Springs', 50, [['Ember Carp', '#e0602a'], ['Ashgill', '#7a7a7a'], ['Magma Shrimp', '#ff7a3a'], ['Scaldfin', '#d0402a'], ['Cinder Eel', '#5a2a1a'], ['Obsidian Ray', '#2a2228']]],
    ['Frostfjord', 66, [['Frostcod', '#a8dff0'], ['Icefin Salmon', '#f0a08a'], ['Glacier Crab', '#c8e8f8'], ['Polar Char', '#d07a6a'], ['Rime Eel', '#e6f6ff'], ['Snowscale Tuna', '#8ab0c8']]],
    ['Sunken City', 77, [['Drowned Grouper', '#4a6a5a'], ['Coral Wrasse', '#ff7a9a'], ['Ghostfin', '#d8e8e8'], ['Lanternjaw', '#2a3a5a'], ['Tidewyrm Hatchling', '#3a8a8a'], ['Kingshell Crab', '#c9a24a']]],
    ['Abyssal Trench', 88, [['Deepcrown Ray', '#6a3a8a'], ['Gulper Eel', '#2a1a2a'], ['Abyssal Angler', '#3a2a4a'], ['Void Squid', '#4a2a6a'], ['Trench Leviathan Fry', '#2a4a5a'], ['Blackwater Shark', '#3a4048']]],
    ['Starlit Sea', 100, [['Starfin', '#f6e6ff'], ['Nebula Koi', '#c56cf0'], ['Comet Marlin', '#6ab0ff'], ['Aurora Whale Calf', '#3fd6b0'], ['Celestial Seahorse', '#ffd76a'], ['Eclipse Ray', '#1a1a3a']]],
  ];
  R.FISH = [];
  R.skill({ id: 'fishing', name: 'Fishing', group: 'Gathering', kind: 'gather', layout: 'cards', tool: 'harpoon', bg: 'bg-water', verb: 'Fish', noun: 'fishing spot',
    desc: 'Catch fish across eight waters for Cooking, plus pearls, shells and sunken treasure.', cats: SPOTS.map(s => s[0]) });
  SPOTS.forEach(([spot, base, fish], si) => {
    fish.forEach(([name, c], i) => {
      const lvl = Math.min(118, base + i * (si === 7 ? 3 : si >= 4 ? 2 : 3));
      const raw = I('Raw ' + name, 'fish', c, null, Math.round(2 + lvl * lvl * 0.03), { cat: 'Raw Fish', desc: `Caught in ${spot}. Cook it before eating.` });
      R.FISH.push({ id: slug(name), name, c, level: lvl, raw, spot });
      const rare = [{ item: 'sunken_chest', chance: 1 / 300 }, { item: 'ring_of_the_deep', chance: 1 / 25000 }, { item: 'lucky_fishermans_charm', chance: 1 / 15000 }];
      if (lvl >= 34) rare.push({ item: 'pearl', chance: 1 / 120 }, { item: 'spiral_shell', chance: 1 / 40 });
      if (lvl >= 50) rare.push({ item: 'pirate_cache', chance: 1 / 1500 });
      if (lvl >= 77) rare.push({ item: 'coral_fragment', chance: 1 / 30 }, { item: 'black_pearl', chance: 1 / 900 });
      if (lvl >= 88) rare.push({ item: 'kraken_ink', chance: 1 / 60 }, { item: 'leviathan_hoard', chance: 1 / 8000 }, { item: 'trident_of_tides', chance: 1 / 300000 });
      const extra = [];
      if (si === 2 || si === 1) extra.push({ item: 'kelp', chance: 0.05 });
      if (si >= 2) extra.push({ item: 'sea_glass', chance: 0.02 });
      if (si === 6) extra.push({ item: 'ambergris', chance: 0.004 });
      R.action('fishing', { id: slug(name), name, cat: spot, kind: 'Fishing Spot', level: lvl, time: tm(lvl, 3, 0.045), outputs: [{ item: raw, qty: 1 }], art: { type: 'fishspot', color: c }, extra, rare, crit: 0.02 });
    });
  });
  [['Kelp', 'kelp', '#3a6a3a', 8], ['Spiral Shell', 'shell', '#e9d9c0', 15], ['Pearl', 'pearl', '#f6f6f0', 120], ['Coral Fragment', 'crystal', '#ff7a9a', 60], ['Sea Glass', 'crystal', '#7ad6c8', 30],
    ['Black Pearl', 'pearl', '#2a2a3a', 900], ['Kraken Ink', 'potion', '#1a1a2a', 140], ['Ambergris', 'stone', '#c8b48a', 1200]].forEach(([n, ic, c, s]) => I(n, ic, c, null, s, { cat: 'Aquatic', rare: s >= 500, desc: 'An aquatic resource used by Jewelcrafting, Herblore and Alchemy.' }));
  I('Sunken Chest', 'chest', '#6a5a3a', null, 0, { cat: 'Openables', type: 'open', rare: true, open: { gold: [100, 800], table: [{ item: 'rough_amber', qty: [1, 2], weight: 30 }, { item: 'rough_sapphire', qty: [1, 1], weight: 15 }, { item: 'silver_bar', qty: [2, 4], weight: 15 }, { item: 'pearl', qty: [1, 2], weight: 10 }, { item: 'kelp', qty: [5, 10], weight: 20 }] } });
  I('Pirate Cache', 'chest', '#4a3a2a', '#c9a24a', 0, { cat: 'Openables', type: 'open', rare: true, open: { gold: [1000, 5000], table: [{ item: 'rough_ruby', qty: [1, 2], weight: 20 }, { item: 'gold_bar', qty: [3, 6], weight: 20 }, { item: 'black_pearl', qty: [1, 1], weight: 5 }, { item: 'treasure_map', qty: [1, 1], weight: 10 }] } });
  I('Leviathan Hoard', 'chest', '#2a3a4a', '#ffd76a', 0, { cat: 'Openables', type: 'open', rare: true, open: { gold: [8000, 30000], table: [{ item: 'rough_onyx', qty: [1, 3], weight: 20 }, { item: 'rough_moonstone', qty: [1, 2], weight: 12 }, { item: 'ambergris', qty: [1, 2], weight: 10 }, { item: 'kraken_ink', qty: [5, 15], weight: 20 }] } });
  I('Ring of the Deep', 'ring', '#3a8ee6', '#6ad6ff', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'double:fishing': 4, 'rare:fishing': 20 } }, desc: 'Passive: +4% double fish, +20% Fishing rare chance.' });
  I('Lucky Fisherman\'s Charm', 'charm', '#3fae4b', '#ffd76a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:fishing': 3, 'xp:fishing': 3 } }, desc: 'Passive: Fishing 3% faster, +3% Fishing XP.' });
  I('Trident of Tides', 'spear', '#3fd6b0', '#ffd76a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:fishing': 5, 'double:fishing': 5, 'xp:cooking': 5 } }, desc: 'Chase item. Passive: Fishing 5% faster, +5% double fish, +5% Cooking XP.' });

  // =============================================================== FORAGING
  SK = 'foraging';
  R.skill({ id: 'foraging', name: 'Foraging', group: 'Gathering', kind: 'gather', layout: 'cards', tool: 'sickle', bg: 'bg-forest', verb: 'Forage', noun: 'patch',
    desc: 'Gather herbs, berries, mushrooms, flowers, roots and fibres for Herblore, Cooking, Crafting and Alchemy.', cats: ['Herbs', 'Berries', 'Mushrooms', 'Flowers', 'Roots', 'Wilds'] });
  R.HERBS = [['Brightleaf', '#9fdf6a', 1], ['Marshwort', '#5a8a5a', 8], ['Thistlebloom', '#a06ad6', 15], ['Emberroot', '#e0602a', 22], ['Frostmint', '#9fe6e6', 30], ['Bloodthorn', '#c0303a', 38],
    ['Duskpetal', '#6a4a8a', 46], ['Sunfern', '#e6c03a', 54], ['Ghostvine', '#d8e8e0', 62], ['Starlily', '#f0e6ff', 70], ['Wyrmtongue', '#b0482a', 78], ['Voidbloom', '#4a2a6a', 86],
    ['Crownleaf', '#d9b44a', 94], ['Aetherbloom', '#c56cf0', 104]].map(([name, c, level], tier) => ({ id: slug(name), name, c, level, tier }));
  const forageRare = [{ item: 'druid_charm', chance: 1 / 25000 }, { item: 'everbloom_seed', chance: 1 / 30000 }, { item: 'golden_acorn', chance: 1 / 250000 }];
  R.HERBS.forEach(h => {
    I(h.name, 'herb', h.c, null, Math.round(3 + h.level * 1.2), { id: h.id, cat: 'Herbs', desc: 'A medicinal herb for Herblore.' });
    I(h.name + ' Seed', 'seed', h.c, null, Math.round(5 + h.level), { id: h.id + '_seed', cat: 'Seeds', desc: 'Plant it in an herb plot.' });
    R.action('foraging', { id: h.id, name: h.name, cat: 'Herbs', level: h.level, time: tm(h.level, 3.2, 0.03), outputs: [{ item: h.id, qty: 1 }], art: { type: 'item', item: h.id },
      rare: [{ item: h.id + '_seed', chance: 1 / 60 }].concat(forageRare) });
  });
  const forageSet = (cat, icon, list, sellK) => list.forEach(([name, c, level]) => {
    const id = I(name, icon, c, null, Math.round(2 + level * sellK), { cat, desc: `${name}, foraged from the wilds of Velmor.` });
    R.action('foraging', { id, name, cat, level, time: tm(level, 3, 0.03), outputs: [{ item: id, qty: 1 }], art: { type: 'item', item: id }, rare: forageRare.slice() });
  });
  forageSet('Berries', 'berry', [['Redberry', '#d6304a', 1], ['Bilberry', '#3a4aa0', 6], ['Thornberry', '#7a2a5a', 12], ['Goldberry', '#f2c443', 24], ['Frostberry', '#9fd3e6', 36], ['Nightberry', '#2a1a3a', 48], ['Emberberry', '#ff6a2a', 60], ['Starfruit', '#fff6c8', 80]], 0.9);
  forageSet('Mushrooms', 'mushroom', [['Field Cap', '#d8c8a8', 3], ['Puffball', '#f0ece0', 10], ['Gloomcap', '#5a3a8a', 18], ['Bleeding Shroom', '#a02a3a', 28], ['Inkcap', '#2a2a32', 40], ['Ghostcap', '#e8f0f0', 52], ['Ember Morel', '#e0602a', 64], ['Void Truffle', '#3a2a5a', 90]], 1.1);
  forageSet('Flowers', 'flower', [['Meadow Daisy', '#f6f6f0', 2], ['Bluebell', '#5a6ad6', 9], ['Firepoppy', '#e2482a', 20], ['Moonflower', '#c8d8f0', 44], ['Starbloom', '#f0e6ff', 72], ['Wraith Orchid', '#8a7aa0', 96]], 1.0);
  forageSet('Roots', 'root', [['Wild Garlic', '#e9e2d0', 4], ['Ginger Root', '#d6a86a', 16], ['Mandrake', '#8a6a4a', 34], ['Ironroot', '#6a6a6a', 50], ['Bloodroot', '#a02a2a', 66], ['Ancient Root', '#5a4a2a', 84]], 1.0);
  forageSet('Wilds', 'misc', [['Flax', '#8ab0d8', 1], ['Honeycomb', '#f2b632', 7], ['Bird Egg', '#e9e2d0', 11], ['Cotton Boll', '#f6f6f0', 14], ['Silk Cocoon', '#f0eee0', 26], ['Moonmoss', '#9ab8a8', 56], ['Fae Dust', '#f0d6ff', 76]], 1.0);
  I('Druid Charm', 'charm', '#3fae4b', '#9fdf6a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'double:foraging': 4, 'xp:herblore': 3 } }, desc: 'Passive: +4% double forage, +3% Herblore XP.' });
  I('Everbloom Seed', 'seed', '#f0e6ff', '#3fae4b', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'growth:farming': 10 } }, desc: 'Passive: crops grow 10% faster.' });
  I('Golden Acorn', 'seed', '#f2c443', '#8a5a2a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:foraging': 5, 'double:foraging': 5, 'yield:farming': 10 } }, desc: 'Chase item. Passive: Foraging 5% faster, +5% double, +10% Farming yield.' });

  // =============================================================== HUNTING
  SK = 'hunting';
  R.skill({ id: 'hunting', name: 'Hunting', group: 'Gathering', kind: 'chance', layout: 'cards', tool: 'trap', bg: 'bg-forest', verb: 'Hunt', noun: 'creature',
    desc: 'Track and trap creatures for hides, meat, feathers and trophies used by Leatherworking, Cooking, Fletching and Summoning.', cats: ['Lowlands', 'Highlands', 'Wilds'] });
  R.HIDES.forEach(h => I(h.name + ' Hide', 'hide', h.c, null, Math.round(8 + h.level * h.level * 0.12), { id: h.hide, cat: 'Hides', desc: 'Tan it into leather with Leatherworking.' }));
  const huntItem = (name, icon, c, sell, extra) => R.ensureItem(Object.assign({ name, icon, c1: c, sell, skill: 'hunting', cat: 'Trophies' }, extra || {}));
  const HUNTS = [
    ['Rabbit', 1, '#a8946a', [['Raw Rabbit', 'meat', '#d08a7a', 3, 'Raw Meat'], ['Rabbit Fur', 'hide', '#d8ccb8', 6, 'Furs']]],
    ['Pheasant', 5, '#a0502a', [['Raw Fowl', 'meat', '#e0a08a', 5, 'Raw Meat'], ['Feather', 'feather', '#e6e2d8', 2, 'Feathers', 3]]],
    ['Boar', 10, '#7a4a2a', [['Raw Boar', 'meat', '#c4524a', 8, 'Raw Meat'], ['boar_hide']]],
    ['Red Fox', 15, '#d0602a', [['Fox Fur', 'hide', '#d0602a', 20, 'Furs']]],
    ['Grey Wolf', 20, '#7a7f88', [['wolf_hide'], ['Wolf Fang', 'claw', '#e9e2d0', 25, 'Trophies']]],
    ['Marsh Heron', 24, '#a8b8c8', [['Feather', null, null, null, null, 6], ['Heron Plume', 'feather', '#c8d8e8', 40, 'Feathers']]],
    ['Stag', 28, '#a8743a', [['Raw Venison', 'meat', '#a83a3a', 18, 'Raw Meat'], ['stag_hide'], ['Antler', 'horn', '#e0d0b0', 30, 'Trophies']]],
    ['Silk Moth', 32, '#f0eee0', [['silk_cocoon', null, null, null, null, 2]]],
    ['Brown Bear', 38, '#5a3a2a', [['Raw Bear', 'meat', '#8a2a2a', 30, 'Raw Meat'], ['bear_hide'], ['Bear Claw', 'claw', '#3a2a1a', 50, 'Trophies']]],
    ['Thunder Hawk', 44, '#4a6ad6', [['Storm Feather', 'feather', '#6a8aff', 60, 'Feathers', 2]]],
    ['Young Drake', 50, '#3a8a5a', [['drake_hide'], ['Drake Egg', 'egg', '#3a8a5a', 120, 'Trophies']]],
    ['Glowtail Salamander', 55, '#ff9a3a', [['Salamander Tail', 'claw', '#ff7a3a', 90, 'Trophies']]],
    ['Basilisk', 61, '#8a8a3a', [['basilisk_hide'], ['Basilisk Eye', 'pearl', '#d6ff3a', 150, 'Trophies']]],
    ['Sand Strider', 66, '#d6a86a', [['Raw Strider', 'meat', '#c8784a', 50, 'Raw Meat'], ['Strider Shell', 'shell', '#d6a86a', 120, 'Trophies']]],
    ['Wyrm', 72, '#b0482a', [['wyrm_hide'], ['Wyrm Horn', 'horn', '#3a2a1a', 220, 'Trophies']]],
    ['Frost Lynx', 77, '#d8e8f0', [['Lynx Pelt', 'hide', '#e6eef6', 260, 'Furs']]],
    ['Phoenix Finch', 82, '#ff6a2a', [['Phoenix Feather', 'feather', '#ff6a2a', 400, 'Feathers']]],
    ['Shadowstalker', 87, '#3a3248', [['shadow_hide'], ['Shadow Fang', 'claw', '#6a5a8a', 380, 'Trophies']]],
    ['Moon Hare', 93, '#c8d8f0', [['Moon Hare Fur', 'hide', '#e6f0ff', 600, 'Furs'], ['Raw Moon Hare', 'meat', '#d8c8f0', 90, 'Raw Meat']]],
    ['Starstag', 104, '#f2e27a', [['Starstag Antler', 'horn', '#fff6c8', 1500, 'Trophies'], ['Raw Starvenison', 'meat', '#c56cf0', 160, 'Raw Meat']]],
  ];
  HUNTS.forEach(([name, lvl, c, loot], i) => {
    const outputs = loot.map(l => {
      const item = l.length === 1 || !l[1] ? (R.items[l[0]] ? l[0] : huntItem(l[0], 'feather', '#ccc', 2)) : huntItem(l[0], l[1], l[2], l[3], { cat: l[4] });
      return { item, qty: l[5] || 1 };
    });
    R.action('hunting', { id: slug(name), name, cat: lvl < 30 ? 'Lowlands' : lvl < 70 ? 'Highlands' : 'Wilds', level: lvl, time: tm(lvl, 4, 0.04),
      success: 0.6, outputs, art: { type: 'beast', shape: ['rat', 'wolf', 'boar', 'wolf', 'wolf', 'spirit', 'boar', 'spirit', 'boar', 'wyrm', 'wyrm', 'wyrm', 'golem', 'boar', 'wyrm', 'wolf', 'wyrm', 'wolf', 'rat', 'boar'][i], color: c },
      rare: [{ item: 'hunters_lucky_paw', chance: 1 / 20000 }, { item: 'white_stag_antler', chance: 1 / 200000 }] });
  });
  I('Hunter\'s Lucky Paw', 'claw', '#c9a24a', null, 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'success:hunting': 5, 'double:hunting': 3 } }, desc: 'Passive: +5% Hunting success, +3% double catch.' });
  I('White Stag Antler', 'horn', '#ffffff', null, 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'speed:hunting': 5, 'success:hunting': 5, 'xp:leatherworking': 5 } }, desc: 'Chase item. Passive: Hunting 5% faster and +5% success, +5% Leatherworking XP.' });

  // =============================================================== ARCHAEOLOGY
  SK = 'archaeology';
  const SITES = [['Brinwick Barrows', 'Barrow', 1, '#8a7a5a'], ['Mosswater Ruins', 'Mosswater', 10, '#5a8a5a'], ['Old Quarry', 'Quarry', 20, '#9a8a7a'], ['Ashen Battlefield', 'Ashen', 30, '#6a5a5a'],
    ['Saltmarsh Shipwreck', 'Shipwreck', 40, '#4a6a8a'], ['Cindercrag Forge', 'Forgefire', 50, '#a0482a'], ['Frostfjord Tomb', 'Frostfjord', 60, '#9fd3e6'], ['Sunken Palace', 'Palace', 70, '#3a8a8a'],
    ['Hollow Throne Vault', 'Throne', 80, '#6a2a2a'], ['Starfall Crater', 'Starfall', 95, '#c56cf0'],
    ['Thornwood Henge', 'Henge', 15, '#4a7a3a'], ['Sandspire Tombs', 'Sandspire', 45, '#d6a86a'], ['Highpeak Monastery', 'Monastery', 55, '#8a8f99'],
    ['Dragonspine Lair', 'Dragonspine', 85, '#b0482a'], ['Twilight Shrine', 'Twilight', 90, '#6a4a9a'], ['Void Observatory', 'Void', 105, '#4a2a6a']].sort((x, y) => x[2] - y[2]);
  const siteRegion = l => l < 40 ? 'Heartlands' : l < 80 ? 'Frontier' : 'Ancient Realms';
  const ARTS = [['Pottery Shard', 'shard', 40, 1], ['Old Coin', 'coin2', 30, 2], ['Arrowhead', 'arrowhead', 25, 2], ['Figurine', 'idol', 15, 5], ['Inscribed Tablet', 'tablet', 12, 6], ['Burial Mask', 'mask', 8, 10], ['Crown Fragment', 'crown', 5, 18], ['Sacred Relic', 'relic', 2, 40]];
  R.skill({ id: 'archaeology', name: 'Archaeology', group: 'Gathering', kind: 'gather', layout: 'cards', tool: 'trowel', bg: 'bg-cave', verb: 'Excavate', noun: 'dig site',
    desc: 'Excavate sixteen dig sites across Velmor for artefacts, fossils and relic fragments. Restore and sell them or feed them into Alchemy and Enchanting.', cats: ['Heartlands', 'Frontier', 'Ancient Realms'] });
  SITES.forEach(([site, pre, lvl, c]) => {
    const table = ARTS.map(([t, icon, w, v]) => ({ item: I(`${pre} ${t}`, icon, c, null, Math.round(v * (5 + lvl * 1.5)), { cat: 'Artefacts', site, desc: `Unearthed at ${site}.` }), qty: [1, 1], weight: w }));
    table.push({ item: 'relic_fragment', qty: [1, 2], weight: 18 });
    R.action('archaeology', { id: slug(site), name: site, cat: siteRegion(lvl), level: lvl, time: tm(lvl, 5, 0.05), table, art: { type: 'dig', color: c },
      rare: FOSSILS.map(f => ({ item: slug(f), chance: 1 / 400 })).concat([{ item: 'archaeologists_lens', chance: 1 / 20000 }, { item: 'lost_crown_of_velmor', chance: 1 / 250000 }]) });
  });
  I('Relic Fragment', 'shard', '#c9a24a', null, 15, { cat: 'Artefacts', desc: 'A sliver of something ancient. Enchanters and alchemists use these.' });
  I('Archaeologist\'s Lens', 'charm', '#c9a24a', '#6ad6ff', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:archaeology': 4, 'rare:archaeology': 25 } }, desc: 'Passive: Archaeology 4% faster, +25% rare finds.' });
  I('Lost Crown of Velmor', 'crown', '#ffd76a', '#d6304a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'xp:all': 3, 'gold:all': 5 } }, desc: 'Chase item. The crown of the first Velmor kings. Passive: +3% XP in every skill, +5% gold.' });

  // =============================================================== ASTROLOGY
  // Stardust is mined from fallen-star craters (Astrology itself produces no items)
  SK = 'mining';
  R.skills.mining.cats.push('Starfall');
  I('Stardust', 'stardust', '#c8d8ff', null, 6, { cat: 'Stardust', desc: 'Glittering dust from fallen stars. Used by Summoning, Crafting and Magic.' });
  I('Golden Stardust', 'stardust', '#ffd76a', null, 45, { cat: 'Stardust', desc: 'Rare golden stardust. Used by Magic, Alchemy and Summoning.' });
  I('Celestial Shard', 'crystal', '#f0e6ff', null, 220, { cat: 'Stardust', desc: 'A fragment of a fallen star. Used by Crafting and Summoning.' });
  [['Stardust Crater', 25, 'stardust', '#8fb0ff'], ['Golden Crater', 60, 'golden_stardust', '#ffd76a'], ['Celestial Impact', 90, 'celestial_shard', '#f0e6ff']].forEach(([name, lvl, item, c]) =>
    R.action('mining', { id: slug(name), name, cat: 'Starfall', level: lvl, time: tm(lvl, 4, 0.03), outputs: [{ item, qty: 1 }], art: { type: 'rock', color: c },
      extra: item === 'stardust' ? [{ item: 'golden_stardust', chance: 0.02 }] : item === 'golden_stardust' ? [{ item: 'celestial_shard', chance: 0.01 }] : [], rare: geodes(lvl) }));

  // =============================================================== ASTROLOGY
  // No items: study constellations to discover their stars and earn insight, then spend insight on
  // permanent bonuses for the skills each constellation watches over. More stars unlock stronger bonuses.
  SK = 'astrology';
  R.skill({ id: 'astrology', name: 'Astrology', group: 'Gathering', kind: 'gather', layout: 'cards', bg: 'bg-arcane', verb: 'Study', noun: 'constellation', page: 'astrology',
    desc: 'Study constellations to discover their stars and gain insight, then spend insight on permanent bonuses for the skills each constellation watches over.', cats: ['Constellations'] });
  const CONS = [['The Woodsman', 1, ['woodcutting', 'firemaking']], ['The Angler', 8, ['fishing', 'cooking']], ['The Delver', 15, ['mining', 'smithing']], ['The Huntress', 22, ['hunting', 'leatherworking']],
    ['The Scholar', 30, ['runecrafting', 'magic', 'enchanting']], ['The Herbalist', 38, ['herblore', 'foraging', 'farming']], ['The Artisan', 46, ['crafting', 'fletching', 'jewelcrafting']],
    ['The Rogue', 54, ['thieving', 'agility']], ['The Warrior', 62, ['attack', 'strength', 'defence']], ['The Archer', 70, ['ranged', 'hitpoints', 'slayer']],
    ['The Mystic', 78, ['prayer', 'necromancy', 'summoning']], ['The Navigator', 86, ['sailing', 'archaeology', 'construction']], ['The Alchemist', 94, ['alchemy', 'astrology']]];
  R.ASTRO_STARS = 8;
  // second and third bonus per skill: [mod, per level, label]
  const SPECIAL = {
    attack: [['combatAcc', 1], ['meleeDmg', 1]], strength: [['meleeDmg', 1], ['lifesteal', 0.5]], defence: [['dr', 0.5], ['hpRegen', 5]], hitpoints: [['hpRegen', 5], ['foodHeal', 2]],
    ranged: [['rangedDmg', 1], ['ammoSave', 2]], magic: [['magicDmg', 1], ['speed:magic', 1]], slayer: [['slayerDmg', 1], ['slayerCoins', 2]], prayer: [['prayerSave', 2], ['masteryXp:prayer', 2]],
    farming: [['growth:farming', 2], ['yield:farming', 2]], astrology: [['speed:astrology', 1], ['masteryXp:astrology', 2]],
  };
  CONS.forEach(([name, lvl, skills], i) => {
    const id = slug(name);
    R.action('astrology', { id, name, cat: 'Constellations', level: lvl, time: tm(lvl, 3, 0.03), outputs: [], art: { type: 'constellation', seed: i }, skills, constellation: true, insight: 1 + Math.floor(lvl / 15) });
    const bonuses = [];
    skills.forEach(s => {
      const sp = SPECIAL[s] || [['speed:' + s, 1], ['double:' + s, 1]];
      [['xp:' + s, 1, 1]].concat(sp.map(([m, per], k) => [m, per, k === 0 ? 3 : 6])).forEach(([mod, per, stars], k) => {
        bonuses.push({ id: `${id}:${mod}`, skill: s, mod, per, max: 5, stars, cost: Math.round((40 + lvl * 6) * (1 + k)) });
      });
    });
    R.astrology.push({ id, name, level: lvl, skills, bonuses });
  });

  // =============================================================== FARMING
  SK = 'farming';
  R.skill({ id: 'farming', name: 'Farming', group: 'Gathering', kind: 'farming', type: 'farming', bg: 'bg-forest', page: 'farming',
    desc: 'Plant seeds in plots that grow in real time, even while you train other skills or are offline. Crops feed Cooking, Herblore and Crafting.' });
  const ALLOT = [['Potato', '#c8a46a', 1], ['Onion', '#e6c89a', 5], ['Cabbage', '#7ac85a', 10], ['Tomato', '#e2482a', 15], ['Sweetcorn', '#f2d23a', 20], ['Carrot', '#ff8a2a', 25],
    ['Strawberry', '#e2304a', 30], ['Pumpkin', '#ff8a1a', 38], ['Watermelon', '#3fae4b', 46], ['Goldroot', '#f2b632', 54], ['Frostbeet', '#8a3ad6', 63], ['Moonmelon', '#c8d8f0', 72], ['Starcorn', '#fff6c8', 85]];
  const FRUIT = [['Apple', '#d6304a', 10], ['Pear', '#b4d63a', 25], ['Emberplum', '#a02a5a', 40], ['Moonpear', '#c8d8f0', 55], ['Sunpeach', '#ff9a3a', 70], ['Starapple', '#f6e6ff', 90]];
  const FIBRE = [['Flax', 'flax', '#8ab0d8', 1], ['Cotton', 'cotton_boll', '#f6f6f0', 12], ['Hemp', 'hemp', '#6a8a3a', 22], ['Silkweed', 'silk_cocoon', '#f0eee0', 40]];
  const crops = { allotment: [], herb: [], tree: [], fruit: [], fibre: [] };
  ALLOT.forEach(([name, c, lvl]) => {
    const crop = I(name, 'crop', c, null, Math.round(2 + lvl * 0.9), { cat: 'Crops', desc: 'A fresh crop for Cooking.' });
    const seed = I(name + ' Seed', 'seed', c, null, Math.round(2 + lvl * 0.5), { cat: 'Seeds', desc: 'Plant it in an allotment.' });
    crops.allotment.push({ seed, crop, level: lvl, time: 300 + lvl * 20, qty: [4, 8], xp: Math.round(8 + lvl * 2.2) });
  });
  R.HERBS.forEach(h => crops.herb.push({ seed: h.id + '_seed', crop: h.id, level: Math.max(1, h.level - 1), time: 600 + h.level * 25, qty: [3, 6], xp: Math.round(12 + h.level * 3) }));
  R.TREES.forEach(t => crops.tree.push({ seed: t.id + '_seed', crop: t.log, level: t.level, time: 3600 + t.level * 120, qty: [25, 45], xp: Math.round(60 + t.level * 12), bonus: { item: t.id + '_sap', qty: [2, 5] } }));
  FRUIT.forEach(([name, c, lvl]) => {
    const crop = I(name, 'fruit', c, null, Math.round(5 + lvl * 1.4), { cat: 'Crops', desc: 'Orchard fruit for pies and potions.' });
    const seed = I(name + ' Sapling', 'seed', c, null, Math.round(20 + lvl * 3), { cat: 'Seeds', desc: 'Plant it in a tree plot.' });
    crops.tree.push({ seed, crop, level: lvl, time: 2700 + lvl * 90, qty: [8, 16], xp: Math.round(40 + lvl * 8) });
  });
  I('Hemp', 'flax', '#6a8a3a', null, 6, { cat: 'Fibres', desc: 'Strong fibre for rope.' });
  FIBRE.forEach(([name, item, c, lvl]) => {
    const seed = I(name + ' Seed', 'seed', c, null, Math.round(2 + lvl * 0.6), { cat: 'Seeds', desc: 'Plant it in an allotment for fibre.' });
    crops.allotment.push({ seed, crop: item, level: lvl, time: 360 + lvl * 15, qty: [5, 10], xp: Math.round(10 + lvl * 2) });
  });
  I('Compost', 'pouch', '#6a4a2a', null, 5, { cat: 'Farming', desc: 'Use when planting: +50% yield and no crop failure.' });
  I('Supercompost', 'pouch', '#3a2a1a', '#3fae4b', 25, { cat: 'Farming', desc: 'Use when planting: +100% yield and no crop failure.' });
  R.farming.crops = crops;
  R.farming.plots = [
    { cat: 'allotment', name: 'Allotment', levels: [1, 1, 15, 35, 60, 85] },
    { cat: 'herb', name: 'Herb Patch', levels: [9, 25, 45, 70, 92] },
    { cat: 'tree', name: 'Tree Plot', levels: [10, 30, 55, 80] },
  ];
  R.farming.plots.forEach(p => { p.crops = crops[p.cat]; });
})();
