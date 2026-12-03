/* Velmor Idle - data registry.
 * Every skill, action, item, monster, upgrade and reward is registered here as data.
 * Content files call these helpers; the engine only reads the registry. */
(function () {
  'use strict';

  const R = {
    skills: {}, skillList: [],
    items: {}, itemList: [],
    actions: {}, actionIndex: {},
    monsters: {}, areas: [], dungeons: [],
    upgrades: {}, upgradeIndex: {},
    prayers: [], spells: [], farming: { plots: [], crops: {} },
    astrology: [], sets: {}, achievements: [], shop: [], slayerShop: [],
    relics: {}, milestones: {}, poolMilestones: {}, errors: [],
  };

  function slug(s) { return String(s).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function xpFor(level, time) { return Math.round(time * (4 + level * 0.75)); }
  function round(n) { return Math.round(n); }

  // ---------------------------------------------------------------- skills
  R.skill = function (def) {
    def = Object.assign({ actions: [], cats: [], layout: 'cards', type: 'action' }, def);
    R.skills[def.id] = def;
    R.skillList.push(def);
    R.actions[def.id] = R.actions[def.id] || [];
    R.actionIndex[def.id] = R.actionIndex[def.id] || {};
    return def;
  };

  // ---------------------------------------------------------------- items
  // def: {id?, name, icon, c1, c2, sell, cat, skill (source), desc, rare, equip, food, potion, passive, open, ...}
  R.item = function (def) {
    const id = def.id || slug(def.name);
    if (R.items[id]) { R.errors.push('Duplicate item id ' + id); return id; }
    const it = Object.assign({ sell: 1, cat: 'Materials', icon: 'pouch', c1: '#888888' }, def, { id });
    R.items[id] = it;
    R.itemList.push(it);
    return id;
  };
  R.ensureItem = function (def) { const id = def.id || slug(def.name); return R.items[id] ? id : R.item(def); };

  // ---------------------------------------------------------------- actions
  // def: {id?, name, level, time, xp?, inputs?, outputs?, table?, success?, crit?, rare?, gold?, req?, cat?, art?}
  R.action = function (skill, def) {
    const id = def.id || slug(def.name);
    const a = Object.assign({ level: 1, time: 3, cat: 'All', inputs: null, outputs: [], rare: [] }, def, { id, skill });
    if (a.xp === undefined) a.xp = xpFor(a.level, a.time);
    if (a.masteryXp === undefined) a.masteryXp = Math.max(1, Math.round(a.xp * 0.5));
    if (R.actionIndex[skill][id]) { R.errors.push(`Duplicate action ${skill}:${id}`); return a; }
    R.actions[skill].push(a);
    R.actionIndex[skill][id] = a;
    return a;
  };

  // ---------------------------------------------------------------- upgrades (one-time, permanent)
  // def: {id, name, level, costs:{gold, items:{}}, mods:{}, desc, requires?}
  R.upgrade = function (skill, def) {
    const id = def.id || slug(def.name);
    const u = Object.assign({ level: 1, costs: {}, mods: {} }, def, { id, skill });
    (R.upgrades[skill] = R.upgrades[skill] || []).push(u);
    R.upgradeIndex[id] = u;
    return u;
  };

  R.monster = function (def) {
    const id = def.id || slug(def.name);
    const m = Object.assign({ drops: [], attackType: 'melee', interval: 3000, gold: [0, 0] }, def, { id });
    R.monsters[id] = m;
    return m;
  };

  // ---------------------------------------------------------------- validation
  R.validate = function () {
    const err = R.errors;
    const chk = (id, where) => { if (id && !R.items[id] && id !== 'gold' && id !== 'gem') err.push(`Unknown item "${id}" in ${where}`); };
    for (const s in R.actions) R.actions[s].forEach(a => {
      const w = `${s}:${a.id}`;
      if (a.inputs) for (const k in a.inputs) chk(k, w);
      (a.outputs || []).forEach(o => chk(o.item, w));
      (a.table || []).forEach(o => chk(o.item, w));
      (a.rare || []).forEach(o => chk(o.item, w));
      if (a.consume) chk(a.consume.item, w);
    });
    for (const id in R.monsters) R.monsters[id].drops.forEach(d => chk(d.item, 'monster ' + id));
    R.itemList.forEach(it => {
      if (it.open && it.open.table) it.open.table.forEach(e => chk(e.item, 'open ' + it.id));
    });
    for (const s in R.upgrades) R.upgrades[s].forEach(u => { for (const k in (u.costs.items || {})) chk(k, 'upgrade ' + u.id); });
    R.farming.plots.forEach(p => (p.crops || []).forEach(c => { chk(c.seed, 'farm'); chk(c.crop, 'farm'); }));
    R.dungeons.forEach(d => d.monsters.forEach(m => { if (!R.monsters[m]) err.push('Unknown monster ' + m + ' in ' + d.id); }));
    R.areas.forEach(a => a.monsters.forEach(m => { if (!R.monsters[m]) err.push('Unknown monster ' + m + ' in ' + a.id); }));
    return err;
  };

  // ---------------------------------------------------------------- shared material tables
  // metal tiers: melee gear, tools, arrowheads; level = smithing level of the bar
  R.METALS = [
    { id: 'bronze', name: 'Bronze', color: '#c27a3a', trim: '#7a4a1a', level: 1, ores: { copper_ore: 1, tin_ore: 1 }, coal: 0 },
    { id: 'iron', name: 'Iron', color: '#8e98a3', trim: '#5a6068', level: 10, ores: { iron_ore: 1 }, coal: 0 },
    { id: 'steel', name: 'Steel', color: '#b9c3cf', trim: '#6a7686', level: 20, ores: { iron_ore: 1 }, coal: 2 },
    { id: 'cobalt', name: 'Cobalt', color: '#3a6fd6', trim: '#c9a24a', level: 30, ores: { cobalt_ore: 1 }, coal: 2 },
    { id: 'verdite', name: 'Verdite', color: '#3fae6a', trim: '#1f5a34', level: 40, ores: { verdite_ore: 1 }, coal: 3 },
    { id: 'duskiron', name: 'Duskiron', color: '#6a5a8a', trim: '#c9b4ff', level: 50, ores: { dusk_ore: 1 }, coal: 3 },
    { id: 'velmorite', name: 'Velmorite', color: '#2fbf9a', trim: '#e9eef6', level: 60, ores: { velmorite_ore: 1 }, coal: 4 },
    { id: 'emberite', name: 'Emberite', color: '#e0602a', trim: '#3a1a0a', level: 70, ores: { emberite_ore: 1 }, coal: 4 },
    { id: 'glacite', name: 'Glacite', color: '#9fd3e6', trim: '#3a6a8a', level: 78, ores: { glacite_ore: 1 }, coal: 5 },
    { id: 'aetherium', name: 'Aetherium', color: '#c56cf0', trim: '#ffd76a', level: 85, ores: { aetherium_ore: 1 }, coal: 6 },
    { id: 'starmetal', name: 'Starmetal', color: '#f2e27a', trim: '#5a4a10', level: 92, ores: { starmetal_ore: 1 }, coal: 6 },
    { id: 'voidsteel', name: 'Voidsteel', color: '#4a3a6a', trim: '#ff4ad6', level: 99, ores: { void_ore: 1 }, coal: 8 },
    { id: 'celestine', name: 'Celestine', color: '#e6f0ff', trim: '#6ab0ff', level: 108, ores: { celestine_ore: 1, starmetal_ore: 1 }, coal: 8 },
  ];
  R.METALS.forEach((m, i) => { m.tier = i; m.mult = 1 + i * 1.0 + i * i * 0.08; m.eq = [1, 10, 20, 30, 40, 50, 60, 70, 78, 85, 92, 99, 108][i]; });

  R.TREES = [
    { id: 'pale_birch', name: 'Pale Birch', style: 'round', crown: '#c9d97a', trunk: '#d8d0bc', level: 1 },
    { id: 'duskoak', name: 'Duskoak', style: 'round', crown: '#3f8f4a', trunk: '#6b4426', level: 10 },
    { id: 'mirewillow', name: 'Mirewillow', style: 'willow', crown: '#7fb89a', trunk: '#5e5440', level: 20 },
    { id: 'thornpine', name: 'Thornpine', style: 'pine', crown: '#2f6a3a', trunk: '#4a3420', level: 28 },
    { id: 'emberpine', name: 'Emberpine', style: 'pine', crown: '#c4532e', trunk: '#4a2c1c', level: 35 },
    { id: 'silverbark', name: 'Silverbark', style: 'round', crown: '#a8c8b0', trunk: '#c8ccd2', level: 42 },
    { id: 'frostyew', name: 'Frostyew', style: 'pine', crown: '#9fd3e6', trunk: '#5b6270', level: 50 },
    { id: 'bloodwood', name: 'Bloodwood', style: 'round', crown: '#a02a3a', trunk: '#5a1a1a', level: 57 },
    { id: 'starbark', name: 'Starbark', style: 'star', crown: '#334a8a', trunk: '#2c2a3a', level: 64 },
    { id: 'gloamwood', name: 'Gloamwood', style: 'dead', crown: '#6b3f8f', trunk: '#3a2a40', level: 71 },
    { id: 'sunheart', name: 'Sunheart', style: 'round', crown: '#f2b632', trunk: '#8a5a2a', level: 78 },
    { id: 'wyrmroot', name: 'Wyrmroot', style: 'willow', crown: '#4a6a3a', trunk: '#2a3a1a', level: 85 },
    { id: 'elderheart', name: 'Elderheart', style: 'round', crown: '#d6a83a', trunk: '#7a3a2a', level: 92 },
    { id: 'aether_cedar', name: 'Aether Cedar', style: 'star', crown: '#c56cf0', trunk: '#3a2a5a', level: 104 },
  ];
  R.TREES.forEach((t, i) => { t.tier = i; t.log = t.id + '_log'; });

  R.GEMS = [
    { id: 'amber', name: 'Amber', c: '#e7a33a', level: 1 }, { id: 'jade', name: 'Jade', c: '#5fbf8a', level: 10 },
    { id: 'topaz', name: 'Topaz', c: '#f2c443', level: 20 }, { id: 'sapphire', name: 'Sapphire', c: '#3a6fd6', level: 30 },
    { id: 'emerald', name: 'Emerald', c: '#2fbf6a', level: 40 }, { id: 'ruby', name: 'Ruby', c: '#d6304a', level: 50 },
    { id: 'amethyst', name: 'Amethyst', c: '#9a5ad6', level: 58 }, { id: 'diamond', name: 'Diamond', c: '#e9f4ff', level: 66 },
    { id: 'onyx', name: 'Onyx', c: '#2a2a32', level: 74 }, { id: 'moonstone', name: 'Moonstone', c: '#c8d8f0', level: 82 },
    { id: 'sunstone', name: 'Sunstone', c: '#ff9a3a', level: 90 }, { id: 'starstone', name: 'Starstone', c: '#f6f0ff', level: 98 },
  ];
  R.GEMS.forEach((g, i) => { g.tier = i; g.rough = 'rough_' + g.id; g.cut = 'cut_' + g.id; });

  R.HIDES = [
    { id: 'boar', name: 'Boar', set: 'Boarhide', c: '#8a5a3a', level: 1 },
    { id: 'wolf', name: 'Wolf', set: 'Wolfhide', c: '#8a8f99', level: 12 },
    { id: 'stag', name: 'Stag', set: 'Stagleather', c: '#a8743a', level: 24 },
    { id: 'bear', name: 'Bear', set: 'Bearhide', c: '#5a3a2a', level: 36 },
    { id: 'drake', name: 'Drake', set: 'Drakehide', c: '#3a8a5a', level: 48 },
    { id: 'basilisk', name: 'Basilisk', set: 'Basiliskhide', c: '#8a8a3a', level: 60 },
    { id: 'wyrm', name: 'Wyrm', set: 'Wyrmscale', c: '#b0482a', level: 72 },
    { id: 'shadow', name: 'Shadowstalker', set: 'Shadowhide', c: '#3a3248', level: 86 },
  ];
  R.HIDES.forEach((h, i) => { h.tier = i; h.hide = h.id + '_hide'; h.leather = h.id + '_leather'; });

  R.CLOTHS = [
    { id: 'linen', name: 'Linen', set: 'Apprentice', c: '#d9d0b4', level: 1 },
    { id: 'cotton', name: 'Cotton', set: 'Acolyte', c: '#e9e6dc', level: 15 },
    { id: 'silk', name: 'Silk', set: 'Mystic', c: '#6a8ad6', level: 30 },
    { id: 'spellcloth', name: 'Spellcloth', set: 'Sorcerer', c: '#8a3ad6', level: 45 },
    { id: 'moonweave', name: 'Moonweave', set: 'Archmage', c: '#c8d8f0', level: 60 },
    { id: 'starweave', name: 'Starweave', set: 'Astral', c: '#334a8a', level: 75 },
    { id: 'voidweave', name: 'Voidweave', set: 'Voidbound', c: '#3a2a5a', level: 88 },
    { id: 'celestial_weave', name: 'Celestial Weave', set: 'Celestial', c: '#f2e6ff', level: 102 },
  ];
  R.CLOTHS.forEach((c, i) => { c.tier = i; c.cloth = c.id + '_cloth'; });

  R.RUNES = [
    { id: 'air', name: 'Air', c: '#d8e8f0', level: 1, ess: 'plain_essence' }, { id: 'mind', name: 'Mind', c: '#e09a3a', level: 2, ess: 'plain_essence' },
    { id: 'water', name: 'Water', c: '#3a8ee6', level: 5, ess: 'plain_essence' }, { id: 'earth', name: 'Earth', c: '#8a6a3a', level: 9, ess: 'plain_essence' },
    { id: 'fire', name: 'Fire', c: '#e2482a', level: 14, ess: 'plain_essence' }, { id: 'body', name: 'Body', c: '#3a6ad6', level: 20, ess: 'plain_essence' },
    { id: 'chaos', name: 'Chaos', c: '#e0c03a', level: 27, ess: 'charged_essence' }, { id: 'nature', name: 'Nature', c: '#3fae4b', level: 35, ess: 'charged_essence' },
    { id: 'law', name: 'Law', c: '#3a4ad6', level: 44, ess: 'charged_essence' }, { id: 'death', name: 'Death', c: '#e9e6e0', level: 54, ess: 'charged_essence' },
    { id: 'blood', name: 'Blood', c: '#a01a2a', level: 65, ess: 'arcane_essence' }, { id: 'soul', name: 'Soul', c: '#7a6ad6', level: 75, ess: 'arcane_essence' },
    { id: 'astral', name: 'Astral', c: '#c8b4ff', level: 82, ess: 'arcane_essence' }, { id: 'void', name: 'Void', c: '#4a2a6a', level: 90, ess: 'primal_essence' },
    { id: 'celestial', name: 'Celestial', c: '#fff6c8', level: 100, ess: 'primal_essence' },
  ];
  R.RUNES.forEach((r, i) => { r.tier = i; r.rune = r.id + '_rune'; });

  // gem-like colour list used for procedural names
  R.TIER_COLORS = ['#c27a3a', '#8e98a3', '#b9c3cf', '#3a6fd6', '#3fae6a', '#6a5a8a', '#2fbf9a', '#e0602a', '#9fd3e6', '#c56cf0', '#f2e27a', '#4a3a6a', '#e6f0ff'];

  R.slug = slug;
  R.xpFor = xpFor;
  R.round = round;
  window.R = R;
})();
