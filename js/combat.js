/* Velmor Idle - combat. Turn-free auto battler driven by attack timers. */
(function () {
  'use strict';
  const D = window.Data, G = window.Game;
  const RESPAWN_MS = 2500;
  const S = () => G.state;

  function styleBonus(skill) { return S().style === skill ? 3 : 0; }

  function player() {
    const g = G.gearStats();
    const att = G.level('attack') + styleBonus('attack');
    const str = G.level('strength') + styleBonus('strength');
    const def = G.level('defence') + styleBonus('defence');
    return {
      accuracy: Math.round((att + 8) * (g.acc + 64)),
      evasion: Math.round((def + 8) * (g.def + 64)),
      maxHit: Math.floor(10 + str * 2.2 + g.str * 1.4 + (str * g.str) / 30),
      dr: Math.min(60, Math.floor(g.def / 5)),
      speed: g.speed,
      gear: g,
    };
  }
  function enemy(m) {
    return {
      accuracy: Math.round((m.att + 8) * (64 + m.att)),
      evasion: Math.round((m.def + 8) * (64 + m.def)),
      maxHit: m.maxHit, speed: m.interval,
    };
  }
  function hitChance(acc, eva) {
    return acc < eva ? 0.5 * acc / eva : 1 - 0.5 * eva / acc;
  }
  function combatLevel() {
    return Math.floor((G.level('attack') + G.level('strength') + G.level('defence') + G.level('hitpoints')) / 4 * 1.1);
  }

  function start(areaId, monId) {
    const st = S();
    const area = D.AREAS.find(a => a.id === areaId), m = D.MONSTERS[monId];
    if (!area || !m) return;
    if (st.action && st.action.skill === 'combat' && st.action.id === monId) return;
    if (m.cost && !G.qty(m.cost)) { G.emit('error', `You need a ${D.ITEMS[m.cost].name} to challenge ${m.name}.`); return; }
    if (st.hp <= 0) st.hp = G.maxHp();
    st.action = { skill: 'combat', id: monId, area: areaId, progress: 0 };
    st.combat = { area: areaId, monster: monId, enemyHp: 0, pt: 0, et: 0, respawn: 0, log: [] };
    spawn();
    G.emit('action', st.action);
  }
  function spawn() {
    const st = S(), c = st.combat, m = D.MONSTERS[c.monster];
    if (m.cost) {
      if (!G.qty(m.cost)) { G.stopAction('sigil'); G.emit('error', `Out of ${D.ITEMS[m.cost].name}s.`); return false; }
      G.removeItem(m.cost, 1);
    }
    c.enemyHp = m.hp; c.pt = 0; c.et = 0; c.respawn = 0;
    G.emit('spawn', m);
    return true;
  }
  function log(c, text, cls) {
    c.log.unshift({ text, cls });
    if (c.log.length > 8) c.log.length = 8;
  }

  function autoEat() {
    const st = S(), t = D.AUTO_EAT[st.autoEat].threshold;
    if (!t) return;
    let guard = 0;
    while (st.hp < G.maxHp() * t && guard++ < 50) { if (!G.eat()) break; }
  }

  function playerAttack(c, m) {
    const st = S(), p = player(), e = enemy(m);
    if (Math.random() < hitChance(p.accuracy, e.evasion)) {
      const dmg = Math.min(c.enemyHp, G.rint(Math.max(1, Math.floor(p.maxHit * 0.1)), p.maxHit));
      c.enemyHp -= dmg;
      st.stats.dmgDealt += dmg;
      G.addXp(st.style, dmg * 1.33);
      G.addXp('hitpoints', dmg * 0.44);
      G.emit('hit', 'enemy', dmg);
      if (!G.silent) log(c, `You hit for ${dmg}`, 'good');
    } else {
      G.emit('hit', 'enemy', 0);
      if (!G.silent) log(c, 'You missed', 'muted');
    }
    if (c.enemyHp <= 0) kill(c, m);
  }
  function kill(c, m) {
    const st = S();
    st.stats.kills++;
    st.kills[m.id] = (st.kills[m.id] || 0) + 1;
    G.addGold(G.rint(m.gold[0], m.gold[1]));
    m.drops.forEach(d => { if (Math.random() < d[2]) G.addItem(G.resolveDrop(d[0]), d[1]); });
    c.respawn = RESPAWN_MS;
    G.emit('kill', m);
    if (!G.silent) log(c, `${m.name} was defeated`, 'gold');
  }
  function enemyAttack(c, m) {
    const st = S(), p = player(), e = enemy(m);
    if (Math.random() < hitChance(e.accuracy, p.evasion)) {
      let dmg = G.rint(1, e.maxHit);
      dmg = Math.max(1, Math.round(dmg * (1 - p.dr / 100)));
      st.hp -= dmg;
      st.stats.dmgTaken += dmg;
      G.emit('hit', 'player', dmg);
      if (!G.silent) log(c, `${m.name} hits you for ${dmg}`, 'bad');
      autoEat();
      if (st.hp <= 0) {
        st.stats.deaths++;
        st.hp = G.maxHp();
        G.stopAction('death');
        G.emit('death', m);
      }
    } else {
      G.emit('hit', 'player', 0);
      if (!G.silent) log(c, `${m.name} missed`, 'muted');
    }
  }

  function tick(dt) {
    const st = S(), c = st.combat;
    if (!c) { G.stopAction(); return; }
    const m = D.MONSTERS[c.monster];
    if (c.respawn > 0) {
      c.respawn -= dt;
      if (c.respawn <= 0 && !spawn()) return;
      return;
    }
    const p = player();
    c.pt += dt; c.et += dt;
    let guard = 0;
    while (st.action && st.combat && c.respawn <= 0 && guard++ < 1000) {
      const pNext = p.speed - c.pt, eNext = m.interval - c.et;
      if (pNext > 0 && eNext > 0) break;
      if (pNext <= eNext) { c.pt -= p.speed; playerAttack(c, m); }
      else { c.et -= m.interval; enemyAttack(c, m); }
    }
    if (c.respawn > 0) { c.pt = 0; c.et = 0; }
  }

  function flee() { G.stopAction('flee'); }

  window.Combat = { player, enemy, hitChance, start, tick, flee, combatLevel };
})();
