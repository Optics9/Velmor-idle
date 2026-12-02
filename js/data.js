/* Velmor Idle - game content.
 * All names, lore, items and creatures are original to Velmor. */
(function () {
  'use strict';

  const VERSION = '0.1.0';

  // ------------------------------------------------------------------ skills
  // type: gather | produce | thieving | combat | soon
  const SKILLS = [
    { id: 'attack', name: 'Attack', group: 'Combat', type: 'combat', bg: 'bg-arena' },
    { id: 'strength', name: 'Strength', group: 'Combat', type: 'combat', bg: 'bg-arena' },
    { id: 'defence', name: 'Defence', group: 'Combat', type: 'combat', bg: 'bg-arena' },
    { id: 'hitpoints', name: 'Hitpoints', group: 'Combat', type: 'combat', bg: 'bg-arena', startLevel: 10 },
    { id: 'ranged', name: 'Ranged', group: 'Combat', type: 'soon', bg: 'bg-arena', soon: 'Bows, crossbows and thrown weapons, fed by Fletching.' },
    { id: 'arcana', name: 'Arcana', group: 'Combat', type: 'soon', bg: 'bg-arcane', soon: 'Spellcasting powered by woven runes and focus crystals.' },
    { id: 'slayer', name: 'Slayer', group: 'Combat', type: 'soon', bg: 'bg-arena', soon: 'Take hunt contracts from the Brinwick Huntmaster, earn Slayer marks and unlock dangerous creatures.' },
    { id: 'farming', name: 'Farming', group: 'Passive', type: 'soon', bg: 'bg-forest', soon: 'Plant seeds in plots that grow while you do other things. Harvest herbs, crops and saplings.' },
    { id: 'woodcutting', name: 'Woodcutting', group: 'Non-Combat', type: 'gather', bg: 'bg-forest', verb: 'Cut', noun: 'Tree', tool: 'axe' },
    { id: 'fishing', name: 'Fishing', group: 'Non-Combat', type: 'gather', bg: 'bg-water', verb: 'Fish', noun: 'Fishing spot', tool: 'rod' },
    { id: 'firemaking', name: 'Firemaking', group: 'Non-Combat', type: 'produce', bg: 'bg-ember', verb: 'Burn' },
    { id: 'cooking', name: 'Cooking', group: 'Non-Combat', type: 'produce', bg: 'bg-kitchen', verb: 'Cook' },
    { id: 'mining', name: 'Mining', group: 'Non-Combat', type: 'gather', bg: 'bg-cave', verb: 'Start Mining', noun: 'Rock', tool: 'pickaxe' },
    { id: 'smithing', name: 'Smithing', group: 'Non-Combat', type: 'produce', bg: 'bg-forge', verb: 'Create' },
    { id: 'thieving', name: 'Thieving', group: 'Non-Combat', type: 'thieving', bg: 'bg-town', verb: 'Pickpocket' },
    { id: 'fletching', name: 'Fletching', group: 'Non-Combat', type: 'soon', bg: 'bg-forest', soon: 'Craft bows, arrows and javelins from logs, feathers and smithed heads.' },
    { id: 'crafting', name: 'Crafting', group: 'Non-Combat', type: 'soon', bg: 'bg-town', soon: 'Turn hides, pelts, scales and cut gems into armour and jewellery.' },
    { id: 'alchemy', name: 'Alchemy', group: 'Non-Combat', type: 'soon', bg: 'bg-arcane', soon: 'Brew potions from spores, herbs and ember shards for powerful boosts.' },
    { id: 'exploration', name: 'Exploration', group: 'Non-Combat', type: 'soon', bg: 'bg-forest', soon: 'Chart the wilds of Velmor, uncover hidden regions, ruins and secret bosses.' },
  ];
  const SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));

  // ------------------------------------------------------------------ items
  const ITEMS = {};
  function I(id, name, icon, c1, c2, sell, extra) {
    ITEMS[id] = Object.assign({ id, name, icon, c1, c2, sell, type: 'resource' }, extra || {});
    return ITEMS[id];
  }

  // Logs
  const TREES = [
    { id: 'pale_birch', name: 'Pale Birch', style: 'round', crown: '#c9d97a', trunk: '#e4ded0', level: 1, xp: 10, time: 3, sell: 2 },
    { id: 'duskoak', name: 'Duskoak', style: 'round', crown: '#3f8f4a', trunk: '#6b4426', level: 10, xp: 18, time: 4, sell: 5 },
    { id: 'mirewillow', name: 'Mirewillow', style: 'willow', crown: '#7fb89a', trunk: '#5e5440', level: 25, xp: 32, time: 5, sell: 10 },
    { id: 'emberpine', name: 'Emberpine', style: 'pine', crown: '#c4532e', trunk: '#4a2c1c', level: 35, xp: 46, time: 6, sell: 18 },
    { id: 'frostyew', name: 'Frostyew', style: 'pine', crown: '#9fd3e6', trunk: '#5b6270', level: 45, xp: 66, time: 7, sell: 30 },
    { id: 'starbark', name: 'Starbark', style: 'star', crown: '#334a8a', trunk: '#2c2a3a', level: 60, xp: 96, time: 8, sell: 52 },
    { id: 'gloamwood', name: 'Gloamwood', style: 'dead', crown: '#6b3f8f', trunk: '#3a2a40', level: 75, xp: 140, time: 9, sell: 85 },
    { id: 'elderheart', name: 'Elderheart', style: 'round', crown: '#d6a83a', trunk: '#7a3a2a', level: 90, xp: 220, time: 10, sell: 150 },
  ];
  TREES.forEach(t => I(t.id + '_log', t.name + ' Log', 'log', t.trunk === '#e4ded0' ? '#cfc7b3' : t.trunk, t.crown, t.sell,
    { desc: `Freshly cut ${t.name.toLowerCase()} wood. Burns well, sells better when worked.` }));

  // Ores & gems
  const ROCKS = [
    { id: 'copper', name: 'Copper Ore', color: '#d07a3a', level: 1, xp: 7, time: 3, sell: 2, kind: 'Ore Vein' },
    { id: 'tin', name: 'Tin Ore', color: '#c8ccd2', level: 1, xp: 7, time: 3, sell: 2, kind: 'Ore Vein' },
    { id: 'iron', name: 'Iron Ore', color: '#a86a4a', level: 15, xp: 14, time: 3, sell: 6, kind: 'Ore Vein' },
    { id: 'silver', name: 'Silver Ore', color: '#e9eef6', level: 20, xp: 18, time: 3, sell: 12, kind: 'Ore Vein' },
    { id: 'coal', name: 'Coal', color: '#26272b', level: 30, xp: 22, time: 3, sell: 9, kind: 'Ore Vein' },
    { id: 'gold', name: 'Gold Ore', color: '#f2c443', level: 40, xp: 30, time: 3, sell: 30, kind: 'Ore Vein' },
    { id: 'cobalt', name: 'Cobalt Ore', color: '#3a6fd6', level: 45, xp: 38, time: 3.5, sell: 40, kind: 'Ore Vein' },
    { id: 'velmorite', name: 'Velmorite Ore', color: '#2fbf9a', level: 60, xp: 55, time: 4, sell: 75, kind: 'Ore Vein' },
    { id: 'aetherium', name: 'Aetherium Ore', color: '#c56cf0', level: 80, xp: 90, time: 5, sell: 160, kind: 'Ore Vein' },
  ];
  ROCKS.forEach(r => I(r.id === 'coal' ? 'coal' : r.id + '_ore', r.name, 'ore', r.color, null, r.sell,
    { desc: `Raw ${r.name.toLowerCase()} from the rocks of Velmor. Smelt it at a forge.` }));
  ROCKS.forEach(r => { r.item = r.id === 'coal' ? 'coal' : r.id + '_ore'; });

  const GEMS = [
    { id: 'rough_amber', name: 'Rough Amber', c: '#e7a33a', w: 40, sell: 50 },
    { id: 'rough_sapphire', name: 'Rough Sapphire', c: '#3a6fd6', w: 25, sell: 100 },
    { id: 'rough_ruby', name: 'Rough Ruby', c: '#d6304a', w: 18, sell: 180 },
    { id: 'rough_emerald', name: 'Rough Emerald', c: '#2fbf6a', w: 12, sell: 300 },
    { id: 'starstone', name: 'Starstone', c: '#e9e6ff', w: 5, sell: 800 },
  ];
  GEMS.forEach(g => I(g.id, g.name, 'gem', g.c, null, g.sell, { desc: 'An uncut gemstone. Collectors pay well. Crafting will make use of these.', rare: true }));

  // Fish
  const FISH = [
    { id: 'reedfin', name: 'Reedfin', color: '#9fbf7a', level: 1, xp: 10, time: 3, sell: 2, heal: 30, cookXp: 10 },
    { id: 'brook_trout', name: 'Brook Trout', color: '#c98a6a', level: 10, xp: 18, time: 3.5, sell: 5, heal: 50, cookXp: 18 },
    { id: 'silverscale', name: 'Silverscale', color: '#cfd8e2', level: 20, xp: 28, time: 4, sell: 9, heal: 80, cookXp: 28 },
    { id: 'mire_eel', name: 'Mire Eel', color: '#5f6e3a', level: 30, xp: 38, time: 4.5, sell: 14, heal: 110, cookXp: 38 },
    { id: 'lanternfish', name: 'Lanternfish', color: '#3a5f8a', level: 45, xp: 55, time: 5, sell: 24, heal: 150, cookXp: 55 },
    { id: 'stormjaw', name: 'Stormjaw Pike', color: '#5a6fa0', level: 60, xp: 75, time: 6, sell: 40, heal: 200, cookXp: 75 },
    { id: 'frostcod', name: 'Frostcod', color: '#a8dff0', level: 70, xp: 95, time: 7, sell: 60, heal: 250, cookXp: 95 },
    { id: 'deepcrown_ray', name: 'Deepcrown Ray', color: '#6a3a8a', level: 85, xp: 130, time: 8, sell: 95, heal: 320, cookXp: 130 },
  ];
  FISH.forEach(f => {
    I('raw_' + f.id, 'Raw ' + f.name, 'fish', f.color, Icons.shade(f.color, -0.3), f.sell, { desc: 'Needs cooking before it is safe to eat.' });
    I(f.id, f.name, 'fishcooked', Icons.shade(f.color, -0.2), null, f.sell * 2 + 2, { type: 'food', heal: f.heal, desc: `Cooked ${f.name.toLowerCase()}. Heals ${f.heal} HP.` });
  });
  I('charred_fish', 'Charred Fish', 'burnt', '#222', null, 1, { desc: 'Burnt beyond recognition.' });
  I('raw_meat', 'Raw Meat', 'meat', '#c4524a', null, 3, { desc: 'Cook it before eating.' });
  I('roast_meat', 'Roast Meat', 'meat', '#8a4a2a', null, 8, { type: 'food', heal: 40, desc: 'Hearty roast. Heals 40 HP.' });
  I('trail_ration', 'Trail Ration', 'pouch', '#9a7a4a', null, 6, { type: 'food', heal: 60, desc: 'Brinwick travel bread and dried fruit. Heals 60 HP.' });

  // Misc
  I('ashes', 'Ashes', 'ash', '#888', null, 2, { desc: 'What remains of a fire. Alchemists use these.' });
  I('ember_shard', 'Ember Shard', 'ember', '#ff6a2a', null, 120, { desc: 'A shard of living flame that never cools.', rare: true });
  I('amberdrop_resin', 'Amberdrop Resin', 'resin', '#e7a33a', null, 150, { desc: 'Rare golden sap that weeps from old trees.', rare: true });
  I('bones', 'Bones', 'bones', '#eee', null, 3, { desc: 'Bones of a slain creature.' });
  I('boar_hide', 'Boar Hide', 'hide', '#8a5a3a', null, 12, { desc: 'Tough hide. Crafting will use this.' });
  I('wolf_pelt', 'Wolf Pelt', 'hide', '#8a8f99', null, 25, { desc: 'A thick grey pelt.' });
  I('gloom_spores', 'Gloom Spores', 'seed', '#6a5aa0', null, 15, { desc: 'Faintly glowing spores. Useful for Alchemy later.' });
  I('wyrm_scale', 'Wyrm Scale', 'shield', '#b0482a', '#ff9a3a', 140, { desc: 'A heat-hardened scale from a young wyrm.' });
  I('coin_pouch', 'Coin Pouch', 'pouch', '#6a4a2a', null, 0, { type: 'open', desc: 'Jingles nicely. Open it for coins.', open: { gold: [20, 150] } });
  I('sunken_chest', 'Sunken Chest', 'chest', '#6a5a3a', null, 0, {
    type: 'open', rare: true, desc: 'Barnacle crusted and still locked. Open it to see what is inside.',
    open: { gold: [150, 900], table: [['rough_amber', 1, 30], ['rough_sapphire', 1, 20], ['rough_ruby', 1, 12], ['silver_bar', 3, 20], ['gold_bar', 2, 12], ['ember_shard', 1, 6]] }
  });
  I('warden_sigil', 'Warden\'s Sigil', 'sigil', '#ff7a3a', null, 500, { desc: 'A burning sigil. Offer one at the Hollow Throne to challenge Varkhul.', rare: true });

  // Bars & smithing tiers
  const BARS = [
    { id: 'bronze', name: 'Bronze', color: '#c27a3a', level: 1, xp: 7, inputs: { copper_ore: 1, tin_ore: 1 }, sell: 6 },
    { id: 'iron', name: 'Iron', color: '#8e98a3', level: 15, xp: 12, inputs: { iron_ore: 1 }, sell: 12 },
    { id: 'silver', name: 'Silver', color: '#e1e7ef', level: 20, xp: 15, inputs: { silver_ore: 1 }, sell: 25 },
    { id: 'steel', name: 'Steel', color: '#b9c3cf', level: 30, xp: 18, inputs: { iron_ore: 1, coal: 2 }, sell: 35 },
    { id: 'gold', name: 'Gold', color: '#f2c443', level: 40, xp: 24, inputs: { gold_ore: 1 }, sell: 65 },
    { id: 'cobalt', name: 'Cobalt', color: '#3a6fd6', level: 45, xp: 30, inputs: { cobalt_ore: 1, coal: 3 }, sell: 90 },
    { id: 'velmorite', name: 'Velmorite', color: '#2fbf9a', level: 60, xp: 44, inputs: { velmorite_ore: 1, coal: 4 }, sell: 170 },
    { id: 'aetherium', name: 'Aetherium', color: '#c56cf0', level: 80, xp: 66, inputs: { aetherium_ore: 1, coal: 6 }, sell: 360 },
  ];
  BARS.forEach(b => I(b.id + '_bar', b.name + ' Bar', 'bar', b.color, null, b.sell, { desc: `A refined bar of ${b.name.toLowerCase()}.` }));

  const TIERS = [
    { id: 'bronze', name: 'Bronze', level: 1, eq: 1, mult: 1, trim: '#7a4a1a' },
    { id: 'iron', name: 'Iron', level: 15, eq: 10, mult: 2, trim: '#5a6068' },
    { id: 'steel', name: 'Steel', level: 30, eq: 20, mult: 3.2, trim: '#6a7686' },
    { id: 'cobalt', name: 'Cobalt', level: 45, eq: 30, mult: 4.6, trim: '#c9a24a' },
    { id: 'velmorite', name: 'Velmorite', level: 60, eq: 45, mult: 6.4, trim: '#e9eef6' },
    { id: 'aetherium', name: 'Aetherium', level: 80, eq: 60, mult: 8.8, trim: '#ffd76a' },
  ];
  const PIECES = [
    { id: 'dagger', name: 'Dagger', slot: 'weapon', bars: 1, off: 0, cat: 'Weapons', stats: { acc: 4, str: 3 }, speed: 2200 },
    { id: 'sword', name: 'Sword', slot: 'weapon', bars: 2, off: 2, cat: 'Weapons', stats: { acc: 7, str: 6 }, speed: 2600 },
    { id: 'greataxe', name: 'Greataxe', slot: 'weapon', bars: 4, off: 9, cat: 'Weapons', stats: { acc: 7, str: 11 }, speed: 3400, twoHanded: true },
    { id: 'gloves', name: 'Gauntlets', slot: 'gloves', bars: 2, off: 1, cat: 'Armour', stats: { def: 2, acc: 1 } },
    { id: 'boots', name: 'Greaves', slot: 'boots', bars: 2, off: 3, cat: 'Armour', stats: { def: 2 } },
    { id: 'helmet', name: 'Helm', slot: 'helmet', bars: 2, off: 4, cat: 'Armour', stats: { def: 3 } },
    { id: 'shield', name: 'Kite Shield', slot: 'shield', bars: 3, off: 6, cat: 'Armour', stats: { def: 5 } },
    { id: 'legs', name: 'Legguards', slot: 'legs', bars: 4, off: 8, cat: 'Armour', stats: { def: 6 } },
    { id: 'body', name: 'Cuirass', slot: 'body', bars: 5, off: 10, cat: 'Armour', stats: { def: 8 } },
  ];
  const SMITH_RECIPES = [];
  BARS.forEach(b => SMITH_RECIPES.push({
    id: b.id + '_bar', cat: 'Smelting', name: b.name + ' Bar', level: b.level, xp: b.xp, time: 2,
    inputs: b.inputs, output: b.id + '_bar', qty: 1, sub: 'Bars',
  }));
  TIERS.forEach(t => {
    const bar = BARS.find(b => b.id === t.id);
    PIECES.forEach(p => {
      const id = t.id + '_' + p.id;
      const stats = {};
      for (const k in p.stats) stats[k] = Math.max(1, Math.round(p.stats[k] * t.mult));
      I(id, `${t.name} ${p.name}`, p.id, bar.color, t.trim, Math.round(p.bars * bar.sell * 1.25), {
        type: 'equipment', slot: p.slot, stats, speed: p.speed, twoHanded: !!p.twoHanded,
        req: p.slot === 'weapon' ? { attack: t.eq } : { defence: t.eq },
        desc: `${t.name} ${p.name.toLowerCase()} forged in Velmor.`,
      });
      SMITH_RECIPES.push({
        id, cat: t.name + ' Gear', sub: p.cat, name: ITEMS[id].name, level: Math.min(99, t.level + p.off),
        xp: Math.round(bar.xp * p.bars * 1.1), time: 2.5, inputs: { [t.id + '_bar']: p.bars }, output: id, qty: 1,
      });
    });
  });
  const SMITH_CATS = ['Smelting'].concat(TIERS.map(t => t.name + ' Gear'));

  // Unique equipment
  I('mossheart_amulet', 'Mossheart Amulet', 'amulet', '#c9a24a', '#3fbf7f', 400, { type: 'equipment', slot: 'amulet', stats: { acc: 4, def: 4 }, req: {}, rare: true, desc: 'A charm of living moss. Gifted to those who protect Brinwick.' });
  I('band_of_embers', 'Band of Embers', 'ring', '#c9a24a', '#ff6a2a', 1500, { type: 'equipment', slot: 'ring', stats: { str: 10 }, req: { strength: 25 }, rare: true, desc: 'Warm to the touch. Your blows land harder.' });
  I('wardens_edge', 'Warden\'s Edge', 'sword', '#ff8a4a', '#2a2a2a', 25000, { type: 'equipment', slot: 'weapon', stats: { acc: 72, str: 80 }, speed: 2400, req: { attack: 60 }, rare: true, desc: 'Varkhul\'s own blade, still smouldering.' });
  I('hollow_crown', 'Hollow Crown', 'helmet', '#d9b44a', '#ff6a2a', 25000, { type: 'equipment', slot: 'helmet', stats: { def: 30, str: 8 }, req: { defence: 60 }, rare: true, desc: 'The crown of the Ashen Kingdom. It whispers.' });
  I('starstone_amulet', 'Starstone Amulet', 'amulet', '#e9e6ff', '#8a5cf0', 6000, { type: 'equipment', slot: 'amulet', stats: { acc: 14, str: 6, def: 6 }, req: { attack: 40 }, rare: true, desc: 'Lit by a fallen star.' });

  const SLOTS = ['helmet', 'amulet', 'weapon', 'body', 'shield', 'legs', 'gloves', 'boots', 'ring'];

  // ------------------------------------------------------------------ gathering actions
  const ACTIONS = {
    woodcutting: TREES.map(t => ({
      id: t.id, name: t.name, kind: 'Tree', level: t.level, xp: t.xp, time: t.time,
      art: { type: 'tree', style: t.style, crown: t.crown, trunk: t.trunk },
      output: t.id + '_log', qty: 1,
      rare: [{ item: 'amberdrop_resin', chance: 0.004 }],
    })),
    mining: ROCKS.map(r => ({
      id: r.id, name: r.name, kind: r.kind, level: r.level, xp: r.xp, time: r.time,
      art: { type: 'rock', color: r.color }, output: r.item, qty: 1,
      rare: [{ gem: true, chance: 0.01 }],
    })),
    fishing: FISH.map(f => ({
      id: f.id, name: f.name, kind: 'Fishing Spot', level: f.level, xp: f.xp, time: f.time,
      art: { type: 'fishspot', color: f.color }, output: 'raw_' + f.id, qty: 1,
      rare: [{ item: 'sunken_chest', chance: 0.003 }],
    })),
  };

  const PRODUCE = {
    smithing: SMITH_RECIPES,
    cooking: FISH.map(f => ({
      id: f.id, cat: 'Fish', sub: 'Fish', name: f.name, level: f.level, xp: f.cookXp, time: 2.5,
      inputs: { ['raw_' + f.id]: 1 }, output: f.id, qty: 1, burn: 'charred_fish',
    })).concat([{ id: 'roast_meat', cat: 'Fish', sub: 'Meat', name: 'Roast Meat', level: 1, xp: 8, time: 2.5, inputs: { raw_meat: 1 }, output: 'roast_meat', qty: 1, burn: 'charred_fish' }]),
    firemaking: TREES.map(t => ({
      id: t.id, cat: 'Logs', sub: 'Logs', name: t.name + ' Logs', level: t.level, xp: Math.round(t.xp * 1.5), time: 2,
      inputs: { [t.id + '_log']: 1 }, output: null, qty: 0,
      extra: [{ item: 'ashes', chance: 0.35 }, { item: 'ember_shard', chance: 0.006 }],
    })),
  };
  const PRODUCE_CATS = { smithing: SMITH_CATS, cooking: ['Fish'], firemaking: ['Logs'] };

  // ------------------------------------------------------------------ thieving
  const THIEVING = [
    { id: 'farmhand', name: 'Brinwick Farmhand', level: 1, xp: 8, time: 3, gold: [1, 12], color: '#7a8a3a', drops: [['raw_meat', 1, 0.05], ['coin_pouch', 1, 0.01]] },
    { id: 'dockhand', name: 'Saltmarsh Dockhand', level: 10, xp: 15, time: 3, gold: [5, 25], color: '#3a5f8a', drops: [['raw_reedfin', 3, 0.1], ['sunken_chest', 1, 0.003]] },
    { id: 'trader', name: 'Market Trader', level: 20, xp: 24, time: 3, gold: [10, 45], color: '#a0482a', drops: [['coin_pouch', 1, 0.05], ['gem', 1, 0.01]] },
    { id: 'watchman', name: 'City Watchman', level: 35, xp: 38, time: 3, gold: [20, 80], color: '#4a5a6a', drops: [['steel_dagger', 1, 0.01], ['coin_pouch', 1, 0.06]] },
    { id: 'merchant', name: 'Guild Merchant', level: 50, xp: 55, time: 3, gold: [40, 150], color: '#6a3a8a', drops: [['gem', 1, 0.03], ['gold_bar', 1, 0.05]] },
    { id: 'noble', name: 'Velmor Noble', level: 65, xp: 80, time: 3, gold: [80, 300], color: '#8a2a3a', drops: [['gem', 1, 0.04], ['mossheart_amulet', 1, 0.005]] },
    { id: 'arcanist', name: 'Wandering Arcanist', level: 80, xp: 115, time: 3, gold: [150, 500], color: '#2a3a8a', drops: [['ember_shard', 1, 0.1], ['band_of_embers', 1, 0.003], ['starstone_amulet', 1, 0.001]] },
  ];

  // ------------------------------------------------------------------ combat
  const MONSTERS = {
    bog_rat: { name: 'Bog Rat', shape: 'rat', color: '#6a5a4a', level: 2, hp: 30, maxHit: 9, att: 1, def: 1, interval: 2600, gold: [1, 8], drops: [['bones', 1, 1], ['raw_meat', 1, 0.2], ['copper_ore', 2, 0.05]] },
    thornback_boar: { name: 'Thornback Boar', shape: 'boar', color: '#7a4a2a', color2: '#3a2a1a', level: 8, hp: 70, maxHit: 18, att: 6, def: 5, interval: 2800, gold: [3, 15], drops: [['bones', 1, 1], ['raw_meat', 2, 0.6], ['boar_hide', 1, 0.3]] },
    gloomcap: { name: 'Gloomcap', shape: 'shroom', color: '#5a3a8a', color2: '#b49ae6', level: 5, hp: 50, maxHit: 13, att: 4, def: 3, interval: 3000, gold: [2, 10], drops: [['gloom_spores', 1, 0.4]] },
    grey_wolf: { name: 'Grey Wolf', shape: 'wolf', color: '#7a7f88', level: 18, hp: 150, maxHit: 45, att: 18, def: 14, interval: 2400, gold: [8, 30], drops: [['bones', 1, 1], ['wolf_pelt', 1, 0.4], ['raw_meat', 2, 0.4]] },
    road_bandit: { name: 'Roadside Bandit', shape: 'humanoid', color: '#5a3a2a', color2: '#d9a77c', level: 24, hp: 200, maxHit: 55, att: 22, def: 20, interval: 2600, gold: [20, 60], drops: [['bones', 1, 1], ['coin_pouch', 1, 0.1], ['iron_dagger', 1, 0.03], ['iron_sword', 1, 0.01], ['gem', 1, 0.02]] },
    bark_spirit: { name: 'Bark Spirit', shape: 'spirit', color: '#6a8a4a', eye: '#d6ff7a', level: 28, hp: 260, maxHit: 60, att: 25, def: 28, interval: 3000, gold: [15, 45], drops: [['duskoak_log', 5, 0.5], ['mirewillow_log', 3, 0.2], ['amberdrop_resin', 1, 0.05]] },
    rust_golem: { name: 'Rustbound Golem', shape: 'golem', color: '#8a5a3a', color2: '#5a3a2a', eye: '#ff9a3a', level: 46, hp: 600, maxHit: 110, att: 40, def: 48, interval: 3400, gold: [40, 120], drops: [['iron_ore', 3, 0.4], ['coal', 4, 0.4], ['cobalt_ore', 2, 0.1], ['warden_sigil', 1, 0.015]] },
    ember_wyrmling: { name: 'Ember Wyrmling', shape: 'wyrm', color: '#c4532e', color2: '#7a2a1a', level: 48, hp: 520, maxHit: 130, att: 45, def: 38, interval: 2800, gold: [50, 140], drops: [['bones', 1, 1], ['wyrm_scale', 1, 0.2], ['ember_shard', 1, 0.1], ['warden_sigil', 1, 0.02]] },
    ashen_shade: { name: 'Ashen Shade', shape: 'spirit', color: '#4a4a52', eye: '#ff6a2a', level: 44, hp: 450, maxHit: 100, att: 42, def: 40, interval: 2600, gold: [45, 120], drops: [['ashes', 3, 0.8], ['ember_shard', 1, 0.15], ['warden_sigil', 1, 0.02]] },
    drowned_knight: { name: 'Drowned Knight', shape: 'humanoid', color: '#3a5a6a', color2: '#7a9aa0', eye: '#9fdcf5', level: 64, hp: 1000, maxHit: 180, att: 60, def: 62, interval: 3000, gold: [90, 250], drops: [['bones', 1, 1], ['steel_body', 1, 0.03], ['cobalt_sword', 1, 0.01], ['sunken_chest', 1, 0.05], ['warden_sigil', 1, 0.03]] },
    mirewyrm: { name: 'Mirewyrm', shape: 'wyrm', color: '#4a6a3a', color2: '#2a3a1a', eye: '#d6ff7a', level: 68, hp: 1200, maxHit: 210, att: 65, def: 58, interval: 3200, gold: [100, 280], drops: [['bones', 1, 1], ['wyrm_scale', 2, 0.4], ['raw_stormjaw', 3, 0.2], ['warden_sigil', 1, 0.03]] },
    varkhul: { name: 'Varkhul, the Ashen Warden', shape: 'king', color: '#2a2228', color2: '#6a5a5a', eye: '#ff6a2a', level: 92, hp: 4500, maxHit: 320, att: 80, def: 75, interval: 3000, gold: [1500, 4000], boss: true, cost: 'warden_sigil',
      drops: [['wardens_edge', 1, 0.08], ['hollow_crown', 1, 0.08], ['band_of_embers', 1, 0.15], ['velmorite_bar', 10, 0.5], ['aetherium_ore', 5, 0.3], ['starstone', 1, 0.1]] },
  };
  for (const id in MONSTERS) MONSTERS[id].id = id;

  const AREAS = [
    { id: 'mosswater', name: 'Mosswater Fields', desc: 'Damp meadows on the edge of Brinwick. A good place to swing your first blade.', monsters: ['bog_rat', 'gloomcap', 'thornback_boar'], color: '#3f8f4a' },
    { id: 'hollowpine', name: 'Hollowpine Woods', desc: 'Old forest roads where bandits and wolves prey on travellers.', monsters: ['grey_wolf', 'road_bandit', 'bark_spirit'], color: '#2a6a3a' },
    { id: 'cindercrag', name: 'Cindercrag Depths', desc: 'Volcanic mines where the Ashen Kingdom once forged its weapons.', monsters: ['ashen_shade', 'rust_golem', 'ember_wyrmling'], color: '#a0482a' },
    { id: 'saltmarsh', name: 'Sunken Saltmarsh', desc: 'A drowned city swallowed by the tide. Its guardians never left.', monsters: ['drowned_knight', 'mirewyrm'], color: '#3a5f8a' },
    { id: 'throne', name: 'The Hollow Throne', desc: 'The seat of Varkhul. Each challenge costs a Warden\'s Sigil.', monsters: ['varkhul'], color: '#6a2a2a', boss: true },
  ];

  const STYLES = [
    { id: 'attack', name: 'Precise', desc: 'Trains Attack. +3 hidden Attack levels.' },
    { id: 'strength', name: 'Forceful', desc: 'Trains Strength. +3 hidden Strength levels.' },
    { id: 'defence', name: 'Guarded', desc: 'Trains Defence. +3 hidden Defence levels.' },
  ];

  // ------------------------------------------------------------------ shop
  const TOOL_TIERS = [
    { name: 'Bronze', cost: 0, level: 1, speed: 0 },
    { name: 'Iron', cost: 600, level: 10, speed: 0.08 },
    { name: 'Steel', cost: 3000, level: 20, speed: 0.15 },
    { name: 'Cobalt', cost: 15000, level: 35, speed: 0.22 },
    { name: 'Velmorite', cost: 60000, level: 50, speed: 0.30 },
    { name: 'Aetherium', cost: 240000, level: 70, speed: 0.40 },
  ];
  const TOOLS = {
    axe: { name: 'Axe', skill: 'woodcutting', icon: 'axe' },
    pickaxe: { name: 'Pickaxe', skill: 'mining', icon: 'pickaxe' },
    rod: { name: 'Fishing Rod', skill: 'fishing', icon: 'rod' },
  };
  const AUTO_EAT = [
    { name: 'Basic Instinct', threshold: 0.2 },
    { name: 'Auto Eat I', cost: 1500, threshold: 0.3 },
    { name: 'Auto Eat II', cost: 20000, threshold: 0.45 },
    { name: 'Auto Eat III', cost: 120000, threshold: 0.6 },
  ];
  const SHOP_GOODS = [
    { item: 'trail_ration', cost: 30 },
    { item: 'bronze_sword', cost: 60 },
    { item: 'bronze_helmet', cost: 60 },
    { item: 'bronze_shield', cost: 90 },
  ];

  // ------------------------------------------------------------------ quests
  const QUESTS = [
    { id: 'kindling', name: 'Kindling for Brinwick', giver: 'Elder Maro', text: 'Winter is coming early to Brinwick. The elder needs birch logs for the hall fires.', req: { deliver: { pale_birch_log: 25 } }, reward: { gold: 300, xp: { woodcutting: 400 } } },
    { id: 'apprentice', name: 'The Smith\'s Apprentice', giver: 'Hesta Anvilborn', text: 'Hesta will teach you her craft, but first she wants proof you can smelt.', req: { deliver: { bronze_bar: 10 } }, reward: { gold: 500, xp: { smithing: 600 }, items: { iron_bar: 5 } } },
    { id: 'granary', name: 'Rats in the Granary', giver: 'Farmer Tolly', text: 'Bog rats have gnawed through half the harvest. Clear them out.', req: { kill: { bog_rat: 20 } }, reward: { gold: 400, items: { mossheart_amulet: 1 } } },
    { id: 'fresh_catch', name: 'Fresh Catch', giver: 'Innkeeper Bram', text: 'The Copper Kettle inn needs cooked trout for a wedding feast.', req: { deliver: { brook_trout: 20 } }, reward: { gold: 900, xp: { cooking: 1200 } } },
    { id: 'sticky', name: 'Sticky Fingers', giver: 'A hooded stranger', text: 'Prove your hands are quick enough for the Gloveless Guild.', req: { level: { thieving: 15 } }, reward: { gold: 1200, items: { coin_pouch: 10 } } },
    { id: 'road_warden', name: 'Road Warden', giver: 'Captain Ilsa', text: 'Bandits hold the Hollowpine road. Break their hold.', req: { kill: { road_bandit: 30 } }, reward: { gold: 2500, items: { band_of_embers: 1 } } },
    { id: 'cindercrag', name: 'Into the Cindercrag', giver: 'Hesta Anvilborn', text: 'The old Ashen forges can be relit with enough iron.', req: { deliver: { iron_bar: 50, coal: 50 } }, reward: { gold: 6000, xp: { smithing: 8000, mining: 4000 } } },
    { id: 'warden', name: 'The Ashen Warden', giver: 'Elder Maro', text: 'Varkhul stirs beneath the Cindercrag. End the Ashen Kingdom once and for all.', req: { kill: { varkhul: 1 } }, reward: { gold: 25000, items: { starstone: 3 } } },
  ];

  // ------------------------------------------------------------------ lore
  const LORE = [
    'Three hundred years ago the Ashen Kingdom ruled Velmor from a throne of black glass. When its last king, Varkhul, tried to bind the land\'s living flame to his crown, the mountains split and the kingdom burned.',
    'From the ashes rose the free towns: Brinwick on the river, Saltmarsh by the sea and the mining camps of the Cindercrag. Their folk cut, mine, fish and forge to rebuild what was lost.',
    'But the Warden never truly died. His Sigils still burn in the deep places, and those who gather enough of them can find their way to the Hollow Throne.',
  ];

  window.Data = {
    VERSION, SKILLS, SKILL, ITEMS, TREES, ROCKS, GEMS, FISH, BARS, TIERS, PIECES, SLOTS,
    ACTIONS, PRODUCE, PRODUCE_CATS, THIEVING, MONSTERS, AREAS, STYLES,
    TOOL_TIERS, TOOLS, AUTO_EAT, SHOP_GOODS, QUESTS, LORE,
  };
})();
