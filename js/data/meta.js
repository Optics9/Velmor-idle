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

  // ------------------------------------------------------------- skill mastery: achievements in six tiers
  // Every skill has five achievements in each tier. Harder tiers give more mastery points, and the
  // points unlock permanent buffs for that skill. The action mastery pool is still tracked (it is one
  // of the achievement ladders) but gives no bonus of its own.
  R.TIERS = [{ name: 'Beginner', pts: 1, color: '#9aa0aa' }, { name: 'Novice', pts: 2, color: '#6fe07a' }, { name: 'Intermediate', pts: 3, color: '#58c4ff' },
    { name: 'Advanced', pts: 5, color: '#c56cf0' }, { name: 'Expert', pts: 8, color: '#ff9a3a' }, { name: 'Elite', pts: 12, color: '#ffd76a' }];
  R.skillAch = {}; R.skillBuffs = {}; R.skillMaxPts = {};
  const BUFF_PTS = [10, 30, 60, 95, 125, 155];
  const MELEE = { attack: ['combatAcc', 'accuracy'], strength: ['meleeDmg', 'melee damage'], defence: ['dr', 'damage reduction'] };
  const BUFFS = {
    gather: s => [{ ['xp:' + s]: 3 }, { ['speed:' + s]: 3 }, { ['double:' + s]: 5 }, { ['rare:' + s]: 50 }, { ['masteryXp:' + s]: 10 }, { ['xp:' + s]: 5, ['double:' + s]: 5 }],
    produce: s => [{ ['xp:' + s]: 3 }, { ['preserve:' + s]: 3 }, { ['double:' + s]: 5 }, { ['speed:' + s]: 5 }, { ['masteryXp:' + s]: 10 }, { ['preserve:' + s]: 5, ['double:' + s]: 5 }],
    chance: s => [{ ['xp:' + s]: 3 }, { ['success:' + s]: 3 }, { ['gold:' + s]: 10 }, { ['double:' + s]: 8 }, { ['masteryXp:' + s]: 10 }, { ['success:' + s]: 3, ['gold:' + s]: 15 }],
    farming: () => [{ 'xp:farming': 3 }, { 'growth:farming': 5 }, { 'yield:farming': 5 }, { 'xp:farming': 5 }, { 'growth:farming': 5 }, { 'yield:farming': 10 }],
    attack: () => [{ 'xp:attack': 3 }, { combatAcc: 2 }, { combatAcc: 2 }, { 'xp:attack': 5 }, { combatAcc: 3 }, { combatAcc: 5, meleeDmg: 2 }],
    strength: () => [{ 'xp:strength': 3 }, { meleeDmg: 2 }, { meleeDmg: 2 }, { 'xp:strength': 5 }, { meleeDmg: 3 }, { meleeDmg: 5, lifesteal: 1 }],
    defence: () => [{ 'xp:defence': 3 }, { dr: 1 }, { dr: 1 }, { 'xp:defence': 5 }, { dr: 2 }, { dr: 3, hpRegen: 10 }],
    hitpoints: () => [{ 'xp:hitpoints': 3 }, { hpRegen: 10 }, { foodHeal: 5 }, { 'xp:hitpoints': 5 }, { hpRegen: 15 }, { foodHeal: 10, autoEat: 5 }],
    ranged: () => [{ 'xp:ranged': 3 }, { rangedDmg: 2 }, { ammoSave: 5 }, { 'xp:ranged': 5 }, { rangedDmg: 3 }, { rangedDmg: 5, ammoSave: 10 }],
    slayer: () => [{ 'xp:slayer': 3 }, { slayerCoins: 10 }, { slayerDmg: 2 }, { 'xp:slayer': 5 }, { slayerCoins: 15 }, { slayerDmg: 5, slayerCoins: 25 }],
  };
  const totalMonsters = Object.keys(R.monsters).length, slayerMonsters = R.areas.filter(a => a.type === 'slayer').reduce((n, a) => n + a.monsters.length, 0);
  const totalCrops = Object.values(R.farming.crops || {}).reduce((n, l) => n + l.length, 0);
  // Ladders are challenges, never plain training: levels, action counts, XP and mastery levels do not count.
  const COMBAT_STYLE = { attack: 'melee', strength: 'melee', defence: 'melee', ranged: 'ranged', magic: 'magic', hitpoints: null, slayer: null, prayer: null };
  const familiars = R.itemList.filter(i => i.familiar);
  const an = w => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;
  R.skillList.forEach(sk => {
    const s = sk.id, nm = sk.name, n = (R.actions[s] || []).length;
    const lad = [];
    const L = (type, vals, desc, extra) => lad.push({ type, vals, desc, extra: extra || {} });
    const fam = familiars.some(i => i.familiar.skill === s);
    const boosted = () => L('feat', [10, 100, 500, 2000, 8000, 30000], v => `Complete ${v.toLocaleString()} ${nm} ${s === 'farming' ? 'harvests' : 'actions'} with ${an(nm)} potion active.`, { key: 'boosted' });
    const companion = () => L('feat', [10, 100, 500, 2000, 8000, 30000], v => `Complete ${v.toLocaleString()} ${nm} ${s === 'farming' ? 'harvests' : 'actions'} with ${an(nm)} familiar or thrall helping.`, { key: 'companion' });
    const fullKit = () => L('feat', [5, 50, 250, 1000, 4000, 15000], v => `Complete ${v.toLocaleString()} ${nm} ${s === 'farming' ? 'harvests' : 'actions'} with ${sk.tool ? 'a potion, a companion and a tool all' : 'a potion and a companion both'} active.`, { key: 'fullKit' });
    const speedB = () => L('build', [3, 5, 8, 11, 15, 20], v => `Have ${nm} at least ${v}% faster from gear, potions, companions and upgrades.`, { mod: 'speed' });
    const xpB = () => L('build', [2, 5, 8, 12, 16, 22], v => `Have at least +${v}% ${nm} XP from gear, potions, companions and upgrades.`, { mod: 'xp' });
    if (s in COMBAT_STYLE) {
      const st = COMBAT_STYLE[s], w = st ? ` with ${st}` : '';
      if (s === 'slayer') L('slayerTasks', [1, 10, 40, 100, 250, 500], v => `Complete ${v} Slayer task${v > 1 ? 's' : ''}.`);
      else if (s === 'prayer') L('cfeat', [10, 100, 500, 2000, 8000, 30000], v => `Defeat ${v.toLocaleString()} monsters with a prayer active.`, { key: 'prayer', style: 'any' });
      else L('cfeat', [3, 30, 150, 600, 2500, 8000], v => `Defeat ${v.toLocaleString()} monsters${w} at or above your combat level without taking any damage.`, { key: 'flawless', style: st || 'any' });
      L('cfeat', [1, 5, 15, 40, 100, 250], v => `Defeat ${v} boss${v > 1 ? 'es' : ''}${w}.`, { key: 'boss', style: st || 'any' });
      L('cfeat', [1, 15, 75, 300, 1200, 4000], v => `Defeat ${v.toLocaleString()} monster${v > 1 ? 's' : ''}${w} at least 10 levels above your combat level.`, { key: 'punch', style: st || 'any' });
      L('cfeat', [10, 100, 500, 2000, 8000, 25000], v => `Defeat ${v.toLocaleString()} monsters${w} with a combat potion active.`, { key: 'boosted', style: st || 'any' });
      L('dungeons', [1, 3, 10, 25, 60, 150], v => `Complete ${v} dungeon run${v > 1 ? 's' : ''}.`);
    } else if (s === 'summoning') {
      boosted();
      L('famCharges', [50, 500, 2500, 10000, 40000, 150000], v => `Have familiars and thralls spend ${v.toLocaleString()} charges working for you.`);
      L('famDistinct', [1, 3, 6, 10, 15, familiars.length].map(v => Math.min(v, familiars.length)), v => `Put ${v} different familiar${v > 1 ? 's or thralls' : ' or thrall'} to work.`);
      speedB(); xpB();
    } else {
      boosted();
      if (fam) { companion(); fullKit(); } else { L('build', [2, 5, 8, 12, 16, 22], v => `Have at least +${v}% chance to double ${nm} output from gear, potions, companions and upgrades.`, { mod: 'double' }); L('build', [5, 15, 30, 50, 75, 100], v => `Have at least +${v}% ${nm} rare find chance from gear, potions, companions and upgrades.`, { mod: 'rare' }); }
      xpB(); speedB();
    }
    const list = [];
    R.TIERS.forEach((t, ti) => lad.forEach((l, k) => {
      const v = l.vals[ti];
      list.push({ id: `${s}_t${ti}_${k}`, skill: s, tier: ti, pts: t.pts, name: `${t.name} ${nm} ${['I', 'II', 'III', 'IV', 'V'][k]}`, desc: l.desc(v), check: Object.assign({ type: l.type, skill: s, n: v }, l.extra) });
    }));
    R.skillAch[s] = list;
    R.skillMaxPts[s] = list.reduce((a, x) => a + x.pts, 0);
    const kind = BUFFS[s] ? s : n ? (R.milestones[sk.kind] ? sk.kind : 'produce') : 'produce';
    R.skillBuffs[s] = BUFFS[kind](s).map((mods, i) => ({ pts: Math.min(BUFF_PTS[i], R.skillMaxPts[s]), mods }));
  });
  // skills with per-action mastery (used by relics and the completion score)
  R.masterySkills = R.skillList.filter(s => (R.actions[s.id] || []).length).map(s => s.id);

  // ------------------------------------------------------------- relics: every action at mastery 99
  const RELIC_NAMES = {
    mining: 'Heartstone of the Deep', woodcutting: 'Rootcrown of the Elders', fishing: 'Tideglass Lure', foraging: 'Thornmother\'s Seed', hunting: 'Fang of the First Hunt',
    archaeology: 'Lens of Ages', astrology: 'Orrery of Velmor', smithing: 'Anvil of Dawn', crafting: 'Loom of Threads Unseen', fletching: 'Windsong Quiver',
    runecrafting: 'Prime Rune', herblore: 'Panacea Vial', cooking: 'Everwarm Hearth', summoning: 'Binding Circle', enchanting: 'Wellspring Gem', construction: 'Cornerstone',
    firemaking: 'Undying Flame', alchemy: 'Grand Alembic', jewelcrafting: 'Facet of Perfection', leatherworking: 'Tanner\'s Legacy', thieving: 'Masterkey', agility: 'Windstep Sigil',
    sailing: 'Lodestar', necromancy: 'Crown of Whispers', prayer: 'Saint\'s Reliquary', magic: 'Archmage\'s Codex',
  };
  for (const s of R.masterySkills) {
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
  R.skillList.forEach(s => A(`${s.id}_120`, `${s.name} 120`, `Reach level 120 ${s.name}.`, 'Skills', { type: 'level', skill: s.id, level: 120 }, 60));
  [100, 250, 500, 1000, 1500, 2000, 2500, 3000, 3500, 3960].forEach(t => A('total_' + t, `Total Level ${t}`, `Reach a total level of ${t}.`, 'Skills', { type: 'total', level: t }, Math.ceil(t / 50)));
  for (const s of R.masterySkills) {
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
