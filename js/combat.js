/* Velmor Idle - combat engine.
 * Event-driven: player attacks, monster attacks, respawns and regeneration are timers, so one call
 * can process any length of time (used live and for offline progress).
 * Melee, ranged (ammo) and magic (runes) with a style triangle, prayers, food and auto-eat,
 * Slayer tasks, dungeons and world bosses. */
(function () {
  'use strict';
  const { rnd, ri, clamp } = G;
  const TRIANGLE = { melee: 'ranged', ranged: 'magic', magic: 'melee' }; // key beats value
  const RESPAWN = 3000, DUNGEON_RESPAWN = 1200;

  G.maxHp = () => G.level('hitpoints') * 10;

  // ------------------------------------------------------------- player stats
  G.playerStats = function () {
    const S = G.S, st = { acc: 0, str: 0, def: 0, rdef: 0, mdef: 0, racc: 0, rstr: 0, macc: 0, mdmg: 0 };
    for (const slot of G.SLOTS) {
      const id = S.equip[slot]; if (!id || slot.startsWith('passive')) continue;
      const it = R.items[id]; if (!it || !it.equip || !it.equip.stats) continue;
      if (slot === 'ammo') { const w = S.equip.weapon && R.items[S.equip.weapon]; if (!w || w.equip.ammoType !== it.equip.ammo) continue; }
      for (const k in it.equip.stats) st[k] += it.equip.stats[k];
    }
    const w = S.equip.weapon ? R.items[S.equip.weapon] : null;
    const style = w ? w.equip.style || 'melee' : 'melee';
    const sub = S.combat.style[style];
    const m = G.mods(), cm = Object.assign({}, G.ctxMods('combat'));
    S.combat.prayers.forEach(pid => { const p = R.prayers.find(x => x.id === pid); if (p) for (const k in p.mods) cm[k] = (cm[k] || 0) + p.mods[k]; });
    const M = k => (m[k] || 0) + (cm[k] || 0);
    let interval = w ? (w.equip.speed || 2400) : 2400;
    if (style === 'ranged' && sub === 'rapid') interval *= 0.85;
    const L = s => G.level(s);
    let acc, maxHit;
    if (style === 'melee') {
      const atk = L('attack') + (sub === 'accurate' ? 3 : 0), str = L('strength') + (sub === 'aggressive' ? 3 : 0);
      acc = (atk + 8) * (st.acc + 64);
      maxHit = 10 + str * 2.2 + st.str * 1.4 + str * st.str / 45;
      maxHit *= 1 + M('meleeDmg') / 100;
    } else if (style === 'ranged') {
      const r = L('ranged') + (sub === 'accurate' ? 3 : 0);
      acc = (r + 8) * (st.racc + 64);
      maxHit = 10 + r * 2.2 + st.rstr * 1.4 + r * st.rstr / 45;
      maxHit *= 1 + M('rangedDmg') / 100;
    } else {
      const sp = G.currentSpell();
      acc = (L('magic') + 8) * (st.macc + 64);
      maxHit = (sp ? sp.maxHit : 10) * (1 + st.mdmg / 100) * (1 + L('magic') * 0.004) * (1 + M('magicDmg') / 100);
    }
    acc *= 1 + M('combatAcc') / 100;
    const D = L('defence') + (sub === 'defensive' || sub === 'longrange' ? 3 : 0);
    const ev = {
      melee: (D + 8) * (st.def + 64),
      ranged: (D + 8) * (st.rdef + 64),
      magic: (Math.floor(D * 0.3 + L('magic') * 0.7) + 8) * (st.mdef + 64),
    };
    const dr = {
      melee: clamp(st.def / 30 + M('dr'), 0, 75),
      ranged: clamp(st.rdef / 30 + M('dr') + M('rdr'), 0, 75),
      magic: clamp(st.mdef / 30 + M('dr') + M('mdr'), 0, 75),
    };
    return { st, style, sub, weapon: w, interval: Math.round(interval), acc: Math.round(acc), maxHit: Math.max(1, Math.round(maxHit)), ev, dr, M, mods: cm };
  };
  G.combatLevel = function () {
    const L = s => G.level(s);
    const base = 0.25 * (L('defence') + L('hitpoints') + Math.floor(L('prayer') / 2));
    return Math.floor(base + Math.max(0.325 * (L('attack') + L('strength')), 0.325 * Math.floor(1.5 * L('ranged')), 0.325 * Math.floor(1.5 * L('magic'))));
  };
  G.hitChance = (acc, ev) => acc < ev ? 0.5 * acc / ev : 1 - 0.5 * ev / acc;
  G.currentSpell = function () {
    const S = G.S; let sp = R.spells.find(s => s.id === S.combat.spell);
    if (!sp || sp.level > G.level('magic')) sp = R.spells.filter(s => s.level <= G.level('magic')).pop();
    return sp;
  };
  G.autoEatMax = () => 35 + G.mod('autoEat');
  G.foodHeal = id => Math.round((R.items[id].heal || 0) * (1 + G.mod('foodHeal') / 100));

  // ------------------------------------------------------------- runes and ammo
  function runeCost(sp) {
    // returns {itemId: qty} after free runes, using combination runes when the base rune runs out
    const free = k => G.mod('freeRune:' + k.replace('_rune', '')) > 0;
    const need = {};
    for (const r in sp.runes) if (!free(r)) need[r] = sp.runes[r];
    const use = {};
    for (const r in need) {
      let n = need[r];
      const have = G.qty(r) - (use[r] || 0);
      const t = Math.min(n, Math.max(0, have)); if (t) { use[r] = (use[r] || 0) + t; n -= t; }
      if (n > 0) {
        const combo = R.itemList.find(it => it.counts && it.counts.includes(r) && G.qty(it.id) - (use[it.id] || 0) >= n);
        if (!combo) return null;
        use[combo.id] = (use[combo.id] || 0) + n;
      }
    }
    return use;
  }
  G.runeCost = runeCost;

  // ------------------------------------------------------------- start / stop
  G.areaById = id => R.areas.find(a => a.id === id);
  G.canFight = function (m, area) {
    if (area && area.slayerReq && G.level('slayer') < area.slayerReq) return { ok: false, msg: `Requires Slayer ${area.slayerReq}` };
    return { ok: true };
  };
  G.startCombat = function (monsterId, areaId) {
    const m = R.monsters[monsterId], area = G.areaById(areaId);
    if (!m) return { ok: false };
    const c = G.canFight(m, area); if (!c.ok) return c;
    G.S.active = { type: 'combat', area: areaId, monster: monsterId, mHp: 0, pT: 0, mT: 0, respawn: 600, regen: 10000 };
    G.S.combat.lastArea = areaId;
    G.emit('change'); return { ok: true };
  };
  G.startDungeon = function (id) {
    const d = R.dungeons.find(x => x.id === id); if (!d) return { ok: false };
    G.S.active = { type: 'combat', dungeon: id, idx: 0, monster: d.monsters[0], mHp: 0, pT: 0, mT: 0, respawn: 600, regen: 10000 };
    G.emit('change'); return { ok: true };
  };
  G.stopCombat = function (reason) {
    G.S.active = null;
    if (reason) { if (G.offline) G.offline.stopped = reason; G.emit('toast', { kind: 'warn', text: reason }); }
    G.emit('stop', reason); G.emit('change');
  };
  G.togglePrayer = function (pid) {
    const S = G.S, p = R.prayers.find(x => x.id === pid); if (!p) return;
    const i = S.combat.prayers.indexOf(pid);
    if (i >= 0) S.combat.prayers.splice(i, 1);
    else {
      if (G.level('prayer') < p.level) return { ok: false, msg: `Requires Prayer ${p.level}` };
      if (S.prayerPts <= 0) return { ok: false, msg: 'No prayer points. Bury bones to gain some.' };
      S.combat.prayers.push(pid);
      if (S.combat.prayers.length > 2) S.combat.prayers.shift();
    }
    G.emit('change'); return { ok: true };
  };

  // ------------------------------------------------------------- slayer
  G.slayerCandidates = function (tier) {
    const t = R.SLAYER_TIERS.find(x => x.id === tier); const out = [];
    R.areas.forEach(a => {
      if (a.type === 'boss') return;
      if (a.slayerReq && G.level('slayer') < a.slayerReq) return;
      a.monsters.forEach(m => { const M = R.monsters[m]; if (M.level >= t.minLevel && M.level <= t.maxLevel) out.push({ m, area: a.id }); });
    });
    return out;
  };
  G.newSlayerTask = function (tier) {
    const t = R.SLAYER_TIERS.find(x => x.id === tier); if (!t) return { ok: false };
    if (t.slayer && G.level('slayer') < t.slayer) return { ok: false, msg: `Requires Slayer ${t.slayer}` };
    const c = G.slayerCandidates(tier); if (!c.length) return { ok: false, msg: 'No monsters available for that tier yet' };
    const pick = c[Math.floor(rnd() * c.length)];
    const n = ri(t.qty[0], t.qty[1]);
    G.S.combat.slayerTask = { monster: pick.m, area: pick.area, left: n, total: n, tier };
    G.emit('change'); return { ok: true };
  };
  G.skipSlayerTask = function () {
    if (!G.S.combat.slayerTask) return { ok: false };
    if (!G.removeItem('slayer_coins', 50)) return { ok: false, msg: 'Skipping costs 50 Slayer coins' };
    G.S.combat.slayerTask = null; G.emit('change'); return { ok: true };
  };

  // ------------------------------------------------------------- events
  function spawn(A) {
    const m = R.monsters[A.monster];
    A.mHp = m.hp; A.pT = G.playerStats().interval; A.mT = m.interval; A.hurt = false;
  }
  function eat(ps) {
    const S = G.S, id = S.combat.food;
    if (!id || !G.qty(id)) return false;
    const thr = Math.min(S.combat.autoEat, G.autoEatMax()) / 100 * G.maxHp();
    let n = 0;
    while (S.hp < thr && G.qty(id) && n < 20) { G.removeItem(id, 1); S.hp = Math.min(G.maxHp(), S.hp + G.foodHeal(id)); n++; }
    if (G.offline && n) G.offline.food = (G.offline.food || 0) + n;
    return n > 0;
  }
  function playerAttack(A, ps) {
    const S = G.S, m = R.monsters[A.monster];
    // consume ammunition or runes
    if (ps.style === 'ranged') {
      const am = S.equip.ammo && R.items[S.equip.ammo];
      if (!am || am.equip.ammo !== ps.weapon.equip.ammoType || !G.qty(am.id)) { G.stopCombat(`Out of ${ps.weapon.equip.ammoType === 'bolt' ? 'bolts' : 'arrows'}`); return; }
      if (rnd() * 100 >= ps.M('ammoSave')) G.removeItem(am.id, 1);
    } else if (ps.style === 'magic') {
      const sp = G.currentSpell(); const cost = sp && runeCost(sp);
      if (!cost) { G.stopCombat('Out of runes'); return; }
      for (const k in cost) G.removeItem(k, cost[k]);
    }
    // prayer drain
    if (S.combat.prayers.length) {
      let cost = 0; S.combat.prayers.forEach(pid => { const p = R.prayers.find(x => x.id === pid); if (p) cost += p.cost; });
      if (rnd() * 100 >= ps.M('prayerSave')) S.prayerPts -= cost;
      if (S.prayerPts <= 0) { S.prayerPts = 0; S.combat.prayers = []; G.emit('toast', { kind: 'warn', text: 'You ran out of prayer points' }); }
    }
    const adv = TRIANGLE[ps.style] === m.attackType ? 1.15 : TRIANGLE[m.attackType] === ps.style ? 0.85 : 1;
    const task = S.combat.slayerTask && S.combat.slayerTask.monster === m.id;
    const hit = rnd() < G.hitChance(ps.acc * (task ? 1 + ps.M('slayerDmg') / 200 : 1), m.evasion[ps.style]);
    if (hit) {
      let dmg = ri(1, ps.maxHit) * adv * (task ? 1 + ps.M('slayerDmg') / 100 : 1);
      dmg = Math.min(A.mHp, Math.max(1, Math.round(dmg)));
      A.mHp -= dmg;
      combatXp(ps, dmg);
      if (ps.M('lifesteal')) S.hp = Math.min(G.maxHp(), S.hp + Math.round(dmg * ps.M('lifesteal') / 100));
      G.emit('hit', { who: 'player', dmg });
    } else G.emit('hit', { who: 'player', dmg: 0 });
    G.useCharges('combat');
    if (A.mHp <= 0) kill(A, m);
  }
  function combatXp(ps, dmg) {
    const S = G.S, x = dmg * 0.4;
    const split = { accurate: { melee: ['attack'], ranged: ['ranged'] }, aggressive: { melee: ['strength'] }, defensive: { melee: ['defence'], magic: ['magic', 'defence'] },
      controlled: { melee: ['attack', 'strength', 'defence'] }, rapid: { ranged: ['ranged'] }, longrange: { ranged: ['ranged', 'defence'] }, standard: { magic: ['magic'] } };
    const list = (split[ps.sub] && split[ps.sub][ps.style]) || [ps.style === 'melee' ? 'attack' : ps.style];
    list.forEach(s => G.addXp(s, x / list.length));
    G.addXp('hitpoints', dmg * 0.133);
    if (ps.style === 'magic') { const sp = G.currentSpell(); if (sp) G.addXp('magic', sp.level * 0.2); }
    if (S.combat.prayers.length) G.addXp('prayer', dmg * 0.05);
  }
  function kill(A, m) {
    const S = G.S;
    S.stats.kills++; S.stats.killsBy[m.id] = (S.stats.killsBy[m.id] || 0) + 1;
    const sty = G.playerStats().style; S.stats.killsStyle[sty] = (S.stats.killsStyle[sty] || 0) + 1;
    G.recordKill(m, sty, !A.hurt);
    if (m.level > S.stats.maxKill) S.stats.maxKill = m.level;
    if (G.offline) G.offline.kills++;
    const gm = 1 + (G.mod('gold:all') + G.mod('gold:combat')) / 100;
    if (!A.dungeon || m.boss) {
      if (m.gold) G.addGold(ri(m.gold[0], m.gold[1]) * gm);
      if (m.bones) G.addItem(m.bones, m.bonesQty || 1, { quiet: true });
      const rm = 1 + G.mod('rare:combat') / 100;
      m.drops.forEach(d => {
        const isUnique = m.uniques && m.uniques.includes(d.item);
        if (rnd() < d.chance * (isUnique ? rm : 1)) {
          const item = d.item === 'gem' ? G.randomGem(m.level) : d.item;
          G.addItem(item, ri(d.qty[0], d.qty[1]), { force: isUnique });
          if (isUnique) G.emit('rare', { item, skill: 'combat' });
        }
      });
    } else if (m.bones) G.addItem(m.bones, 1, { quiet: true });
    // slayer
    const t = S.combat.slayerTask;
    if (t && t.monster === m.id) {
      const tier = R.SLAYER_TIERS.find(x => x.id === t.tier) || R.SLAYER_TIERS[0];
      G.addXp('slayer', m.hp * 0.15);
      G.addItem('slayer_coins', Math.round(tier.coins * (1 + G.mod('slayerCoins') / 100)), { quiet: true });
      t.left--;
      if (t.left <= 0) {
        S.stats.slayerTasks++;
        G.addItem('slayer_coins', Math.round(tier.coins * t.total * 0.5 * (1 + G.mod('slayerCoins') / 100)));
        G.addXp('slayer', m.hp * t.total * 0.05);
        S.combat.slayerTask = null;
        G.emit('toast', { kind: 'ach', text: 'Slayer task complete!' });
      }
    }
    G.emit('kill', { monster: m.id });
    // dungeon progression
    if (A.dungeon) {
      const d = R.dungeons.find(x => x.id === A.dungeon);
      A.idx++;
      if (A.idx >= d.monsters.length) {
        S.stats.dungeons[d.id] = (S.stats.dungeons[d.id] || 0) + 1;
        if (d.reward.gold) G.addGold(ri(d.reward.gold[0], d.reward.gold[1]) * gm);
        d.reward.items.forEach(e => { if (rnd() < e.chance) G.addItem(e.item, ri(e.qty[0], e.qty[1])); });
        G.emit('toast', { kind: 'ach', text: `${d.name} complete! (${S.stats.dungeons[d.id]})` });
        A.idx = 0;
      }
      A.monster = d.monsters[A.idx];
      A.respawn = DUNGEON_RESPAWN;
    } else A.respawn = RESPAWN;
    A.mHp = 0;
  }
  function monsterAttack(A, ps) {
    const S = G.S, m = R.monsters[A.monster];
    const hit = rnd() < G.hitChance(m.acc, ps.ev[m.attackType]);
    if (hit) {
      const adv = TRIANGLE[ps.style] === m.attackType ? 0.85 : TRIANGLE[m.attackType] === ps.style ? 1.15 : 1;
      const dmg = Math.max(1, Math.round(ri(1, m.maxHit) * adv * (1 - ps.dr[m.attackType] / 100)));
      S.hp -= dmg; A.hurt = true;
      if (G.offline) G.offline.dmgTaken = (G.offline.dmgTaken || 0) + dmg;
      G.emit('hit', { who: 'monster', dmg });
    } else G.emit('hit', { who: 'monster', dmg: 0 });
    eat(ps);
    if (S.hp <= 0) {
      S.hp = G.maxHp(); S.stats.deaths++;
      if (A.dungeon) A.idx = 0;
      G.stopCombat(`You were defeated by ${m.name}. Bring better food, armour or a lower area.`);
    }
  }

  // process up to dt ms of combat; returns leftover time (0 unless combat stopped)
  G.combatStep = function (dt) {
    const S = G.S;
    let ps = G.playerStats(), guard = 0;
    while (dt > 0 && S.active && S.active.type === 'combat' && guard++ < 100000) {
      const A = S.active;
      const alive = A.mHp > 0;
      const tP = alive ? A.pT : Infinity, tM = alive ? A.mT : Infinity, tR = alive ? Infinity : A.respawn;
      const next = Math.min(tP, tM, tR, A.regen);
      if (next > dt) { if (alive) { A.pT -= dt; A.mT -= dt; } else A.respawn -= dt; A.regen -= dt; return 0; }
      dt -= next;
      if (alive) { A.pT -= next; A.mT -= next; } else A.respawn -= next;
      A.regen -= next;
      if (A.regen <= 0) { A.regen = 10000; S.hp = Math.min(G.maxHp(), S.hp + Math.max(1, Math.round(G.maxHp() * 0.02 * (1 + ps.M('hpRegen') / 100)))); }
      if (!alive && A.respawn <= 0) { spawn(A); ps = G.playerStats(); continue; }
      if (alive && A.pT <= 0) { playerAttack(A, ps); if (!S.active) break; A.pT += ps.interval; if (A.mHp <= 0) continue; }
      if (alive && S.active && A.mT <= 0) { monsterAttack(A, ps); if (!S.active) break; A.mT += R.monsters[A.monster].interval; }
    }
    return S.active && S.active.type === 'combat' ? 0 : dt;
  };

  // expected kill time for the UI
  G.combatEstimate = function (mid) {
    const m = R.monsters[mid], ps = G.playerStats();
    const adv = TRIANGLE[ps.style] === m.attackType ? 1.15 : TRIANGLE[m.attackType] === ps.style ? 0.85 : 1;
    const hc = G.hitChance(ps.acc, m.evasion[ps.style]);
    const dps = hc * (ps.maxHit + 1) / 2 * adv / (ps.interval / 1000);
    const mhc = G.hitChance(m.acc, ps.ev[m.attackType]);
    const madv = TRIANGLE[ps.style] === m.attackType ? 0.85 : TRIANGLE[m.attackType] === ps.style ? 1.15 : 1;
    const mdps = mhc * (m.maxHit + 1) / 2 * madv * (1 - ps.dr[m.attackType] / 100) / (m.interval / 1000);
    return { hitChance: hc, monsterHitChance: mhc, dps, mdps, killTime: m.hp / Math.max(0.01, dps), maxHit: ps.maxHit, monsterMaxHit: Math.round(m.maxHit * madv * (1 - ps.dr[m.attackType] / 100)) };
  };
})();
