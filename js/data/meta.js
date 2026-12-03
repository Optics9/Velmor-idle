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
  R.skillAch = {}; R.skillBuffs = {}; R.skillMaxPts = {}; R.skillStep = {};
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
  // Each skill has 18 ladders x 6 tiers = 108 achievements.
  const COMBAT_STYLE = { attack: 'melee', strength: 'melee', defence: 'melee', ranged: 'ranged', magic: 'magic', hitpoints: null, slayer: null, prayer: null };
  const COMBAT_BUILD = { attack: ['combatAcc', 'accuracy'], strength: ['meleeDmg', 'melee damage'], defence: ['dr', 'damage reduction'], ranged: ['rangedDmg', 'ranged damage'],
    magic: ['magicDmg', 'magic damage'], hitpoints: ['hpRegen', 'HP regeneration'], slayer: ['slayerDmg', 'damage on Slayer tasks'], prayer: ['prayerSave', 'chance to save prayer points'] };
  const GEAR_STATS = { attack: ['acc'], strength: ['str'], defence: ['def', 'rdef', 'mdef'], ranged: ['racc', 'rstr'], magic: ['macc', 'mdmg'], hitpoints: ['def', 'rdef', 'mdef'], slayer: ['acc', 'str'], prayer: ['mdef', 'macc'] };
  // best possible gear total for a stat list: the best item per slot, summed
  const bestGear = keys => {
    const best = {};
    R.itemList.forEach(i => { if (!i.equip || !i.equip.stats) return; const v = keys.reduce((t, k) => t + (i.equip.stats[k] || 0), 0); best[i.equip.slot] = Math.max(best[i.equip.slot] || 0, v); });
    return Object.values(best).reduce((t, v) => t + v, 0);
  };
  const familiars = R.itemList.filter(i => i.familiar);
  const an = w => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;
  const BANDS = [1, 20, 40, 60, 80, 99];
  R.ACH_BANDS = BANDS;
  const totalStars = () => R.astrology.length * R.ASTRO_STARS;
  R.skillList.forEach(sk => {
    const s = sk.id, nm = sk.name, n = (R.actions[s] || []).length;
    const lad = [];
    const L = (title, type, vals, desc, extra) => lad.push({ title, type, vals, desc, extra: extra || {} });
    const fam = familiars.some(i => i.familiar.skill === s);
    const unit = s === 'farming' ? 'harvests' : 'actions';
    const con = R.astrology.find(c => c.skills.includes(s));
    const tiersOf = vals => vals;
    // shared: Astrology ranks and stars for this skill
    const astroRanks = con ? con.bonuses.filter(b => b.skill === s).length * 5 : 15;
    L('Stargazer', 'astroRanks', [1, 3, 6, 9, 12, astroRanks].map(v => Math.min(v, astroRanks)), v => `Buy ${v} Astrology bonus rank${v > 1 ? 's' : ''} for ${nm}.`);
    if (s === 'astrology') L('Star Charter', 'starsAll', [5, 15, 30, 50, 75, totalStars()], v => `Discover ${v} stars across all constellations.`);
    else L('Star Charter', 'stars', [1, 2, 3, 5, 7, R.ASTRO_STARS], v => `Discover ${v} star${v > 1 ? 's' : ''} of ${con ? con.name : 'its constellation'}, the constellation that watches ${nm}.`, { con: con ? con.id : null });

    if (s in COMBAT_STYLE) {
      const st = COMBAT_STYLE[s] || 'any', w = COMBAT_STYLE[s] ? ` with ${COMBAT_STYLE[s]}` : '';
      const mon = v => `${v.toLocaleString()} monster${v > 1 ? 's' : ''}`;
      const C = (title, key, vals, desc) => L(title, 'cfeat', vals, desc, { key, style: st });
      if (s === 'slayer') L('Taskmaster', 'slayerTasks', [1, 10, 40, 100, 250, 500], v => `Complete ${v} Slayer task${v > 1 ? 's' : ''}.`);
      else C('Untouchable', 'flawless', [3, 30, 150, 600, 2500, 8000], v => `Defeat ${mon(v)}${w} at or above your combat level without taking any damage.`);
      C('Bossbane', 'boss', [1, 5, 15, 40, 100, 250], v => `Defeat ${v} boss${v > 1 ? 'es' : ''}${w}.`);
      C('Underdog', 'punch', [1, 15, 75, 300, 1200, 4000], v => `Defeat ${mon(v)}${w} at least 10 levels above your combat level.`);
      C('Brewed for Battle', 'boosted', [10, 100, 500, 2000, 8000, 25000], v => `Defeat ${mon(v)}${w} with a combat potion active.`);
      C('Devout', 'prayer', [10, 100, 500, 2000, 8000, 30000], v => `Defeat ${mon(v)}${w} with a prayer active.`);
      C('Fully Prepared', 'potPray', [5, 50, 250, 1000, 4000, 12000], v => `Defeat ${mon(v)}${w} with a combat potion and a prayer both active.`);
      C('Flawless Hunter', 'flawlessKinds', [2, 8, 20, 40, 70, 110], v => `Defeat ${v} different kinds of monster${w} without taking damage.`);
      C('Flawless Bossbane', 'flawlessBoss', [1, 3, 10, 25, 60, 150], v => `Defeat ${v} boss${v > 1 ? 'es' : ''}${w} without taking any damage.`);
      C('Giant Slayer', 'flawlessPunch', [1, 5, 20, 80, 300, 1000], v => `Defeat ${mon(v)}${w} 10+ levels above you without taking any damage.`);
      C('World Breaker', 'worldBoss', [1, 3, 10, 25, 60, 150], v => `Defeat ${v} world boss${v > 1 ? 'es' : ''}${w}.`);
      C('Set Piece', 'setKills', [5, 50, 250, 1000, 4000, 12000], v => `Defeat ${mon(v)}${w} while wearing a complete armour set.`);
      C('Task Focus', 'taskKills', [10, 100, 500, 2000, 8000, 25000], v => `Defeat ${mon(v)}${w} that are your current Slayer task.`);
      L('Delver', 'dungeons', [1, 3, 10, 25, 60, 150], v => `Complete ${v} dungeon run${v > 1 ? 's' : ''}.`);
      L('Explorer of Depths', 'dungeonKinds', [1, 2, 3, 4, 5, R.dungeons.length].map(v => Math.min(v, R.dungeons.length)), v => `Complete ${v} different dungeon${v > 1 ? 's' : ''}.`);
      const [bm, bl] = COMBAT_BUILD[s];
      L('Honed', 'gmod', [2, 4, 7, 10, 14, 20], v => `Have at least +${v}% ${bl} from gear, potions, prayers and upgrades.`, { mod: bm });
      const gmax = bestGear(GEAR_STATS[s]);
      L('Kitted Out', 'gear', [0.04, 0.12, 0.25, 0.45, 0.7, 0.9].map(f => Math.max(1, Math.round(gmax * f))), v => `Wear gear with at least ${v.toLocaleString()} total ${GEAR_STATS[s].join(' + ')}.`, { stats: GEAR_STATS[s] });
    } else {
      const F = (title, key, vals, desc, extra) => L(title, 'feat', vals, desc, Object.assign({ key }, extra || {}));
      const B = (title, mod, vals, desc) => L(title, 'build', vals, desc, { mod });
      F('Brewed', 'boosted', [10, 100, 500, 2000, 8000, 30000], v => `Complete ${v.toLocaleString()} ${nm} ${unit} with ${an(nm)} potion active.`);
      F('Potion Regular', 'drunk', [1, 5, 20, 60, 150, 400], v => `Drink ${v} ${nm} potion${v > 1 ? 's' : ''} while training.`);
      F('Brewed While Away', 'offBoosted', [10, 100, 500, 2000, 8000, 25000], v => `Complete ${v.toLocaleString()} ${nm} ${unit} with a potion active while you are away.`);
      F('Brewed Variety', 'potActs', (n ? [1, 3, 6, 10, 15, 20].map(v => Math.min(v, n)) : [1, 2, 3, 4, 5, 6]), v => v === 1 ? `Use a potion on ${an(nm)} ${n ? 'action' : 'crop'}.` : `Use a potion on ${v} different ${nm} ${n ? 'actions' : 'crops'}.`);
      if (n) F('Brewed Expert', 'bandBoost', BANDS.map(() => 50), v => `Complete 50 ${nm} actions of the tier's level band with a potion active.`);
      else F('Brewed Expert', 'bandBoost', BANDS.map(() => 10), v => `Complete 10 harvests of the tier's level band with a potion active.`);
      if (fam || s === 'summoning') {
        if (s === 'summoning') {
          L('Pack Leader', 'famCharges', [50, 500, 2500, 10000, 40000, 150000], v => `Have familiars and thralls spend ${v.toLocaleString()} charges working for you.`);
          L('Menagerie', 'famDistinct', [1, 3, 6, 10, 15, familiars.length].map(v => Math.min(v, familiars.length)), v => `Put ${v} different familiar${v > 1 ? 's or thralls' : ' or thrall'} to work.`);
          L('Bonded', 'famSkills', [1, 3, 6, 10, 15, 22], v => `Have familiars or thralls work in ${v} different skill${v > 1 ? 's' : ''}.`);
          B('Swift Binding', 'preserve', [2, 4, 7, 10, 14, 20], v => `Have at least +${v}% chance to preserve Summoning materials from gear, potions and upgrades.`);
          F('Brewed Binding', 'fullKit', [5, 50, 250, 1000, 4000, 15000], v => `Complete ${v.toLocaleString()} Summoning actions with a potion and a familiar both active.`);
          F('Variety Pack', 'kitActs', [1, 3, 6, 10, 15, 20], v => v === 1 ? `Complete a Summoning action with a potion and a familiar both active.` : `Complete ${v} different Summoning actions with a potion and a familiar both active.`);
          F('Lucky Binding', 'kitRares', [1, 2, 4, 8, 15, 30], v => `Create ${v} doubled Summoning batch${v > 1 ? 'es' : ''} with a potion and a familiar both active.`);
          F('Band Binder', 'bandKit', BANDS.map(() => 50), v => `Complete 50 Summoning actions of the tier's level band with a potion and a familiar active.`);
        } else {
          F('Companionship', 'companion', [10, 100, 500, 2000, 8000, 30000], v => `Complete ${v.toLocaleString()} ${nm} ${unit} with ${an(nm)} familiar or thrall helping.`);
          F('Fully Equipped', 'fullKit', [5, 50, 250, 1000, 4000, 15000], v => `Complete ${v.toLocaleString()} ${nm} ${unit} with ${sk.tool ? 'a potion, a companion and a tool all' : 'a potion and a companion both'} active.`);
          F('Kit Variety', 'kitActs', (n ? [1, 3, 6, 10, 15, 20].map(v => Math.min(v, n)) : [1, 2, 3, 4, 5, 6]), v => v === 1 ? `Fully equip for ${an(nm)} ${n ? 'action' : 'crop'}.` : `Fully equip for ${v} different ${nm} ${n ? 'actions' : 'crops'}.`);
          F('Lucky Kit', 'kitRares', [1, 2, 4, 8, 15, 30], v => `Get ${v} doubled or rare reward${v > 1 ? 's' : ''} in ${nm} while fully equipped.`);
          F('Band Expert', 'bandKit', BANDS.map(() => n ? 50 : 10), v => `Complete ${n ? 50 : 10} ${nm} ${unit} of the tier's level band fully equipped.`);
          F('Charges Spent', 'famUse', [25, 250, 1250, 5000, 20000, 75000], v => `Have ${nm} familiars or thralls spend ${v.toLocaleString()} charges.`);
          F('Away Team', 'offKit', [5, 50, 250, 1000, 4000, 12000], v => `Complete ${v.toLocaleString()} ${nm} ${unit} fully equipped while you are away.`);
        }
      } else {
        F('Kit Variety', 'potActs2', [1, 3, 6, 10, 15, 20].map(v => Math.min(v, Math.max(1, n))), v => v === 1 ? `Use a potion on ${an(nm)} action while away.` : `Use a potion on ${v} different ${nm} actions while away.`);
        F('Lucky Brew', 'potRares', [1, 2, 4, 8, 15, 30], v => `Get ${v} doubled or rare reward${v > 1 ? 's' : ''} in ${nm} with a potion active.`);
        B('Plentiful', 'double', [2, 5, 8, 12, 16, 22], v => `Have at least +${v}% chance to double ${nm} output from gear, potions and upgrades.`);
        B('Thrifty', 'preserve', [2, 4, 7, 10, 14, 20], v => `Have at least +${v}% chance to preserve ${nm} materials from gear, potions and upgrades.`);
        F('Band Brewer', 'bandBoost2', BANDS.map(() => 150), v => `Complete 150 ${nm} actions of the tier's level band with a potion active.`);
        F('Away Brewer', 'offBoosted2', [25, 250, 1000, 4000, 15000, 50000], v => `Complete ${v.toLocaleString()} ${nm} actions with a potion active while you are away.`);
        F('Potion Hoarder', 'drunk2', [3, 15, 50, 150, 400, 1000], v => `Drink ${v} ${nm} potions in total.`);
      }
      B('Quickened', 'speed', [3, 5, 8, 11, 15, 20], v => `Have ${nm} at least ${v}% faster from gear, potions, companions and upgrades.`);
      B('Enlightened', 'xp', [2, 5, 8, 12, 16, 22], v => `Have at least +${v}% ${nm} XP from gear, potions, companions and upgrades.`);
      B('Treasure Sense', 'rare', [5, 15, 30, 50, 75, 100], v => `Have at least +${v}% ${nm} rare find chance from gear, potions, companions and upgrades.`);
      B('Abundance', s === 'farming' ? 'yield' : 'double', [2, 5, 8, 12, 16, 22], v => s === 'farming' ? `Have at least +${v}% farming yield from gear, potions and upgrades.` : `Have at least +${v}% chance to double ${nm} output from gear, potions, companions and upgrades.`);
    }
    // band ladders describe the band per tier
    const list = [];
    R.TIERS.forEach((t, ti) => lad.forEach((l, k) => {
      const v = l.vals[ti];
      let desc = l.desc(v);
      if (/tier's level band/.test(desc)) desc = desc.replace("of the tier's level band", `of level ${BANDS[ti]}+`);
      list.push({ id: `${s}_ch${ti}_${k}`, skill: s, tier: ti, pts: t.pts, name: `${l.title} ${['I', 'II', 'III', 'IV', 'V', 'VI'][ti]}`, desc,
        check: Object.assign({ type: l.type, skill: s, n: v, band: ti }, l.extra) });
    }));
    R.skillAch[s] = list;
    R.skillMaxPts[s] = list.reduce((a, x) => a + x.pts, 0);
    const kind = BUFFS[s] ? s : n ? (R.milestones[sk.kind] ? sk.kind : 'produce') : 'produce';
    // six major buffs spread across the point range, plus a small buff every 20 points
    R.skillBuffs[s] = BUFFS[kind](s).map((mods, i) => ({ pts: Math.round(R.skillMaxPts[s] * BUFF_PTS[i] / 155), mods }));
    const STEP_MAIN = { gather: 'speed:' + s, produce: 'preserve:' + s, chance: 'success:' + s, farming: 'growth:farming', attack: 'combatAcc', strength: 'meleeDmg', defence: 'dr',
      hitpoints: 'hpRegen', ranged: 'rangedDmg', slayer: 'slayerCoins', magic: 'magicDmg', prayer: 'prayerSave' };
    const main = STEP_MAIN[s] || STEP_MAIN[kind] || 'speed:' + s;
    const mainV = { dr: 0.1, hpRegen: 1, slayerCoins: 1, prayerSave: 0.5 }[main] || 0.25;
    R.skillStep[s] = { every: 20, mods: { ['xp:' + s]: 0.5, [main]: mainV } };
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

  // ------------------------------------------------------------- skill upgrades (shop, one line per skill)
  // Twenty small ranks per skill. Each rank needs a higher level in that skill, more gold, and a
  // higher level material made by another skill, so every line pulls on two other skills.
  R.SKILL_SHOP_RANKS = 20;
  const SHOP_POOLS = {
    mining: ['woodcutting/Trees', 'cooking/Fish'], woodcutting: ['smithing/Smelting', 'cooking/Pies'], fishing: ['construction/Planks', 'foraging/Roots'],
    foraging: ['smithing/Smelting', 'cooking/Stews'], hunting: ['fletching/Arrows', 'foraging/Berries'], archaeology: ['jewelcrafting/Gem Cutting', 'construction/Planks'],
    astrology: ['mining/Gems', 'runecrafting/Runes'], farming: ['smithing/Smelting', 'construction/Planks'], smithing: ['mining/Ores', 'woodcutting/Trees'],
    crafting: ['foraging/Wilds', 'jewelcrafting/Gem Cutting'], runecrafting: ['mining/Essence', 'jewelcrafting/Gem Cutting'], fletching: ['woodcutting/Trees', 'smithing/Smelting'],
    jewelcrafting: ['mining/Gems', 'smithing/Smelting'], leatherworking: ['hunting', 'smithing/Smelting'], cooking: ['fishing', 'farming/allotment'],
    herblore: ['foraging/Herbs', 'mining/Minerals'], summoning: ['hunting', 'runecrafting/Runes'], enchanting: ['runecrafting/Runes', 'jewelcrafting/Gem Cutting'],
    construction: ['smithing/Smelting', 'mining/Stone'], firemaking: ['woodcutting/Trees', 'foraging/Roots'], alchemy: ['herblore/Potion Bases', 'mining/Minerals'],
    attack: ['smithing/Smelting', 'cooking/Fish'], strength: ['cooking/Meat', 'herblore/Combat Potions'], defence: ['smithing/Smelting', 'leatherworking/Tanning'],
    hitpoints: ['cooking/Fish', 'foraging/Berries'], ranged: ['fletching/Arrows', 'leatherworking/Tanning'], magic: ['runecrafting/Runes', 'crafting/Staves'],
    prayer: ['foraging/Flowers', 'construction/Masonry'], slayer: ['herblore/Combat Potions', 'fletching/Bolts'], thieving: ['leatherworking/Tanning', 'jewelcrafting/Gem Cutting'],
    agility: ['cooking/Stews', 'leatherworking/Tanning'], sailing: ['construction/Planks', 'smithing/Smelting'], necromancy: ['foraging/Mushrooms', 'runecrafting/Runes'],
  };
  const SHOP_LINE = {
    mining: 'Tempered Picks', woodcutting: 'Honed Axes', fishing: 'Sturdy Tackle', foraging: 'Gatherer\'s Satchel', hunting: 'Tracker\'s Kit', archaeology: 'Fine Brushes',
    astrology: 'Polished Lenses', farming: 'Rich Tilth', smithing: 'Balanced Hammers', crafting: 'True Needles', runecrafting: 'Focused Altars', fletching: 'Keen Knives',
    jewelcrafting: 'Steady Loupes', leatherworking: 'Tanner\'s Vats', cooking: 'Seasoned Pans', herblore: 'Clean Vials', summoning: 'Bound Circles', enchanting: 'Resonant Wands',
    construction: 'Sound Tools', firemaking: 'Dry Tinder', alchemy: 'Pure Crucibles', attack: 'Weapon Drills', strength: 'Heavy Training', defence: 'Shield Drills',
    hitpoints: 'Hearty Rations', ranged: 'Fletched Sights', magic: 'Attuned Focus', prayer: 'Quiet Shrines', slayer: 'Hunter\'s Notes', thieving: 'Light Fingers',
    agility: 'Trail Shoes', sailing: 'Tarred Rigging', necromancy: 'Grave Wards',
  };
  // what each rank gives, in turn (rank 1 gives the first, rank 2 the second, ...)
  const SHOP_MODS = {
    gather: s => [{ ['xp:' + s]: 1 }, { ['speed:' + s]: 1 }, { ['double:' + s]: 1 }, { ['rare:' + s]: 5 }],
    produce: s => [{ ['xp:' + s]: 1 }, { ['preserve:' + s]: 1 }, { ['double:' + s]: 1 }, { ['speed:' + s]: 1 }],
    chance: s => [{ ['xp:' + s]: 1 }, { ['success:' + s]: 1 }, { ['gold:' + s]: 3 }, { ['double:' + s]: 1 }],
    farming: () => [{ 'xp:farming': 1 }, { 'growth:farming': 2 }, { 'yield:farming': 2 }, { 'yield:farming': 1 }],
    attack: () => [{ 'xp:attack': 1 }, { combatAcc: 0.5 }, { combatAcc: 0.5 }, { meleeDmg: 0.25 }],
    strength: () => [{ 'xp:strength': 1 }, { meleeDmg: 0.5 }, { meleeDmg: 0.5 }, { combatAcc: 0.25 }],
    defence: () => [{ 'xp:defence': 1 }, { dr: 0.25 }, { dr: 0.25 }, { hpRegen: 2 }],
    hitpoints: () => [{ 'xp:hitpoints': 1 }, { hpRegen: 3 }, { foodHeal: 1 }, { foodHeal: 1 }],
    ranged: () => [{ 'xp:ranged': 1 }, { rangedDmg: 0.5 }, { ammoSave: 2 }, { rangedDmg: 0.5 }],
    magic: () => [{ 'xp:magic': 1 }, { magicDmg: 0.5 }, { magicDmg: 0.5 }, { combatAcc: 0.25 }],
    prayer: () => [{ 'xp:prayer': 1 }, { prayerSave: 1 }, { prayerSave: 1 }, { hpRegen: 1 }],
    slayer: () => [{ 'xp:slayer': 1 }, { slayerCoins: 3 }, { slayerDmg: 0.5 }, { slayerDmg: 0.5 }],
  };
  // materials a pool offers, lowest level first: 'skill/Category', 'skill' (all of it) or 'farming/<plot type>'
  const poolItems = spec => {
    const [sk, cat] = spec.split('/');
    let list;
    if (sk === 'farming') list = (R.farming.crops[cat] || []).map(c => ({ item: c.crop, level: c.level }));
    else list = (R.actions[sk] || []).filter(a => !cat || a.cat === cat).map(a => ({ item: a.outputs && a.outputs[0] && a.outputs[0].item, level: a.level }));
    const seen = new Set();
    return list.filter(x => x.item && R.items[x.item] && !seen.has(x.item) && seen.add(x.item)).sort((a, b) => a.level - b.level).map(x => Object.assign(x, { skill: sk }));
  };
  R.skillShop = {};
  R.skillList.forEach(sk => {
    const s = sk.id, pools = (SHOP_POOLS[s] || []).map(poolItems);
    if (pools.length < 2 || pools.some(p => !p.length)) return;
    const kind = SHOP_MODS[s] ? s : SHOP_MODS[sk.kind] ? sk.kind : 'produce';
    const cycle = SHOP_MODS[kind](s);
    const ranks = [];
    for (let r = 0; r < R.SKILL_SHOP_RANKS; r++) {
      const level = 1 + r * 6;
      const pool = pools[r % 2];
      // the best material the other skill makes at about this level (the cheapest one if none is that low)
      const mat = pool.filter(x => x.level <= level).pop() || pool[0];
      ranks.push({ rank: r + 1, name: `${SHOP_LINE[s] || sk.name + ' Upgrade'} ${r + 1}`, level, gold: Math.round(250 * Math.pow(1.55, r) / 10) * 10,
        items: { [mat.item]: 15 + r * 10 }, from: mat.skill, mods: cycle[r % cycle.length] });
    }
    R.skillShop[s] = { line: SHOP_LINE[s] || sk.name + ' Upgrades', ranks };
  });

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
