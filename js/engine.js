/* Velmor Idle - core engine: state, XP, bank, actions, save/load, offline progress. */
(function () {
  'use strict';
  const D = window.Data;
  const SAVE_KEY = 'velmor-idle-save-v1';
  const OFFLINE_CAP_MS = 24 * 3600 * 1000;

  // ------------------------------------------------------------------ XP curve
  // Velmor's own curve: each level costs round(60 * 1.105^l + 8l) XP.
  const XP_TABLE = [0, 0];
  for (let l = 1; l < 120; l++) XP_TABLE[l + 1] = XP_TABLE[l] + Math.round(60 * Math.pow(1.105, l) + 8 * l);
  const MAX_LEVEL = 99;
  function xpForLevel(l) { return XP_TABLE[Math.min(l, 120)]; }
  function levelForXp(xp) {
    let l = 1;
    while (l < MAX_LEVEL && xp >= XP_TABLE[l + 1]) l++;
    return l;
  }
  // Mastery shares the skill curve; actions grant half their XP as mastery XP
  function masteryLevel(xp) { return levelForXp(xp); }
  function masteryXpFor(l) { return xpForLevel(l); }

  // ------------------------------------------------------------------ events
  const listeners = {};
  function on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); }
  function emit(ev, ...args) {
    if (G.silent && ev !== 'offline') return;
    (listeners[ev] || []).forEach(fn => fn(...args));
  }

  // ------------------------------------------------------------------ state
  function newState() {
    const skills = {};
    D.SKILLS.forEach(s => { skills[s.id] = { xp: s.startLevel ? xpForLevel(s.startLevel) : 0, mastery: {} }; });
    return {
      v: 1, created: Date.now(), lastTick: Date.now(),
      gold: 100, bank: { trail_ration: 20 }, bankSlots: 48, bankOrder: ['trail_ration'],
      discovered: { bronze_dagger: 1, trail_ration: 1 },
      skills, tools: { axe: 0, pickaxe: 0, rod: 0 }, autoEat: 0,
      equipment: { weapon: 'bronze_dagger' }, food: 'trail_ration', style: 'attack',
      hp: 100,
      action: null, // {skill, id, progress}
      combat: null, // {area, monster, enemyHp, pt, et, respawn}
      stun: 0, regen: 0,
      stats: { time: 0, actions: {}, gold: 0, kills: 0, deaths: 0, dmgDealt: 0, dmgTaken: 0, eaten: 0, stolen: 0, failed: 0, crafted: 0, burned: 0 },
      kills: {}, quests: {}, page: 'woodcutting',
    };
  }

  const G = { state: null, silent: false };

  function S() { return G.state; }
  function level(skill) { return levelForXp(S().skills[skill].xp); }
  function maxHp() { return level('hitpoints') * 10; }

  // ------------------------------------------------------------------ bank
  function bankCount() { return Object.keys(S().bank).length; }
  function qty(id) { return S().bank[id] || 0; }
  function addItem(id, n) {
    if (!n || !D.ITEMS[id]) return false;
    const st = S();
    if (!st.bank[id]) {
      if (bankCount() >= st.bankSlots) { emit('bankfull', id); return false; }
      st.bank[id] = 0;
      if (!st.bankOrder.includes(id)) st.bankOrder.push(id);
      if (!st.discovered[id]) { st.discovered[id] = 1; emit('discover', id); }
    }
    st.bank[id] += n;
    emit('loot', id, n);
    return true;
  }
  function removeItem(id, n) {
    const st = S();
    if ((st.bank[id] || 0) < n) return false;
    st.bank[id] -= n;
    if (st.bank[id] <= 0) {
      delete st.bank[id];
      st.bankOrder = st.bankOrder.filter(x => x !== id);
      if (st.food === id) st.food = null;
    }
    emit('bank');
    return true;
  }
  function addGold(n) { S().gold += n; S().stats.gold += Math.max(0, n); emit('gold', n); }
  function sell(id, n) {
    const it = D.ITEMS[id];
    n = Math.min(n, qty(id));
    if (n <= 0 || !it) return;
    removeItem(id, n);
    addGold(it.sell * n);
  }
  function randomGem() {
    const total = D.GEMS.reduce((a, g) => a + g.w, 0);
    let r = Math.random() * total;
    for (const g of D.GEMS) { if ((r -= g.w) <= 0) return g.id; }
    return D.GEMS[0].id;
  }
  function resolveDrop(id) { return id === 'gem' ? randomGem() : id; }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function openItem(id, n) {
    const it = D.ITEMS[id];
    if (!it || !it.open) return;
    n = Math.min(n || 1, qty(id));
    if (n <= 0) return;
    removeItem(id, n);
    let gold = 0; const got = {};
    for (let i = 0; i < n; i++) {
      if (it.open.gold) gold += rint(it.open.gold[0], it.open.gold[1]);
      if (it.open.table) {
        const tot = it.open.table.reduce((a, e) => a + e[2], 0);
        let r = Math.random() * tot;
        for (const e of it.open.table) { if ((r -= e[2]) <= 0) { got[e[0]] = (got[e[0]] || 0) + e[1]; break; } }
      }
    }
    if (gold) addGold(gold);
    for (const k in got) addItem(k, got[k]);
    emit('opened', id, n, gold, got);
  }

  // ------------------------------------------------------------------ xp
  function addXp(skill, amount) {
    const sk = S().skills[skill];
    const before = levelForXp(sk.xp);
    sk.xp += amount;
    const after = levelForXp(sk.xp);
    if (after > before) {
      emit('levelup', skill, after);
      if (skill === 'hitpoints') S().hp += (after - before) * 10;
    }
    emit('xp', skill, amount);
  }
  function addMastery(skill, id, amount) {
    const m = S().skills[skill].mastery;
    const before = masteryLevel(m[id] || 0);
    m[id] = (m[id] || 0) + amount;
    const after = masteryLevel(m[id]);
    if (after > before) emit('mastery', skill, id, after);
  }
  function mastery(skill, id) { return masteryLevel(S().skills[skill].mastery[id] || 0); }

  // ------------------------------------------------------------------ action lookup
  function findAction(skill, id) {
    const sk = D.SKILL[skill];
    if (!sk) return null;
    if (sk.type === 'gather') return D.ACTIONS[skill].find(a => a.id === id);
    if (sk.type === 'produce') return D.PRODUCE[skill].find(a => a.id === id);
    if (sk.type === 'thieving') return D.THIEVING.find(a => a.id === id);
    return null;
  }
  function toolBonus(skill) {
    const sk = D.SKILL[skill];
    if (!sk.tool) return 0;
    return D.TOOL_TIERS[S().tools[sk.tool]].speed;
  }
  function interval(skill, a) {
    const m = mastery(skill, a.id);
    return a.time * 1000 * (1 - toolBonus(skill)) * (1 - m * 0.001);
  }
  function masteryBonus(skill, id) {
    const m = mastery(skill, id), type = D.SKILL[skill].type;
    const b = { speed: m * 0.1 };
    if (type === 'gather') b.double = m * 0.2;
    if (type === 'produce') b.preserve = m * 0.2;
    if (type === 'thieving') { b.success = m * 0.1; b.double = m * 0.15; }
    return b;
  }
  function thievingChance(t) {
    const lv = level('thieving');
    return Math.min(0.95, 0.6 + (lv - t.level) * 0.015 + mastery('thieving', t.id) * 0.001);
  }
  function burnChance(a) {
    const lv = level('cooking');
    return Math.max(0, 0.3 - (lv - a.level) * 0.015);
  }
  function canAfford(inputs, times) {
    for (const k in inputs) if (qty(k) < inputs[k] * (times || 1)) return false;
    return true;
  }

  // ------------------------------------------------------------------ start / stop
  function stopAction(reason) {
    const st = S();
    if (!st.action) return;
    st.action = null; st.combat = null;
    emit('action', null, reason);
  }
  function startAction(skill, id) {
    const st = S();
    const a = findAction(skill, id);
    if (!a) return false;
    if (st.action && st.action.skill === skill && st.action.id === id) { stopAction(); return false; }
    if (level(skill) < a.level) { emit('error', `Requires ${D.SKILL[skill].name} level ${a.level}`); return false; }
    if (a.inputs && !canAfford(a.inputs)) { emit('error', 'You do not have the required materials.'); return false; }
    st.combat = null;
    st.action = { skill, id, progress: 0 };
    emit('action', st.action);
    return true;
  }

  // ------------------------------------------------------------------ completion of one action
  function completeGather(skill, a) {
    const st = S();
    const mb = masteryBonus(skill, a.id);
    let n = a.qty;
    if (Math.random() * 100 < mb.double) n *= 2;
    addItem(a.output, n);
    (a.rare || []).forEach(r => {
      if (Math.random() < r.chance) addItem(r.gem ? randomGem() : r.item, 1);
    });
    addXp(skill, a.xp);
    addMastery(skill, a.id, a.xp * 0.5);
    st.stats.actions[skill] = (st.stats.actions[skill] || 0) + 1;
    return true;
  }
  function completeProduce(skill, a) {
    const st = S();
    if (!canAfford(a.inputs)) { stopAction('materials'); emit('error', `Out of materials for ${a.name}.`); return false; }
    const mb = masteryBonus(skill, a.id);
    if (!(Math.random() * 100 < mb.preserve)) for (const k in a.inputs) removeItem(k, a.inputs[k]);
    else emit('preserve', a.id);
    if (a.output) {
      if (a.burn && Math.random() < burnChance(a)) addItem(a.burn, 1);
      else { addItem(a.output, a.qty); st.stats.crafted++; }
    } else st.stats.burned++;
    (a.extra || []).forEach(e => { if (Math.random() < e.chance) addItem(e.item, 1); });
    addXp(skill, a.xp);
    addMastery(skill, a.id, a.xp * 0.5);
    st.stats.actions[skill] = (st.stats.actions[skill] || 0) + 1;
    if (!canAfford(a.inputs)) { stopAction('materials'); emit('error', `Out of materials for ${a.name}.`); return false; }
    return true;
  }
  function completeThieving(t) {
    const st = S();
    st.stats.actions.thieving = (st.stats.actions.thieving || 0) + 1;
    if (Math.random() < thievingChance(t)) {
      const mb = masteryBonus('thieving', t.id);
      let g = rint(t.gold[0], t.gold[1]);
      if (Math.random() * 100 < mb.double) g *= 2;
      addGold(g);
      st.stats.stolen += g;
      t.drops.forEach(d => { if (Math.random() < d[2]) addItem(resolveDrop(d[0]), d[1]); });
      addXp('thieving', t.xp);
      addMastery('thieving', t.id, t.xp * 0.5);
      emit('steal', t, g);
    } else {
      st.stats.failed++;
      st.stun = 3000;
      const dmg = Math.min(st.hp - 1, Math.round(maxHp() * 0.05));
      if (dmg > 0) st.hp -= dmg;
      addXp('thieving', Math.round(t.xp * 0.1));
      emit('stunned', t);
    }
    return true;
  }

  // ------------------------------------------------------------------ main tick
  function tick(dt) {
    const st = S();
    st.stats.time += dt;
    // natural regen: 1% max hp every 5s
    st.regen += dt;
    while (st.regen >= 5000) {
      st.regen -= 5000;
      if (st.hp < maxHp()) st.hp = Math.min(maxHp(), st.hp + Math.max(1, Math.round(maxHp() * 0.01)));
    }
    if (st.hp > maxHp()) st.hp = maxHp();
    if (!st.action) return;
    if (st.action.skill === 'combat') { window.Combat.tick(dt); return; }

    const skill = st.action.skill;
    const a = findAction(skill, st.action.id);
    if (!a) { stopAction(); return; }
    let left = dt;
    if (st.stun > 0) {
      const used = Math.min(st.stun, left);
      st.stun -= used; left -= used;
      if (left <= 0) return;
    }
    st.action.progress += left;
    let guard = 0;
    while (st.action && st.action.progress >= interval(skill, a) && guard++ < 100000) {
      st.action.progress -= interval(skill, a);
      const type = D.SKILL[skill].type;
      if (type === 'gather') completeGather(skill, a);
      else if (type === 'produce') { if (!completeProduce(skill, a)) break; }
      else if (type === 'thieving') {
        completeThieving(a);
        if (st.stun > 0) {
          // stun eats into the leftover progress
          const used = Math.min(st.stun, st.action.progress);
          st.stun -= used; st.action.progress -= used;
        }
      }
    }
  }

  // ------------------------------------------------------------------ quests
  function questStatus(q) {
    const st = S();
    const qs = st.quests[q.id] || {};
    if (qs.done) return 'done';
    return qs.started ? 'active' : 'available';
  }
  function questProgress(q) {
    const st = S();
    const r = q.req, out = [];
    const qs = st.quests[q.id] || {};
    if (r.deliver) for (const k in r.deliver) out.push({ label: D.ITEMS[k].name, have: Math.min(qty(k), r.deliver[k]), need: r.deliver[k], item: k });
    if (r.kill) for (const k in r.kill) out.push({ label: 'Defeat ' + D.MONSTERS[k].name, have: Math.min((st.kills[k] || 0) - (qs.killBase ? qs.killBase[k] || 0 : 0), r.kill[k]), need: r.kill[k] });
    if (r.level) for (const k in r.level) out.push({ label: D.SKILL[k].name + ' level', have: Math.min(level(k), r.level[k]), need: r.level[k] });
    return out;
  }
  function startQuest(id) {
    const st = S(), q = D.QUESTS.find(x => x.id === id);
    if (!q || st.quests[id]) return;
    const killBase = {};
    if (q.req.kill) for (const k in q.req.kill) killBase[k] = st.kills[k] || 0;
    st.quests[id] = { started: true, killBase };
    emit('quest', q, 'started');
  }
  function completeQuest(id) {
    const st = S(), q = D.QUESTS.find(x => x.id === id);
    if (!q || questStatus(q) !== 'active') return false;
    if (!questProgress(q).every(p => p.have >= p.need)) return false;
    if (q.req.deliver) for (const k in q.req.deliver) removeItem(k, q.req.deliver[k]);
    st.quests[id].done = true;
    const r = q.reward;
    if (r.gold) addGold(r.gold);
    if (r.xp) for (const k in r.xp) addXp(k, r.xp[k]);
    if (r.items) for (const k in r.items) addItem(k, r.items[k]);
    emit('quest', q, 'done');
    return true;
  }

  // ------------------------------------------------------------------ equipment
  function canEquip(id) {
    const it = D.ITEMS[id];
    if (!it || it.type !== 'equipment') return { ok: false, why: 'Not equipment' };
    for (const k in (it.req || {})) if (level(k) < it.req[k]) return { ok: false, why: `Requires ${D.SKILL[k].name} ${it.req[k]}` };
    return { ok: true };
  }
  function equip(id) {
    const st = S(), it = D.ITEMS[id];
    const c = canEquip(id);
    if (!c.ok) { emit('error', c.why); return; }
    if (!removeItem(id, 1)) return;
    const prev = st.equipment[it.slot];
    st.equipment[it.slot] = id;
    if (prev) addItem(prev, 1);
    if (it.twoHanded && st.equipment.shield) { addItem(st.equipment.shield, 1); delete st.equipment.shield; }
    if (it.slot === 'shield' && st.equipment.weapon && D.ITEMS[st.equipment.weapon].twoHanded) { addItem(st.equipment.weapon, 1); delete st.equipment.weapon; }
    emit('equip');
  }
  function unequip(slot) {
    const st = S();
    const id = st.equipment[slot];
    if (!id) return;
    if (!st.bank[id] && bankCount() >= st.bankSlots) { emit('error', 'Bank is full.'); return; }
    delete st.equipment[slot];
    addItem(id, 1);
    emit('equip');
  }
  function gearStats() {
    const st = S();
    const s = { acc: 0, str: 0, def: 0, speed: 2400 };
    for (const slot in st.equipment) {
      const it = D.ITEMS[st.equipment[slot]];
      if (!it) continue;
      for (const k in it.stats) s[k] += it.stats[k];
      if (slot === 'weapon' && it.speed) s.speed = it.speed;
    }
    return s;
  }

  // ------------------------------------------------------------------ shop
  function buyTool(kind) {
    const st = S(), t = st.tools[kind] + 1, tier = D.TOOL_TIERS[t];
    if (!tier) return;
    const sk = D.TOOLS[kind].skill;
    if (level(sk) < tier.level) { emit('error', `Requires ${D.SKILL[sk].name} level ${tier.level}`); return; }
    if (st.gold < tier.cost) { emit('error', 'Not enough gold.'); return; }
    st.gold -= tier.cost; st.tools[kind] = t;
    emit('bought', `${tier.name} ${D.TOOLS[kind].name}`);
  }
  function bankSlotCost() { const n = (S().bankSlots - 48) / 8; return Math.round(800 * Math.pow(1.45, n)); }
  function buyBankSlots() {
    const st = S(), c = bankSlotCost();
    if (st.gold < c) { emit('error', 'Not enough gold.'); return; }
    st.gold -= c; st.bankSlots += 8;
    emit('bought', '+8 Bank Slots');
  }
  function buyAutoEat() {
    const st = S(), t = D.AUTO_EAT[st.autoEat + 1];
    if (!t) return;
    if (st.gold < t.cost) { emit('error', 'Not enough gold.'); return; }
    st.gold -= t.cost; st.autoEat++;
    emit('bought', t.name);
  }
  function buyGood(item, cost, n) {
    const st = S();
    n = n || 1;
    if (st.gold < cost * n) { emit('error', 'Not enough gold.'); return; }
    if (!st.bank[item] && bankCount() >= st.bankSlots) { emit('error', 'Bank is full.'); return; }
    st.gold -= cost * n;
    addItem(item, n);
  }

  // ------------------------------------------------------------------ food
  function eat() {
    const st = S();
    const id = st.food;
    if (!id || !qty(id)) return false;
    const it = D.ITEMS[id];
    if (st.hp >= maxHp()) return false;
    removeItem(id, 1);
    st.hp = Math.min(maxHp(), st.hp + it.heal);
    st.stats.eaten++;
    emit('eat', id);
    return true;
  }

  // ------------------------------------------------------------------ save / load
  function save() {
    try {
      S().lastTick = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(S()));
      return true;
    } catch (e) { return false; }
  }
  function migrate(st) {
    const fresh = newState();
    for (const k in fresh) if (st[k] === undefined) st[k] = fresh[k];
    for (const k in fresh.stats) if (st.stats[k] === undefined) st.stats[k] = fresh.stats[k];
    D.SKILLS.forEach(s => { if (!st.skills[s.id]) st.skills[s.id] = fresh.skills[s.id]; });
    for (const k in st.bank) if (!D.ITEMS[k]) delete st.bank[k];
    st.bankOrder = (st.bankOrder || []).filter(k => st.bank[k] !== undefined);
    for (const k in st.bank) if (!st.bankOrder.includes(k)) st.bankOrder.push(k);
    return st;
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { /* storage blocked */ }
    if (raw) {
      try { G.state = migrate(JSON.parse(raw)); return true; } catch (e) { /* corrupt save */ }
    }
    G.state = newState();
    return false;
  }
  function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S())))); }
  function importSave(str) {
    const st = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
    if (!st || !st.skills || !st.bank) throw new Error('Not a Velmor save');
    G.state = migrate(st);
    save();
  }
  function reset() {
    G.state = newState();
    save();
  }

  // ------------------------------------------------------------------ offline progress
  function snapshot() {
    const st = S();
    return { bank: Object.assign({}, st.bank), gold: st.gold, xp: Object.fromEntries(Object.entries(st.skills).map(([k, v]) => [k, v.xp])), kills: st.stats.kills, deaths: st.stats.deaths };
  }
  function processOffline() {
    const st = S();
    const elapsed = Math.min(OFFLINE_CAP_MS, Date.now() - (st.lastTick || Date.now()));
    if (elapsed < 10000 || !st.action) { st.lastTick = Date.now(); return null; }
    const before = snapshot();
    const action = Object.assign({}, st.action);
    G.silent = true;
    const step = st.action.skill === 'combat' ? 100 : 1000;
    let t = 0;
    try {
      while (t < elapsed && st.action) { const d = Math.min(step, elapsed - t); tick(d); t += d; }
    } finally { G.silent = false; }
    st.lastTick = Date.now();
    const after = snapshot();
    const items = {};
    const keys = new Set(Object.keys(before.bank).concat(Object.keys(after.bank)));
    keys.forEach(k => { const d = (after.bank[k] || 0) - (before.bank[k] || 0); if (d) items[k] = d; });
    const xp = {};
    for (const k in after.xp) { const d = after.xp[k] - before.xp[k]; if (d) xp[k] = d; }
    const report = { elapsed, ran: t, action, items, xp, gold: after.gold - before.gold, kills: after.kills - before.kills, deaths: after.deaths - before.deaths, stopped: !st.action };
    emit('offline', report);
    return report;
  }

  Object.assign(G, {
    xpForLevel, levelForXp, masteryLevel, masteryXpFor, MAX_LEVEL,
    on, emit, newState, level, maxHp, qty, addItem, removeItem, addGold, sell, bankCount, openItem,
    addXp, addMastery, mastery, masteryBonus, findAction, interval, toolBonus, thievingChance, burnChance, canAfford,
    startAction, stopAction, tick, resolveDrop, rint, randomGem,
    questStatus, questProgress, startQuest, completeQuest,
    canEquip, equip, unequip, gearStats, buyTool, bankSlotCost, buyBankSlots, buyAutoEat, buyGood, eat,
    save, load, exportSave, importSave, reset, processOffline,
  });
  window.Game = G;
})();
