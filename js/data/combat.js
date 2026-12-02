/* Velmor Idle - combat content: monsters, combat areas, Slayer areas, dungeons, world bosses,
 * unique boss gear, pets and the Slayer shop. Monster stats are derived from level by one formula
 * so balance can be tuned in one place. */
(function () {
  'use strict';
  const { slug } = R;
  const SK = 'combat';
  function I(name, icon, c1, c2, sell, extra) { return R.item(Object.assign({ name, icon, c1, c2, sell, skill: SK }, extra || {})); }

  // ------------------------------------------------------------- stat formula
  // weak: the style this monster defends badly against ('melee'|'ranged'|'magic'); boss multiplies hp
  R.monsterStats = function (m) {
    const l = m.level;
    const hp = Math.round((10 + l * 7 + l * l * 0.3) * (m.hpMult || 1));
    const maxHit = Math.round((3 + l * 1.7 + l * l * 0.012) * (m.dmgMult || 1));
    const acc = Math.round((l + 8) * (40 + l * 1.2));
    const ev = s => Math.round((l + 8) * (48 + l * (m.weak === s ? 0.55 : 1.05)) * (m.evMult || 1));
    return { hp, maxHit, acc, evasion: { melee: ev('melee'), ranged: ev('ranged'), magic: ev('magic') } };
  };

  // ------------------------------------------------------------- loot helpers
  const BONE_TIERS = [[0, 'bones'], [20, 'big_bones'], [40, 'wyrm_bones'], [55, 'frost_bones'], [65, 'drowned_bones'], [72, 'ashen_bones'], [82, 'abyssal_bones'], [92, 'giant_bones'], [104, 'celestial_bones']];
  const bonesFor = l => BONE_TIERS.filter(b => l >= b[0]).pop()[1];
  const near = (list, lvl, key) => list.filter(x => (x[key || 'level'] || 1) <= lvl + 4).slice(-2);
  const allotSeeds = ['potato_seed', 'onion_seed', 'cabbage_seed', 'tomato_seed', 'sweetcorn_seed', 'carrot_seed', 'strawberry_seed', 'pumpkin_seed', 'watermelon_seed', 'goldroot_seed', 'frostbeet_seed', 'moonmelon_seed', 'starcorn_seed'];
  const allotLv = [1, 5, 10, 15, 20, 25, 30, 38, 46, 54, 63, 72, 85];
  const ORE_LV = [['copper_ore', 1], ['tin_ore', 1], ['iron_ore', 10], ['coal', 20], ['cobalt_ore', 30], ['gold_ore', 35], ['verdite_ore', 40], ['dusk_ore', 50], ['velmorite_ore', 60], ['emberite_ore', 70], ['glacite_ore', 78], ['aetherium_ore', 85], ['starmetal_ore', 92], ['void_ore', 99], ['celestine_ore', 108]];

  function lootFor(l, extra) {
    const d = [];
    const pick = (arr, lvOf) => arr.filter((x, i) => lvOf(x, i) <= l + 3).slice(-2);
    pick(allotSeeds, (x, i) => allotLv[i]).forEach(s => d.push({ item: s, qty: [1, 3], chance: 0.06 }));
    pick(R.HERBS, h => h.level).forEach(h => d.push({ item: h.id + '_seed', qty: [1, 2], chance: 0.04 }));
    pick(ORE_LV, o => o[1]).forEach(o => d.push({ item: o[0], qty: [1, 4], chance: 0.05 }));
    pick(R.GEMS, g => g.level).forEach(g => d.push({ item: g.rough, qty: [1, 1], chance: 0.015 }));
    pick(R.RUNES, r => r.level).forEach(r => d.push({ item: r.rune, qty: [3, 12], chance: 0.08 }));
    pick(R.HIDES, h => h.level).slice(-1).forEach(h => d.push({ item: h.hide, qty: [1, 2], chance: 0.05 }));
    d.push({ item: 'soul_fragment', qty: [1, 2], chance: 0.05 });
    if (l >= 55) d.push({ item: 'greater_soul', qty: [1, 1], chance: 0.012 });
    if (l >= 30) d.push({ item: R.TREES[Math.min(13, Math.floor(l / 8))].id + '_seed', qty: [1, 1], chance: 0.006 });
    return d.concat(extra || []);
  }

  // ------------------------------------------------------------- monsters
  // [name, level, shape, color, attackType, weak, opts]
  function mon(row, areaExtra, extraOpts) {
    const [name, level, shape, color, attackType, weak, opts] = row;
    const o = Object.assign({}, opts || {}, extraOpts || {});
    const def = {
      name, level, attackType: attackType || 'melee', weak: weak || null, interval: o.interval || (attackType === 'magic' ? 3200 : attackType === 'ranged' ? 2800 : 2600),
      art: { type: 'monster', shape, color, color2: o.color2 }, hpMult: o.hpMult, dmgMult: o.dmgMult, evMult: o.evMult, boss: !!o.boss, slayerReq: o.slayerReq || 0,
      gold: [level * 2, level * 8], bones: o.noBones ? null : bonesFor(level), bonesQty: o.boss ? 3 : 1,
      drops: o.dungeonMob ? [] : lootFor(level, areaExtra).concat(o.drops || []),
    };
    const m = R.monster(def);
    Object.assign(m, R.monsterStats(m));
    return m.id;
  }

  const AREAS = [
    { id: 'mosswater_fields', name: 'Mosswater Fields', level: 1, extra: [{ item: 'feather', qty: [2, 8], chance: 0.15 }, { item: 'raw_boar', qty: [1, 1], chance: 0.1 }],
      monsters: [['Plague Rat', 2, 'rat', '#8a7a6a', 'melee', 'melee', { dmgMult: 0.5 }], ['Field Boar', 5, 'boar', '#8a5a3a', 'melee', 'ranged', { dmgMult: 0.7 }], ['Bog Spider', 8, 'spider', '#4a5a3a', 'melee', 'magic'],
        ['Mossback Shroom', 11, 'shroom', '#7aa04a', 'magic', 'melee'], ['Mire Bandit', 14, 'humanoid', '#6a5a3a', 'melee', 'magic']] },
    { id: 'hollowpine_woods', name: 'Hollowpine Woods', level: 18, extra: [{ item: 'wolf_fang', qty: [1, 1], chance: 0.05 }, { item: 'thornpine_log', qty: [2, 6], chance: 0.08 }],
      monsters: [['Timber Wolf', 18, 'wolf', '#8a8f99', 'melee', 'ranged'], ['Thornback Boar', 22, 'boar', '#5a3a2a', 'melee', 'magic'], ['Pine Harpy', 25, 'bird', '#6a8a4a', 'ranged', 'ranged'],
        ['Hollow Wisp', 28, 'spirit', '#9fdcf5', 'magic', 'melee'], ['Woodland Bandit Chief', 32, 'humanoid', '#3a5a2a', 'melee', 'magic']] },
    { id: 'saltmarsh_coast', name: 'Saltmarsh Coast', level: 34, extra: [{ item: 'raw_saltmarsh_mackerel', qty: [1, 3], chance: 0.1 }, { item: 'kraken_ink', qty: [1, 1], chance: 0.01 }, { item: 'pearl', qty: [1, 1], chance: 0.02 }],
      monsters: [['Shore Crab', 34, 'crab', '#c46a3a', 'melee', 'magic'], ['Saltmarsh Pirate', 37, 'humanoid', '#2a4a6a', 'ranged', 'melee'], ['Gull Swarm', 40, 'bird', '#e9eef6', 'ranged', 'ranged'],
        ['Tide Serpent', 43, 'serpent', '#2a8a8a', 'magic', 'ranged'], ['Sea Witch', 46, 'humanoid', '#3a6a5a', 'magic', 'melee']] },
    { id: 'cindercrag_depths', name: 'Cindercrag Depths', level: 48, extra: [{ item: 'coal', qty: [3, 10], chance: 0.12 }, { item: 'ember_shard', qty: [1, 2], chance: 0.03 }, { item: 'sulfur', qty: [1, 4], chance: 0.06 }],
      monsters: [['Cinder Golem', 48, 'golem', '#6a3a2a', 'melee', 'magic', { color2: '#e0602a' }], ['Magma Spider', 51, 'spider', '#e0602a', 'melee', 'ranged'], ['Ember Drake', 54, 'wyrm', '#c4532e', 'magic', 'ranged'],
        ['Ash Wraith', 57, 'spirit', '#6a6a6a', 'magic', 'melee'], ['Forge Demon', 60, 'demon', '#a02a1a', 'melee', 'magic']] },
    { id: 'frostfjord', name: 'Frostfjord', level: 62, extra: [{ item: 'raw_frostcod', qty: [1, 3], chance: 0.1 }, { item: 'frostberry', qty: [1, 3], chance: 0.06 }],
      monsters: [['Frost Wolf', 62, 'wolf', '#d8eef4', 'melee', 'magic'], ['Rime Troll', 65, 'golem', '#8ab0c8', 'melee', 'magic'], ['Frost Harpy', 68, 'bird', '#9fd3e6', 'ranged', 'ranged'],
        ['Glacial Wyrm', 71, 'wyrm', '#9fd3e6', 'magic', 'melee'], ['Frost Witch', 74, 'humanoid', '#6a8ad6', 'magic', 'ranged']] },
    { id: 'sunken_city', name: 'Sunken City', level: 76, extra: [{ item: 'coral_fragment', qty: [1, 3], chance: 0.08 }, { item: 'black_pearl', qty: [1, 1], chance: 0.008 }, { item: 'sea_silk', qty: [1, 1], chance: 0.01 }],
      monsters: [['Drowned Sentinel', 76, 'humanoid', '#3a6a6a', 'melee', 'ranged'], ['Abyssal Crab', 78, 'crab', '#3a2a5a', 'melee', 'magic'], ['Kraken Spawn', 81, 'serpent', '#5a2a4a', 'magic', 'melee'],
        ['Siren', 84, 'spirit', '#3fd6b0', 'magic', 'ranged'], ['Deep Watcher', 87, 'eye', '#1a3a4a', 'magic', 'melee']] },
    { id: 'hollow_throne_ruins', name: 'Hollow Throne Ruins', level: 88, extra: [{ item: 'relic_fragment', qty: [1, 2], chance: 0.05 }, { item: 'ancient_root', qty: [1, 1], chance: 0.02 }],
      monsters: [['Throne Guard', 88, 'humanoid', '#6a5a3a', 'melee', 'magic'], ['Hollow Knight', 91, 'king', '#4a4a5a', 'melee', 'ranged'], ['Spectral Archer', 93, 'spirit', '#c8d8f0', 'ranged', 'melee'],
        ['Bone Colossus', 96, 'golem', '#e9e2d0', 'melee', 'magic'], ['Hollow Magus', 98, 'demon', '#5a3a8a', 'magic', 'ranged']] },
    { id: 'starfall_wastes', name: 'Starfall Wastes', level: 100, extra: [{ item: 'comet_shard', qty: [1, 1], chance: 0.01 }, { item: 'starlit_sand', qty: [1, 2], chance: 0.02 }, { item: 'golden_stardust', qty: [1, 3], chance: 0.05 }],
      monsters: [['Star Beast', 102, 'boar', '#f2e27a', 'melee', 'ranged'], ['Comet Wyrm', 106, 'wyrm', '#6ab0ff', 'magic', 'melee'], ['Void Walker', 110, 'demon', '#4a2a6a', 'magic', 'ranged'],
        ['Celestial Sentinel', 114, 'golem', '#e6f0ff', 'melee', 'magic'], ['Astral Horror', 118, 'eye', '#c56cf0', 'magic', 'melee']] },
    { id: 'brinwick_outskirts', name: 'Brinwick Outskirts', level: 3, extra: [{ item: 'feather', qty: [2, 6], chance: 0.12 }, { item: 'potato', qty: [1, 3], chance: 0.1 }],
      monsters: [['Angry Goose', 3, 'bird', '#e9eef6', 'melee', 'ranged', { dmgMult: 0.5 }], ['Stray Hound', 5, 'wolf', '#8a6a4a', 'melee', 'magic', { dmgMult: 0.6 }], ['Thieving Magpie', 7, 'bird', '#2a2a3a', 'ranged', 'ranged', { dmgMult: 0.7 }],
        ['Haunted Scarecrow', 9, 'humanoid', '#c8a46a', 'magic', 'melee']] },
    { id: 'goblin_warrens', name: 'Goblin Warrens', level: 10, extra: [{ item: 'copper_ore', qty: [1, 4], chance: 0.1 }, { item: 'tin_ore', qty: [1, 4], chance: 0.1 }, { item: 'bronze_bar', qty: [1, 2], chance: 0.05 }],
      monsters: [['Goblin Scrapper', 10, 'humanoid', '#6a8a3a', 'melee', 'magic'], ['Goblin Slinger', 12, 'humanoid', '#7a9a3a', 'ranged', 'melee'], ['Goblin Hexer', 14, 'humanoid', '#5a7a5a', 'magic', 'ranged'],
        ['Warren Brute', 17, 'golem', '#5a6a2a', 'melee', 'magic']] },
    { id: 'barrow_hills', name: 'Barrow Hills', level: 20, extra: [{ item: 'barrow_old_coin', qty: [1, 1], chance: 0.03 }, { item: 'bones', qty: [1, 3], chance: 0.1 }],
      monsters: [['Barrow Skeleton', 20, 'humanoid', '#e9e2d0', 'melee', 'melee'], ['Grave Bat', 22, 'bird', '#3a2a3a', 'melee', 'ranged'], ['Barrow Wight', 25, 'spirit', '#9fb0c8', 'magic', 'melee'],
        ['Tomb Ghoul', 28, 'humanoid', '#6a7a5a', 'melee', 'magic']] },
    { id: 'thornwood_thicket', name: 'Thornwood Thicket', level: 26, extra: [{ item: 'thornberry', qty: [1, 4], chance: 0.1 }, { item: 'stag_hide', qty: [1, 1], chance: 0.05 }],
      monsters: [['Thorn Sprite', 26, 'spirit', '#6ac84a', 'magic', 'melee'], ['Briar Boar', 28, 'boar', '#4a3a2a', 'melee', 'ranged'], ['Wild Stag', 30, 'boar', '#a8743a', 'melee', 'magic'],
        ['Thornwood Treant', 33, 'golem', '#3a5a2a', 'melee', 'magic', { color2: '#6ac84a' }]] },
    { id: 'crystal_caves', name: 'Crystal Caves', level: 30, extra: [{ item: 'small_geode', qty: [1, 1], chance: 0.04 }, { item: 'rough_amethyst', qty: [1, 1], chance: 0.015 }],
      monsters: [['Crystal Crawler', 30, 'spider', '#8a6ad6', 'melee', 'magic'], ['Geode Golem', 33, 'golem', '#7a6a9a', 'melee', 'magic', { color2: '#c56cf0' }], ['Shard Bat', 35, 'bird', '#b0a0f0', 'ranged', 'ranged'],
        ['Prism Elemental', 38, 'spirit', '#e6d8ff', 'magic', 'melee']] },
    { id: 'smugglers_cove', name: 'Smuggler\'s Cove', level: 36, extra: [{ item: 'pirate_cache', qty: [1, 1], chance: 0.004 }, { item: 'rope', qty: [1, 2], chance: 0.06 }, { item: 'raw_tidecrab', qty: [1, 2], chance: 0.08 }],
      monsters: [['Cove Smuggler', 36, 'humanoid', '#4a3a2a', 'ranged', 'melee'], ['Rock Crab', 38, 'crab', '#7a6a5a', 'melee', 'magic'], ['Pirate Captain', 41, 'humanoid', '#2a2a4a', 'melee', 'ranged'],
        ['Ghost Ship Spirit', 44, 'spirit', '#8ad6c8', 'magic', 'melee']] },
    { id: 'sandspire_desert', name: 'Sandspire Desert', level: 40, extra: [{ item: 'sandspire_old_coin', qty: [1, 1], chance: 0.03 }, { item: 'raw_strider', qty: [1, 2], chance: 0.06 }],
      monsters: [['Dune Scorpion', 40, 'crab', '#d6a86a', 'melee', 'magic'], ['Sand Serpent', 42, 'serpent', '#c8a46a', 'melee', 'ranged'], ['Desert Raider', 44, 'humanoid', '#a0782a', 'ranged', 'melee'],
        ['Sun Mummy', 47, 'humanoid', '#e0d0a0', 'magic', 'ranged']] },
    { id: 'haunted_moor', name: 'Haunted Moor', level: 52, extra: [{ item: 'ghostcap', qty: [1, 2], chance: 0.06 }, { item: 'ghostvine_seed', qty: [1, 1], chance: 0.02 }],
      monsters: [['Moor Hound', 52, 'wolf', '#3a3a3a', 'melee', 'magic', { eye: '#ff3a3a' }], ['Wailing Banshee', 55, 'spirit', '#c8d8e8', 'magic', 'melee'], ['Bog Lich', 58, 'demon', '#4a6a4a', 'magic', 'ranged'],
        ['Headless Rider', 60, 'humanoid', '#2a2a2a', 'melee', 'magic']] },
    { id: 'ashen_plains', name: 'Ashen Plains', level: 56, extra: [{ item: 'sulfur', qty: [1, 3], chance: 0.08 }, { item: 'ember_shard', qty: [1, 1], chance: 0.03 }, { item: 'ashen_old_coin', qty: [1, 1], chance: 0.02 }],
      monsters: [['Ash Hound', 56, 'wolf', '#6a6a6a', 'melee', 'magic'], ['Cinder Imp', 58, 'demon', '#e0602a', 'magic', 'melee'], ['Lava Beetle', 61, 'spider', '#c4321e', 'melee', 'ranged'],
        ['Obsidian Golem', 64, 'golem', '#2a2a32', 'melee', 'magic', { color2: '#e0602a' }]] },
    { id: 'highpeak_pass', name: 'Highpeak Pass', level: 66, extra: [{ item: 'storm_feather', qty: [1, 2], chance: 0.05 }, { item: 'bear_hide', qty: [1, 1], chance: 0.05 }],
      monsters: [['Mountain Troll', 66, 'golem', '#7a8a7a', 'melee', 'magic'], ['Great Roc', 69, 'bird', '#8a5a3a', 'ranged', 'ranged'], ['Peak Yeti', 72, 'golem', '#e6eef6', 'melee', 'ranged'],
        ['Storm Giant', 75, 'king', '#4a6ad6', 'magic', 'melee']] },
    { id: 'cursed_swamp', name: 'Cursed Swamp', level: 80, extra: [{ item: 'voidbloom_seed', qty: [1, 1], chance: 0.015 }, { item: 'bleeding_shroom', qty: [1, 2], chance: 0.06 }],
      monsters: [['Swamp Hydra', 80, 'hydra', '#3a6a3a', 'melee', 'magic'], ['Bog Witch', 82, 'humanoid', '#4a5a3a', 'magic', 'melee'], ['Plague Toad', 84, 'shroom', '#7a8a3a', 'ranged', 'magic'],
        ['Mire Horror', 86, 'eye', '#3a4a2a', 'magic', 'ranged']] },
    { id: 'ironhold_fortress', name: 'Ironhold Fortress', level: 84, extra: [{ item: 'platinum_ore', qty: [1, 3], chance: 0.06 }, { item: 'velmorite_ore', qty: [1, 3], chance: 0.06 }],
      monsters: [['Iron Sentry', 84, 'golem', '#8e98a3', 'melee', 'magic'], ['Siege Archer', 86, 'humanoid', '#5a6a7a', 'ranged', 'melee'], ['Fortress Battlemage', 88, 'humanoid', '#3a3ad6', 'magic', 'ranged'],
        ['Ironhold Warlord', 90, 'king', '#6a7686', 'melee', 'magic']] },
    { id: 'dragonspine_peaks', name: 'Dragonspine Peaks', level: 92, extra: [{ item: 'drake_hide', qty: [1, 2], chance: 0.06 }, { item: 'wyrm_hide', qty: [1, 1], chance: 0.04 }, { item: 'wyrm_horn', qty: [1, 1], chance: 0.02 }],
      monsters: [['Young Dragon', 92, 'wyrm', '#3a8a5a', 'melee', 'ranged'], ['Fire Dragon', 95, 'wyrm', '#c4321e', 'magic', 'ranged'], ['Dragon Knight', 97, 'humanoid', '#8a2a2a', 'melee', 'magic'],
        ['Elder Dragon', 101, 'hydra', '#5a2a1a', 'magic', 'melee', { hpMult: 1.2 }]] },
    { id: 'twilight_realm', name: 'Twilight Realm', level: 96, extra: [{ item: 'nightberry', qty: [1, 3], chance: 0.08 }, { item: 'gloamwood_log', qty: [1, 3], chance: 0.06 }],
      monsters: [['Twilight Faerie', 96, 'spirit', '#c56cf0', 'magic', 'melee'], ['Dusk Stalker', 99, 'wolf', '#4a3a6a', 'melee', 'magic'], ['Gloom King', 103, 'king', '#3a2a5a', 'melee', 'ranged'],
        ['Living Nightmare', 105, 'eye', '#2a1a3a', 'magic', 'melee']] },
    { id: 'void_expanse', name: 'Void Expanse', level: 108, extra: [{ item: 'void_ore', qty: [1, 3], chance: 0.06 }, { item: 'void_rune', qty: [2, 6], chance: 0.08 }],
      monsters: [['Void Crawler', 108, 'spider', '#4a2a6a', 'melee', 'magic'], ['Null Wraith', 111, 'spirit', '#6a5a8a', 'magic', 'ranged'], ['Rift Titan', 115, 'golem', '#3a2a5a', 'melee', 'magic', { hpMult: 1.2 }],
        ['Void Herald', 119, 'demon', '#2a1a4a', 'magic', 'melee']] },
    { id: 'celestial_spire', name: 'Celestial Spire', level: 114, extra: [{ item: 'celestine_ore', qty: [1, 2], chance: 0.05 }, { item: 'celestial_shard', qty: [1, 1], chance: 0.02 }],
      monsters: [['Seraph Guard', 114, 'humanoid', '#f0e6ff', 'melee', 'magic'], ['Starborn Lion', 117, 'boar', '#f2e27a', 'melee', 'ranged'], ['Astral Dragon', 120, 'wyrm', '#8fb0ff', 'magic', 'melee'],
        ['The Unseen', 124, 'eye', '#e6f0ff', 'magic', 'ranged', { hpMult: 1.2 }]] },
  ];
  AREAS.sort((x, y) => x.level - y.level);
  AREAS.forEach(a => {
    R.areas.push({ id: a.id, name: a.name, type: 'area', level: a.level, monsters: a.monsters.map(row => mon(row, a.extra)) });
  });

  const SLAYER_AREAS = [
    { id: 'fungal_caverns', name: 'Fungal Caverns', slayerReq: 15, extra: [{ item: 'gloomcap', qty: [1, 3], chance: 0.1 }, { item: 'ghostcap', qty: [1, 2], chance: 0.05 }, { item: 'puffball', qty: [1, 3], chance: 0.1 }],
      monsters: [['Spore Shambler', 20, 'shroom', '#8a6aa0', 'magic', 'melee'], ['Cave Crawler', 24, 'spider', '#5a4a3a', 'melee', 'magic'], ['Fungal Horror', 30, 'shroom', '#a04a8a', 'magic', 'ranged']] },
    { id: 'wyrm_nest', name: 'Wyrm Nest', slayerReq: 40, extra: [{ item: 'drake_egg', qty: [1, 1], chance: 0.03 }, { item: 'wyrm_horn', qty: [1, 1], chance: 0.02 }, { item: 'wyrm_hide', qty: [1, 2], chance: 0.05 }, { item: 'drake_hide', qty: [1, 2], chance: 0.08 }],
      monsters: [['Wyrmling', 45, 'wyrm', '#3a8a5a', 'melee', 'ranged'], ['Nest Guardian', 52, 'wyrm', '#b0482a', 'magic', 'melee'], ['Elder Wyrm', 60, 'hydra', '#6a3a2a', 'melee', 'magic']] },
    { id: 'shadow_rift', name: 'Shadow Rift', slayerReq: 65, extra: [{ item: 'shadow_hide', qty: [1, 2], chance: 0.06 }, { item: 'shadow_fang', qty: [1, 1], chance: 0.03 }, { item: 'void_crystal', qty: [1, 1], chance: 0.02 }],
      monsters: [['Shadow Stalker', 68, 'wolf', '#3a3248', 'melee', 'magic'], ['Rift Wraith', 74, 'spirit', '#6a5a8a', 'magic', 'melee'], ['Void Spawn', 80, 'eye', '#4a2a6a', 'magic', 'ranged']] },
    { id: 'abyssal_depths', name: 'Abyssal Depths', slayerReq: 85, extra: [{ item: 'abyssal_bones', qty: [1, 2], chance: 0.1 }, { item: 'greater_soul', qty: [1, 1], chance: 0.04 }, { item: 'void_ore', qty: [1, 3], chance: 0.06 }],
      monsters: [['Abyssal Demon', 88, 'demon', '#6a1a3a', 'melee', 'ranged'], ['Abyssal Watcher', 93, 'eye', '#2a1a3a', 'magic', 'melee'], ['Abyssal Leviathan', 99, 'serpent', '#1a2a4a', 'ranged', 'magic', { hpMult: 1.3 }]] },
    { id: 'crypt_of_whispers', name: 'Crypt of Whispers', slayerReq: 25, extra: [{ item: 'big_bones', qty: [1, 2], chance: 0.1 }, { item: 'soul_fragment', qty: [1, 3], chance: 0.08 }],
      monsters: [['Crypt Shade', 30, 'spirit', '#5a5a7a', 'magic', 'melee'], ['Bone Knight', 35, 'humanoid', '#e9e2d0', 'melee', 'magic'], ['Crypt Lord', 40, 'king', '#4a3a5a', 'magic', 'ranged']] },
    { id: 'gargoyle_spire', name: 'Gargoyle Spire', slayerReq: 50, extra: [{ item: 'large_geode', qty: [1, 1], chance: 0.02 }, { item: 'platinum_ore', qty: [1, 2], chance: 0.05 }],
      monsters: [['Gargoyle', 55, 'golem', '#6a6a72', 'melee', 'ranged'], ['Stone Watcher', 60, 'eye', '#8a8a92', 'magic', 'melee'], ['Spire Guardian', 66, 'king', '#5a5a62', 'melee', 'magic']] },
    { id: 'demon_pit', name: 'Demon Pit', slayerReq: 75, extra: [{ item: 'ashen_bones', qty: [1, 2], chance: 0.08 }, { item: 'greater_soul', qty: [1, 1], chance: 0.03 }, { item: 'sulfur', qty: [2, 5], chance: 0.1 }],
      monsters: [['Pit Fiend', 78, 'demon', '#a02a1a', 'melee', 'magic'], ['Hellhound', 82, 'wolf', '#6a1a1a', 'melee', 'ranged', { eye: '#ffb03a' }], ['Pit Lord', 86, 'demon', '#5a0a1a', 'magic', 'ranged', { hpMult: 1.2 }]] },
    { id: 'celestial_breach', name: 'Celestial Breach', slayerReq: 95, extra: [{ item: 'celestial_bones', qty: [1, 1], chance: 0.06 }, { item: 'golden_stardust', qty: [1, 3], chance: 0.08 }],
      monsters: [['Fallen Star', 102, 'spirit', '#fff6c8', 'magic', 'melee'], ['Breach Horror', 108, 'eye', '#c56cf0', 'magic', 'ranged'], ['Eclipse Wyrm', 114, 'wyrm', '#2a2a4a', 'melee', 'magic', { hpMult: 1.3 }]] },
  ];
  SLAYER_AREAS.sort((x, y) => x.slayerReq - y.slayerReq);
  SLAYER_AREAS.forEach(a => {
    R.areas.push({ id: a.id, name: a.name, type: 'slayer', level: a.monsters[0][1], slayerReq: a.slayerReq, monsters: a.monsters.map(row => mon(row, a.extra, { slayerReq: a.slayerReq })) });
  });

  // ------------------------------------------------------------- unique boss gear
  const PIECES = {
    melee: [['helmet', 'Helm', 'helmet', { def: 3, rdef: 2, mdef: 1 }], ['body', 'Plate', 'body', { def: 8, rdef: 6, mdef: 2 }], ['legs', 'Greaves', 'legs', { def: 6, rdef: 4, mdef: 1 }],
      ['gloves', 'Gauntlets', 'gloves', { def: 2, acc: 2, str: 1 }], ['boots', 'Boots', 'boots', { def: 2, rdef: 1, str: 1 }]],
    ranged: [['helmet', 'Cowl', 'coif', { rdef: 3, racc: 3, def: 1 }], ['body', 'Jerkin', 'leatherbody', { rdef: 8, racc: 6, def: 3 }], ['legs', 'Chaps', 'legs', { rdef: 6, racc: 4, def: 2 }],
      ['gloves', 'Bracers', 'gloves', { racc: 5, rstr: 1 }], ['boots', 'Treads', 'boots', { rdef: 2, racc: 2 }]],
    magic: [['helmet', 'Crown', 'wizardhat', { mdef: 3, macc: 4, def: 1 }], ['body', 'Vestment', 'robetop', { mdef: 8, macc: 7, def: 2, mdmg: 1 }], ['legs', 'Skirt', 'robebottom', { mdef: 6, macc: 5, def: 1 }],
      ['gloves', 'Handwraps', 'gloves', { mdef: 2, macc: 3, mdmg: 1 }], ['boots', 'Slippers', 'boots', { mdef: 2, macc: 2 }]],
  };
  const reqSkill = { melee: 'defence', ranged: 'ranged', magic: 'magic' };
  function uniqueSet(prefix, style, level, c1, c2, setMods) {
    const k = level / 9, mult = (1 + k + k * k * 0.08) * 1.2;
    const pieces = PIECES[style].map(([slot, pname, icon, stats]) => {
      const st = {}; for (const s in stats) st[s] = Math.max(1, Math.round(stats[s] * mult));
      const req = { [reqSkill[style]]: level }; if (style !== 'melee') req.defence = Math.floor(level * 0.6);
      return I(`${prefix} ${pname}`, icon, c1, c2, Math.round(800 * mult), { cat: 'Boss Gear', rare: true, equip: { slot, style, stats: st, req, set: slug(prefix) + '_set' }, desc: `Part of the ${prefix} set. Wear all five pieces for its set bonus.` });
    });
    R.sets[slug(prefix) + '_set'] = { id: slug(prefix) + '_set', name: prefix + ' Set', pieces, mods: setMods };
    return pieces;
  }
  function weapon(name, icon, style, level, c1, c2, stats, speed, extra) {
    const req = style === 'melee' ? { attack: level } : style === 'ranged' ? { ranged: level } : { magic: level };
    return I(name, icon, c1, c2, Math.round(1500 + level * level * 4), Object.assign({ cat: 'Boss Gear', rare: true, equip: Object.assign({ slot: 'weapon', style, stats, speed, req }, extra || {}) }));
  }
  function jewel(name, icon, slot, c1, c2, stats, mods, desc) {
    return I(name, icon, c1, c2, 5000, { cat: 'Boss Gear', rare: true, equip: { slot, stats, mods, req: {} }, desc });
  }
  function pet(name, c, mods, desc) { return I(name, 'pet', c, '#222', 0, { cat: 'Pets', rare: true, chase: true, pet: true, equip: { slot: 'passive', mods }, desc: 'Pet. ' + desc }); }

  const DUNGEONS = [
    { id: 'barrow_crypts', name: 'Barrow Crypts', level: 20, c: '#8a8578',
      mobs: [['Crypt Skeleton', 10, 'humanoid', '#e9e2d0', 'melee', 'melee'], ['Barrow Ghoul', 14, 'spirit', '#8aa08a', 'melee', 'magic'], ['Crypt Wight', 18, 'spirit', '#c8d8f0', 'magic', 'melee']],
      boss: ['Barrow King', 25, 'king', '#5a5a4a', 'melee', 'magic', { hpMult: 3, dmgMult: 1.2, boss: true }],
      gear: () => [].concat(uniqueSet('Barrowguard', 'melee', 25, '#8a8578', '#c9a24a', { dr: 3, meleeDmg: 6 }),
        [weapon('Barrow Blade', 'longsword', 'melee', 25, '#c8ccd2', '#5a5a4a', { acc: 40, str: 44 }, 2600), jewel('Barrow Signet', 'ring', 'ring', '#8a8578', '#3fae4b', { acc: 8, def: 6 }, { 'xp:prayer': 5 }, 'Ring: +5% Prayer XP.'),
          pet('Crypt Pup', '#e9e2d0', { 'xp:prayer': 3 }, '+3% Prayer XP.')]),
      reward: { gold: [2000, 6000], items: [{ item: 'big_bones', qty: [5, 15], chance: 1 }, { item: 'soul_fragment', qty: [5, 15], chance: 1 }, { item: 'rough_sapphire', qty: [1, 3], chance: 0.3 }] } },
    { id: 'bandit_fortress', name: 'Bandit Fortress', level: 40, c: '#6a4a2a',
      mobs: [['Bandit Grunt', 28, 'humanoid', '#6a4a2a', 'melee', 'magic'], ['Bandit Marksman', 32, 'humanoid', '#4a5a3a', 'ranged', 'melee'], ['Bandit Hexer', 36, 'humanoid', '#5a3a6a', 'magic', 'ranged']],
      boss: ['Bandit Warlord', 45, 'humanoid', '#8a2a2a', 'melee', 'ranged', { hpMult: 3, dmgMult: 1.2, boss: true }],
      gear: () => [].concat(uniqueSet('Outlaw', 'ranged', 45, '#6a4a2a', '#d6304a', { rangedDmg: 8, rdr: 3 }),
        [weapon('Warlord\'s Repeater', 'crossbow', 'ranged', 45, '#5a3a2a', '#c9a24a', { racc: 160, rstr: 30 }, 2400, { ammoType: 'bolt', twoHanded: true }),
          jewel('Bandit\'s Bandana Charm', 'amulet', 'amulet', '#a02a2a', '#f2c443', { racc: 14, rstr: 6 }, { 'gold:thieving': 15, 'success:thieving': 3 }, 'Amulet: +15% Thieving gold, +3% Thieving success.'),
          pet('Stolen Ferret', '#c8a46a', { 'gold:all': 3 }, '+3% gold from every source.')]),
      reward: { gold: [6000, 15000], items: [{ item: 'coin_pouch', qty: [3, 8], chance: 1 }, { item: 'treasure_map', qty: [1, 1], chance: 0.1 }, { item: 'cobalt_bar', qty: [5, 15], chance: 0.5 }] } },
    { id: 'cindercrag_forge', name: 'Cindercrag Forge', level: 60, c: '#e0602a',
      mobs: [['Forge Golem', 50, 'golem', '#5a4a4a', 'melee', 'magic', { color2: '#e0602a' }], ['Fire Imp', 54, 'demon', '#e0602a', 'magic', 'ranged'], ['Molten Drake', 58, 'wyrm', '#ff6a2a', 'ranged', 'melee']],
      boss: ['The Forgemother', 68, 'golem', '#3a1a0a', 'melee', 'magic', { hpMult: 3.2, dmgMult: 1.25, boss: true, color2: '#ff6a2a' }],
      gear: () => [].concat(uniqueSet('Forgeborn', 'melee', 68, '#3a1a0a', '#ff6a2a', { dr: 5, meleeDmg: 10, 'preserve:smithing': 3 }),
        [weapon('Forgemother\'s Maul', 'warhammer', 'melee', 68, '#3a1a0a', '#ff6a2a', { acc: 120, str: 200 }, 3400, { twoHanded: true }),
          jewel('Ember Heart Amulet', 'amulet', 'amulet', '#ff6a2a', '#ffd76a', { str: 14, acc: 10 }, { 'xp:smithing': 5, 'speed:smithing': 3 }, 'Amulet: +5% Smithing XP, Smithing 3% faster.'),
          pet('Ember Whelp', '#ff6a2a', { 'double:smithing': 3 }, '+3% double Smithing output.')]),
      reward: { gold: [15000, 40000], items: [{ item: 'emberite_bar', qty: [5, 15], chance: 0.7 }, { item: 'ember_shard', qty: [3, 8], chance: 1 }, { item: 'rough_ruby', qty: [1, 3], chance: 0.4 }] } },
    { id: 'frozen_citadel', name: 'Frozen Citadel', level: 80, c: '#9fd3e6',
      mobs: [['Ice Sentry', 70, 'golem', '#9fd3e6', 'melee', 'magic'], ['Frost Knight', 74, 'humanoid', '#8ab0c8', 'melee', 'ranged'], ['Rime Sorceress', 78, 'humanoid', '#6a8ad6', 'magic', 'melee']],
      boss: ['The Winter Queen', 88, 'king', '#d8eef4', 'magic', 'ranged', { hpMult: 3.4, dmgMult: 1.3, boss: true }],
      gear: () => [].concat(uniqueSet('Frostweave', 'magic', 88, '#d8eef4', '#3a6fd6', { magicDmg: 14, mdr: 5 }),
        [weapon('Winter Queen\'s Sceptre', 'staff', 'magic', 88, '#c8d8f0', '#3a8ee6', { macc: 220, mdmg: 30, def: 20 }, 3000, { twoHanded: true, mods: { 'freeRune:water': 1 } }),
          jewel('Rimeheart Ring', 'ring', 'ring', '#9fd3e6', '#e9f4ff', { macc: 24, mdef: 20 }, { magicDmg: 4 }, 'Ring: +4% magic damage.'),
          pet('Snowfox Kit', '#f6f6f0', { 'xp:magic': 3 }, '+3% Magic XP.')]),
      reward: { gold: [40000, 90000], items: [{ item: 'glacite_bar', qty: [5, 15], chance: 0.7 }, { item: 'frost_bones', qty: [5, 15], chance: 1 }, { item: 'rough_moonstone', qty: [1, 2], chance: 0.3 }] } },
    { id: 'hollow_throne', name: 'The Hollow Throne', level: 95, c: '#5a3a8a',
      mobs: [['Throne Wraith', 90, 'spirit', '#8a8aa0', 'magic', 'melee'], ['Hollow Champion', 94, 'king', '#4a4a5a', 'melee', 'magic'], ['Hollow Archmage', 97, 'demon', '#5a3a8a', 'magic', 'ranged']],
      boss: ['The Hollow King', 105, 'king', '#2a2232', 'melee', 'ranged', { hpMult: 3.6, dmgMult: 1.3, boss: true }],
      gear: () => [].concat(uniqueSet('Hollowshade', 'ranged', 100, '#2a2232', '#8a5cf0', { rangedDmg: 16, rdr: 6, ammoSave: 5 }),
        [weapon('Hollow Longbow', 'longbow', 'ranged', 100, '#2a2232', '#c8a8ff', { racc: 340, rstr: 20 }, 3000, { ammoType: 'arrow', twoHanded: true }),
          weapon('Crown-Breaker', 'longsword', 'melee', 100, '#c8a8ff', '#2a2232', { acc: 320, str: 360 }, 2600),
          jewel('Hollow Crown', 'crown', 'helmet', '#d9b44a', '#5a3a8a', { def: 120, rdef: 100, mdef: 100, acc: 20, racc: 20, macc: 20 }, { 'xp:all': 2 }, 'Helmet: +2% XP in every skill.'),
          pet('Throne Raven', '#2a2232', { 'rare:all': 5 }, '+5% rare drop chance in every skill.')]),
      reward: { gold: [90000, 200000], items: [{ item: 'relic_fragment', qty: [3, 8], chance: 1 }, { item: 'greater_soul', qty: [2, 6], chance: 1 }, { item: 'rough_onyx', qty: [1, 3], chance: 0.4 }] } },
    { id: 'starfall_sanctum', name: 'Starfall Sanctum', level: 110, c: '#f2e27a',
      mobs: [['Astral Sentinel', 105, 'golem', '#e6f0ff', 'melee', 'magic'], ['Star Seraph', 110, 'bird', '#fff6c8', 'ranged', 'ranged'], ['Void Herald', 115, 'demon', '#4a2a6a', 'magic', 'melee']],
      boss: ['The Eclipse Titan', 125, 'golem', '#1a1420', 'magic', 'ranged', { hpMult: 4, dmgMult: 1.35, boss: true, color2: '#f2e27a' }],
      gear: () => [].concat(uniqueSet('Eclipse', 'magic', 115, '#1a1420', '#f2e27a', { magicDmg: 20, mdr: 8, 'xp:magic': 5 }),
        [weapon('Eclipse Wand', 'wand', 'magic', 115, '#f2e27a', '#1a1420', { macc: 420, mdmg: 48 }, 2400, { mods: { 'freeRune:fire': 1 } }),
          jewel('Sunfall Amulet', 'amulet', 'amulet', '#f2e27a', '#ff9a3a', { acc: 40, racc: 40, macc: 40, str: 30, rstr: 20, mdmg: 6 }, { meleeDmg: 5, rangedDmg: 5, magicDmg: 5 }, 'Amulet: +5% damage with every style.'),
          pet('Starling', '#fff6c8', { 'xp:all': 3 }, '+3% XP in every skill.')]),
      reward: { gold: [200000, 500000], items: [{ item: 'celestine_bar', qty: [3, 10], chance: 0.7 }, { item: 'celestial_shard', qty: [2, 5], chance: 1 }, { item: 'rough_starstone', qty: [1, 1], chance: 0.2 }] } },
  ];
  DUNGEONS.forEach(d => {
    const uniques = d.gear();
    const mobs = d.mobs.map(row => mon(row, null, { dungeonMob: true }));
    const bossId = mon(d.boss, null, { dungeonMob: true });
    const pets = uniques.filter(u => R.items[u].pet), gear = uniques.filter(u => !R.items[u].pet);
    const boss = R.monsters[bossId];
    boss.drops = gear.map(u => ({ item: u, qty: [1, 1], chance: 1 / (R.items[u].equip.slot === 'weapon' ? 60 : 40) }))
      .concat(pets.map(p => ({ item: p, qty: [1, 1], chance: 1 / 500 })));
    boss.uniques = uniques;
    R.dungeons.push({ id: d.id, name: d.name, level: d.level, color: d.c, monsters: mobs.concat([bossId]), boss: bossId, reward: d.reward, uniques });
  });

  // ------------------------------------------------------------- world bosses
  const WB = [
    ['Mire Hydra', 60, 'hydra', '#3a6a3a', 'magic', 'ranged', () => [weapon('Hydra Fang', 'scimitar', 'melee', 60, '#e9e2d0', '#3a6a3a', { acc: 130, str: 120 }, 2200),
      jewel('Hydra Scale Ring', 'ring', 'ring', '#3a6a3a', '#9fdf6a', { def: 20, rdef: 20, mdef: 20 }, { hpRegen: 40, lifesteal: 2 }, 'Ring: +40% HP regeneration, 2% lifesteal.')]],
    ['Elder Leviathan', 90, 'serpent', '#1a3a5a', 'ranged', 'magic', () => [I('Leviathan Scale Shield', 'shield', '#1a3a5a', '#3fd6b0', 20000, { cat: 'Boss Gear', rare: true, equip: { slot: 'shield', stats: { def: 180, rdef: 220, mdef: 160 }, req: { defence: 85 }, mods: { rdr: 4 } } }),
      jewel('Abyssal Pearl Necklace', 'amulet', 'amulet', '#1a1a2a', '#6a8aff', { racc: 30, rstr: 16, rdef: 20 }, { rangedDmg: 6, 'double:fishing': 5 }, 'Amulet: +6% ranged damage, +5% double fish.')]],
    ['Void Titan', 120, 'demon', '#1a0a2a', 'melee', 'magic', () => [weapon('Titan\'s Cleaver', 'greataxe', 'melee', 115, '#4a2a6a', '#ff4ad6', { acc: 380, str: 620 }, 3400, { twoHanded: true }),
      jewel('Heart of the Void', 'amulet', 'amulet', '#4a2a6a', '#ff4ad6', { acc: 50, str: 50, racc: 50, rstr: 30, macc: 50, mdmg: 8 }, { 'xp:all': 3, 'speed:all': 2 }, 'Amulet: +3% XP and 2% speed in every skill.')]],
  ];
  const wbIds = WB.map(([name, lvl, shape, c, at, weak, gear]) => {
    const g = gear();
    const id = mon([name, lvl, shape, c, at, weak, { hpMult: 8, dmgMult: 1.4, boss: true }], null, { dungeonMob: true });
    const m = R.monsters[id];
    m.drops = g.map(u => ({ item: u, qty: [1, 1], chance: 1 / 80 })).concat(lootFor(lvl).map(d => Object.assign({}, d, { chance: Math.min(1, d.chance * 5) })));
    m.uniques = g; m.worldBoss = true;
    return id;
  });
  R.areas.push({ id: 'world_bosses', name: 'World Bosses', type: 'boss', level: 60, monsters: wbIds });

  // ------------------------------------------------------------- Slayer shop
  I('Slayer Helm', 'helmet', '#3a3a3a', '#a02a3a', 5000, { cat: 'Slayer', equip: { slot: 'helmet', stats: { def: 40, rdef: 30, mdef: 30, acc: 10, racc: 10, macc: 10 }, req: { defence: 30, slayer: 20 }, mods: { slayerDmg: 10 } }, desc: '+10% damage against your Slayer task.' });
  I('Reinforced Slayer Helm', 'helmet', '#1a1a1a', '#ff4a4a', 30000, { cat: 'Slayer', equip: { slot: 'helmet', stats: { def: 140, rdef: 120, mdef: 120, acc: 30, racc: 30, macc: 30 }, req: { defence: 70, slayer: 60 }, mods: { slayerDmg: 16, dr: 2 } }, desc: '+16% damage against your Slayer task.' });
  I('Slayer Cape', 'cape', '#a02a3a', '#1a1a1a', 15000, { cat: 'Slayer', equip: { slot: 'cape', stats: { def: 30, rdef: 30, mdef: 30 }, req: { slayer: 40 }, mods: { 'xp:slayer': 10, slayerCoins: 10 } }, desc: '+10% Slayer XP and +10% Slayer coins.' });
  I('Slayer\'s Ring', 'ring', '#a02a3a', '#e9e2d0', 10000, { cat: 'Slayer', equip: { slot: 'ring', stats: { acc: 10, racc: 10, macc: 10 }, req: { slayer: 30 }, mods: { slayerCoins: 20 } }, desc: '+20% Slayer coins.' });
  I('Huntmaster\'s Charm', 'charm', '#a02a3a', '#ffd76a', 25000, { cat: 'Slayer', equip: { slot: 'passive', mods: { slayerDmg: 6, 'xp:slayer': 5 } }, req: { slayer: 70 }, desc: 'Passive: +6% damage on task, +5% Slayer XP.' });
  R.slayerShop = [
    { item: 'slayer_helm', cost: 1500 }, { item: 'slayers_ring', cost: 3000 }, { item: 'slayer_cape', cost: 5000 }, { item: 'reinforced_slayer_helm', cost: 12000 },
    { item: 'huntmasters_charm', cost: 20000 }, { item: 'greater_soul', cost: 60 }, { item: 'treasure_map', cost: 800 }, { item: 'supercompost', cost: 20 },
  ];
  R.SLAYER_TIERS = [
    { id: 'easy', name: 'Easy', minLevel: 1, maxLevel: 35, qty: [10, 25], coins: 3 },
    { id: 'medium', name: 'Medium', minLevel: 25, maxLevel: 65, qty: [15, 35], coins: 6, slayer: 20 },
    { id: 'hard', name: 'Hard', minLevel: 55, maxLevel: 95, qty: [20, 45], coins: 10, slayer: 50 },
    { id: 'elite', name: 'Elite', minLevel: 85, maxLevel: 130, qty: [25, 55], coins: 16, slayer: 80 },
  ];
})();
