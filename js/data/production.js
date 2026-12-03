/* Velmor Idle - production skills content:
 * Smithing, Crafting, Fletching, Runecrafting, Herblore, Cooking, Summoning, Enchanting,
 * Construction, Firemaking, Alchemy, Jewelcrafting, Leatherworking. */
(function () {
  'use strict';
  const { slug } = R;
  let SK = null;
  function I(name, icon, c1, c2, sell, extra) { return R.item(Object.assign({ name, icon, c1, c2, sell, skill: SK }, extra || {})); }
  function P(def) {
    // production recipe: {name, cat, level, time, inputs, output, qty, xp?}
    const outputs = def.output ? [{ item: def.output, qty: def.qty || 1 }] : [];
    return R.action(SK, Object.assign({ outputs, time: 2.5, id: def.id || def.output || slug(def.name) }, def));
  }
  const cap = l => Math.min(118, Math.max(1, Math.round(l)));
  const val = id => (R.items[id] ? R.items[id].sell : 1);
  const inVal = inputs => Object.entries(inputs).reduce((a, [k, n]) => a + val(k) * n, 0);
  const prodXp = (lvl, inputs) => Math.round(4 + lvl * 1.1 + Math.sqrt(inVal(inputs)) * 2);

  function skill(def) { SK = def.id; return R.skill(Object.assign({ group: 'Production', kind: 'produce', layout: 'recipes', type: 'action' }, def)); }

  // =============================================================== SMITHING
  skill({ id: 'smithing', name: 'Smithing', bg: 'bg-forge', verb: 'Create', desc: 'Smelt ores into bars and forge melee weapons, armour, tools and ammunition parts.',
    cats: ['Smelting'].concat(R.METALS.map(m => m.name)) });
  const PRECIOUS = [['silver', 'Silver', '#e1e7ef', 15, { silver_ore: 1 }], ['gold', 'Gold', '#f2c443', 35, { gold_ore: 1 }], ['platinum', 'Platinum', '#dfe6ee', 65, { platinum_ore: 1 }]];
  R.METALS.forEach(m => {
    const inputs = Object.assign({}, m.ores); if (m.coal) inputs.coal = m.coal;
    m.bar = I(m.name + ' Bar', 'bar', m.color, null, Math.round(inVal(inputs) * 1.3 + 2), { id: m.id + '_bar', cat: 'Bars', tier: m.tier, desc: `A refined bar of ${m.name.toLowerCase()}.` });
    P({ id: m.bar, name: m.name + ' Bar', cat: 'Smelting', sub: 'Bars', level: m.level, time: 2, inputs, output: m.bar, xp: Math.round(6 + m.level * 0.9) });
  });
  PRECIOUS.forEach(([id, name, c, lvl, inputs]) => {
    I(name + ' Bar', 'bar', c, null, Math.round(inVal(inputs) * 1.4 + 4), { id: id + '_bar', cat: 'Bars', desc: `A bar of ${name.toLowerCase()} for jewellery.` });
    P({ id: id + '_bar', name: name + ' Bar', cat: 'Smelting', sub: 'Precious Bars', level: lvl, time: 2, inputs, output: id + '_bar', xp: Math.round(8 + lvl) });
  });
  const WEAPONS = [
    ['dagger', 'Dagger', 'dagger', 1, 0, { acc: 4, str: 3 }, 2200], ['sword', 'Sword', 'sword', 2, 2, { acc: 7, str: 6 }, 2400], ['scimitar', 'Scimitar', 'scimitar', 2, 3, { acc: 6, str: 8 }, 2400],
    ['mace', 'Mace', 'mace', 2, 4, { acc: 6, str: 7, def: 1 }, 2600], ['longsword', 'Longsword', 'longsword', 3, 5, { acc: 9, str: 10 }, 2800],
    ['spear', 'Spear', 'spear', 3, 7, { acc: 12, str: 11 }, 3000, true], ['battleaxe', 'Battleaxe', 'greataxe', 3, 8, { acc: 8, str: 14 }, 3200, true],
    ['warhammer', 'Warhammer', 'warhammer', 4, 9, { acc: 7, str: 17 }, 3600, true],
  ];
  const ARMOUR = [['helmet', 'Helmet', 'helmet', 2, 4, { def: 3, rdef: 2, mdef: 1 }], ['chestplate', 'Chestplate', 'body', 5, 9, { def: 8, rdef: 6, mdef: 2 }],
    ['leggings', 'Leggings', 'legs', 4, 7, { def: 6, rdef: 4, mdef: 1 }], ['gloves', 'Gauntlets', 'gloves', 1, 1, { def: 2, acc: 1, rdef: 1 }], ['boots', 'Sabatons', 'boots', 1, 2, { def: 2, rdef: 1 }],
    ['shield', 'Shield', 'shield', 3, 6, { def: 5, rdef: 5, mdef: 1 }]];
  const TOOLS = [['pickaxe', 'Pickaxe', 'pickaxe', 'mining', 2, 3], ['hatchet', 'Hatchet', 'axe', 'woodcutting', 2, 2], ['harpoon', 'Harpoon', 'spear', 'fishing', 2, 4],
    ['sickle', 'Sickle', 'sickle', 'foraging', 1, 3], ['trowel', 'Trowel', 'trowel', 'archaeology', 1, 5], ['trap', 'Snare Trap', 'trap', 'hunting', 1, 4]];
  const COMPONENTS = [['arrowheads', 'Arrowheads', 'arrowhead', 1, 1, 15], ['bolt_tips', 'Bolt Tips', 'arrowhead', 1, 3, 10], ['limbs', 'Crossbow Limbs', 'limbs', 2, 6, 1], ['nails', 'Nails', 'nail', 1, 0, 15]];
  const setPieces = {};
  R.METALS.forEach(m => {
    const mk = (pid, pname, icon, bars, off, extra, catSub, qty) => {
      const id = `${m.id}_${pid}`;
      const inputs = { [m.bar]: bars };
      I(`${m.name} ${pname}`, icon, m.color, m.trim, Math.round(val(m.bar) * bars * 1.2 / (qty || 1)) || 1, Object.assign({ id, tier: m.tier }, extra));
      P({ id, name: `${m.name} ${pname}`, cat: m.name, sub: catSub, level: cap(m.level + off), time: 2.5, inputs, output: id, qty: qty || 1, xp: Math.round((8 + m.level * 1.1) * bars) });
      return id;
    };
    WEAPONS.forEach(([pid, pname, icon, bars, off, stats, speed, th]) => {
      const st = {}; for (const k in stats) st[k] = Math.round(stats[k] * m.mult);
      mk(pid, pname, icon, bars, off, { cat: 'Melee Weapons', equip: { slot: 'weapon', style: 'melee', stats: st, speed, twoHanded: !!th, req: { attack: m.eq } } }, 'Weapons');
    });
    setPieces[m.id] = [];
    ARMOUR.forEach(([pid, pname, icon, bars, off, stats]) => {
      const st = {}; for (const k in stats) st[k] = Math.round(stats[k] * m.mult);
      const id = mk(pid, pname, icon, bars, off, { cat: 'Melee Armour', equip: { slot: pid === 'chestplate' ? 'body' : pid === 'leggings' ? 'legs' : pid, style: 'melee', stats: st, req: { defence: m.eq }, set: m.id + '_set' } }, 'Armour');
      if (pid !== 'shield') setPieces[m.id].push(id);
    });
    TOOLS.forEach(([pid, pname, icon, sk, bars, off]) => {
      mk(pid, pname, icon, bars, off, { cat: 'Tools', equip: { slot: 'tool', tool: pid, skill: sk, mods: { ['speed:' + sk]: Math.round(2 + m.tier * 2.3), ['xp:' + sk]: m.tier >= 6 ? m.tier - 5 : 0 }, req: { [sk]: m.eq } },
        desc: `A ${m.name.toLowerCase()} ${pname.toLowerCase()}. Equip it as your ${R.skills[sk] ? R.skills[sk].name : sk} tool.` }, 'Tools');
    });
    COMPONENTS.forEach(([pid, pname, icon, bars, off, qty]) => mk(pid, pname, icon, bars, off, { cat: 'Components', desc: 'A component for Fletching or Construction.' }, 'Components', qty));
    R.sets[m.id + '_set'] = { id: m.id + '_set', name: m.name + ' Armour', pieces: setPieces[m.id], mods: { dr: 1 + Math.floor(m.tier / 2), 'meleeDmg': 2 + m.tier } };
  });
  I('Masterwork Hammer', 'warhammer', '#c9a24a', '#ffd76a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'preserve:smithing': 5, 'double:smithing': 3 } }, desc: 'Passive: +5% chance to preserve Smithing materials, +3% double output.' });
  I('Forgemaster\'s Token', 'coin2', '#e0602a', '#ffd76a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'speed:smithing': 4, 'xp:smithing': 4 } }, desc: 'Passive: Smithing 4% faster, +4% Smithing XP.' });
  R.actions.smithing.forEach(a => { a.rare = [{ item: 'masterwork_hammer', chance: 1 / 25000 }, { item: 'forgemasters_token', chance: 1 / 30000 }]; });

  // =============================================================== CRAFTING
  skill({ id: 'crafting', name: 'Crafting', bg: 'bg-town', verb: 'Craft', desc: 'Weave cloth, sew magic robes and capes, carve staves and wands, and make glass and pottery.',
    cats: ['Weaving', 'Robes', 'Staves', 'Glass & Pottery', 'Capes'] });
  const CLOTH_IN = [{ flax: 2 }, { cotton_boll: 2 }, { silk_cocoon: 2 }, { silk_cloth: 1, air_rune: 5, mind_rune: 5 }, { silk_cloth: 1, moonmoss: 2, cut_moonstone: 1 },
    { moonweave_cloth: 1, stardust: 10 }, { starweave_cloth: 1, void_rune: 8 }, { voidweave_cloth: 1, celestial_shard: 1 }];
  R.CLOTHS.forEach((c, i) => {
    I(c.name + ' Cloth', 'cloth', c.c, null, 1, { id: c.cloth, cat: 'Cloth', desc: 'Cloth for robes and capes.' });
  });
  R.CLOTHS.forEach((c, i) => {
    P({ id: c.cloth, name: c.name + ' Cloth', cat: 'Weaving', sub: 'Cloth', level: c.level, time: 2, inputs: CLOTH_IN[i], output: c.cloth });
    R.items[c.cloth].sell = Math.round(inVal(CLOTH_IN[i]) * 1.3 + 2);
  });
  I('Bowstring', 'string', '#e9e2d0', null, 4, { cat: 'Cloth', desc: 'Strings bows and crossbows.' });
  P({ name: 'Bowstring', cat: 'Weaving', sub: 'Thread', level: 3, time: 2, inputs: { flax: 1 }, output: 'bowstring' });
  I('Rope', 'string', '#a88a5a', null, 14, { cat: 'Cloth', desc: 'Used in Construction, Sailing and Agility.' });
  P({ name: 'Rope', cat: 'Weaving', sub: 'Thread', level: 18, time: 2, inputs: { hemp: 2 }, output: 'rope' });
  const ROBES = [['hat', 'Hat', 'wizardhat', 'helmet', 2, 2, { mdef: 3, macc: 3, def: 1 }], ['top', 'Robe Top', 'robetop', 'body', 4, 6, { mdef: 8, macc: 6, def: 2, mdmg: 1 }],
    ['bottom', 'Robe Bottom', 'robebottom', 'legs', 3, 4, { mdef: 6, macc: 4, def: 1 }], ['gloves', 'Gloves', 'gloves', 'gloves', 1, 1, { mdef: 2, macc: 2 }], ['boots', 'Boots', 'boots', 'boots', 1, 3, { mdef: 2, macc: 1 }]];
  R.CLOTHS.forEach(c => {
    const mult = 1 + c.tier * 1.4 + c.tier * c.tier * 0.12;
    const pieces = [];
    ROBES.forEach(([pid, pname, icon, slot, n, off, stats]) => {
      const st = {}; for (const k in stats) st[k] = Math.max(1, Math.round(stats[k] * mult));
      const id = I(`${c.set} ${pname}`, icon, c.c, '#c9a24a', 1, { cat: 'Magic Armour', tier: c.tier, equip: { slot, style: 'magic', stats: st, req: { magic: Math.max(1, c.level - 1), defence: Math.max(1, Math.floor(c.level / 2)) }, set: c.id + '_set' } });
      const inputs = { [c.cloth]: n }; if (c.tier >= 3 && pid === 'top') inputs[R.RUNES[Math.min(14, c.tier * 2)].rune] = 10;
      P({ id, name: `${c.set} ${pname}`, cat: 'Robes', sub: c.set, level: cap(c.level + off), time: 2.5, inputs, output: id });
      R.items[id].sell = Math.round(inVal(inputs) * 1.25);
      pieces.push(id);
    });
    R.sets[c.id + '_set'] = { id: c.id + '_set', name: c.set + ' Robes', pieces, mods: { 'magicDmg': 2 + c.tier * 2, mdr: 1 + c.tier } };
    const cape = I(`${c.name} Cape`, 'cape', c.c, '#c9a24a', 1, { cat: 'Capes', equip: { slot: 'cape', stats: { def: 1 + c.tier * 2, mdef: 1 + c.tier * 2, rdef: 1 + c.tier * 2 }, req: { defence: Math.max(1, c.level - 5) } } });
    P({ id: cape, name: `${c.name} Cape`, cat: 'Capes', sub: 'Capes', level: cap(c.level + 5), inputs: { [c.cloth]: 3, rope: 1 }, output: cape });
    R.items[cape].sell = Math.round(inVal({ [c.cloth]: 3, rope: 1 }) * 1.25);
  });
  // staves (per log) and wands (per gem)
  R.TREES.forEach(t => {
    const mult = 1 + t.tier * 1.2;
    const id = I(`${t.name} Staff`, 'staff', t.trunk, t.crown, 1, { cat: 'Magic Weapons', tier: t.tier, equip: { slot: 'weapon', style: 'magic', twoHanded: true, speed: 3000, stats: { macc: Math.round(6 * mult), mdmg: Math.round(1 + t.tier * 1.5), def: Math.round(1 * mult) }, req: { magic: t.level } } });
    P({ id, name: `${t.name} Staff`, cat: 'Staves', sub: 'Staves', level: cap(t.level + 2), inputs: { [t.log]: 2 }, output: id });
    R.items[id].sell = Math.round(val(t.log) * 3);
  });
  R.GEMS.forEach(g => {
    const t = R.TREES[Math.min(13, g.tier + 1)];
    const id = I(`${g.name} Wand`, 'wand', g.c, t.trunk, 1, { cat: 'Magic Weapons', tier: g.tier, equip: { slot: 'weapon', style: 'magic', speed: 2400, stats: { macc: Math.round(8 * (1 + g.tier * 1.3)), mdmg: Math.round(2 + g.tier * 2) }, req: { magic: Math.max(1, g.level) } } });
    P({ id, name: `${g.name} Wand`, cat: 'Staves', sub: 'Wands', level: cap(g.level + 4), inputs: { [t.log]: 1, [g.cut]: 1 }, output: id });
  });
  [['Molten Glass', 'glass', '#a8e0e8', 1, { sand: 1, salt: 0 }], ['Vial', 'vial', '#c8eef4', 4, { molten_glass: 1 }], ['Glass Orb', 'orb', '#d8f0f4', 20, { molten_glass: 2 }],
    ['Lantern', 'lantern', '#f2c443', 34, { molten_glass: 2, iron_bar: 1 }], ['Lens', 'orb', '#e6f6ff', 50, { molten_glass: 3, quartz: 1 }],
    ['Clay Pot', 'pot', '#b47a5a', 1, { clay: 1 }], ['Clay Bowl', 'bowl', '#c88a6a', 6, { clay: 1 }], ['Pie Dish', 'bowl', '#d09a7a', 10, { clay: 2 }], ['Urn', 'pot', '#a06a4a', 28, { clay: 3, limestone: 1 }], ['Planter', 'pot', '#8a5a3a', 40, { clay: 3, sandstone: 1 }]].forEach(([name, icon, c, lvl, inputs]) => {
    delete inputs.salt;
    const id = I(name, icon, c, null, 1, { cat: 'Glass & Pottery', desc: 'Used by Herblore, Cooking, Magic and Construction.' });
    P({ id, name, cat: 'Glass & Pottery', sub: name.includes('Clay') || ['Pie Dish', 'Urn', 'Planter'].includes(name) ? 'Pottery' : 'Glass', level: lvl, time: 2, inputs, output: id, qty: name === 'Vial' ? 2 : 1 });
    R.items[id].sell = Math.max(1, Math.round(inVal(inputs) * 1.3));
  });
  I('Weaver\'s Thimble', 'charm', '#c9a24a', '#e9e2d0', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'preserve:crafting': 5, 'xp:crafting': 3 } }, desc: 'Passive: +5% preserve Crafting materials, +3% Crafting XP.' });
  R.actions.crafting.forEach(a => { a.rare = [{ item: 'weavers_thimble', chance: 1 / 25000 }]; });

  // =============================================================== RUNECRAFTING (before Fletching so runes exist for arrows)
  skill({ id: 'runecrafting', name: 'Runecrafting', bg: 'bg-arcane', verb: 'Bind', desc: 'Bind essence into runes for Magic and Enchanting, and charge elemental orbs.',
    cats: ['Runes', 'Combination Runes', 'Orbs & Battlestaves'] });
  R.RUNES.forEach(r => {
    I(r.name + ' Rune', 'rune', r.c, null, Math.max(1, Math.round(1 + r.level * 0.4)), { id: r.rune, cat: 'Runes', desc: 'Magic and Enchanting use runes.' });
    P({ id: r.rune, name: r.name + ' Rune', cat: 'Runes', sub: 'Runes', level: r.level, time: 2, inputs: { [r.ess]: 1 }, output: r.rune, qty: r.level < 30 ? 2 : 1, xp: Math.round(5 + r.level * 0.8) });
  });
  [['Mist', 'air', 'water', 32], ['Dust', 'air', 'earth', 36], ['Mud', 'water', 'earth', 40], ['Smoke', 'air', 'fire', 46], ['Steam', 'water', 'fire', 52], ['Lava', 'earth', 'fire', 58]].forEach(([n, a, b, lvl]) => {
    const id = I(n + ' Rune', 'rune', R.RUNES.find(r => r.id === a).c, R.RUNES.find(r => r.id === b).c, Math.round(4 + lvl * 0.3), { cat: 'Runes', desc: `Counts as both an ${a} and a ${b} rune.`, counts: [a + '_rune', b + '_rune'] });
    P({ id, name: n + ' Rune', cat: 'Combination Runes', sub: 'Combination', level: lvl, time: 2.2, inputs: { [a + '_rune']: 1, [b + '_rune']: 1, charged_essence: 1 }, output: id, qty: 2 });
  });
  ['air', 'water', 'earth', 'fire'].forEach((e, i) => {
    const r = R.RUNES.find(x => x.id === e);
    const orb = I(`${r.name} Orb`, 'orb', r.c, null, 60 + i * 10, { cat: 'Orbs', desc: 'A charged orb. Fix it to a staff to make a battlestaff.' });
    P({ id: orb, name: `${r.name} Orb`, cat: 'Orbs & Battlestaves', sub: 'Orbs', level: 25 + i * 6, inputs: { glass_orb: 1, [r.rune]: 20 }, output: orb });
    const bs = I(`${r.name} Battlestaff`, 'staff', '#4a3a2a', r.c, 300 + i * 50, { cat: 'Magic Weapons', equip: { slot: 'weapon', style: 'magic', twoHanded: true, speed: 3000, stats: { macc: 30 + i * 4, mdmg: 6 + i, def: 4 }, req: { magic: 30 + i * 6 }, mods: { ['freeRune:' + e]: 1 } }, desc: `Provides unlimited ${r.name.toLowerCase()} runes for spells.` });
    P({ id: bs, name: `${r.name} Battlestaff`, cat: 'Orbs & Battlestaves', sub: 'Battlestaves', level: 30 + i * 6, inputs: { [orb]: 1, silverbark_log: 2 }, output: bs });
  });
  I('Arcane Focus', 'orb', '#8a5cf0', '#ffd76a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'double:runecrafting': 5, 'magicDmg': 2 } }, desc: 'Passive: +5% double runes, +2% magic damage.' });
  I('Ancient Rune Fragment', 'rune', '#c9a24a', '#2a2a2a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'xp:runecrafting': 4, 'xp:magic': 3 } }, desc: 'Passive: +4% Runecrafting XP, +3% Magic XP.' });
  R.actions.runecrafting.forEach(a => { a.rare = [{ item: 'arcane_focus', chance: 1 / 25000 }, { item: 'ancient_rune_fragment', chance: 1 / 25000 }]; });

  // =============================================================== FLETCHING
  skill({ id: 'fletching', name: 'Fletching', bg: 'bg-forest', verb: 'Fletch', desc: 'Make arrows, bolts, shortbows, longbows and crossbows for Ranged combat.',
    cats: ['Shafts', 'Arrows', 'Bolts', 'Shortbows', 'Longbows', 'Crossbows', 'Special Ammo'] });
  I('Arrow Shaft', 'shaft', '#b48a5a', null, 1, { cat: 'Fletching', desc: 'Plain wooden shafts.' });
  I('Headless Arrow', 'shaft', '#d8c8a8', '#e9e2d0', 2, { cat: 'Fletching', desc: 'Add arrowheads to make arrows.' });
  R.TREES.forEach(t => P({ id: 'shafts_' + t.id, name: `Shafts from ${t.name}`, cat: 'Shafts', sub: 'Arrow Shafts', level: t.level, time: 2, inputs: { [t.log]: 1 }, output: 'arrow_shaft', qty: 15 + t.tier * 5, xp: Math.round(4 + t.level * 0.7) }));
  P({ id: 'headless_arrow', name: 'Headless Arrow', cat: 'Shafts', sub: 'Headless', level: 1, time: 2, inputs: { arrow_shaft: 15, feather: 15 }, output: 'headless_arrow', qty: 15, xp: 15 });
  R.METALS.forEach(m => {
    const a = I(`${m.name} Arrows`, 'arrow', m.color, null, Math.max(1, Math.round(val(m.id + '_arrowheads') + 2)), { cat: 'Ammunition', tier: m.tier, equip: { slot: 'ammo', ammo: 'arrow', stats: { rstr: Math.round(4 + m.tier * 5 + m.tier * m.tier * 0.4) }, req: { ranged: m.eq } } });
    P({ id: a, name: `${m.name} Arrows`, cat: 'Arrows', sub: 'Arrows', level: cap(m.level + 1), time: 2, inputs: { [m.id + '_arrowheads']: 15, headless_arrow: 15 }, output: a, qty: 15, xp: Math.round(10 + m.level * 1.3) });
    const b = I(`${m.name} Bolts`, 'bolt', m.color, null, Math.max(1, Math.round(val(m.id + '_bolt_tips') + 3)), { cat: 'Ammunition', tier: m.tier, equip: { slot: 'ammo', ammo: 'bolt', stats: { rstr: Math.round(6 + m.tier * 6 + m.tier * m.tier * 0.45) }, req: { ranged: m.eq } } });
    P({ id: b, name: `${m.name} Bolts`, cat: 'Bolts', sub: 'Bolts', level: cap(m.level + 4), time: 2, inputs: { [m.id + '_bolt_tips']: 10, arrow_shaft: 10 }, output: b, qty: 10, xp: Math.round(12 + m.level * 1.4) });
  });
  R.TREES.forEach(t => {
    const mult = 1 + t.tier * 1.15 + t.tier * t.tier * 0.06;
    [['shortbow', 'Shortbow', 'shortbow', 0, 2400, 1, 'Shortbows'], ['longbow', 'Longbow', 'longbow', 4, 3200, 1.4, 'Longbows']].forEach(([pid, pname, icon, off, speed, k, cat]) => {
      const u = I(`${t.name} ${pname} (u)`, icon, t.trunk, null, 1, { id: `${t.id}_${pid}_u`, cat: 'Fletching', desc: 'Unstrung. Add a bowstring.' });
      P({ id: u, name: `${t.name} ${pname} (u)`, cat, sub: 'Unstrung', level: cap(t.level + off), time: 2, inputs: { [t.log]: pid === 'longbow' ? 2 : 1 }, output: u });
      R.items[u].sell = Math.round(val(t.log) * (pid === 'longbow' ? 2.4 : 1.2));
      const b = I(`${t.name} ${pname}`, icon, t.trunk, '#e9e2d0', 1, { id: `${t.id}_${pid}`, cat: 'Ranged Weapons', tier: t.tier, equip: { slot: 'weapon', style: 'ranged', ammoType: 'arrow', twoHanded: true, speed, stats: { racc: Math.round(8 * mult * k) }, req: { ranged: t.level } } });
      P({ id: b, name: `${t.name} ${pname}`, cat, sub: 'Strung', level: cap(t.level + off + 1), time: 2, inputs: { [u]: 1, bowstring: 1 }, output: b });
      R.items[b].sell = Math.round(inVal({ [u]: 1, bowstring: 1 }) * 1.3);
    });
    const st = I(`${t.name} Stock`, 'stock', t.trunk, null, Math.round(val(t.log) * 1.5), { id: t.id + '_stock', cat: 'Fletching', desc: 'A crossbow stock.' });
    P({ id: st, name: `${t.name} Stock`, cat: 'Crossbows', sub: 'Stocks', level: cap(t.level + 2), time: 2, inputs: { [t.log]: 1 }, output: st });
  });
  R.METALS.forEach((m, i) => {
    const t = R.TREES[Math.min(13, i)];
    const mult = 1 + m.tier * 1.2 + m.tier * m.tier * 0.06;
    const id = I(`${m.name} Crossbow`, 'crossbow', t.trunk, m.color, 1, { cat: 'Ranged Weapons', tier: m.tier, equip: { slot: 'weapon', style: 'ranged', ammoType: 'bolt', speed: 2800, stats: { racc: Math.round(11 * mult), rstr: Math.round(2 + m.tier * 2) }, req: { ranged: m.eq } } });
    const inputs = { [t.id + '_stock']: 1, [m.id + '_limbs']: 1, bowstring: 1 };
    P({ id, name: `${m.name} Crossbow`, cat: 'Crossbows', sub: 'Crossbows', level: cap(Math.max(m.level, t.level) + 3), time: 2.5, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.25);
  });
  [['Fire Arrows', 'fire_rune', '#e2482a', 30, 'steel_arrows', 8], ['Frost Arrows', 'water_rune', '#6ad6ff', 45, 'cobalt_arrows', 12], ['Storm Arrows', 'air_rune', '#d8e8f0', 60, 'duskiron_arrows', 16], ['Venom Arrows', 'bloodthorn', '#5aa03a', 75, 'emberite_arrows', 22]].forEach(([name, rune, c, lvl, base, bonus]) => {
    const id = I(name, 'arrow', c, null, 1, { cat: 'Ammunition', equip: { slot: 'ammo', ammo: 'arrow', stats: { rstr: R.items[base].equip.stats.rstr + bonus }, req: { ranged: lvl } } });
    P({ id, name, cat: 'Special Ammo', sub: 'Special Arrows', level: lvl, time: 2, inputs: { [base]: 15, [rune]: rune.includes('rune') ? 15 : 3 }, output: id, qty: 15 });
    R.items[id].sell = Math.round(val(base) * 1.6);
  });
  I('Fletcher\'s Quill', 'feather', '#c9a24a', '#ffd76a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'double:fletching': 5, 'xp:fletching': 3 } }, desc: 'Passive: +5% double Fletching output, +3% Fletching XP.' });
  R.actions.fletching.forEach(a => { a.rare = [{ item: 'fletchers_quill', chance: 1 / 25000 }]; });

  // =============================================================== JEWELCRAFTING
  skill({ id: 'jewelcrafting', name: 'Jewelcrafting', bg: 'bg-town', verb: 'Craft', desc: 'Cut gems and set them into rings, amulets and necklaces.', cats: ['Gem Cutting', 'Rings', 'Amulets', 'Necklaces', 'Pearls'] });
  R.GEMS.forEach(g => {
    I('Cut ' + g.name, 'cutgem', g.c, null, Math.round(val(g.rough) * 1.6), { id: g.cut, cat: 'Cut Gems', desc: 'A polished gem for jewellery, wands and robes.' });
    P({ id: g.cut, name: 'Cut ' + g.name, cat: 'Gem Cutting', sub: 'Gems', level: g.level, time: 2, inputs: { [g.rough]: 1 }, output: g.cut, crit: 0.03 });
  });
  const METAL_FOR = t => (t < 4 ? 'silver_bar' : t < 8 ? 'gold_bar' : 'platinum_bar');
  const JEWEL = [['ring', 'Ring', 'ring', 'ring', 2, { acc: 2, racc: 2, macc: 2 }], ['amulet', 'Amulet', 'amulet', 'amulet', 4, { def: 2, rdef: 2, mdef: 2 }], ['necklace', 'Necklace', 'amulet', 'amulet', 6, { str: 2, rstr: 1, mdmg: 1 }]];
  R.JEWELLERY = [];
  R.GEMS.forEach(g => JEWEL.forEach(([pid, pname, icon, slot, off, stats]) => {
    const st = {}; for (const k in stats) st[k] = Math.round(stats[k] * (1 + g.tier * 0.9));
    const bar = METAL_FOR(g.tier);
    const id = I(`${g.name} ${pname}`, icon, R.items[bar] ? R.items[bar].c1 : '#f2c443', g.c, 1, { id: `${g.id}_${pid}`, cat: 'Jewellery', tier: g.tier, equip: { slot, stats: st, req: {} } });
    const inputs = { [g.cut]: 1, [bar]: 1 };
    P({ id, name: `${g.name} ${pname}`, cat: pname + 's', sub: pname + 's', level: cap(g.level + off), time: 2.5, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.3);
    R.JEWELLERY.push({ id, gem: g, pid, slot });
  }));
  [['Pearl Ring', 'ring', 'ring', { pearl: 1, silver_bar: 1 }, 36, { macc: 6, mdef: 4 }], ['Pearl Necklace', 'amulet', 'amulet', { pearl: 3, gold_bar: 1 }, 44, { mdef: 10, def: 4 }],
    ['Black Pearl Amulet', 'amulet', 'amulet', { black_pearl: 1, platinum_bar: 1 }, 80, { mdmg: 8, macc: 20 }], ['Coral Circlet', 'helmet', 'helmet', { coral_fragment: 5, gold_bar: 2 }, 70, { mdef: 18, def: 10, macc: 10 }],
    ['Shell Bracelet', 'ring', 'ring', { spiral_shell: 5, silver_bar: 1 }, 30, { rdef: 6, def: 4 }]].forEach(([name, icon, slot, inputs, lvl, stats]) => {
    const id = I(name, icon, '#f6f6f0', '#c8d8f0', Math.round(inVal(inputs) * 1.3), { cat: 'Jewellery', equip: { slot, stats, req: {} } });
    P({ id, name, cat: 'Pearls', sub: 'Pearl & Shell', level: lvl, time: 2.5, inputs, output: id });
  });
  I('Jeweller\'s Loupe', 'orb', '#c9a24a', '#e6f6ff', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'crit:jewelcrafting': 5, 'xp:jewelcrafting': 3 } }, desc: 'Passive: +5% critical success when cutting, +3% Jewelcrafting XP.' });
  R.actions.jewelcrafting.forEach(a => { a.rare = [{ item: 'jewellers_loupe', chance: 1 / 25000 }]; });

  // =============================================================== LEATHERWORKING
  skill({ id: 'leatherworking', name: 'Leatherworking', bg: 'bg-town', verb: 'Work', desc: 'Tan hides into leather and make ranged armour, quivers and fur cloaks.', cats: ['Tanning', 'Ranged Armour', 'Quivers', 'Furs'] });
  const LARM = [['coif', 'Coif', 'coif', 'helmet', 1, 2, { rdef: 3, racc: 2, def: 1 }], ['body', 'Body', 'leatherbody', 'body', 3, 6, { rdef: 8, racc: 5, def: 3 }], ['chaps', 'Chaps', 'legs', 'legs', 2, 4, { rdef: 6, racc: 3, def: 2 }],
    ['vambraces', 'Vambraces', 'gloves', 'gloves', 1, 1, { racc: 4, rdef: 1 }], ['boots', 'Boots', 'boots', 'boots', 1, 3, { rdef: 2, racc: 1 }]];
  R.HIDES.forEach((h, i) => {
    const tree = R.TREES[Math.min(13, i + 1)];
    I(h.name + ' Leather', 'leather', h.c, null, 1, { id: h.leather, cat: 'Leather', desc: 'Tanned leather for ranged armour.' });
    const tin = { [h.hide]: 1, [tree.id + '_bark']: 1 };
    P({ id: h.leather, name: h.name + ' Leather', cat: 'Tanning', sub: 'Leather', level: h.level, time: 2, inputs: tin, output: h.leather });
    R.items[h.leather].sell = Math.round(inVal(tin) * 1.3);
    const mult = 1 + i * 1.5 + i * i * 0.12;
    const pieces = [];
    LARM.forEach(([pid, pname, icon, slot, n, off, stats]) => {
      const st = {}; for (const k in stats) st[k] = Math.max(1, Math.round(stats[k] * mult));
      const id = I(`${h.set} ${pname}`, icon, h.c, '#3a2a1a', 1, { cat: 'Ranged Armour', tier: i, equip: { slot, style: 'ranged', stats: st, req: { ranged: Math.max(1, h.level - 1), defence: Math.max(1, Math.floor(h.level / 2)) }, set: h.id + '_set' } });
      const inputs = { [h.leather]: n }; if (pid === 'body' && i >= 3) inputs.rope = 1;
      P({ id, name: `${h.set} ${pname}`, cat: 'Ranged Armour', sub: h.set, level: cap(h.level + off), time: 2.5, inputs, output: id });
      R.items[id].sell = Math.round(inVal(inputs) * 1.25);
      pieces.push(id);
    });
    R.sets[h.id + '_set'] = { id: h.id + '_set', name: h.set + ' Armour', pieces, mods: { rangedDmg: 2 + i * 2, rdr: 1 + i } };
    const q = I(`${h.set} Quiver`, 'quiver', h.c, '#c9a24a', 1, { cat: 'Ranged Armour', equip: { slot: 'cape', stats: { racc: 3 + i * 4, rstr: 1 + i * 2 }, req: { ranged: h.level }, mods: { 'ammoSave': 3 + i } } });
    P({ id: q, name: `${h.set} Quiver`, cat: 'Quivers', sub: 'Quivers', level: cap(h.level + 5), inputs: { [h.leather]: 2, bowstring: 1 }, output: q });
    R.items[q].sell = Math.round(inVal({ [h.leather]: 2, bowstring: 1 }) * 1.3);
  });
  [['Rabbit Fur Hood', 'coif', 'helmet', { rabbit_fur: 4 }, 6, { def: 2, rdef: 2, mdef: 2 }], ['Fox Fur Cloak', 'cape', 'cape', { fox_fur: 4, rope: 1 }, 22, { def: 4, rdef: 5, mdef: 4 }],
    ['Lynx Pelt Cloak', 'cape', 'cape', { lynx_pelt: 4, rope: 1 }, 80, { def: 18, rdef: 20, mdef: 18 }], ['Moon Hare Mantle', 'cape', 'cape', { moon_hare_fur: 4, rope: 1 }, 95, { def: 24, rdef: 24, mdef: 30 }]].forEach(([name, icon, slot, inputs, lvl, stats]) => {
    const id = I(name, icon, '#d8ccb8', '#8a6a4a', Math.round(inVal(inputs) * 1.3), { cat: 'Furs', equip: { slot, stats, req: { defence: Math.floor(lvl / 2) } } });
    P({ id, name, cat: 'Furs', sub: 'Furs', level: lvl, time: 2.5, inputs, output: id });
  });
  I('Tanner\'s Awl', 'dagger', '#8a5a3a', '#c9a24a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'preserve:leatherworking': 5, 'speed:leatherworking': 3 } }, desc: 'Passive: +5% preserve materials, Leatherworking 3% faster.' });
  R.actions.leatherworking.forEach(a => { a.rare = [{ item: 'tanners_awl', chance: 1 / 25000 }]; });

  // =============================================================== COOKING
  skill({ id: 'cooking', name: 'Cooking', bg: 'bg-kitchen', verb: 'Cook', desc: 'Cook fish, meat, pies and stews into food that heals you in combat.', cats: ['Fish', 'Meat', 'Pies', 'Stews'] });
  I('Charred Food', 'burnt', '#222', null, 1, { cat: 'Food', desc: 'Burnt beyond recognition.' });
  const food = (name, icon, c, heal, lvl, inputs, cat, sub, qty) => {
    const id = I(name, icon, c, null, 1, { cat: 'Food', heal, desc: `Heals ${heal} HP.` });
    P({ id, name, cat, sub, level: lvl, time: 2.5, inputs, output: id, qty: qty || 1, burn: 'charred_food', crit: 0.02 });
    R.items[id].sell = Math.max(2, Math.round(inVal(inputs) * 1.2 / (qty || 1)));
    return id;
  };
  R.FISH.forEach(f => food(f.name, 'fishcooked', Icons.shade(f.c, -0.2), Math.round(20 + f.level * 3.4), f.level, { [f.raw]: 1 }, 'Fish', f.spot));
  [['raw_rabbit', 'Roast Rabbit', 1], ['raw_fowl', 'Roast Fowl', 5], ['raw_boar', 'Boar Steak', 10], ['raw_venison', 'Venison Steak', 28], ['raw_bear', 'Bear Haunch', 38], ['raw_strider', 'Strider Roast', 66], ['raw_moon_hare', 'Moon Hare Roast', 93], ['raw_starvenison', 'Starvenison Feast', 104]]
    .forEach(([raw, name, lvl]) => food(name, 'meat', '#8a4a2a', Math.round(30 + lvl * 3.6), lvl, { [raw]: 1 }, 'Meat', 'Roasts'));
  const PIES = [['Redberry Pie', 'redberry', 4], ['Apple Pie', 'apple', 12], ['Bilberry Tart', 'bilberry', 18], ['Pumpkin Pie', 'pumpkin', 38], ['Goldberry Pie', 'goldberry', 42], ['Pear Tart', 'pear', 48],
    ['Emberplum Pie', 'emberplum', 58], ['Moonpear Tart', 'moonpear', 68], ['Sunpeach Pie', 'sunpeach', 78], ['Starapple Pie', 'starapple', 92]];
  PIES.forEach(([name, fruit, lvl]) => food(name, 'pie', '#d0904a', Math.round(30 + lvl * 3.8), lvl, { [fruit]: 2, pie_dish: 1, sweetcorn: 1 }, 'Pies', 'Pies', 2));
  const STEWS = [['Potato Stew', { potato: 2, raw_rabbit: 1 }, 6], ['Onion Soup', { onion: 3 }, 10], ['Tomato Soup', { tomato: 3, wild_garlic: 1 }, 16], ['Mushroom Soup', { field_cap: 3, onion: 1 }, 20],
    ['Hunter\'s Stew', { raw_venison: 1, carrot: 2, potato: 1 }, 32], ['Fisherman\'s Chowder', { raw_moonpike: 1, potato: 2, onion: 1 }, 40], ['Gloomcap Broth', { gloomcap: 2, ginger_root: 1 }, 50],
    ['Frostbeet Borscht', { frostbeet: 3, raw_bear: 1 }, 64], ['Moonmelon Sorbet', { moonmelon: 2, frostberry: 2 }, 75], ['Starcorn Feast', { starcorn: 3, raw_strider: 1, goldroot: 1 }, 88]];
  STEWS.forEach(([name, ins, lvl]) => food(name, 'bowl', '#a0602a', Math.round(40 + lvl * 4), lvl, Object.assign({ clay_bowl: 1 }, ins), 'Stews', 'Stews'));
  I('Chef\'s Golden Spoon', 'spoon', '#f2c443', null, 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'burn:cooking': -5, 'double:cooking': 4 } }, desc: 'Passive: 5% less burning, +4% double food.' });
  R.actions.cooking.forEach(a => { a.rare = [{ item: 'chefs_golden_spoon', chance: 1 / 25000 }]; });

  // =============================================================== HERBLORE
  skill({ id: 'herblore', name: 'Herblore', bg: 'bg-forest', verb: 'Brew', desc: 'Brew potions that boost combat and every other skill while they have charges.',
    cats: ['Potion Bases', 'Combat Potions', 'Skilling Potions'] });
  R.HERBS.forEach(h => {
    const id = I(`${h.name} Base`, 'potion', h.c, null, Math.round(val(h.id) + 6), { id: h.id + '_base', cat: 'Potion Bases', desc: 'An unfinished potion. Add a secondary ingredient.' });
    P({ id, name: `${h.name} Base`, cat: 'Potion Bases', sub: 'Bases', level: Math.max(1, h.level), time: 2, inputs: { [h.id]: 1, vial: 1 }, output: id });
  });
  const SECOND = ['redberry', 'bilberry', 'wild_garlic', 'thornberry', 'puffball', 'ginger_root', 'gloomcap', 'kelp', 'goldberry', 'bleeding_shroom', 'mandrake', 'inkcap', 'frostberry', 'ironroot',
    'nightberry', 'salamander_tail', 'ghostcap', 'emberberry', 'bloodroot', 'ember_morel', 'basilisk_eye', 'starfruit', 'ancient_root', 'void_truffle', 'phoenix_feather', 'fae_dust'];
  const potion = (name, lvl, tier, mods, charges, cat, slotSkill, c) => {
    const h = R.HERBS[Math.max(0, R.HERBS.filter(x => x.level <= lvl).length - 1)];
    const sec = SECOND[Math.min(SECOND.length - 1, Math.floor(lvl / 4.2))];
    const id = I(name, 'potion', c || h.c, null, 1, { cat: 'Potions', potion: { skill: slotSkill, mods, charges }, desc: `${Object.entries(mods).map(([k, v]) => fmtMod(k, v)).join(', ')} for ${charges} ${slotSkill === 'combat' ? 'attacks' : 'actions'}.` });
    const inputs = { [h.id + '_base']: 1, [sec]: tier };
    if (tier >= 3) inputs.ashes = 2;
    P({ id, name, cat, sub: slotSkill === 'combat' ? 'Combat' : (R.skills[slotSkill] ? R.skills[slotSkill].name : slotSkill), level: cap(lvl), time: 2.5, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.3);
  };
  function fmtMod(k, v) { return `${v > 0 ? '+' : ''}${v}% ${k.replace(':', ' ')}`; }
  [['Attack', { combatAcc: 5 }], ['Strength', { meleeDmg: 5 }], ['Defence', { dr: 2 }], ['Ranged', { rangedDmg: 5 }], ['Magic', { magicDmg: 5 }], ['Regeneration', { hpRegen: 50 }], ['Fortitude', { dr: 3, mdr: 3, rdr: 3 }], ['Prayer Restore', { prayerSave: 20 }]]
    .forEach(([n, mods], i) => [1, 2, 3].forEach(t => {
      const m = {}; for (const k in mods) m[k] = mods[k] * t;
      potion(`${n} Potion ${'I'.repeat(t)}`, 3 + i * 4 + (t - 1) * 32, t, m, 200 + t * 100, 'Combat Potions', 'combat');
    }));
  const SKILL_POTS = ['mining', 'woodcutting', 'fishing', 'foraging', 'hunting', 'archaeology', 'astrology', 'farming', 'smithing', 'crafting', 'fletching', 'runecrafting', 'herblore', 'cooking', 'summoning',
    'enchanting', 'construction', 'firemaking', 'alchemy', 'jewelcrafting', 'leatherworking', 'thieving', 'agility', 'sailing', 'necromancy', 'prayer'];
  const POT_NAMES = { mining: 'Miner\'s', woodcutting: 'Lumberjack\'s', fishing: 'Angler\'s', foraging: 'Forager\'s', hunting: 'Tracker\'s', archaeology: 'Digger\'s', astrology: 'Stargazer\'s', farming: 'Growth',
    smithing: 'Smith\'s', crafting: 'Artisan\'s', fletching: 'Fletcher\'s', runecrafting: 'Runic', herblore: 'Herbalist\'s', cooking: 'Chef\'s', summoning: 'Binder\'s', enchanting: 'Enchanter\'s',
    construction: 'Builder\'s', firemaking: 'Kindler\'s', alchemy: 'Transmuter\'s', jewelcrafting: 'Jeweller\'s', leatherworking: 'Tanner\'s', thieving: 'Rogue\'s', agility: 'Nimble', sailing: 'Sailor\'s', necromancy: 'Gravecaller\'s', prayer: 'Devout' };
  SKILL_POTS.forEach((s, i) => [1, 2].forEach(t => {
    const mods = s === 'farming' ? { 'growth:farming': 10 * t } : { ['speed:' + s]: 3 * t, ['xp:' + s]: 5 * t };
    potion(`${POT_NAMES[s]} Potion ${'I'.repeat(t)}`, 2 + i * 3 + (t - 1) * 30, t, mods, 250 + t * 150, 'Skilling Potions', s);
  }));
  I('Herbalist\'s Mortar', 'bowl', '#8a8a86', '#3fae4b', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'preserve:herblore': 5, 'double:herblore': 3 } }, desc: 'Passive: +5% preserve Herblore materials, +3% double potions.' });
  R.actions.herblore.forEach(a => { a.rare = [{ item: 'herbalists_mortar', chance: 1 / 25000 }]; });

  // =============================================================== SUMMONING
  skill({ id: 'summoning', name: 'Summoning', bg: 'bg-arcane', verb: 'Bind', desc: 'Bind familiars into tablets. Equip tablets as companions: each action of the linked skill uses a charge and grants its bonus.',
    cats: ['Shards', 'Skilling Familiars', 'Combat Familiars'] });
  const SHARDS = [['Green Shard', '#3fae4b'], ['Blue Shard', '#3a8ee6'], ['Red Shard', '#e2482a'], ['Gold Shard', '#f2c443']];
  SHARDS.forEach(([n, c], i) => {
    const id = I(n, 'crystal', c, null, 4 + i * 6, { cat: 'Summoning', desc: 'Summoning shards. Buy them in the Shop or condense stardust into them.' });
    P({ id, name: n, cat: 'Shards', sub: 'Shards', level: 1 + i * 25, time: 2, inputs: { stardust: 2 + i * 2 }, output: id, qty: 5 });
  });
  const FAM = [['Moss Sprite', 'woodcutting', 1, 'bird_egg'], ['Rock Mole', 'mining', 5, 'rabbit_fur'], ['River Otter', 'fishing', 10, 'kelp'], ['Ember Fox', 'firemaking', 15, 'fox_fur'],
    ['Hearth Imp', 'cooking', 20, 'ashes'], ['Herb Toad', 'foraging', 24, 'puffball'], ['Burrow Ferret', 'hunting', 28, 'wolf_fang'], ['Anvil Golem', 'smithing', 32, 'iron_bar'],
    ['Loom Spider', 'crafting', 36, 'silk_cocoon'], ['Quill Owl', 'fletching', 40, 'heron_plume'], ['Rune Wisp', 'runecrafting', 44, 'charged_essence'], ['Shadow Cat', 'thieving', 48, 'inkcap'],
    ['Dig Beetle', 'archaeology', 52, 'relic_fragment'], ['Star Moth', 'astrology', 56, 'golden_stardust'], ['Root Sprite', 'farming', 60, 'mandrake'], ['Gem Magpie', 'jewelcrafting', 64, 'pearl'],
    ['Tanner Badger', 'leatherworking', 68, 'bear_claw'], ['Spell Raven', 'enchanting', 72, 'storm_feather'], ['Mortar Crab', 'construction', 75, 'strider_shell'], ['Wind Gull', 'sailing', 78, 'phoenix_feather'],
    ['Leap Monkey', 'agility', 81, 'goldberry'], ['Philosopher Newt', 'alchemy', 84, 'salamander_tail'], ['Bone Hound', 'necromancy', 87, 'shadow_fang'], ['Brew Sprite', 'herblore', 70, 'ghostcap']];
  FAM.forEach(([name, s, lvl, sec], i) => {
    const shard = SHARDS[Math.min(3, Math.floor(lvl / 25))][0];
    const id = I(`${name} Tablet`, 'tablet', ['#3fae4b', '#3a8ee6', '#e2482a', '#f2c443'][Math.min(3, Math.floor(lvl / 25))], null, 1,
      { cat: 'Familiars', familiar: { skill: s, mods: s === 'farming' ? { 'yield:farming': 10 } : { ['double:' + s]: 5, ['xp:' + s]: 3 } }, desc: `Companion for ${R.skills[s] ? R.skills[s].name : s}: +5% double, +3% XP per charge.` });
    const inputs = { [slug(shard)]: 6 + Math.floor(lvl / 10), [sec]: 1 };
    P({ id, name: `${name} Tablet`, cat: 'Skilling Familiars', sub: 'Familiars', level: lvl, time: 3, inputs, output: id, qty: 25 });
    R.items[id].sell = Math.max(1, Math.round(inVal(inputs) * 1.2 / 25));
  });
  [['War Boar', 30, { meleeDmg: 6 }, 'boar_hide'], ['Hawk Scout', 50, { rangedDmg: 6 }, 'storm_feather'], ['Arcane Owl', 70, { magicDmg: 6 }, 'celestial_shard'], ['Stone Turtle', 90, { dr: 4, mdr: 4, rdr: 4 }, 'strider_shell']].forEach(([name, lvl, mods, sec]) => {
    const shard = SHARDS[Math.min(3, Math.floor(lvl / 25))][0];
    const id = I(`${name} Tablet`, 'tablet', '#a02a2a', null, 1, { cat: 'Familiars', familiar: { skill: 'combat', mods }, desc: 'Combat companion: uses a charge per attack.' });
    const inputs = { [slug(shard)]: 10 + Math.floor(lvl / 10), [sec]: 2 };
    P({ id, name: `${name} Tablet`, cat: 'Combat Familiars', sub: 'Combat', level: lvl, time: 3, inputs, output: id, qty: 25 });
    R.items[id].sell = Math.max(1, Math.round(inVal(inputs) * 1.2 / 25));
  });

  // =============================================================== ENCHANTING
  skill({ id: 'enchanting', name: 'Enchanting', bg: 'bg-arcane', verb: 'Enchant', desc: 'Enchant jewellery with runes to add skilling and combat bonuses, and make charms for passive slots.', cats: ['Rings', 'Amulets', 'Necklaces', 'Charms'] });
  const ENCH_SKILLS = ['mining', 'woodcutting', 'fishing', 'foraging', 'hunting', 'archaeology', 'thieving', 'agility', 'smithing', 'cooking', 'crafting', 'fletching'];
  R.JEWELLERY.forEach(j => {
    const base = R.items[j.id];
    const rune = R.RUNES[Math.min(14, j.gem.tier + 2)].rune;
    let mods, label;
    if (j.pid === 'ring') { const s = ENCH_SKILLS[j.gem.tier]; mods = { ['double:' + s]: 3 + j.gem.tier, ['xp:' + s]: 2 }; label = 'Enchanted'; }
    else if (j.pid === 'amulet') { mods = { 'xp:all': 1 + Math.floor(j.gem.tier / 3), 'gold:all': 2 + j.gem.tier }; label = 'Enchanted'; }
    else { mods = { meleeDmg: 2 + j.gem.tier, rangedDmg: 2 + j.gem.tier, magicDmg: 2 + j.gem.tier }; label = 'Enchanted'; }
    const id = I(`${label} ${base.name}`, base.icon, base.c1, base.c2, 1, { id: 'ench_' + j.id, cat: 'Enchanted Jewellery', equip: Object.assign({}, base.equip, { mods }) });
    const inputs = { [j.id]: 1, [rune]: 5 + j.gem.tier * 3 };
    P({ id, name: `${label} ${base.name}`, cat: j.pid === 'ring' ? 'Rings' : j.pid === 'amulet' ? 'Amulets' : 'Necklaces', sub: j.gem.name, level: cap(j.gem.level + 6), time: 3, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.3);
  });
  [['Charm of Haste', { 'speed:all': 1 }, 20, { relic_fragment: 5, air_rune: 20, clear_crystal: 0 }], ['Charm of Wisdom', { 'xp:all': 1 }, 30, { relic_fragment: 5, mind_rune: 30 }],
    ['Charm of Fortune', { 'gold:all': 3 }, 40, { relic_fragment: 8, law_rune: 10, gold_bar: 1 }], ['Charm of Plenty', { 'double:all': 1 }, 50, { relic_fragment: 8, nature_rune: 15, clear_crystal: 1 }],
    ['Greater Charm of Haste', { 'speed:all': 2 }, 70, { charm_of_haste: 1, astral_rune: 20, azure_crystal: 1 }], ['Greater Charm of Wisdom', { 'xp:all': 2 }, 75, { charm_of_wisdom: 1, soul_rune: 20, rose_crystal: 1 }],
    ['Greater Charm of Fortune', { 'gold:all': 6 }, 80, { charm_of_fortune: 1, blood_rune: 20, platinum_bar: 2 }], ['Greater Charm of Plenty', { 'double:all': 2 }, 88, { charm_of_plenty: 1, void_rune: 15, prism_crystal: 1 }]].forEach(([name, mods, lvl, inputs]) => {
    for (const k in inputs) if (!inputs[k]) delete inputs[k];
    const id = I(name, 'charm', '#8a5cf0', '#ffd76a', 1, { cat: 'Charms', equip: { slot: 'passive', mods }, desc: 'Equip in a passive slot.' });
    P({ id, name, cat: 'Charms', sub: 'Charms', level: lvl, time: 4, inputs, output: id });
  });
  R.actions.enchanting.forEach(a => { if (R.items[a.outputs[0].item]) R.items[a.outputs[0].item].sell = R.items[a.outputs[0].item].sell || Math.round(inVal(a.inputs) * 1.3); });

  // =============================================================== CONSTRUCTION
  skill({ id: 'construction', name: 'Construction', bg: 'bg-town', verb: 'Build', page: 'construction', desc: 'Saw planks, cut stone and build furniture, then add rooms to your house for permanent bonuses.',
    cats: ['Planks', 'Masonry', 'Furniture'] });
  R.TREES.forEach(t => {
    const id = I(`${t.name} Plank`, 'plank', t.trunk, null, Math.round(val(t.log) * 1.4 + 1), { id: t.id + '_plank', cat: 'Planks', desc: 'A sawn plank for furniture and rooms.' });
    P({ id, name: `${t.name} Plank`, cat: 'Planks', sub: 'Planks', level: t.level, time: 2, inputs: { [t.log]: 1 }, output: id });
  });
  [['Brick', 'clay', 1], ['Stone Block', 'stone', 5], ['Limestone Block', 'limestone', 15], ['Sandstone Block', 'sandstone', 25], ['Granite Block', 'granite', 35], ['Slate Tile', 'slate', 45], ['Marble Block', 'marble', 55], ['Basalt Block', 'basalt', 68], ['Obsidian Block', 'obsidian', 80]].forEach(([name, st, lvl]) => {
    const id = I(name, 'brick', R.items[st].c1, null, Math.round(val(st) * 1.6 + 1), { cat: 'Masonry', desc: 'Building stone.' });
    P({ id, name, cat: 'Masonry', sub: 'Stone', level: lvl, time: 2, inputs: { [st]: 2 }, output: id });
  });
  const FURN = [['Chair', 2, 0, 'chair'], ['Table', 4, 2, 'table'], ['Bookcase', 5, 4, 'bookcase'], ['Bed', 6, 6, 'bed'], ['Wardrobe', 6, 8, 'wardrobe']];
  R.TREES.forEach((t, i) => {
    const m = R.METALS[Math.min(12, i)];
    FURN.forEach(([n, planks, off, icon]) => {
      const inputs = { [t.id + '_plank']: planks, [m.id + '_nails']: planks * 2 };
      const id = I(`${t.name} ${n}`, icon, t.trunk, null, 1, { cat: 'Furniture', desc: 'Furniture for your house.' });
      P({ id, name: `${t.name} ${n}`, cat: 'Furniture', sub: t.name, level: cap(t.level + off), time: 3, inputs, output: id });
      R.items[id].sell = Math.round(inVal(inputs) * 1.3);
    });
  });
  const ROOMS = [
    ['Workshop', [['smithing', 'crafting', 'fletching']], 'speed', 'Workbench'], ['Kitchen', [['cooking']], 'double', 'Table'], ['Garden', [['farming']], 'yield', 'Chair'],
    ['Library', [['all']], 'xp', 'Bookcase'], ['Chapel', [['prayer', 'necromancy']], 'xp', 'Chair'], ['Trophy Hall', [['combat']], 'dmg', 'Wardrobe'],
    ['Observatory', [['astrology', 'runecrafting']], 'speed', 'Table'], ['Dock', [['sailing', 'fishing']], 'speed', 'Bed'], ['Vault', [['bank']], 'slots', 'Wardrobe'], ['Bedroom', [['offline']], 'offline', 'Bed'],
  ];
  ROOMS.forEach(([room, [skills], kind, furn], ri) => {
    [1, 2, 3].forEach(tier => {
      const t = R.TREES[Math.min(13, ri + (tier - 1) * 4)];
      const f = furn === 'Workbench' ? 'Table' : furn;
      const mods = {};
      skills.forEach(s => {
        if (kind === 'slots') mods.bankSlots = 12 * tier;
        else if (kind === 'offline') mods.offlineHours = 4 * tier;
        else if (kind === 'dmg') { mods.meleeDmg = 2 * tier; mods.rangedDmg = 2 * tier; mods.magicDmg = 2 * tier; }
        else if (kind === 'yield') mods['yield:farming'] = 10 * tier;
        else mods[kind + ':' + s] = (s === 'all' ? 1 : 2) * tier;
      });
      R.upgrade('construction', { id: slug(room) + '_' + tier, name: `${room} ${'I'.repeat(tier)}`, group: room, level: Math.min(110, 5 + ri * 6 + (tier - 1) * 25), requires: tier > 1 ? slug(room) + '_' + (tier - 1) : null,
        costs: { gold: 500 * tier * tier * (ri + 1), items: { [t.id + '_plank']: 20 * tier, [`${t.id}_${slug(f)}`]: tier, [['brick', 'stone_block', 'granite_block', 'marble_block'][Math.min(3, tier + (ri > 5 ? 1 : 0) - 1)]]: 15 * tier } },
        mods, xp: Math.round(200 * tier * (ri + 1)) });
    });
  });

  // =============================================================== FIREMAKING
  skill({ id: 'firemaking', name: 'Firemaking', bg: 'bg-ember', verb: 'Burn', desc: 'Burn logs for fast XP, ashes for Herblore, coal for Smithing and the rare ember shard.', cats: ['Logs'] });
  I('Ashes', 'ash', '#8c8a86', null, 2, { cat: 'Firemaking', desc: 'Used in potions and compost.' });
  I('Ember Shard', 'ember', '#ff6a2a', null, 150, { cat: 'Firemaking', rare: true, desc: 'A shard of living flame. Alchemists and enchanters use it.' });
  I('Everburning Coal', 'ember', '#ff3a1a', '#2a2a2a', 0, { cat: 'Rare', rare: true, equip: { slot: 'passive', mods: { 'xp:firemaking': 5, 'preserve:smithing': 2 } }, desc: 'Passive: +5% Firemaking XP, +2% preserve Smithing materials.' });
  I('Phoenix Ember', 'ember', '#ffd76a', '#ff6a2a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'xp:all': 2, hpRegen: 30 } }, desc: 'Chase item. Passive: +2% XP in every skill, +30% HP regeneration.' });
  R.TREES.forEach(t => P({ id: t.id, name: `${t.name} Logs`, cat: 'Logs', sub: 'Logs', level: t.level, time: tm2(t.level), inputs: { [t.log]: 1 }, output: null, xp: Math.round((6 + t.level * 1.4) * tm2(t.level)),
    extra: [{ item: 'ashes', chance: 0.4 }, { item: 'coal', chance: 0.08 }, { item: 'ember_shard', chance: 0.004 }],
    rare: [{ item: 'everburning_coal', chance: 1 / 20000 }, { item: 'phoenix_ember', chance: 1 / 250000 }] }));
  function tm2(l) { return +(2 + l * 0.02).toFixed(2); }

  // =============================================================== ALCHEMY
  skill({ id: 'alchemy', name: 'Alchemy', bg: 'bg-arcane', verb: 'Transmute', desc: 'Transmute lesser ores and gems into greater ones, distil reagents, and brew elixirs that boost every skill.',
    cats: ['Ore Transmutation', 'Gem Transmutation', 'Reagents', 'Elixirs'] });
  const ORE_LADDER = ['copper_ore', 'iron_ore', 'cobalt_ore', 'verdite_ore', 'dusk_ore', 'velmorite_ore', 'emberite_ore', 'glacite_ore', 'aetherium_ore', 'starmetal_ore', 'void_ore'];
  ORE_LADDER.slice(1).forEach((o, i) => P({ id: 'transmute_' + o, name: 'Transmute ' + R.items[o].name, cat: 'Ore Transmutation', sub: 'Ores', level: cap(5 + i * 9), time: 3,
    inputs: { [ORE_LADDER[i]]: 3, [i < 5 ? 'salt' : 'sulfur']: 1 }, output: o }));
  R.GEMS.slice(1).forEach((g, i) => P({ id: 'transmute_' + g.rough, name: 'Transmute ' + R.items[g.rough].name, cat: 'Gem Transmutation', sub: 'Gems', level: cap(10 + i * 8), time: 3,
    inputs: { [R.GEMS[i].rough]: 3, quartz: 1 }, output: g.rough }));
  const REAGENTS = [['Bone Meal', { bones: 2 }, 1], ['Philosopher\'s Salt', { salt: 2, sulfur: 1 }, 8], ['Quicksilver', { silver_bar: 1, salt: 1 }, 15], ['Saltpeter Powder', { saltpeter: 2 }, 22], ['Sap Varnish', { duskoak_sap: 2, ashes: 1 }, 26],
    ['Ember Tincture', { ember_shard: 1, emberroot: 2 }, 32], ['Kraken Ink Essence', { kraken_ink: 2, salt: 1 }, 38], ['Moon Salts', { moonmoss: 2, salt: 2 }, 45], ['Fossil Dust', { fern_fossil: 1 }, 50],
    ['Relic Ash', { relic_fragment: 3, ashes: 3 }, 55], ['Aurum Solution', { gold_bar: 1, sulfur: 2 }, 60], ['Crystal Solvent', { clear_crystal: 1, salt: 3 }, 66], ['Amber Elixir Base', { amberdrop_resin: 1, honeycomb: 2 }, 72],
    ['Void Distillate', { void_truffle: 1, void_rune: 5 }, 82], ['Star Essence', { golden_stardust: 2, fae_dust: 2 }, 92]];
  REAGENTS.forEach(([name, inputs, lvl]) => {
    const id = I(name, 'vialc', ['#e9e2d0', '#f2f2f2', '#c8ccd2', '#e6e0cc', '#a06a3a', '#ff6a2a', '#1a1a2a', '#c8d8f0', '#a8946a', '#8a8a86', '#f2c443', '#e6f4ff', '#e7a33a', '#4a2a6a', '#fff6c8'][REAGENTS.findIndex(r => r[0] === name)], null, 1, { cat: 'Reagents', desc: 'An alchemical reagent.' });
    P({ id, name, cat: 'Reagents', sub: 'Reagents', level: lvl, time: 2.5, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.4 + 3);
  });
  P({ id: 'supercompost', name: 'Supercompost', cat: 'Reagents', sub: 'Farming', level: 12, time: 2, inputs: { compost: 2, bone_meal: 1, ashes: 2 }, output: 'supercompost', qty: 2 });
  P({ id: 'compost', name: 'Compost', cat: 'Reagents', sub: 'Farming', level: 1, time: 2, inputs: { ashes: 2, redberry: 1 }, output: 'compost', qty: 2 });
  [['Elixir of Learning', { 'xp:all': 5 }, 40, { philosophers_salt: 2, moon_salts: 1, fae_dust: 1 }], ['Elixir of Haste', { 'speed:all': 4 }, 60, { quicksilver: 2, ember_tincture: 1, storm_feather: 1 }],
    ['Elixir of Plenty', { 'double:all': 4 }, 75, { aurum_solution: 2, amber_elixir_base: 1 }], ['Elixir of Ascension', { 'xp:all': 8, 'speed:all': 5 }, 95, { star_essence: 2, void_distillate: 1 }]].forEach(([name, mods, lvl, inputs]) => {
    const id = I(name, 'potion', '#ffd76a', '#c56cf0', 1, { cat: 'Elixirs', potion: { skill: 'global', mods, charges: 1000 }, desc: `Global potion: affects every skill for 1,000 actions.` });
    P({ id, name, cat: 'Elixirs', sub: 'Elixirs', level: lvl, time: 4, inputs, output: id });
    R.items[id].sell = Math.round(inVal(inputs) * 1.5);
  });
  I('Philosopher\'s Stone', 'gem', '#d6304a', '#ffd76a', 0, { cat: 'Rare', rare: true, chase: true, equip: { slot: 'passive', mods: { 'preserve:alchemy': 10, 'gold:all': 5 } }, desc: 'Chase item. Passive: +10% preserve Alchemy materials, +5% gold from all sources.' });
  R.actions.alchemy.forEach(a => { a.rare = [{ item: 'philosophers_stone', chance: 1 / 200000 }]; });
})();
