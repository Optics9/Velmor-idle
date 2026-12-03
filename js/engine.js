/* Velmor Idle - core engine.
 * State, XP and mastery, modifiers, bank, the generic action engine, farming, upgrades,
 * astrology, shop, achievements, saving and offline progress.
 * Every skill except Farming and combat runs through G.completeAction, driven only by data. */
(function () {
  'use strict';

  const SAVE_KEY = 'velmor_idle_save_v2';
  const MAX_LEVEL = 120, MASTERY_MAX = 99, BASE_BANK = 80, BASE_OFFLINE_H = 24;
  const SLOTS = ['helmet', 'body', 'legs', 'gloves', 'boots', 'cape', 'amulet', 'ring', 'weapon', 'shield', 'ammo', 'passive1', 'passive2', 'passive3'];

  // ------------------------------------------------------------- XP tables
  const XP = [0, 0];
  for (let l = 1; l <= MAX_LEVEL; l++) XP[l + 1] = XP[l] + Math.round(60 * Math.pow(1.105, l) + 8 * l);
  const MXP = XP.map(x => Math.round(x / 10));
  function levelFrom(table, xp, max) {
    let lo = 1, hi = max;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (xp >= table[mid]) lo = mid; else hi = mid - 1; }
    return lo;
  }

  const rnd = Math.random;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------- state
  function freshState() {
    const S = {
      v: 2, created: Date.now(), lastSave: Date.now(), gold: 0, bank: {}, bankOrder: [], skills: {}, mastery: {}, found: {},
      active: null, equip: {}, tools: {}, potions: {}, companions: [null, null], upgrades: {}, astro: {}, stars: {}, insight: 0, shop: {}, skillShop: {}, loadouts: {}, relics: {},
      farm: {}, ach: {}, prayerPts: 0, hp: 100,
      combat: { style: { melee: 'accurate', ranged: 'accurate', magic: 'standard' }, spell: 'air_bolt', food: null, autoEat: 30, prayers: [], slayerTask: null, lastArea: null },
      stats: { actions: 0, goldEarned: 0, kills: 0, killsBy: {}, killsStyle: {}, maxKill: 0, dungeons: {}, slayerTasks: 0, deaths: 0, gained: {}, timePlayed: 0, perSkill: {}, crops: {}, cropsQty: 0, feat: {}, cfeat: {}, famCharges: 0, famUsed: {} },
      settings: { toasts: true, page: 'woodcutting' },
    };
    R.skillList.forEach(s => { S.skills[s.id] = { xp: s.startLevel ? XP[s.startLevel] : 0 }; S.mastery[s.id] = {}; });
    SLOTS.forEach(s => { S.equip[s] = null; });
    S.hp = 10 * (R.skills.hitpoints.startLevel || 10);
    // starter kit
    [['reedfin', 10], ['potato_seed', 6], ['compost', 2]].forEach(([id, n]) => { if (R.items[id]) addItem(id, n, { S, quiet: true }); });
    S.tools = { mining: 'bronze_pickaxe', woodcutting: 'bronze_hatchet', fishing: 'bronze_harpoon' };
    S.equip.weapon = 'bronze_dagger'; S.combat.food = 'reedfin';
    S.gold = 100;
    return S;
  }

  const G = window.G = {
    S: null, XP, MXP, SLOTS, MAX_LEVEL, MASTERY_MAX, listeners: {}, offline: null, silent: false, modCache: null,
    on(evt, fn) { (this.listeners[evt] = this.listeners[evt] || []).push(fn); },
    emit(evt, data) { if (this.silent && evt !== 'stop') return; (this.listeners[evt] || []).forEach(f => f(data)); },
    rnd, ri, clamp,
  };

  // ------------------------------------------------------------- levels and XP
  G.level = s => levelFrom(XP, G.S.skills[s].xp, MAX_LEVEL);
  G.levelFromXp = xp => levelFrom(XP, xp, MAX_LEVEL);
  G.xpFor = l => XP[l];
  G.totalLevel = () => R.skillList.reduce((a, s) => a + G.level(s.id), 0);
  G.addXp = function (skill, amt) {
    if (!amt || !G.S.skills[skill]) return;
    const before = G.level(skill);
    amt = amt * (1 + (G.mod('xp:' + skill) + G.mod('xp:all')) / 100);
    G.S.skills[skill].xp += amt;
    const ps = G.S.stats.perSkill[skill] = G.S.stats.perSkill[skill] || { xp: 0, actions: 0 };
    ps.xp += amt;
    if (G.offline) G.offline.xp[skill] = (G.offline.xp[skill] || 0) + amt;
    const after = G.level(skill);
    if (after > before) { G.dirty(); G.emit('levelup', { skill, level: after }); }
    return amt;
  };

  // ------------------------------------------------------------- mastery
  G.mXp = (s, a) => (G.S.mastery[s] && G.S.mastery[s][a]) || 0;
  G.mLevel = (s, a) => levelFrom(MXP, G.mXp(s, a), MASTERY_MAX);
  G.addMastery = function (skill, actionId, amt) {
    const m = G.S.mastery[skill];
    const before = G.mLevel(skill, actionId);
    m[actionId] = Math.min(MXP[MASTERY_MAX] + 1, (m[actionId] || 0) + amt * (1 + G.mod('masteryXp:' + skill) / 100));
    const after = G.mLevel(skill, actionId);
    if (after !== before) {
      G.dirty();
      const ms = (R.milestones[R.skills[skill].kind] || []).find(x => x.level === after);
      if (ms) G.emit('toast', { kind: 'mastery', text: `Mastery ${after}: ${R.actionIndex[skill][actionId].name}`, sub: ms.label });
      if (after === MASTERY_MAX) G.checkRelic(skill);
    }
  };
  G.pool = function (skill) {
    const acts = R.actions[skill]; if (!acts || !acts.length) return 0;
    let sum = 0; for (const a of acts) sum += G.mLevel(skill, a.id) - 1;
    return Math.floor(sum / (acts.length * (MASTERY_MAX - 1)) * 1000) / 10;
  };
  G.checkRelic = function (skill) {
    if (G.S.relics[skill] || !R.relics[skill]) return;
    if (R.actions[skill].every(a => G.mLevel(skill, a.id) >= MASTERY_MAX)) {
      G.S.relics[skill] = Date.now(); G.dirty();
      G.emit('toast', { kind: 'relic', text: `Relic unlocked: ${R.relics[skill].name}`, sub: R.relics[skill].label });
    }
  };
  G.actionMastery = function (skill, actionId) {
    // sums the per-action milestone keys reached
    const out = { double: 0, preserve: 0, success: 0, rare: 0, speed: 0, extra: 0 };
    const list = R.milestones[R.skills[skill].kind]; if (!list) return out;
    const lvl = G.mLevel(skill, actionId);
    for (const ms of list) if (lvl >= ms.level) for (const k in ms.mods) out[k] += ms.mods[k];
    return out;
  };

  // ------------------------------------------------------------- modifiers
  G.dirty = () => { G.modCache = null; };
  function addMods(t, mods, mult) { if (!mods) return; for (const k in mods) { const v = mods[k] * (mult || 1); if (v) t[k] = (t[k] || 0) + v; } }
  G.equippedIds = function () {
    const ids = [];
    for (const s of SLOTS) if (G.S.equip[s] && s !== 'ammo') ids.push(G.S.equip[s]);
    for (const k in G.S.tools) if (G.S.tools[k]) ids.push(G.S.tools[k]);
    return ids;
  };
  G.activeSets = function () {
    const ids = G.equippedIds(), on = [];
    for (const k in R.sets) { const st = R.sets[k]; if (st.pieces.length && st.pieces.every(p => ids.includes(p))) on.push(st); }
    return on;
  };
  G.mods = function () {
    if (G.modCache) return G.modCache;
    const t = {}, S = G.S;
    G.equippedIds().forEach(id => { const it = R.items[id]; if (it && it.equip) addMods(t, it.equip.mods); });
    if (S.equip.ammo && R.items[S.equip.ammo]) addMods(t, R.items[S.equip.ammo].equip.mods);
    G.activeSets().forEach(st => addMods(t, st.mods));
    for (const id in S.upgrades) if (R.upgradeIndex[id]) addMods(t, R.upgradeIndex[id].mods);
    for (const bid in S.astro) { const b = G.astroBonus(bid); if (b) t[b.mod] = (t[b.mod] || 0) + b.per * S.astro[bid]; }
    for (const id in S.shop) { const sh = R.shop.find(x => x.id === id); if (sh) addMods(t, sh.mods, S.shop[id]); }
    for (const s in S.loadouts) (S.loadouts[s] || []).forEach(id => { const it = id && R.items[id]; if (it && it.equip) for (const k in it.equip.mods) if (G.loadoutKey(k)) t[k] = (t[k] || 0) + it.equip.mods[k]; });
    for (const s in S.skillShop) { const line = R.skillShop[s]; if (line) line.ranks.slice(0, S.skillShop[s]).forEach(r => addMods(t, r.mods)); }
    for (const s in S.relics) if (R.relics[s]) addMods(t, R.relics[s].mods);
    for (const s in R.skillBuffs) {
      const p = G.skillPts(s); R.skillBuffs[s].forEach(b => { if (p >= b.pts) addMods(t, b.mods); });
      const st = R.skillStep[s], steps = st ? Math.floor(p / st.every) : 0;
      if (steps) for (const k in st.mods) t[k] = (t[k] || 0) + st.mods[k] * steps;
    }
    G.modCache = t;
    return t;
  };
  G.mod = k => G.mods()[k] || 0;
  // contextual modifiers: potions and companions for one skill (or 'combat')
  G.ctxMods = function (ctx) {
    const t = {};
    const p = G.S.potions[ctx]; if (p && R.items[p.id]) addMods(t, R.items[p.id].potion.mods);
    const gp = G.S.potions.global; if (gp && R.items[gp.id]) addMods(t, R.items[gp.id].potion.mods);
    G.S.companions.forEach(c => { if (c && R.items[c.id] && R.items[c.id].familiar.skill === ctx) addMods(t, R.items[c.id].familiar.mods); });
    return t;
  };
  G.smod = function (type, skill, ctx) { // skill-scoped modifier total incl. ':all' and potions/companions
    ctx = ctx || G.ctxMods(skill);
    return G.mod(type + ':' + skill) + G.mod(type + ':all') + (ctx[type + ':' + skill] || 0) + (ctx[type + ':all'] || 0);
  };
  G.useCharges = function (ctx) {
    const S = G.S;
    [ctx, 'global'].forEach(k => {
      const p = S.potions[k]; if (!p) return;
      p.charges--;
      if (p.charges <= 0) {
        if (G.removeItem(p.id, 1)) { p.charges = G.potionCharges(p.id); G.recordDrink(k); G.emit('toast', { kind: 'info', text: `Drank another ${R.items[p.id].name}` }); }
        else { delete S.potions[k]; G.emit('toast', { kind: 'warn', text: `Your ${R.items[p.id].name} ran out` }); }
      }
    });
    S.companions.forEach((c, i) => {
      if (!c) return; const it = R.items[c.id]; if (!it || it.familiar.skill !== ctx) return;
      if (rnd() * 100 < G.mod('familiarSave')) return;
      c.qty--; S.stats.famCharges = (S.stats.famCharges || 0) + 1; (S.stats.famUsed = S.stats.famUsed || {})[c.id] = 1;
      const fb = S.stats.famBySkill = S.stats.famBySkill || {}; fb[ctx] = (fb[ctx] || 0) + 1;
      if (R.actionIndex.summoning[c.id]) G.addXp('summoning', Math.round(3 + R.actionIndex.summoning[c.id].level * 0.2));
      if (c.qty <= 0) { S.companions[i] = null; G.emit('toast', { kind: 'warn', text: `${it.name} has no charges left` }); }
    });
  };
  G.potionCharges = id => Math.round(R.items[id].potion.charges * (1 + G.mod('potionCharges') / 100));

  // ------------------------------------------------------------- bank
  G.bankSlots = () => BASE_BANK + G.mod('bankSlots');
  G.qty = id => G.S.bank[id] || 0;
  G.bankUsed = () => G.S.bankOrder.length;
  function addItem(id, n, opt) {
    opt = opt || {};
    const S = opt.S || G.S;
    if (!n || n <= 0) return 0;
    if (id === 'gold') { G.addGold(n); return n; }
    if (!R.items[id]) { console.warn('addItem unknown', id); return 0; }
    n = Math.floor(n);
    if (!S.bank[id]) {
      if (!opt.force && S.bankOrder.length >= BASE_BANK + (G.S === S ? G.mod('bankSlots') : 0)) return 0;
      S.bankOrder.push(id); S.bank[id] = 0;
    }
    S.bank[id] += n;
    if (!S.found[id]) { S.found[id] = Date.now(); if (G.S === S) G.emit('found', id); }
    S.stats.gained[id] = (S.stats.gained[id] || 0) + n;
    if (G.offline && G.S === S) G.offline.items[id] = (G.offline.items[id] || 0) + n;
    if (!opt.quiet && G.S === S) G.emit('toast', { kind: 'item', item: id, qty: n });
    return n;
  }
  G.addItem = (id, n, opt) => addItem(id, n, opt);
  G.removeItem = function (id, n) {
    n = Math.floor(n);
    if (n <= 0) return true;
    const have = G.S.bank[id] || 0;
    if (have < n) return false;
    G.S.bank[id] = have - n;
    if (G.offline) G.offline.used[id] = (G.offline.used[id] || 0) + n;
    if (G.S.bank[id] === 0) { delete G.S.bank[id]; G.S.bankOrder = G.S.bankOrder.filter(x => x !== id); }
    return true;
  };
  G.hasInputs = function (inputs, mult) {
    if (!inputs) return true;
    for (const k in inputs) if (G.qty(k) < inputs[k] * (mult || 1)) return false;
    return true;
  };
  G.canFit = function (ids) { let need = 0; for (const id of ids) if (id !== 'gold' && !G.S.bank[id]) need++; return G.bankUsed() + need <= G.bankSlots(); };
  G.addGold = function (n) {
    n = Math.floor(n); if (n <= 0) return;
    G.S.gold += n; G.S.stats.goldEarned += n;
    if (G.offline) G.offline.gold = (G.offline.gold || 0) + n;
  };
  G.spendGold = n => { if (G.S.gold < n) return false; G.S.gold -= n; return true; };
  G.sell = function (id, n) {
    n = Math.min(n, G.qty(id)); if (n <= 0) return 0;
    if (!G.removeItem(id, n)) return 0;
    const g = (R.items[id].sell || 0) * n; G.S.gold += g;
    G.emit('change'); return g;
  };
  G.bankValue = () => Object.keys(G.S.bank).reduce((a, id) => a + G.S.bank[id] * (R.items[id] ? R.items[id].sell : 0), 0);

  // openables (chests, geodes, pouches)
  G.open = function (id, n) {
    const it = R.items[id]; if (!it || !it.open) return null;
    n = Math.min(n || 1, G.qty(id)); if (n <= 0) return null;
    const got = {};
    let opened = 0;
    for (let i = 0; i < n; i++) {
      if (!G.removeItem(id, 1)) break;
      opened++;
      if (it.open.gold) { const g = ri(it.open.gold[0], it.open.gold[1]); G.addGold(g); got.gold = (got.gold || 0) + g; }
      if (it.open.table) {
        const e = weighted(it.open.table); const q = ri(e.qty[0], e.qty[1]);
        const item = e.item === 'gem' ? randomGem(99) : e.item;
        if (addItem(item, q, { quiet: true })) got[item] = (got[item] || 0) + q;
      }
    }
    G.emit('change');
    return { opened, got };
  };
  function weighted(table) {
    let tot = 0; for (const e of table) tot += e.weight || 1;
    let r = rnd() * tot; for (const e of table) { r -= e.weight || 1; if (r <= 0) return e; }
    return table[table.length - 1];
  }
  function randomGem(lvl) {
    const ok = R.GEMS.filter(g => g.level <= lvl + 5);
    const table = ok.map((g, i) => ({ item: g.rough, weight: Math.pow(0.62, i) * 100 }));
    return weighted(table).item;
  }
  G.lootShare = (a, l) => a.pick ? l.chance / (a.loot.reduce((t, x) => t + x.chance, 0) || 1) : l.chance;
  G.weighted = weighted; G.randomGem = randomGem;

  // ------------------------------------------------------------- equipment
  G.meetsReq = function (it) {
    const req = (it.equip && it.equip.req) || it.req || {};
    for (const s in req) if (R.skills[s] && G.level(s) < req[s]) return { ok: false, skill: s, level: req[s] };
    return { ok: true };
  };
  G.slotFor = function (it) {
    const s = it.equip.slot;
    if (s === 'passive') { for (const p of ['passive1', 'passive2', 'passive3']) if (!G.S.equip[p]) return p; return 'passive1'; }
    return s;
  };
  G.equip = function (id, slotOverride) {
    const it = R.items[id]; if (!it || !it.equip || G.qty(id) < 1) return { ok: false, msg: 'Not in bank' };
    const r = G.meetsReq(it); if (!r.ok) return { ok: false, msg: `Requires ${R.skills[r.skill].name} ${r.level}` };
    const S = G.S;
    if (it.equip.slot === 'tool') {
      const sk = it.equip.skill;
      if (S.tools[sk]) G.unequipTool(sk);
      G.removeItem(id, 1); S.tools[sk] = id;
    } else if (it.equip.slot === 'ammo') {
      S.equip.ammo = id; // ammo is used from the bank
    } else {
      const slot = slotOverride || G.slotFor(it);
      if (it.equip.slot === 'passive' && ['passive1', 'passive2', 'passive3'].some(p => S.equip[p] === id)) return { ok: false, msg: 'Already equipped' };
      if (S.equip[slot] && !G.unequip(slot)) return { ok: false, msg: 'Bank is full' };
      if (slot === 'weapon' && it.equip.twoHanded && S.equip.shield && !G.unequip('shield')) return { ok: false, msg: 'Bank is full' };
      if (slot === 'shield' && S.equip.weapon && R.items[S.equip.weapon].equip.twoHanded && !G.unequip('weapon')) return { ok: false, msg: 'Bank is full' };
      G.removeItem(id, 1); S.equip[slot] = id;
    }
    G.dirty(); G.emit('change');
    return { ok: true };
  };
  G.unequip = function (slot) {
    const S = G.S, id = S.equip[slot]; if (!id) return true;
    if (slot !== 'ammo' && !addItem(id, 1, { quiet: true })) return false;
    S.equip[slot] = null; G.dirty(); G.emit('change'); return true;
  };
  // ------------------------------------------------------------- skilling loadouts
  // Every non-combat skill has its own loadout of a few slots for items that boost that skill.
  // Only an item's skill-specific bonuses count there (for example 'speed:mining', never ':all').
  G.LOADOUT_SLOTS = 3;
  G.loadoutKey = k => { const p = k.split(':'); return p.length === 2 && p[1] !== 'all' && !!R.skills[p[1]]; };
  G.hasLoadout = s => !!R.skills[s] && R.skills[s].group !== 'Combat';
  G.loadoutFits = function (s, id) {
    const it = R.items[id]; if (!it || !it.equip || it.equip.slot === 'tool' || it.equip.slot === 'ammo') return false;
    return Object.keys(it.equip.mods || {}).some(k => G.loadoutKey(k) && k.split(':')[1] === s);
  };
  G.loadout = s => { const L = G.S.loadouts[s] || []; return Array.from({ length: G.LOADOUT_SLOTS }, (_, i) => L[i] || null); };
  G.loadoutEquip = function (s, id) {
    if (!G.hasLoadout(s)) return { ok: false, msg: 'This skill has no loadout' };
    if (!G.loadoutFits(s, id)) return { ok: false, msg: 'That item does not boost this skill' };
    if (G.qty(id) < 1) return { ok: false, msg: 'Not in bank' };
    const r = G.meetsReq(R.items[id]); if (!r.ok) return { ok: false, msg: `Requires ${R.skills[r.skill].name} ${r.level}` };
    const L = G.loadout(s); if (L.includes(id)) return { ok: false, msg: 'Already in this loadout' };
    const i = L.indexOf(null); if (i < 0) return { ok: false, msg: 'Loadout is full. Remove an item first' };
    G.removeItem(id, 1); L[i] = id; G.S.loadouts[s] = L; G.dirty(); G.emit('change'); return { ok: true };
  };
  G.loadoutRemove = function (s, i) {
    const L = G.loadout(s), id = L[i]; if (!id) return { ok: true };
    if (!addItem(id, 1, { quiet: true })) return { ok: false, msg: 'Bank is full' };
    L[i] = null; G.S.loadouts[s] = L; G.dirty(); G.emit('change'); return { ok: true };
  };
  G.unequipTool = function (sk) {
    const id = G.S.tools[sk]; if (!id) return true;
    if (!addItem(id, 1, { quiet: true })) return false;
    delete G.S.tools[sk]; G.dirty(); G.emit('change'); return true;
  };
  G.usePotion = function (id) {
    const it = R.items[id]; if (!it || !it.potion || !G.removeItem(id, 1)) return false;
    const k = it.potion.skill;
    G.S.potions[k] = { id, charges: G.potionCharges(id) }; G.recordDrink(k);
    G.emit('change'); return true;
  };
  G.equipCompanion = function (id, i) {
    const it = R.items[id]; if (!it || !it.familiar) return false;
    const n = G.qty(id); if (!n) return false;
    const S = G.S, other = S.companions[1 - i];
    if (other && other.id === id) i = 1 - i;
    const cur = S.companions[i];
    if (cur && cur.id !== id && !addItem(cur.id, cur.qty, { quiet: true })) return false;
    G.removeItem(id, n);
    S.companions[i] = { id, qty: (cur && cur.id === id ? cur.qty : 0) + n };
    G.emit('change'); return true;
  };
  G.unequipCompanion = function (i) {
    const c = G.S.companions[i]; if (!c) return true;
    if (!addItem(c.id, c.qty, { quiet: true })) return false;
    G.S.companions[i] = null; G.emit('change'); return true;
  };

  // ------------------------------------------------------------- actions
  G.action = (skill, id) => R.actionIndex[skill] && R.actionIndex[skill][id];
  G.canDo = function (a) {
    const S = G.S;
    if (G.level(a.skill) < a.level) return { ok: false, msg: `Requires ${R.skills[a.skill].name} level ${a.level}` };
    if (a.req) for (const s in a.req) if (G.level(s) < a.req[s]) return { ok: false, msg: `Requires ${R.skills[s].name} ${a.req[s]}` };
    if (a.needUpgrade && !S.upgrades[a.needUpgrade]) return { ok: false, msg: `Requires ${R.upgradeIndex[a.needUpgrade].name}` };
    return { ok: true };
  };
  G.interval = function (a, ctx) {
    const ms = G.actionMastery(a.skill, a.id);
    const sp = G.smod('speed', a.skill, ctx) + ms.speed;
    return Math.max(a.time * 1000 * 0.25, a.time * 1000 * (1 - sp / 100));
  };
  G.successChance = function (a, ctx) {
    if (a.success == null) return 1;
    const ms = G.actionMastery(a.skill, a.id);
    return clamp(a.success + (G.level(a.skill) - a.level) * 0.01 + (G.smod('success', a.skill, ctx) + ms.success) / 100, 0.05, 0.98);
  };
  G.doubleChance = (a, ctx) => clamp((G.smod('double', a.skill, ctx) + G.actionMastery(a.skill, a.id).double) / 100, 0, 1);
  G.preserveChance = (a, ctx) => clamp((G.smod('preserve', a.skill, ctx) + G.actionMastery(a.skill, a.id).preserve) / 100, 0, 0.8);
  G.burnChance = function (a, ctx) {
    if (!a.burn) return 0;
    return clamp(0.3 - (G.level(a.skill) - a.level) * 0.015 + (G.smod('burn', a.skill, ctx)) / 100, 0, 0.6);
  };
  G.rareMult = (a, ctx) => 1 + (G.smod('rare', a.skill, ctx) + G.actionMastery(a.skill, a.id).rare) / 100;
  G.goldMult = (skill, ctx) => 1 + G.smod('gold', skill, ctx) / 100;

  G.start = function (skill, id) {
    const a = G.action(skill, id); if (!a) return { ok: false, msg: 'Unknown action' };
    const c = G.canDo(a); if (!c.ok) return c;
    if (a.inputs && !G.hasInputs(a.inputs)) return { ok: false, msg: 'Not enough materials' };
    if (G.S.active && G.S.active.type === 'combat') G.stopCombat && G.stopCombat('');
    G.S.active = { type: 'skill', skill, action: id, progress: 0, stun: 0 };
    G.emit('change');
    return { ok: true };
  };
  G.stop = function (reason) {
    const A = G.S.active; if (!A) return;
    if (A.type === 'combat') return G.stopCombat(reason);
    G.S.active = null;
    if (reason) { if (G.offline) G.offline.stopped = reason; G.emit('toast', { kind: 'warn', text: reason }); }
    G.emit('stop', reason); G.emit('change');
  };
  G.toggle = function (skill, id) {
    const A = G.S.active;
    if (A && A.type === 'skill' && A.skill === skill && A.action === id) { G.stop(); return { ok: true, stopped: true }; }
    return G.start(skill, id);
  };

  // one completion of an action; returns false when the action must stop
  G.completeAction = function (a) {
    const S = G.S, ctx = G.ctxMods(a.skill), sk = a.skill;
    const out = [];
    if (a.inputs && !G.hasInputs(a.inputs)) { G.stop(`Out of materials for ${a.name}`); return false; }
    // potential outputs must fit in the bank
    const outIds = (a.outputs || []).map(o => o.item);
    if (!G.canFit(outIds)) { G.stop('Your bank is full'); return false; }
    // chance-based actions
    if (a.success != null && rnd() > G.successChance(a, ctx)) {
      S.active.stun = a.stun || 2000;
      G.emit('fail', { skill: sk, action: a.id });
      G.useCharges(sk);
      return true;
    }
    if (a.inputs && rnd() >= G.preserveChance(a, ctx)) for (const k in a.inputs) G.removeItem(k, a.inputs[k]);
    const ms = G.actionMastery(sk, a.id);
    const dbl = rnd() < G.doubleChance(a, ctx) ? 2 : 1;
    const crit = a.crit && rnd() < a.crit + G.smod('crit', sk, ctx) / 100;
    let xp = a.xp;
    if (a.burn && rnd() < G.burnChance(a, ctx)) {
      out.push([a.burn, 1]); xp = 1;
    } else {
      (a.outputs || []).forEach(o => out.push([o.item, o.qty * dbl * (crit ? 2 : 1) + (ms.extra || 0)]));
    }
    if (a.table) { const e = weighted(a.table); out.push([e.item === 'gem' ? randomGem(G.level(sk)) : e.item, ri(e.qty[0], e.qty[1]) * dbl]); }
    // pick-style actions (Thieving): one roll decides rare or common, then one weighted roll picks the common drop
    let rareHit = false;
    if (a.pick) {
      const rmm = G.rareMult(a, ctx);
      for (const r of (a.rare || [])) if (rnd() < r.chance * rmm) { out.push([r.item, 1, true]); G.emit('rare', { item: r.item, skill: sk }); rareHit = true; break; }
      if (!rareHit && a.loot && a.loot.length) {
        const l = weighted(a.loot.map(x => Object.assign({}, x, { weight: x.chance })));
        out.push([l.item, l.qty * dbl, false, l.chance <= 0.005]);
      }
    }
    if (!a.pick) (a.loot || []).forEach(l => { if (rnd() < l.chance) out.push([l.item === 'gem' ? randomGem(G.level(sk)) : l.item, l.qty * dbl, false, l.chance <= 0.005]); });
    (a.extra || []).forEach(l => { if (rnd() < l.chance * G.rareMult(a, ctx) ** 0.5) out.push([l.item, l.qty || 1, false, l.chance <= 0.005]); });
    if (a.gem && rnd() < 0.01 * G.rareMult(a, ctx)) out.push([randomGem(G.level(sk)), 1]);
    const rm = G.rareMult(a, ctx);
    if (!a.pick) (a.rare || []).forEach(r => { if (rnd() < r.chance * rm) { out.push([r.item, 1, true]); G.emit('rare', { item: r.item, skill: sk }); } });
    const rareFound = out.filter(o => o[2] || o[3]).length;
    if (a.gold) G.addGold(ri(a.gold[0], a.gold[1]) * G.goldMult(sk, ctx));
    for (const [id, q, force] of out) {
      if (q <= 0) continue;
      if (!addItem(id, q, { force: !!force, quiet: G.S.settings.toasts === false })) G.emit('toast', { kind: 'warn', text: `Bank full: lost ${R.items[id] ? R.items[id].name : id}` });
    }
    if (a.prayerPoints) S.prayerPts += a.prayerPoints;
    if (a.constellation) G.study(a, dbl, rm);
    G.recordFeats(sk, rareFound, a, dbl);
    G.addXp(sk, crit ? xp * 1.5 : xp);
    G.addMastery(sk, a.id, a.masteryXp);
    G.useCharges(sk);
    S.stats.actions++;
    const ps = S.stats.perSkill[sk] = S.stats.perSkill[sk] || { xp: 0, actions: 0 }; ps.actions++;
    if (G.offline) G.offline.actions = (G.offline.actions || 0) + 1;
    G.emit('complete', { skill: sk, action: a.id, crit });
    return true;
  };

  // rates for the UI: expected xp/hr and items/hr
  G.rates = function (a) {
    const ctx = G.ctxMods(a.skill), t = G.interval(a, ctx) + (a.success != null ? (1 - G.successChance(a, ctx)) * (a.stun || 2000) : 0);
    const per = 3600000 / t, sc = G.successChance(a, ctx), d = 1 + G.doubleChance(a, ctx);
    const xpm = 1 + (G.mod('xp:' + a.skill) + G.mod('xp:all')) / 100;
    const out = {};
    (a.outputs || []).forEach(o => { out[o.item] = per * sc * o.qty * d * (1 - G.burnChance(a, ctx)); });
    return { xp: per * sc * a.xp * xpm, actions: per, items: out, interval: t, success: sc };
  };

  // ------------------------------------------------------------- tick
  G.tick = function (dt) {
    const S = G.S;
    S.stats.timePlayed += dt;
    // passive regeneration out of combat
    if (!S.active || S.active.type !== 'combat') {
      S.regenT = (S.regenT || 0) + dt;
      while (S.regenT >= 10000) { S.regenT -= 10000; S.hp = Math.min(G.maxHp(), S.hp + Math.max(1, Math.round(G.maxHp() * 0.02 * (1 + G.mod('hpRegen') / 100)))); }
    }
    let guard = 0;
    while (dt > 0 && S.active && guard++ < 2e6) {
      const A = S.active;
      if (A.type === 'combat') { dt = G.combatStep(dt); continue; }
      const a = G.action(A.skill, A.action); if (!a) { S.active = null; break; }
      if (A.stun > 0) { const s = Math.min(A.stun, dt); A.stun -= s; dt -= s; continue; }
      const iv = G.interval(a);
      const need = iv - A.progress;
      if (dt >= need) {
        dt -= need; A.progress = 0;
        if (!G.completeAction(a)) break;
        // check again for the next action's inputs (production stops cleanly)
        if (S.active && a.inputs && !G.hasInputs(a.inputs)) G.stop(`Out of materials for ${a.name}`);
      } else { A.progress += dt; dt = 0; }
    }
  };

  // ------------------------------------------------------------- farming
  G.seedCost = cat => ({ allotment: 3, herb: 2, tree: 1, fruit: 1, fibre: 3 }[cat] || 1);
  G.plotKey = (cat, i) => cat + ':' + i;
  G.plotUnlocked = (plot, i) => G.level('farming') >= plot.levels[i];
  G.cropFor = seed => { for (const cat in R.farming.crops) { const c = R.farming.crops[cat].find(x => x.seed === seed); if (c) return c; } return null; };
  G.plant = function (plotCat, i, seed, compost) {
    const plot = R.farming.plots.find(p => p.cat === plotCat); if (!plot || !G.plotUnlocked(plot, i)) return { ok: false, msg: 'Plot locked' };
    const key = G.plotKey(plotCat, i); if (G.S.farm[key]) return { ok: false, msg: 'Plot in use' };
    const c = plot.crops.find(x => x.seed === seed); if (!c) return { ok: false, msg: 'Cannot plant that here' };
    if (G.level('farming') < c.level) return { ok: false, msg: `Requires Farming ${c.level}` };
    const n = G.seedCost(plotCat);
    if (G.qty(seed) < n) return { ok: false, msg: `Needs ${n} seeds` };
    const comp = compost === 2 ? 'supercompost' : compost === 1 ? 'compost' : null;
    if (comp && !G.qty(comp)) return { ok: false, msg: `No ${R.items[comp].name}` };
    G.removeItem(seed, n); if (comp) G.removeItem(comp, 1);
    const time = c.time * 1000 * (1 - G.mod('growth:farming') / 100);
    G.S.farm[key] = { seed, cat: plotCat, planted: Date.now(), time, compost: compost || 0 };
    G.addXp('farming', Math.round(c.xp * 0.3));
    G.emit('change'); return { ok: true };
  };
  G.harvest = function (key) {
    const p = G.S.farm[key]; if (!p) return { ok: false };
    if (Date.now() < p.planted + p.time) return { ok: false, msg: 'Not grown yet' };
    const c = G.cropFor(p.seed); delete G.S.farm[key];
    if (!c) return { ok: false };
    if (!p.compost && rnd() < 0.1) { G.addXp('farming', Math.round(c.xp * 0.2)); G.emit('toast', { kind: 'warn', text: 'Your crop died. Compost prevents this.' }); G.emit('change'); return { ok: true, died: true }; }
    const mult = (1 + G.mod('yield:farming') / 100 + (G.ctxMods('farming')['yield:farming'] || 0) / 100) * [1, 1.5, 2][p.compost];
    const q = Math.max(1, Math.round(ri(c.qty[0], c.qty[1]) * mult));
    if (!addItem(c.crop, q)) return { ok: false, msg: 'Bank full' };
    if (c.bonus) addItem(c.bonus.item, ri(c.bonus.qty[0], c.bonus.qty[1]));
    G.addXp('farming', c.xp * q / 3);
    G.recordFeats('farming', 0, { id: c.crop, level: c.level }, 1);
    const st = G.S.stats, ps = st.perSkill.farming = st.perSkill.farming || { xp: 0, actions: 0 };
    ps.actions++; st.crops[c.crop] = (st.crops[c.crop] || 0) + 1; st.cropsQty += q;
    G.useCharges('farming');
    G.emit('change'); return { ok: true, qty: q };
  };

  // ------------------------------------------------------------- upgrades (construction, agility, sailing)
  G.canUpgrade = function (u) {
    if (G.S.upgrades[u.id]) return { ok: false, msg: 'Built' };
    if (G.level(u.skill) < u.level) return { ok: false, msg: `Requires ${R.skills[u.skill].name} ${u.level}` };
    if (u.requires && !G.S.upgrades[u.requires]) return { ok: false, msg: `Requires ${R.upgradeIndex[u.requires].name}` };
    if ((u.costs.gold || 0) > G.S.gold) return { ok: false, msg: 'Not enough gold' };
    if (!G.hasInputs(u.costs.items)) return { ok: false, msg: 'Not enough materials' };
    return { ok: true };
  };
  G.buyUpgrade = function (id) {
    const u = R.upgradeIndex[id]; const c = G.canUpgrade(u); if (!c.ok) return c;
    G.spendGold(u.costs.gold || 0);
    for (const k in (u.costs.items || {})) G.removeItem(k, u.costs.items[k]);
    G.S.upgrades[id] = Date.now();
    if (u.xp) G.addXp(u.skill, u.xp);
    G.dirty(); G.emit('toast', { kind: 'unlock', text: `Built ${u.name}` }); G.emit('change');
    return { ok: true };
  };

  // ------------------------------------------------------------- astrology
  G.astroBonus = function (bid) { for (const c of R.astrology) { const b = c.bonuses.find(x => x.id === bid); if (b) return b; } return null; };
  G.astroCost = function (b) { return b.cost * ((G.S.astro[b.id] || 0) + 1); };
  // chance that the next study of a constellation discovers a new star (the first is certain)
  G.starChance = function (a, ctx) {
    const n = G.S.stars[a.id] || 0;
    if (n >= R.ASTRO_STARS) return 0;
    if (n === 0) return 1;
    return Math.min(1, G.rareMult(a, ctx || G.ctxMods(a.skill)) / (50 + 40 * n));
  };
  G.study = function (a, dbl, rm) {
    const S = G.S;
    const gain = (a.insight || 1) * (dbl || 1);
    S.insight += gain;
    if (G.offline) G.offline.insight = (G.offline.insight || 0) + gain;
    const n = S.stars[a.id] || 0;
    if (n < R.ASTRO_STARS && rnd() < (n === 0 ? 1 : Math.min(1, (rm || 1) / (50 + 40 * n)))) {
      S.stars[a.id] = n + 1;
      G.emit('discover', { con: a.id, stars: n + 1 });
      G.emit('toast', { kind: 'level', glyph: 'astrology', text: `${a.name}: star ${n + 1} of ${R.ASTRO_STARS} discovered`, sub: n + 1 === R.ASTRO_STARS ? 'Constellation complete' : 'Astrology' });
      if (G.offline) G.offline.stars = (G.offline.stars || 0) + 1;
    }
  };
  G.buyAstro = function (bid) {
    const b = G.astroBonus(bid); if (!b) return { ok: false };
    const n = G.S.astro[bid] || 0; if (n >= b.max) return { ok: false, msg: 'Maxed' };
    const con = R.astrology.find(c => c.bonuses.includes(b));
    if (G.level('astrology') < con.level) return { ok: false, msg: `Requires Astrology ${con.level}` };
    if ((G.S.stars[con.id] || 0) < b.stars) return { ok: false, msg: `Discover ${b.stars} stars first` };
    const cost = G.astroCost(b); if (G.S.insight < cost) return { ok: false, msg: 'Not enough insight' };
    G.S.insight -= cost;
    G.S.astro[bid] = n + 1; G.dirty(); G.emit('change'); return { ok: true };
  };

  // ------------------------------------------------------------- shop
  G.shopCost = sh => sh.cost(G.S.shop[sh.id] || 0);
  G.buyShop = function (id) {
    const sh = R.shop.find(x => x.id === id); if (!sh) return { ok: false };
    const n = G.S.shop[id] || 0; if (n >= sh.max) return { ok: false, msg: 'Sold out' };
    if (sh.requires && !G.S.shop[sh.requires]) return { ok: false, msg: 'Buy the previous upgrade first' };
    const cost = G.shopCost(sh); if (!G.spendGold(cost)) return { ok: false, msg: 'Not enough gold' };
    G.S.shop[id] = n + 1; G.dirty(); G.emit('change'); return { ok: true };
  };
  // skill upgrades: one line of small ranks per skill, bought in order
  G.skillShopRank = s => Math.min(G.S.skillShop[s] || 0, R.skillShop[s] ? R.skillShop[s].ranks.length : 0);
  G.skillShopNext = s => { const line = R.skillShop[s]; return line ? line.ranks[G.skillShopRank(s)] || null : null; };
  G.canSkillShop = function (s) {
    const r = G.skillShopNext(s); if (!r) return { ok: false, msg: 'All upgrades bought' };
    if (G.level(s) < r.level) return { ok: false, msg: `Requires ${R.skills[s].name} level ${r.level}` };
    if (G.S.gold < r.gold) return { ok: false, msg: 'Not enough gold' };
    for (const id in r.items) if (G.qty(id) < r.items[id]) return { ok: false, msg: `Not enough ${R.items[id].name}` };
    return { ok: true };
  };
  G.buySkillShop = function (s) {
    const c = G.canSkillShop(s); if (!c.ok) return c;
    const r = G.skillShopNext(s);
    G.spendGold(r.gold); for (const id in r.items) G.removeItem(id, r.items[id]);
    G.S.skillShop[s] = G.skillShopRank(s) + 1; G.dirty(); G.emit('change'); return { ok: true };
  };
  G.buyItem = function (id, n, currency) {
    const entry = currency === 'slayer' ? R.slayerShop.find(e => e.item === id) : R.shopItems.find(e => e[0] === id);
    if (!entry) return { ok: false };
    const price = (currency === 'slayer' ? entry.cost : entry[1]) * n;
    if (!G.canFit([id])) return { ok: false, msg: 'Bank is full' };
    if (currency === 'slayer') { if (!G.removeItem('slayer_coins', price)) return { ok: false, msg: 'Not enough Slayer coins' }; }
    else if (!G.spendGold(price)) return { ok: false, msg: 'Not enough gold' };
    addItem(id, n); G.emit('change'); return { ok: true };
  };

  // ------------------------------------------------------------- achievements and completion
  G.achDone = function (a) {
    const c = a.check, S = G.S;
    switch (c.type) {
      case 'level': return G.level(c.skill) >= c.level;
      case 'total': return G.totalLevel() >= c.level;
      case 'pool': return G.pool(c.skill) >= c.pct;
      case 'relic': return !!S.relics[c.skill];
      case 'stars': return (S.stars[c.con] || 0) >= R.ASTRO_STARS;
      case 'kills': return S.stats.kills >= c.n;
      case 'kill': return (S.stats.killsBy[c.monster] || 0) >= c.n;
      case 'dungeon': return (S.stats.dungeons[c.id] || 0) >= c.n;
      case 'slayerTasks': return S.stats.slayerTasks >= c.n;
      case 'collection': return G.collectionPct() >= c.pct;
      case 'item': return !!S.found[c.item];
      case 'gold': return S.stats.goldEarned >= c.n;
      case 'actions': return S.stats.actions >= c.n;
    }
    return false;
  };
  // skill mastery achievements (R.skillAch): every check compares one number against c.n
  const slayerIds = () => G._slayerIds || (G._slayerIds = new Set(R.areas.filter(a => a.type === 'slayer').flatMap(a => a.monsters)));
  G.sachValue = function (c) {
    const S = G.S, st = S.stats, ps = st.perSkill[c.skill] || { xp: 0, actions: 0 };
    switch (c.type) {
      case 'level': return G.level(c.skill);
      case 'sActions': return ps.actions;
      case 'sXp': return ps.xp;
      case 'sMaxMastery': { let m = 1; for (const id in S.mastery[c.skill]) m = Math.max(m, G.mLevel(c.skill, id)); return m; }
      case 'sDistinct': return Object.keys(S.mastery[c.skill] || {}).filter(id => S.mastery[c.skill][id] > 0).length;
      case 'sPool': return G.pool(c.skill);
      case 'crops': return Object.keys(st.crops || {}).length;
      case 'cropsQty': return st.cropsQty || 0;
      case 'slayerTasks': return st.slayerTasks;
      case 'slayerKills': { let n = 0; const ids = slayerIds(); for (const id in st.killsBy) if (ids.has(id)) n += st.killsBy[id]; return n; }
      case 'slayerDistinct': { const ids = slayerIds(); return Object.keys(st.killsBy).filter(id => ids.has(id)).length; }
      case 'styleKills': return c.style ? (st.killsStyle[c.style] || 0) : st.kills;
      case 'distinctKills': return Object.keys(st.killsBy).length;
      case 'maxKill': return st.maxKill || 0;
      case 'feat': {
        const f = (st.feat || {})[c.skill] || {};
        const key = { bandBoost2: 'bandBoost', offBoosted2: 'offBoosted', drunk2: 'drunk', potActs2: 'offPotActs' }[c.key] || c.key;
        const v = f[key];
        if (key === 'bandBoost' || key === 'bandKit') return (v || []).slice(c.band).reduce((x, y) => x + y, 0);
        if (key === 'famUse') return ((st.famBySkill || {})[c.skill]) || 0;
        if (v && typeof v === 'object') return Object.keys(v).length;
        return v || 0;
      }
      case 'cfeat': { const o = (st.cfeat || {})[c.style] || {}; return c.key === 'flawlessKinds' ? Object.keys(o.fk || {}).length : o[c.key] || 0; }
      case 'astroRanks': { let r = 0; for (const con of R.astrology) for (const b of con.bonuses) if (b.skill === c.skill) r += S.astro[b.id] || 0; return r; }
      case 'stars': return c.con ? (S.stars[c.con] || 0) : 0;
      case 'starsAll': return Object.values(S.stars).reduce((x, y) => x + y, 0);
      case 'dungeonKinds': return Object.keys(st.dungeons).filter(k => st.dungeons[k] > 0).length;
      case 'famSkills': return Object.keys(st.famBySkill || {}).length;
      case 'gmod': { const ps = G.playerStats(); return ps.M(c.mod) - G.ownBuff(c.skill, c.mod); }
      case 'gear': { const ps = G.playerStats(); return c.stats.reduce((x, k) => x + (ps.st[k] || 0), 0); }
      case 'dungeons': return Object.values(st.dungeons).reduce((a, b) => a + b, 0);
      case 'famCharges': return st.famCharges || 0;
      case 'famDistinct': return Object.keys(st.famUsed || {}).length;
      case 'build': return G.buildValue(c.mod, c.skill);
    }
    return 0;
  };
  // challenge counters per skill (skilling) and per combat style (combat)
  const bandOf = lvl => { const B = R.ACH_BANDS || [1]; let i = 0; while (i + 1 < B.length && lvl >= B[i + 1]) i++; return i; };
  G.compActive = function (sk) {
    return G.S.companions.some(c => c && c.qty > 0 && R.items[c.id] && (sk === 'summoning' || R.items[c.id].familiar.skill === sk));
  };
  G.recordFeats = function (sk, rares, act, dbl) {
    const S = G.S, f = S.stats.feat[sk] = S.stats.feat[sk] || {};
    const inc = k => { f[k] = (f[k] || 0) + 1; };
    const set = (k, id) => { (f[k] = f[k] || {})[id] = 1; };
    const pot = !!(S.potions[sk] && S.potions[sk].charges > 0);
    const comp = G.compActive(sk);
    const tool = !R.skills[sk].tool || !!S.tools[sk];
    const kit = pot && comp && tool, lucky = rares > 0 || dbl > 1, away = !!G.offline, band = bandOf(act ? act.level || 1 : 1);
    if (pot) {
      inc('boosted'); if (act) set('potActs', act.id);
      (f.bandBoost = f.bandBoost || [0, 0, 0, 0, 0, 0])[band]++;
      if (away) { inc('offBoosted'); if (act) set('offPotActs', act.id); }
      if (lucky) inc('potRares');
    }
    if (comp) inc('companion');
    if (kit) {
      inc('fullKit'); if (act) set('kitActs', act.id);
      (f.bandKit = f.bandKit || [0, 0, 0, 0, 0, 0])[band]++;
      if (away) inc('offKit');
      if (lucky) inc('kitRares');
    }
    if (rares > 0) f.rares = (f.rares || 0) + rares;
  };
  G.recordDrink = function (k) { const f = G.S.stats.feat[k] = G.S.stats.feat[k] || {}; f.drunk = (f.drunk || 0) + 1; };
  G.recordKill = function (m, style, flawless) {
    const S = G.S, cf = S.stats.cfeat;
    const keys = [], cl = G.combatLevel();
    const pot = !!(S.potions.combat && S.potions.combat.charges > 0), pray = S.combat.prayers.length > 0;
    const punch = m.level >= cl + 10, fl = flawless && m.level >= cl;
    const world = (R.areas.find(a => a.id === 'world_bosses') || { monsters: [] }).monsters.includes(m.id);
    const task = S.combat.slayerTask && S.combat.slayerTask.monster === m.id;
    if (fl) keys.push('flawless');
    if (m.boss) keys.push('boss');
    if (punch) keys.push('punch');
    if (pot) keys.push('boosted');
    if (pray) keys.push('prayer');
    if (pot && pray) keys.push('potPray');
    if (fl && m.boss) keys.push('flawlessBoss');
    if (flawless && punch) keys.push('flawlessPunch');
    if (world) keys.push('worldBoss');
    if (G.activeSets().length) keys.push('setKills');
    if (task) keys.push('taskKills');
    [style, 'any'].forEach(st => {
      const o = cf[st] = cf[st] || {};
      keys.forEach(k => { o[k] = (o[k] || 0) + 1; });
      if (flawless) (o.fk = o.fk || {})[m.id] = 1;
    });
  };
  // the part of a modifier that comes from the skill's own mastery buffs (excluded from build challenges)
  G.ownBuff = function (skill, key) {
    const pts = G.skillPts(skill); let v = 0;
    (R.skillBuffs[skill] || []).forEach(b => { if (pts >= b.pts) v += b.mods[key] || 0; });
    const st = R.skillStep[skill]; if (st) v += Math.floor(pts / st.every) * (st.mods[key] || 0);
    return v;
  };
  G.buildValue = function (type, skill) { return G.smod(type, skill) - G.ownBuff(skill, type + ':' + skill); };
  G.skillPts = function (skill) {
    let p = 0; for (const a of R.skillAch[skill] || []) if (G.S.ach[a.id]) p += a.pts;
    return p;
  };
  G.achTotal = () => R.achievements.length + Object.values(R.skillAch).reduce((n, l) => n + l.length, 0);
  G.achCount = () => R.achievements.filter(a => G.S.ach[a.id]).length + Object.values(R.skillAch).reduce((n, l) => n + l.filter(a => G.S.ach[a.id]).length, 0);
  G.checkAchievements = function () {
    for (const a of R.achievements) if (!G.S.ach[a.id] && G.achDone(a)) {
      G.S.ach[a.id] = Date.now();
      if (G.offline) (G.offline.ach = G.offline.ach || []).push(a.name);
      G.emit('toast', { kind: 'ach', text: `Achievement: ${a.name}`, sub: a.desc });
    }
    for (const s in R.skillAch) {
      let before = null;
      for (const a of R.skillAch[s]) {
        if (G.S.ach[a.id] || G.sachValue(a.check) < a.check.n) continue;
        if (before === null) before = G.skillPts(s);
        G.S.ach[a.id] = Date.now();
        if (G.offline) (G.offline.ach = G.offline.ach || []).push(a.name);
        G.emit('toast', { kind: 'ach', glyph: s, text: `${a.name} (+${a.pts} mastery)`, sub: a.desc });
      }
      if (before === null) continue;
      const after = G.skillPts(s);
      R.skillBuffs[s].forEach(b => {
        if (before < b.pts && after >= b.pts) G.emit('toast', { kind: 'relic', glyph: s, text: `${R.skills[s].name} mastery buff unlocked`, sub: G.buffLabel(b.mods) });
      });
      const st = R.skillStep[s];
      if (st && Math.floor(after / st.every) > Math.floor(before / st.every)) G.emit('toast', { kind: 'mastery', glyph: s, text: `${R.skills[s].name} mastery ${after}: small buff`, sub: G.buffLabel(st.mods) });
      G.dirty(); G.emit('mastery', s);
    }
  };
  G.buffLabel = mods => (window.UI && UI.modsText ? UI.modsText(mods) : Object.keys(mods).join(', '));
  G.collectionPct = () => Math.floor(Object.keys(G.S.found).filter(id => R.items[id]).length / R.itemList.length * 1000) / 10;
  G.completion = function () {
    const lv = R.skillList.reduce((a, s) => a + Math.min(99, G.level(s.id)), 0) / (R.skillList.length * 99);
    const ma = R.skillList.reduce((a, s) => a + G.skillPts(s.id) / R.skillMaxPts[s.id], 0) / R.skillList.length;
    const it = G.collectionPct() / 100;
    const ach = G.achCount() / G.achTotal();
    return Math.floor((lv * 0.35 + ma * 0.25 + it * 0.25 + ach * 0.15) * 1000) / 10;
  };

  // ------------------------------------------------------------- save, load, offline
  G.save = function () {
    if (!G.S) return;
    G.S.lastSave = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.S)); return true; } catch (e) { return false; }
  };
  G.exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.S))));
  G.importSave = function (str) {
    try { const S = JSON.parse(decodeURIComponent(escape(atob(str.trim())))); if (!S || S.v !== 2) return false; G.S = migrate(S); G.dirty(); G.save(); return true; } catch (e) { return false; }
  };
  // replace the running game with another save (used by the online save)
  G.adoptState = function (S) { G.S = migrate(S); G.dirty(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.S)); } catch (e) { /* ignore */ } };
  G.reset = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } G.S = freshState(); G.dirty(); G.save(); };
  function migrate(S) {
    const f = freshState();
    for (const k in f) if (S[k] === undefined) S[k] = f[k];
    R.skillList.forEach(s => { if (!S.skills[s.id]) S.skills[s.id] = f.skills[s.id]; if (!S.mastery[s.id]) S.mastery[s.id] = {}; });
    SLOTS.forEach(s => { if (S.equip[s] === undefined) S.equip[s] = null; });
    for (const k in f.combat) if (S.combat[k] === undefined) S.combat[k] = f.combat[k];
    for (const k in f.stats) if (S.stats[k] === undefined) S.stats[k] = f.stats[k];
    // drop achievements that no longer exist (older skill mastery ids were reused with new meanings)
    const known = new Set(R.achievements.map(a => a.id)); for (const s in R.skillAch) R.skillAch[s].forEach(a => known.add(a.id));
    for (const id in S.ach) if (!known.has(id)) delete S.ach[id];
    if (!S.stats.maxKill) for (const id in S.stats.killsBy) if (R.monsters[id]) S.stats.maxKill = Math.max(S.stats.maxKill, R.monsters[id].level);
    // drop unknown ids so content changes never break a save
    S.bankOrder = S.bankOrder.filter(id => R.items[id] && S.bank[id] > 0);
    for (const id in S.bank) if (!R.items[id] || !S.bankOrder.includes(id)) delete S.bank[id];
    if (S.active && S.active.type === 'skill' && !G.action(S.active.skill, S.active.action)) S.active = null;
    // Necromancy was removed: drop its skill, mastery, achievements, and any removed item the save still holds
    for (const k of ['skills', 'mastery']) for (const sk in S[k]) if (!R.skills[sk]) delete S[k][sk];
    for (const k of ['perSkill', 'famBySkill']) for (const sk in (S.stats[k] || {})) if (!R.skills[sk]) delete S.stats[k][sk];
    for (const sk in (S.stats.gained || {})) if (!R.items[sk]) delete S.stats.gained[sk];
    for (const id in (S.found || {})) if (!R.items[id]) delete S.found[id];
    S.companions = (S.companions || []).map(c => (c && R.items[c.id] ? c : null));
    for (const sl in S.equip) if (S.equip[sl] && !R.items[S.equip[sl]]) S.equip[sl] = null;
    for (const sk in S.tools) if (!R.items[S.tools[sk]]) delete S.tools[sk];
    for (const sk in S.potions) if (!S.potions[sk] || !R.skills[sk]) delete S.potions[sk];
    for (const sk in (S.skillShop || {})) if (!R.skillShop[sk]) delete S.skillShop[sk];
    for (const s in S.loadouts) { if (!R.skills[s]) { delete S.loadouts[s]; continue; } S.loadouts[s] = (S.loadouts[s] || []).map(id => (id && R.items[id] ? id : null)); }
    return S;
  }
  G.load = function () {
    let S = null;
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = JSON.parse(raw); } catch (e) { S = null; }
    if (S && S.v === 2) { G.S = migrate(S); G.dirty(); return true; }
    G.S = freshState(); G.dirty(); return false;
  };
  G.maxOfflineMs = () => (BASE_OFFLINE_H + G.mod('offlineHours')) * 3600000;
  // simulate time away with the same tick used live
  G.simulate = function (ms) {
    const startActive = G.S.active ? JSON.parse(JSON.stringify(G.S.active)) : null;
    const startLevels = {}; R.skillList.forEach(s => { startLevels[s.id] = G.level(s.id); });
    G.offline = { ms, xp: {}, items: {}, used: {}, gold: 0, kills: 0, actions: 0, stopped: null, startActive, startLevels };
    G.silent = true;
    const t0 = performance.now();
    let left = ms;
    while (left > 0) { const step = Math.min(left, 3600000); G.tick(step); left -= step; if (performance.now() - t0 > 20000) break; }
    G.checkAchievements();
    G.silent = false;
    const sum = G.offline; G.offline = null;
    sum.levels = {}; R.skillList.forEach(s => { const l = G.level(s.id); if (l > startLevels[s.id]) sum.levels[s.id] = [startLevels[s.id], l]; });
    return sum;
  };
  G.offlineProgress = function () {
    const away = Date.now() - (G.S.lastSave || Date.now());
    if (away < 5000) return null;
    const ms = Math.min(away, G.maxOfflineMs());
    const sum = G.simulate(ms);
    sum.away = away; sum.capped = away > ms;
    G.save();
    return sum;
  };

  G.fresh = freshState;
})();
