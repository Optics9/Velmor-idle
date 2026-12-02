/* Velmor Idle - meta content: mastery milestones, mastery pool bonuses, skill relics,
 * the gold shop and achievements. All of it is data the engine reads. */
(function () {
  'use strict';
  const { slug } = R;

  // ------------------------------------------------------------- per-action mastery milestones
  // keys apply only to the action that reached the milestone:
  // double/preserve/success/rare/speed are percentages; extra adds flat items per action
  R.milestones = {
    gather: [{ level: 10, mods: { double: 5 }, label: '+5% chance to double items' }, { level: 25, mods: { speed: 5 }, label: '5% faster' },
      { level: 50, mods: { rare: 25 }, label: '+25% rare drop chance' }, { level: 75, mods: { double: 5 }, label: '+5% more chance to double' }, { level: 99, mods: { extra: 1 }, label: '+1 item every action' }],
    produce: [{ level: 10, mods: { preserve: 5 }, label: '+5% chance to preserve materials' }, { level: 25, mods: { speed: 5 }, label: '5% faster' },
      { level: 50, mods: { double: 5 }, label: '+5% chance to double output' }, { level: 75, mods: { preserve: 5 }, label: '+5% more chance to preserve' },
      { level: 99, mods: { speed: 5, double: 5 }, label: '5% faster and +5% double output' }],
    chance: [{ level: 10, mods: { success: 5 }, label: '+5% success chance' }, { level: 25, mods: { speed: 5 }, label: '5% faster' },
      { level: 50, mods: { rare: 25 }, label: '+25% rare drop chance' }, { level: 75, mods: { success: 5 }, label: '+5% more success chance' }, { level: 99, mods: { double: 10 }, label: '+10% chance to double loot' }],
  };

  // ------------------------------------------------------------- mastery pool (average mastery across the skill)
  const POOL = {
    gather: [[10, 'xp', 3, '+3% skill XP'], [25, 'speed', 3, 'Skill 3% faster'], [50, 'double', 5, '+5% double items'], [95, 'rare', 50, '+50% rare drop chance']],
    produce: [[10, 'xp', 3, '+3% skill XP'], [25, 'preserve', 3, '+3% preserve materials'], [50, 'double', 5, '+5% double output'], [95, 'speed', 5, 'Skill 5% faster']],
    chance: [[10, 'xp', 3, '+3% skill XP'], [25, 'success', 3, '+3% success chance'], [50, 'gold', 10, '+10% gold'], [95, 'double', 8, '+8% double loot']],
  };
  R.skillList.forEach(s => {
    if (!R.actions[s.id] || !R.actions[s.id].length) return;
    const kind = R.milestones[s.kind] ? s.kind : 'produce';
    R.poolMilestones[s.id] = POOL[kind].map(([pct, key, v, label]) => ({ pct, mods: { [key + ':' + s.id]: v }, label }));
  });

  // ------------------------------------------------------------- relics: every action at mastery 99
  const RELIC_NAMES = {
    mining: 'Heartstone of the Deep', woodcutting: 'Rootcrown of the Elders', fishing: 'Tideglass Lure', foraging: 'Thornmother\'s Seed', hunting: 'Fang of the First Hunt',
    archaeology: 'Lens of Ages', astrology: 'Orrery of Velmor', smithing: 'Anvil of Dawn', crafting: 'Loom of Threads Unseen', fletching: 'Windsong Quiver',
    runecrafting: 'Prime Rune', herblore: 'Panacea Vial', cooking: 'Everwarm Hearth', summoning: 'Binding Circle', enchanting: 'Wellspring Gem', construction: 'Cornerstone',
    firemaking: 'Undying Flame', alchemy: 'Grand Alembic', jewelcrafting: 'Facet of Perfection', leatherworking: 'Tanner\'s Legacy', thieving: 'Masterkey', agility: 'Windstep Sigil',
    sailing: 'Lodestar', necromancy: 'Crown of Whispers', prayer: 'Saint\'s Reliquary', magic: 'Archmage\'s Codex',
  };
  for (const s in R.poolMilestones) {
    R.relics[s] = { id: s + '_relic', name: RELIC_NAMES[s] || (R.skills[s].name + ' Relic'),
      mods: { ['xp:' + s]: 10, ['speed:' + s]: 5, ['double:' + s]: 10, 'xp:all': 1 }, label: `+10% ${R.skills[s].name} XP, 5% faster, +10% double, and +1% XP in every skill` };
  }

  // ------------------------------------------------------------- gold shop
  R.shop = [
    { id: 'bank_slots', name: 'Extra Bank Space', cat: 'General', desc: '+12 bank slots.', cost: n => Math.round(500 * Math.pow(1.35, n)), max: 60, mods: { bankSlots: 12 }, icon: 'bank' },
    { id: 'offline_1', name: 'Pocket Hourglass', cat: 'General', desc: 'Offline progress is capped at 36 hours instead of 24.', cost: () => 250000, max: 1, mods: { offlineHours: 12 }, icon: 'clock' },
    { id: 'offline_2', name: 'Grand Hourglass', cat: 'General', desc: 'Offline progress is capped at 48 hours.', cost: () => 2500000, max: 1, mods: { offlineHours: 12 }, requires: 'offline_1', icon: 'clock' },
    { id: 'auto_eat_2', name: 'Hearty Satchel', cat: 'Combat', desc: 'Auto eat triggers at up to 50% HP and food heals 10% more.', cost: () => 100000, max: 1, mods: { autoEat: 15, foodHeal: 10 }, icon: 'food' },
    { id: 'auto_eat_3', name: 'Field Kitchen', cat: 'Combat', desc: 'Auto eat triggers at up to 65% HP and food heals 20% more.', cost: () => 1500000, max: 1, mods: { autoEat: 15, foodHeal: 10 }, requires: 'auto_eat_2', icon: 'food' },
    { id: 'skilling_charm_1', name: 'Apprentice\'s Charm', cat: 'Skilling', desc: '+2% XP in every skill.', cost: () => 500000, max: 1, mods: { 'xp:all': 2 }, icon: 'xp' },
    { id: 'skilling_charm_2', name: 'Journeyman\'s Charm', cat: 'Skilling', desc: '+3% XP in every skill.', cost: () => 5000000, max: 1, mods: { 'xp:all': 3 }, requires: 'skilling_charm_1', icon: 'xp' },
    { id: 'swift_boots', name: 'Swift Boot Laces', cat: 'Skilling', desc: 'Every non-combat skill is 2% faster.', cost: () => 2000000, max: 1, mods: { 'speed:all': 2 }, icon: 'agility' },
    { id: 'merchant_ledger', name: 'Merchant\'s Ledger', cat: 'General', desc: '+5% gold from every source.', cost: () => 1000000, max: 1, mods: { 'gold:all': 5 }, icon: 'gold' },
    { id: 'extra_potion', name: 'Potion Belt', cat: 'Skilling', desc: 'Potions last 25% longer.', cost: () => 750000, max: 1, mods: { potionCharges: 25 }, icon: 'herblore' },
    { id: 'companion_bond', name: 'Companion Bond', cat: 'Skilling', desc: 'Familiars and thralls have a 20% chance to not use a charge.', cost: () => 1250000, max: 1, mods: { familiarSave: 20 }, icon: 'summoning' },
  ];
  // items for sale: [item, price]
  R.shopItems = [['vial', 4], ['feather', 3], ['compost', 30], ['bronze_pickaxe', 50], ['bronze_hatchet', 50], ['bronze_harpoon', 50], ['bronze_sickle', 50], ['bronze_trowel', 50], ['bronze_trap', 50],
    ['iron_pickaxe', 600], ['iron_hatchet', 600], ['iron_harpoon', 600], ['green_shard', 20], ['blue_shard', 60], ['red_shard', 150], ['gold_shard', 400],
    ['potato_seed', 8], ['flax_seed', 10], ['brightleaf_seed', 25], ['pale_birch_seed', 60], ['plain_essence', 6], ['bronze_arrows', 3], ['air_rune', 5], ['mind_rune', 5]]
    .filter(([id]) => R.items[id]);

  // ------------------------------------------------------------- achievements (generated)
  const A = (id, name, desc, cat, check, pts) => R.achievements.push({ id, name, desc, cat, check, pts: pts || 10 });
  R.skillList.forEach(s => {
    [10, 25, 50, 75, 99, 120].forEach(l => A(`${s.id}_${l}`, `${s.name} ${l}`, `Reach level ${l} ${s.name}.`, 'Skills', { type: 'level', skill: s.id, level: l }, l >= 99 ? 50 : Math.ceil(l / 5)));
  });
  [100, 250, 500, 1000, 1500, 2000, 2500, 3000, 3500, 3960].forEach(t => A('total_' + t, `Total Level ${t}`, `Reach a total level of ${t}.`, 'Skills', { type: 'total', level: t }, Math.ceil(t / 50)));
  for (const s in R.poolMilestones) {
    A(`${s}_mastery_50`, `${R.skills[s].name} Adept`, `Reach 50% ${R.skills[s].name} mastery pool.`, 'Mastery', { type: 'pool', skill: s, pct: 50 }, 20);
    A(`${s}_relic`, `${R.skills[s].name} Relic`, `Unlock the ${R.relics[s].name}: every ${R.skills[s].name} action at mastery 99.`, 'Mastery', { type: 'relic', skill: s }, 100);
  }
  [1, 100, 1000, 10000, 100000].forEach(n => A('kills_' + n, `${n.toLocaleString()} Kills`, `Defeat ${n.toLocaleString()} monsters.`, 'Combat', { type: 'kills', n }, Math.ceil(Math.log10(n + 1) * 8)));
  R.dungeons.forEach(d => {
    A('dungeon_' + d.id, `Conquer ${d.name}`, `Complete ${d.name} once.`, 'Combat', { type: 'dungeon', id: d.id, n: 1 }, 25);
    A('dungeon_' + d.id + '_100', `Master of ${d.name}`, `Complete ${d.name} 100 times.`, 'Combat', { type: 'dungeon', id: d.id, n: 100 }, 60);
  });
  R.areas.find(a => a.id === 'world_bosses').monsters.forEach(m => A('boss_' + m, `Slay ${R.monsters[m].name}`, `Defeat the world boss ${R.monsters[m].name}.`, 'Combat', { type: 'kill', monster: m, n: 1 }, 40));
  [1, 10, 50, 200].forEach(n => A('slayer_tasks_' + n, `${n} Slayer Tasks`, `Complete ${n} Slayer tasks.`, 'Combat', { type: 'slayerTasks', n }, 10 + n / 4));
  [10, 25, 50, 75, 100].forEach(p => A('collection_' + p, `Collector ${p}%`, `Find ${p}% of all items.`, 'Collection', { type: 'collection', pct: p }, p));
  R.itemList.filter(i => i.chase).forEach(i => A('chase_' + i.id, `Found: ${i.name}`, `Obtain the ${i.name}.`, 'Collection', { type: 'item', item: i.id }, 50));
  R.astrology.forEach(c => A('stars_' + c.id, `Charted: ${c.name}`, `Discover all ${R.ASTRO_STARS} stars of ${c.name}.`, 'Astrology', { type: 'stars', con: c.id }, 20));
  [1e4, 1e5, 1e6, 1e7, 1e8].forEach(g => A('gold_' + g, `${g.toLocaleString()} Gold`, `Earn ${g.toLocaleString()} gold in total.`, 'General', { type: 'gold', n: g }, Math.ceil(Math.log10(g) * 4)));
  [1e3, 1e4, 1e5, 1e6].forEach(n => A('actions_' + n, `${n.toLocaleString()} Actions`, `Complete ${n.toLocaleString()} skill actions.`, 'General', { type: 'actions', n }, Math.ceil(Math.log10(n) * 5)));

  R.slug = slug;
})();
