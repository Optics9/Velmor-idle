/* Velmor Idle - UI shell and skill pages.
 * Pages render from the registry and state. Live values (progress, quantities, HP) update in place
 * through data attributes so a full re-render is only needed when something structural changes. */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fmt(n) {
    n = Math.floor(n || 0);
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (Math.abs(n) >= 1e7) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    return n.toLocaleString('en-GB');
  }
  function fmtTime(ms) {
    if (!isFinite(ms)) return '-';
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (d) return `${d}d ${h % 24}h`;
    if (h) return `${h}h ${m % 60}m`;
    return `${m}m ${s % 60}s`;
  }
  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0);
  const chanceTxt = c => {
    if (c >= 0.995) return '100%';
    if (c >= 0.01) return (c * 100).toFixed(c >= 0.1 ? 0 : 1) + '%';
    const d = Math.round(1 / c);
    return '1/' + (d >= 1e6 ? +(d / 1e6).toFixed(1) + 'M' : d >= 1e4 ? Math.round(d / 1e3) + 'k' : fmt(d));
  };
  const ico = (id, size) => (R.items[id] ? Icons.item(R.items[id], size) : Icons.glyph('gold', size));
  const glyph = (id, size) => Icons.glyph(id, size);
  const iname = id => (id === 'gold' ? 'Gold' : R.items[id] ? R.items[id].name : id);
  function islot(id, qty, opt) {
    opt = opt || {};
    const it = R.items[id];
    const cls = ['islot', opt.sm ? 'sm' : '', it && it.rare ? 'rare' : '', opt.unfound ? 'unfound' : ''].join(' ');
    return `<div class="${cls}" data-item="${esc(id)}" ${opt.act || ''}>${ico(id)}${opt.pct != null ? `<span class="pct">${opt.pct}</span>` : ''}${qty != null && qty !== '' ? `<span class="q">${typeof qty === 'number' ? fmt(qty) : qty}</span>` : ''}</div>`;
  }
  function bar(p, cls, attrs) { return `<div class="bar ${cls || ''}" ${attrs || ''}><i style="width:${p}%"></i></div>`; }
  function modLabel(k, v) {
    const [t, s] = k.split(':');
    const sn = s === 'all' ? 'every skill' : s === 'combat' ? 'combat' : R.skills[s] ? R.skills[s].name : s;
    const map = {
      speed: `${sn} ${v}% faster`, xp: `+${v}% ${sn} XP`, double: `+${v}% double ${sn} output`, preserve: `+${v}% preserve ${sn} materials`, rare: `+${v}% ${sn} rare chance`,
      success: `+${v}% ${sn} success`, crit: `+${v}% ${sn} critical chance`, gold: `+${v}% ${sn} gold`, burn: `${v}% ${v < 0 ? 'less' : 'more'} burning`.replace('-', ''), yield: `+${v}% farming yield`, growth: `crops grow ${v}% faster`,
      freeRune: `unlimited ${s} runes`, masteryXp: `+${v}% ${sn} mastery XP`,
      meleeDmg: `+${v}% melee damage`, rangedDmg: `+${v}% ranged damage`, magicDmg: `+${v}% magic damage`, combatAcc: `+${v}% accuracy`, dr: `+${v}% damage reduction`, rdr: `+${v}% ranged damage reduction`,
      mdr: `+${v}% magic damage reduction`, hpRegen: `+${v}% HP regeneration`, lifesteal: `${v}% lifesteal`, prayerSave: `${v}% chance to save prayer points`, ammoSave: `${v}% chance to save ammo`, foodHeal: `+${v}% food healing`,
      slayerDmg: `+${v}% damage on Slayer task`, slayerCoins: `+${v}% Slayer coins`, bankSlots: `+${v} bank slots`, offlineHours: `+${v}h offline cap`,
    };
    return map[t] || `${k} ${v}`;
  }
  const modsText = mods => Object.entries(mods || {}).filter(([, v]) => v).map(([k, v]) => modLabel(k, v)).join(', ');

  const UI = window.UI = { $, $$, esc, fmt, fmtTime, pct, chanceTxt, ico, glyph, iname, islot, bar, modLabel, modsText,
    page: 'woodcutting', state: { cat: {}, sel: {}, combatTab: 'areas', area: null, bankCat: 'All', bankSel: null, search: '', equipSlot: null, collCat: null }, pages: {}, ACT: {} };

  // ------------------------------------------------------------- shell
  const SIDE = [
    { h: null, items: [['bank', 'Bank', 'bank'], ['shop', 'Shop', 'shop'], ['equipment', 'Equipment', 'equipment']] },
    { h: 'Combat', items: [['combat', 'Combat', 'combat'], 'attack', 'strength', 'defence', 'hitpoints', 'ranged', 'magic', 'prayer', 'slayer'] },
    // passive skills run in the background while you train something else
    { h: 'Passive', items: ['farming'] },
    { h: 'Non-combat', skills: s => s.group !== 'Combat' && s.id !== 'farming',
      // related skills sit side by side: wood, stone and metal, magic, water, plants, beasts, nerve
      order: ['woodcutting', 'firemaking', 'fletching', 'construction', 'mining', 'smithing', 'crafting', 'jewelcrafting', 'runecrafting', 'enchanting', 'astrology', 'archaeology',
        'fishing', 'cooking', 'sailing', 'foraging', 'herblore', 'alchemy', 'hunting', 'leatherworking', 'summoning', 'thieving', 'agility'] },
    { h: 'Progress', items: [['collection', 'Collection Log', 'collection'], ['achievements', 'Achievements', 'achievements'], ['completion', 'Completion', 'completion'], ['statistics', 'Statistics', 'statistics'], ['guide', 'Guide', 'guide'], ['settings', 'Settings', 'settings']] },
  ];
  function sideHtml() {
    let h = '';
    SIDE.forEach(g => {
      if (g.h) h += `<div class="side-group">${esc(g.h)}</div>`;
      let items = g.skills ? R.skillList.filter(g.skills).map(s => s.id) : g.items;
      if (g.order) items = g.order.filter(id => items.includes(id)).concat(items.filter(id => !g.order.includes(id)));
      items.forEach(x => {
        if (typeof x === 'string') {
          const s = R.skills[x];
          h += `<div class="side-item" data-act="go" data-page="${x}" data-side="${x}">${glyph(x, 24)}<span class="side-name">${esc(s.name)}</span><span class="side-badge" data-badge="${x}"></span><span class="side-lvl" data-lvl="${x}"></span><div class="side-bar"><i data-sidebar="${x}"></i></div></div>`;
        } else h += `<div class="side-item" data-act="go" data-page="${x[0]}" data-side="${x[0]}">${glyph(x[2], 24)}<span class="side-name">${esc(x[1])}</span><span class="side-badge" data-badge="${x[0]}"></span></div>`;
      });
    });
    return h;
  }
  UI.buildShell = function () {
    $('#app').innerHTML = `
      <header id="topbar">
        <button class="icon-btn menu-toggle" data-act="menu" aria-label="Menu">${glyph('menu', 24)}</button>
        <div class="logo" data-act="go" data-page="bank">${glyph('combat', 30)}</div>
        <nav class="topnav">
          <button class="topnav-btn" data-act="go" data-page="bank">${glyph('bank', 26)}<span class="sub" data-top="bank"></span></button>
          <button class="topnav-btn" data-act="go" data-page="shop">${glyph('gold', 26)}<span class="sub goldtxt" data-top="gold"></span></button>
          <button class="topnav-btn" data-act="go" data-page="completion">${glyph('completion', 26)}<span class="sub" data-top="completion"></span></button>
        </nav>
        <div id="current-skill" data-act="go-current">
          <div class="cs-icon" data-top="cs-icon"></div><div class="cs-name" data-top="cs-name"></div>
          <div class="cs-xp"><div class="lbl">Skill XP</div><div class="val" data-top="cs-xp"></div></div>
          <div class="ring" data-top="cs-ring"></div>
        </div>
        <nav class="topnav" id="topnav-sync">
          <button class="topnav-btn sync-btn cloud-off" data-act="cloud-sync" data-top="sync" title="Save your progress online now">${glyph('cloud', 26)}<i class="sync-dot"></i><span class="sub" data-top="sync-lbl">Sync now</span></button>
        </nav>
        <nav class="topnav" id="topnav-right">
          <button class="topnav-btn" data-act="mastery-modal">${glyph('mastery', 26)}<span class="sub lbl-txt">Mastery</span></button>
          <button class="topnav-btn" data-act="go" data-page="statistics">${glyph('statistics', 26)}<span class="sub lbl-txt">Statistics</span></button>
          <button class="topnav-btn" data-act="go" data-page="guide">${glyph('guide', 26)}<span class="sub lbl-txt">Guide</span></button>
        </nav>
      </header>
      <aside id="sidebar">${sideHtml()}</aside>
      <main id="main"><div id="page"></div></main>
      <footer id="bottombar"></footer>
      <div id="toasts"></div><div id="tooltip"></div><div id="modal-root"></div>`;
  };
  function ring(p, lvl, max) {
    const r = 21, c = 2 * Math.PI * r;
    return `<svg width="50" height="50"><circle cx="25" cy="25" r="${r}" fill="none" stroke="#15161a" stroke-width="5"/><circle cx="25" cy="25" r="${r}" fill="none" stroke="#3a8ee6" stroke-width="5" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}"/></svg><div class="ring-txt"><b>${lvl}</b><span>${max}</span></div>`;
  }
  UI.skillProgress = function (s) {
    const l = G.level(s), xp = G.S.skills[s].xp;
    const a = G.xpFor(l), b = l >= G.MAX_LEVEL ? a : G.xpFor(l + 1);
    return { level: l, xp, cur: a, next: b, pct: l >= G.MAX_LEVEL ? 100 : pct(xp - a, b - a) };
  };
  UI.currentSkill = function () {
    const A = G.S.active;
    if (A && A.type === 'skill') return A.skill;
    if (A && A.type === 'combat') { const ps = G.playerStats(); return ps.style === 'melee' ? ({ accurate: 'attack', aggressive: 'strength', defensive: 'defence' }[ps.sub] || 'attack') : ps.style; }
    return R.skills[UI.page] ? UI.page : 'woodcutting';
  };

  // ------------------------------------------------------------- live updates (no re-render)
  // runs every animation frame: only the bars that move continuously, so they fill smoothly
  UI.fast = function () {
    const A = G.S.active;
    const els = UI._progEls || [];
    for (const e of els) {
      let p = 0;
      if (A && A.type === 'skill' && e.dataset.prog === A.skill + '|' + A.action && UI._iv) p = A.stun > 0 ? 0 : pct(A.progress, UI._iv);
      e.style.transform = `scaleX(${p / 100})`;
    }
    if (A && A.type === 'combat' && UI._ps && UI._atkEls) {
      const [pe, me] = UI._atkEls, m = R.monsters[A.monster], ps = UI._ps;
      if (pe && pe.isConnected) pe.style.transform = `scaleX(${A.mHp > 0 ? pct(ps.interval - A.pT, ps.interval) / 100 : 0})`;
      if (me && me.isConnected && m) me.style.transform = `scaleX(${A.mHp > 0 ? pct(m.interval - A.mT, m.interval) / 100 : 0})`;
    }
  };
  UI.live = function () {
    const S = G.S;
    $$('[data-lvl]').forEach(e => { const s = e.dataset.lvl; e.textContent = `${G.level(s)} / 99`; });
    $$('[data-sidebar]').forEach(e => { e.style.width = UI.skillProgress(e.dataset.sidebar).pct + '%'; });
    $$('[data-side]').forEach(e => {
      const id = e.dataset.side, A = S.active;
      e.classList.toggle('current', id === UI.page);
      e.classList.toggle('active-skill', !!A && ((A.type === 'skill' && A.skill === id) || (A.type === 'combat' && id === 'combat')));
    });
    const ready = Object.values(S.farm).filter(p => Date.now() >= p.planted + p.time).length;
    const fb = $('[data-badge="farming"]'); if (fb) fb.innerHTML = ready ? `<span class="badge green">${ready}</span>` : '';
    const top = k => $(`[data-top="${k}"]`);
    $$('[data-insight]').forEach(e => { e.textContent = fmt(S.insight || 0); });
    top('bank').textContent = `${G.bankUsed()} / ${G.bankSlots()}`;
    top('gold').textContent = fmt(S.gold);
    top('completion').textContent = G.completion() + '%';
    const cs = UI.currentSkill(), sp = UI.skillProgress(cs);
    if (UI._csLast !== cs) { top('cs-icon').innerHTML = glyph(cs, 34); top('cs-name').textContent = R.skills[cs].name; UI._csLast = cs; }
    top('cs-xp').textContent = `${fmt(sp.xp)} / ${fmt(sp.next)}`;
    top('cs-ring').innerHTML = ring(sp.pct, sp.level, 99);
    UI.bottom();
    $$('[data-qty]').forEach(e => { const n = G.qty(e.dataset.qty); const need = +e.dataset.need || 0; e.textContent = fmt(n); if (need) e.classList.toggle('bad', n < need); });
    $$('[data-mpct]').forEach(e => { const [s, a] = e.dataset.mpct.split('|'); const l = G.mLevel(s, a); const x = G.mXp(s, a); e.style.width = (l >= 99 ? 100 : pct(x - G.MXP[l], G.MXP[l + 1] - G.MXP[l])) + '%'; });
    $$('[data-mlvl]').forEach(e => { const [s, a] = e.dataset.mlvl.split('|'); e.textContent = G.mLevel(s, a); });
    $$('[data-spts]').forEach(e => { const s = e.dataset.spts; e.style.width = pct(G.skillPts(s), R.skillMaxPts[s]) + '%'; });
    $$('[data-sptstxt]').forEach(e => { const s = e.dataset.sptstxt; e.textContent = `${G.skillPts(s)} / ${R.skillMaxPts[s]}`; });
    $$('[data-skxp]').forEach(e => { const p = UI.skillProgress(e.dataset.skxp); e.style.width = p.pct + '%'; });
    $$('[data-sklbl]').forEach(e => { const p = UI.skillProgress(e.dataset.sklbl); e.textContent = `Level ${p.level}  ·  ${fmt(p.xp)} / ${fmt(p.next)} XP`; });
    const A = S.active;
    UI._progEls = $$('[data-prog]'); UI._atkEls = [$('[data-patk]'), $('[data-matk]')];
    if (A && A.type === 'skill') { const a = G.action(A.skill, A.action); UI._iv = a ? G.interval(a) : 0; }
    if (A && A.type === 'combat') { UI._ps = G.playerStats(); }
    $$('[data-stun]').forEach(e => { e.textContent = A && A.type === 'skill' && e.dataset.stun === A.skill + '|' + A.action && A.stun > 0 ? 'Stunned!' : ''; });
    $$('[data-hp]').forEach(e => { e.style.width = pct(S.hp, G.maxHp()) + '%'; });
    $$('[data-hptxt]').forEach(e => { e.textContent = `${fmt(S.hp)} / ${fmt(G.maxHp())}`; });
    $$('[data-pp]').forEach(e => { e.textContent = fmt(S.prayerPts); });
    $$('[data-gold]').forEach(e => { e.textContent = fmt(S.gold); });
    $$('[data-farm]').forEach(e => {
      const p = S.farm[e.dataset.farm]; if (!p) return;
      const left = p.planted + p.time - Date.now();
      e.textContent = left > 0 ? `Ready in ${fmtTime(left)}` : 'Ready to harvest!';
      const b = $(`[data-farmbar="${e.dataset.farm}"]`); if (b) b.style.width = pct(Date.now() - p.planted, p.time) + '%';
    });
    if (UI.pages[UI.page] && UI.pages[UI.page].live) UI.pages[UI.page].live();
  };
  UI.bottom = function () {
    const S = G.S, A = S.active, el = $('#bottombar');
    let h = '';
    if (A && A.type === 'skill') {
      const a = G.action(A.skill, A.action), r = G.rates(a), sp = UI.skillProgress(A.skill);
      const out = (a.outputs && a.outputs[0] && a.outputs[0].item) || null;
      h += `<div class="seg">${out ? ico(out, 18) : glyph(A.skill, 18)}<b>${esc(R.skills[A.skill].name)}</b><span class="muted hide-sm">${esc(a.name)}</span></div>
        <div class="seg" style="width:120px">${bar(A.stun > 0 ? 0 : pct(A.progress, G.interval(a)), 'green')}</div><div class="sep"></div>
        <div class="seg">Level ${sp.level}<div class="lvlbar">${bar(sp.pct)}</div></div><div class="sep hide-sm"></div>
        <div class="seg hide-sm">${glyph('clock', 18)}${sp.level >= G.MAX_LEVEL ? 'Max level' : fmtTime((sp.next - sp.xp) / Math.max(1, r.xp) * 3600000) + ' to level ' + (sp.level + 1)}</div><div class="sep hide-sm"></div>
        <div class="seg hide-sm">${glyph('xp', 18)}${fmt(r.xp)} XP/hr</div>`;
    } else if (A && A.type === 'combat') {
      const m = R.monsters[A.monster];
      h += `<div class="seg">${glyph('combat', 18)}<b>Fighting</b><span class="hide-sm">${esc(m.name)}</span></div>
        <div class="seg hpseg">${glyph('hitpoints', 18)}<div style="flex:1">${bar(pct(S.hp, G.maxHp()), 'red')}</div></div>
        <div class="seg">${A.mHp > 0 ? `Enemy ${fmt(A.mHp)} / ${fmt(m.hp)}` : 'Searching...'}</div><div class="sep hide-sm"></div>
        <div class="seg hide-sm">Kills ${fmt(S.stats.kills)}</div>`;
    } else h += `<div class="seg muted">Idle. Pick an action to start training.</div>`;
    h += `<div class="spacer"></div><div class="seg gold">${glyph('gold', 18)}${fmt(S.gold)}</div><div class="seg hide-sm">${glyph('hitpoints', 18)}${fmt(S.hp)} / ${fmt(G.maxHp())}</div>`;
    el.innerHTML = h;
  };

  // ------------------------------------------------------------- render
  UI.render = function () {
    const page = $('#page');
    const focus = document.activeElement && document.activeElement.id;
    const caret = focus && document.activeElement.selectionStart;
    const scroll = page.scrollTop;
    const s = R.skills[UI.page];
    let bg = 'bg-plain';
    if (s) bg = s.bg || 'bg-plain';
    else if (['combat'].includes(UI.page)) bg = 'bg-arena';
    $('#main').className = bg;
    let html = '';
    const P = UI.pages[UI.page];
    try {
      if (P) html = P.render();
      else if (s) html = UI.renderSkill(s);
      else html = '<div class="panel soon-box">Page not found.</div>';
    } catch (e) { console.error(e); html = `<div class="panel soon-box">Something went wrong drawing this page.<br><span class="muted">${esc(e.message)}</span></div>`; }
    page.innerHTML = html;
    if (UI._keepScroll) page.scrollTop = scroll;
    UI._keepScroll = false;
    if (focus) { const f = document.getElementById(focus); if (f) { f.focus(); try { f.setSelectionRange(caret, caret); } catch (e) { /* ignore */ } } }
    UI.live(); UI.fast();
  };
  UI.refresh = function () { UI._keepScroll = true; UI.render(); };
  UI.go = function (p) {
    UI.page = p; G.S.settings.page = p;
    $('#app').classList.remove('side-open');
    $('#page').scrollTop = 0;
    UI.render();
  };

  // ------------------------------------------------------------- toasts
  const toastMap = {};
  UI.toast = function (t) {
    if (G.S.settings.toasts === false && t.kind === 'item') return;
    const box = $('#toasts'); if (!box) return;
    if (t.kind === 'item') {
      const k = t.item, ex = toastMap[k];
      if (ex && ex.el.isConnected) {
        ex.qty += t.qty; ex.el.querySelector('.a').textContent = `+${fmt(ex.qty)} ${iname(k)}`;
        ex.el.querySelector('.b').textContent = `${fmt(G.qty(k))} in Bank`; clearTimeout(ex.timer); ex.timer = setTimeout(() => kill(ex.el, k), 2500); return;
      }
      const el = document.createElement('div'); el.className = 'toast';
      el.innerHTML = `${ico(k, 28)}<div><div class="a">+${fmt(t.qty)} ${esc(iname(k))}</div><div class="b">${fmt(G.qty(k))} in Bank</div></div>`;
      box.appendChild(el); toastMap[k] = { el, qty: t.qty, timer: setTimeout(() => kill(el, k), 2500) };
    } else {
      const el = document.createElement('div');
      el.className = 'toast ' + (t.kind === 'warn' ? 'err' : t.kind === 'level' || t.kind === 'ach' || t.kind === 'relic' || t.kind === 'rare' ? 'lvl' : '');
      const icon = t.item ? ico(t.item, 28) : glyph(t.glyph || (t.kind === 'warn' ? 'lock' : t.kind === 'ach' ? 'achievements' : t.kind === 'mastery' || t.kind === 'relic' ? 'mastery' : 'completion'), 28);
      el.innerHTML = `${icon}<div><div class="a">${esc(t.text)}</div>${t.sub ? `<div class="b">${esc(t.sub)}</div>` : ''}</div>`;
      box.appendChild(el); setTimeout(() => kill(el), t.kind === 'rare' || t.kind === 'relic' ? 6000 : 3500);
    }
    while (box.children.length > 7) box.removeChild(box.firstChild);
  };
  function kill(el, k) { el.classList.add('out'); setTimeout(() => el.remove(), 300); if (k && toastMap[k] && toastMap[k].el === el) delete toastMap[k]; }

  // ------------------------------------------------------------- modal
  UI.modal = function (html, cls) {
    $('#modal-root').innerHTML = `<div class="modal-back" data-act="modal-close-back"><div class="modal panel ${cls || ''}">${html}</div></div>`;
  };
  UI.closeModal = () => { $('#modal-root').innerHTML = ''; };

  // ------------------------------------------------------------- tooltip
  UI.itemTip = function (id) {
    const it = R.items[id]; if (!it) return esc(id);
    let h = `<b>${esc(it.name)}</b><div class="muted">${esc(it.cat)}${it.rare ? ' · Rare' : ''}</div>`;
    if (it.desc) h += `<div>${esc(it.desc)}</div>`;
    if (it.heal && !(it.desc || '').startsWith('Heals')) h += `<div class="good">Heals ${fmt(G.foodHeal(id))} HP</div>`;
    if (it.equip) {
      const st = it.equip.stats || {};
      const names = { acc: 'Melee accuracy', str: 'Melee strength', def: 'Melee defence', rdef: 'Ranged defence', mdef: 'Magic defence', racc: 'Ranged accuracy', rstr: 'Ranged strength', macc: 'Magic accuracy', mdmg: 'Magic damage %' };
      const s = Object.entries(st).filter(([, v]) => v).map(([k, v]) => `${names[k]} +${v}`).join('<br>');
      if (s) h += `<div style="margin-top:4px">${s}</div>`;
      if (it.equip.mods && modsText(it.equip.mods)) h += `<div class="good">${esc(modsText(it.equip.mods))}</div>`;
      const req = it.equip.req || {}; const rq = Object.entries(req).map(([k, v]) => `${R.skills[k] ? R.skills[k].name : k} ${v}`).join(', ');
      if (rq) h += `<div class="orange">Requires ${esc(rq)}</div>`;
      if (it.equip.set && R.sets[it.equip.set]) h += `<div class="goldtxt">Set: ${esc(R.sets[it.equip.set].name)} (${esc(modsText(R.sets[it.equip.set].mods))})</div>`;
    }
    if (it.potion) h += `<div class="good">${esc(modsText(it.potion.mods))} for ${fmt(G.potionCharges(id))} ${it.potion.skill === 'combat' ? 'attacks' : 'actions'}</div>`;
    if (it.familiar) h += `<div class="good">${esc(modsText(it.familiar.mods))} per charge</div>`;
    h += `<div class="muted">Sells for ${fmt(it.sell)} gold · In bank: ${fmt(G.qty(id))}</div>`;
    return h;
  };
  function tipMove(e) {
    const t = $('#tooltip'); const el = e.target.closest && e.target.closest('[data-item],[data-tip]');
    if (!el) { t.style.display = 'none'; return; }
    t.innerHTML = el.dataset.item ? (el.classList.contains('unfound') ? '<b>???</b><div class="muted">Not found yet</div>' : UI.itemTip(el.dataset.item)) : el.dataset.tip;
    t.style.display = 'block';
    const w = t.offsetWidth, h = t.offsetHeight;
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + w > innerWidth - 8) x = e.clientX - w - 10;
    if (y + h > innerHeight - 8) y = e.clientY - h - 10;
    t.style.left = Math.max(4, x) + 'px'; t.style.top = Math.max(4, y) + 'px';
  }

  // ------------------------------------------------------------- events
  UI.bind = function () {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]'); if (!el) return;
      const f = UI.ACT[el.dataset.act]; if (!f) return;
      if (el.dataset.act === 'modal-close-back' && e.target !== el) return;
      e.preventDefault();
      const r = f(el, e);
      if (r && r.ok === false && r.msg) UI.toast({ kind: 'warn', text: r.msg });
    });
    document.addEventListener('change', e => {
      const el = e.target.closest('[data-change]'); if (!el) return;
      const f = UI.ACT[el.dataset.change]; if (f) f(el, e);
    });
    document.addEventListener('input', e => {
      const el = e.target.closest('[data-input]'); if (!el) return;
      const f = UI.ACT[el.dataset.input]; if (f) f(el, e);
    });
    document.addEventListener('mousemove', tipMove);
    document.addEventListener('scroll', () => { $('#tooltip').style.display = 'none'; }, true);
  };
  const ACT = UI.ACT;
  ACT.go = el => UI.go(el.dataset.page);
  ACT['go-current'] = () => { const A = G.S.active; UI.go(A ? (A.type === 'combat' ? 'combat' : A.skill) : UI.currentSkill()); };
  ACT.menu = () => $('#app').classList.toggle('side-open');
  ACT['modal-close'] = () => UI.closeModal();
  ACT.drops = el => UI.dropsModal(el.dataset.skill, el.dataset.id);
  ACT.loadout = el => UI.loadoutModal(el.dataset.skill);
  ACT['lo-equip'] = el => { const r = G.loadoutEquip(el.dataset.skill, el.dataset.id); if (!r.ok) UI.toast({ kind: 'warn', text: r.msg }); UI.loadoutModal(el.dataset.skill); UI.refresh(); };
  ACT['lo-remove'] = el => { const r = G.loadoutRemove(el.dataset.skill, +el.dataset.i); if (!r.ok) UI.toast({ kind: 'warn', text: r.msg }); UI.loadoutModal(el.dataset.skill); UI.refresh(); };
  ACT['astro-jump'] = () => { const e = document.getElementById('astro-bonuses'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  ACT['modal-close-back'] = () => UI.closeModal();
  ACT.toggle = el => { const r = G.toggle(el.dataset.skill, el.dataset.id); UI.refresh(); return r; };
  ACT.stop = () => { G.stop(); UI.refresh(); };
  ACT.cat = el => { UI.state.cat[UI.page] = el.dataset.cat; UI.refresh(); };
  ACT.sel = el => { UI.state.sel[UI.page] = el.dataset.id; UI.refresh(); };
  ACT['mastery-modal'] = () => UI.masteryModal(R.skills[UI.page] ? UI.page : UI.currentSkill());

  // ============================================================= SKILL PAGES
  UI.skillHead = function (s) {
    const hasM = !!R.skillAch[s.id];
    let slots = '';
    if (s.tool) {
      const t = G.S.tools[s.id];
      slots += `<div class="mini-slot" data-act="pick-tool" data-skill="${s.id}" data-tip="Tool slot: equip a ${esc(s.tool)} to work faster.">${`<div class="box ${t ? 'filled' : ''}" ${t ? `data-item="${t}"` : ''}>${t ? ico(t) : glyph('lock', 20)}</div>`}Tool</div>`;
    }
    if (s.type === 'action' || s.type === 'farming' || s.kind === 'chance') {
      const p = G.S.potions[s.id];
      slots += `<div class="mini-slot" data-act="pick-potion" data-skill="${s.id}" data-tip="Potion slot for ${esc(s.name)}.">${`<div class="box ${p ? 'filled' : ''}" ${p ? `data-item="${p.id}"` : ''}>${p ? ico(p.id) + `<span class="q">${p.charges}</span>` : glyph('herblore', 20)}</div>`}Potion</div>`;
      G.S.companions.forEach((c, i) => {
        const on = c && R.items[c.id] && R.items[c.id].familiar.skill === s.id;
        slots += `<div class="mini-slot" data-act="pick-companion" data-i="${i}" data-tip="Companion slot ${i + 1}. A familiar helps only the skill it is made for.">${`<div class="box ${c ? 'filled' : ''}" ${c ? `data-item="${c.id}"` : ''} style="${c && !on ? 'opacity:.4' : ''}">${c ? ico(c.id) + `<span class="q">${fmt(c.qty)}</span>` : glyph('summoning', 20)}</div>`}Familiar</div>`;
      });
    }
    return `<div class="panel skill-head">
      <div class="sh-title">${glyph(s.id, 40)}<div><div class="t">${esc(s.name)}${s.id === 'astrology' ? ` <span class="chip insight-chip" data-act="astro-jump" data-tip="Insight is earned by studying constellations and spent on the bonuses further down this page.">${glyph('astrology', 14)}<b data-insight></b> insight</span>` : ''}</div><div class="d">${esc(s.desc || '')}</div></div></div>
      <div class="sh-bars">
        <div class="lbls"><span data-sklbl="${s.id}"></span></div>${bar(0, '', `title="Skill XP"`).replace('<i ', `<i data-skxp="${s.id}" `)}
        ${hasM ? `<div class="lbls sh-mastery" data-act="mastery-modal-s" data-skill="${s.id}"><span>Skill Mastery</span><span data-sptstxt="${s.id}"></span></div><div class="bar gold" data-act="mastery-modal-s" data-skill="${s.id}" style="cursor:pointer"><i data-spts="${s.id}"></i></div>` : ''}
      </div>
      <div class="sh-slots">${slots}${G.hasLoadout(s.id) ? loadoutSlot(s) : ''}${hasM ? `<button class="btn btn-sm btn-blue" data-act="mastery-modal-s" data-skill="${s.id}">Mastery</button>` : ''}</div>
    </div>`;
  };
  ACT['mastery-modal-s'] = el => UI.masteryModal(el.dataset.skill);

  UI.renderSkill = function (s) {
    if (s.page === 'combat') return UI.pages.combat.render();
    if (s.page === 'farming') return UI.skillHead(s) + UI.farmingBody(s);
    if (s.page === 'slayer') return UI.pages.slayerPage.render();
    let body = '';
    if (s.layout === 'recipes') body = UI.recipesBody(s);
    else body = UI.cardsBody(s, s.layout === 'wide');
    if (s.id === 'astrology') body += UI.astrologyBody(s);
    if (R.upgrades[s.id]) body += UI.upgradesBody(s);
    if (s.id === 'prayer') body += UI.prayerList();
    if (s.id === 'magic') body += UI.spellList();
    return UI.skillHead(s) + body;
  };

  function loadoutSlot(s) {
    const L = G.loadout(s.id), n = L.filter(Boolean).length, first = L.find(Boolean);
    return `<div class="mini-slot" data-act="loadout" data-skill="${s.id}" data-tip="${esc(s.name)} loadout: equip items that boost ${esc(s.name)}."><div class="box ${n ? 'filled' : ''} loadout-box">${first ? ico(first) : glyph('charm', 20)}<span class="q">${n}/${L.length}</span></div>Loadout</div>`;
  }
  UI.loadoutModal = function (sk) {
    const s = R.skills[sk], L = G.loadout(sk);
    const fits = G.S.bankOrder.filter(id => G.qty(id) > 0 && G.loadoutFits(sk, id));
    const bonus = id => esc(modsText(Object.fromEntries(Object.entries(R.items[id].equip.mods).filter(([k]) => G.loadoutKey(k)))));
    let h = `<h2>${esc(s.name)} loadout</h2><p class="center muted" style="margin-top:-6px">Equip up to ${L.length} items that boost ${esc(s.name)}. Only their skill bonuses count here. Tools, potions and familiars stay in their own slots.</p>`;
    h += `<div class="loadout-slots">${L.map((id, i) => id ? `<div class="panel lo-slot">${ico(id, 44)}<div class="lo-t"><b>${esc(iname(id))}</b><div class="good">${bonus(id)}</div></div><button class="btn btn-sm" data-act="lo-remove" data-skill="${sk}" data-i="${i}">Remove</button></div>`
      : `<div class="panel lo-slot empty"><div class="lo-empty">${glyph('charm', 30)}</div><div class="lo-t muted">Empty slot</div></div>`).join('')}</div>`;
    // uniques and other gear equipped elsewhere that already boost this skill
    const elsewhere = Object.entries(G.S.equip).filter(([sl, id]) => id && R.items[id] && R.items[id].equip && sl !== 'ammo' && G.loadoutFits(sk, id)).map(([sl, id]) => id)
      .concat(Object.values(G.S.tools).filter(id => id && R.items[id] && G.loadoutFits(sk, id)));
    h += `<div class="section-h" style="margin-top:14px">Equipped for ${esc(s.name)}</div>`;
    const eq = L.filter(Boolean).concat(elsewhere);
    h += eq.length ? `<div class="lo-list">${eq.map(id => `<div class="lo-row">${ico(id, 32)}<div class="lo-t"><b>${esc(iname(id))}</b>${R.items[id].rare ? ' <span class="chip">Unique</span>' : ''}<div class="good">${bonus(id)}</div></div><span class="muted">${L.includes(id) ? 'In loadout' : 'Worn'}</span></div>`).join('')}</div>`
      : `<p class="center muted">Nothing equipped boosts ${esc(s.name)} yet.</p>`;
    h += `<div class="section-h" style="margin-top:14px">Items in your bank that boost ${esc(s.name)}</div>`;
    h += fits.length ? `<div class="lo-list">${fits.map(id => { const inL = L.includes(id), full = !L.includes(null);
        return `<div class="lo-row">${ico(id, 32)}<div class="lo-t"><b>${esc(iname(id))}</b><div class="muted">${bonus(id)}</div></div><button class="btn btn-sm btn-green" data-act="lo-equip" data-skill="${sk}" data-id="${id}" ${inL || full ? 'disabled' : ''}>${inL ? 'Equipped' : 'Equip'}</button></div>`; }).join('')}</div>`
      : `<p class="center muted">None yet. Rare finds from ${esc(s.name)}, Thieving uniques and other items that boost ${esc(s.name)} can go here.</p>`;
    h += `<div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`;
    UI.modal(h, 'wide');
  };
  // every possible drop of an action, with chances
  UI.dropsModal = function (sk, aid) {
    const a = G.action(sk, aid); if (!a) return;
    const row = (id, qty, ch, rare) => { const f = G.S.found[id];
      return `<div class="drop-row ${rare ? 'rare' : ''}">${islot(id, null, { unfound: rare && !f })}<div class="lo-t"><b>${esc(iname(id))}</b>${rare && R.items[id].desc ? `<div class="muted" style="font-size:12px">${esc(R.items[id].desc)}</div>` : ''}</div><span class="dq">${qty != null ? 'x' + fmt(qty) : ''}</span><span class="dc">${chanceTxt(ch)}</span><span class="df ${f ? 'good' : 'muted'}">${f ? 'Found' : 'Not found'}</span></div>`; };
    const r = G.rates(a);
    let h = `<h2>${esc(a.name)}: possible drops</h2><p class="center muted" style="margin-top:-6px">Level ${a.level} · ${a.success != null ? Math.round(r.success * 100) + '% success · ' : ''}${a.pick ? 'each success is a rare find or one common drop.' : 'each item rolls on its own every successful action.'}</p>`;
    if (a.gold) h += `<div class="drop-row"><div class="islot">${glyph('gold', 34)}</div><div class="lo-t"><b>Gold</b></div><span class="dq">${fmt(a.gold[0])}-${fmt(a.gold[1])}</span><span class="dc">Always</span><span class="df"></span></div>`;
    (a.outputs || []).forEach(o => { h += row(o.item, o.qty, 1, false); });
    (a.loot || []).slice().sort((x, y) => y.chance - x.chance).forEach(l => { h += row(l.item === 'gem' ? 'rough_amber' : l.item, l.qty, G.lootShare(a, l), false); });
    const rares = (a.extra || []).concat(a.rare || []);
    if (rares.length) h += `<div class="section-h" style="margin-top:12px">Rare finds</div>` + rares.map(x => row(x.item, 1, x.chance, true)).join('');
    h += `<div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`;
    UI.modal(h, 'wide');
  };

  // rewards summary for an action
  function rewards(a, small) {
    let h = '';
    if (a.constellation) {
      const n = G.S.stars[a.id] || 0, ch = G.starChance(a);
      return `<div class="astro-rew"><span class="chip" data-tip="Insight per study">${glyph('astrology', 14)}+${a.insight || 1} insight</span>
        <span class="chip" data-tip="Stars discovered">&#9733; ${n} / ${R.ASTRO_STARS}</span>
        <span class="chip" data-tip="Chance the next study discovers a star">${n >= R.ASTRO_STARS ? 'Fully charted' : 'Next star ' + chanceTxt(ch)}</span></div>`;
    }
    const sz = small ? { sm: true } : {};
    (a.outputs || []).forEach(o => { h += islot(o.item, o.qty, Object.assign({}, sz, { act: `` })); });
    if (a.table) {
      const tot = a.table.reduce((x, e) => x + (e.weight || 1), 0);
      a.table.forEach(e => { h += islot(e.item === 'gem' ? 'rough_amber' : e.item, `${e.qty[0]}${e.qty[1] !== e.qty[0] ? '-' + e.qty[1] : ''}`, Object.assign({ pct: chanceTxt((e.weight || 1) / tot) }, sz)); });
    }
    const loot = a.loot || [], cut = loot.length > 4 ? 3 : loot.length;
    loot.slice(0, cut).forEach(l => { h += islot(l.item === 'gem' ? 'rough_amber' : l.item, l.qty, Object.assign({ pct: chanceTxt(G.lootShare(a, l)) }, sz)); });
    if (loot.length > cut) h += `<div class="islot more-slot ${small ? 'sm' : ''}" data-act="drops" data-skill="${a.skill}" data-id="${a.id}" data-tip="See every possible drop">+${loot.length - cut}</div>`;
    if (a.gold) h += `<div class="islot ${small ? 'sm' : ''}" data-tip="${fmt(a.gold[0])}-${fmt(a.gold[1])} gold">${glyph('gold', small ? 24 : 34)}<span class="q">${fmt(a.gold[1])}</span></div>`;
    return h;
  }
  function rareRow(a) {
    const list = (a.extra || []).map(e => ({ item: e.item, chance: e.chance })).concat(a.rare || []);
    if (a.gem) list.unshift({ item: 'rough_amber', chance: 0.01, gemTip: true });
    if (!list.length) return '';
    return `<div class="rare-row">${list.map(r => islot(r.item, null, { pct: chanceTxt(r.chance), unfound: !r.gemTip && !G.S.found[r.item] })).join('')}</div>`;
  }
  UI.rewards = rewards; UI.rareRow = rareRow;
  function actionArt(a, sil, size) {
    if (a.constellation) return Icons.art(Object.assign({}, a.art, { lit: G.S.stars[a.id] || 0 }), sil, size);
    if (a.art) return Icons.art(a.art, sil, size);
    const o = (a.outputs && a.outputs[0] && a.outputs[0].item) || (a.table && a.table[0].item);
    return o ? Icons.art({ type: 'item', item: o }, sil, size) : glyph(a.skill, size);
  }
  UI.actionArt = actionArt;

  // ------------------------------------------------------------- cards (gathering / chance skills)
  UI.cardsBody = function (s, wide) {
    const acts = R.actions[s.id];
    const cats = (s.cats && s.cats.length > 1) ? s.cats : null;
    let cat = UI.state.cat[s.id];
    if (cats && !cats.includes(cat)) { const A = G.S.active; const ca = A && A.type === 'skill' && A.skill === s.id && G.action(s.id, A.action); cat = ca ? ca.cat : cats[0]; UI.state.cat[s.id] = cat; }
    let h = '';
    if (cats) h += `<div class="cat-layout"><div class="cat-side">${cats.map(c => { const n = acts.filter(a => a.cat === c); const un = n.filter(a => G.level(s.id) >= a.level).length; return `<div class="cat-btn ${c === cat ? 'on' : ''}" data-act="cat" data-cat="${esc(c)}">${actionArtSmall(n[0])}<div><div class="t">${esc(c)}</div><div class="s">${un} / ${n.length} unlocked</div></div></div>`; }).join('')}</div><div class="cat-main">`;
    const list = cats ? acts.filter(a => a.cat === cat) : acts;
    const A = G.S.active;
    h += `<div class="grid ${wide ? 'wide-grid' : 'tall-grid'}">`;
    let shownLocked = 0;
    for (const a of list) {
      const c = G.canDo(a), act = A && A.type === 'skill' && A.skill === s.id && A.action === a.id;
      if (!c.ok) {
        if (shownLocked++ >= 2) continue;
        const lockMsg = G.level(s.id) < a.level ? `Skill Level <b>${a.level}</b>` : `<b>${esc(c.msg.replace('Requires ', ''))}</b>`;
        h += wide ? `<div class="panel wcard locked"><div class="art">${actionArt(a, true, 104)}</div><div class="info"><div><div class="locked-title">Locked</div><div class="locked-req">Unlock Requirements: ${lockMsg}</div></div></div></div>`
          : `<div class="panel tcard locked">${actionArt(a, true, 110).replace('class="ico"', 'class="ico big"')}<div class="locked-title">Locked</div><div class="locked-req">Unlock Requirements: ${lockMsg}</div></div>`;
        continue;
      }
      const r = G.rates(a);
      const chips = `<span class="chip" data-tip="Action time">${glyph('clock', 14)}${(r.interval / 1000).toFixed(2)}s</span><span class="chip chip-teal" data-tip="XP per action">${fmt(a.xp)} XP</span>${a.success != null ? `<span class="chip" data-tip="Success chance">${Math.round(r.success * 100)}%</span>` : ''}`;
      const mast = `<div class="mastery-mini"><div class="row"><span>${glyph('mastery', 12)}</span><span>Mastery <b data-mlvl="${s.id}|${a.id}"></b></span><span class="spacer"></span><span>${fmt(r.xp)} XP/hr</span></div><div class="bar thin gold"><i data-mpct="${s.id}|${a.id}"></i></div></div>`;
      if (wide) {
        h += `<div class="panel wcard ${act ? 'active' : ''}"><div class="art">${actionArt(a, false, 104)}<button class="btn ${act ? 'btn-red' : 'btn-green'}" data-act="toggle" data-skill="${s.id}" data-id="${a.id}">${act ? 'Stop' : esc(s.verb || 'Start')}</button></div>
          <div class="info"><div class="head"><span class="kind">${esc(s.noun || '')}</span><span class="nm">${esc(a.name)}</span><span class="chips">${chips}</span></div>
          <div class="body"><div><div class="lbl">Rewards</div><div class="slots">${rewards(a)}</div></div><div><div class="lbl">Rare finds</div>${rareRow(a)}</div></div>
          <div class="prog">${mast}<div class="bar thin green" style="margin-top:4px"><i data-prog="${s.id}|${a.id}"></i></div></div></div></div>`;
      } else {
        h += `<div class="panel tcard ${act ? 'active' : ''}"><div class="corner"><span class="chip">Lv ${a.level}</span></div>
          ${actionArt(a, false, 110).replace('class="ico"', 'class="ico big"')}<div class="nm">${esc(a.name)}</div><div class="chips">${chips}</div>
          <div class="lbl">${a.constellation ? 'Discovery' : 'Rewards'}</div><div class="rew">${rewards(a)}</div>${rareRow(a)}${(a.loot && a.loot.length) || a.table ? `<button class="btn btn-sm drops-btn" data-act="drops" data-skill="${s.id}" data-id="${a.id}">Possible drops</button>` : ''}${mast}<div class="stun" data-stun="${s.id}|${a.id}"></div>
          <div class="bar thin green card-progress"><i data-prog="${s.id}|${a.id}"></i></div>
          <button class="btn ${act ? 'btn-red' : 'btn-green'}" data-act="toggle" data-skill="${s.id}" data-id="${a.id}">${act ? 'Stop' : esc(s.verb || 'Start')}</button></div>`;
      }
    }
    return h + '</div>' + (cats ? '</div></div>' : '');
  };

  // ------------------------------------------------------------- recipes (production)
  UI.recipesBody = function (s) {
    const acts = R.actions[s.id];
    const cats = s.cats && s.cats.length ? s.cats : Array.from(new Set(acts.map(a => a.cat)));
    let cat = UI.state.cat[s.id];
    const A = G.S.active;
    if (!cats.includes(cat)) { const ca = A && A.type === 'skill' && A.skill === s.id && G.action(s.id, A.action); cat = ca ? ca.cat : cats[0]; UI.state.cat[s.id] = cat; }
    let sel = UI.state.sel[s.id];
    if (!sel || !G.action(s.id, sel)) { sel = (A && A.type === 'skill' && A.skill === s.id) ? A.action : (acts.find(a => a.cat === cat) || acts[0]).id; UI.state.sel[s.id] = sel; }
    let left = '<div class="cat-side">';
    cats.forEach(c => {
      const ca = acts.filter(a => a.cat === c); if (!ca.length) return;
      const minL = Math.min(...ca.map(a => a.level));
      if (G.level(s.id) < minL) left += `<div class="cat-btn locked"><b>${esc(c)}</b><span>Unlocks at level ${minL}</span></div>`;
      else left += `<div class="cat-btn ${c === cat ? 'on' : ''}" data-act="cat" data-cat="${esc(c)}">${actionArtSmall(ca[0])}<div><div class="t">${esc(c)}</div><div class="s">${ca.filter(a => a.level <= G.level(s.id)).length} / ${ca.length} recipes</div></div></div>`;
    });
    left += '</div>';
    const list = acts.filter(a => a.cat === cat);
    const subs = Array.from(new Set(list.map(a => a.sub || a.cat)));
    const selPanel = UI.selectedPanel(s, G.action(s.id, sel)); let placed = false;
    let mid = `<div class="panel recipe-panel"><div class="hdr"><span class="tab-label">Choose Recipe</span></div>`;
    subs.forEach(sub => {
      mid += `<div class="recipe-section"><div class="sec-h">${esc(sub)}</div><div class="recipe-grid">`;
      let lockedShown = 0;
      list.filter(a => (a.sub || a.cat) === sub).forEach(a => {
        const lk = !G.canDo(a).ok, act = A && A.type === 'skill' && A.skill === s.id && A.action === a.id;
        if (lk && lockedShown++ >= 2) return;
        const main = (a.outputs && a.outputs[0] && a.outputs[0].item);
        mid += `<div class="rcard ${lk ? 'locked' : ''} ${a.id === sel ? 'sel' : ''} ${act ? 'active' : ''}" data-act="sel" data-id="${a.id}">
          ${main ? ico(main).replace('class="ico"', 'class="ico main"') : glyph(s.id, 52)}<div style="min-width:0"><div class="nm">${esc(a.name)}</div>
          ${lk ? `<div class="orange" style="font-size:12px">Level ${a.level}</div>` : `<div class="ins">${Object.entries(a.inputs || {}).map(([k, n]) => islot(k, n, { sm: true })).join('')}</div>`}</div>
          <span class="xpchip">${fmt(a.xp)} XP</span></div>`;
        if (a.id === sel) { mid += `<div class="sel-inline">${selPanel}</div>`; placed = true; }
      });
      mid += '</div></div>';
    });
    mid += '</div>';
    return `<div class="cat-layout">${left}<div class="cat-main">${mid}${placed ? '' : selPanel}</div></div>`;
  };
  function actionArtSmall(a) { const main = a.outputs && a.outputs[0] && a.outputs[0].item; return main ? ico(main, 36) : glyph(a.skill, 36); }
  UI.selectedPanel = function (s, a) {
    const A = G.S.active, act = A && A.type === 'skill' && A.skill === s.id && A.action === a.id, can = G.canDo(a);
    const r = G.rates(a), ctx = G.ctxMods(s.id);
    const main = a.outputs && a.outputs[0] && a.outputs[0].item;
    let h = `<div class="panel selected-panel"><div class="hdr"><span class="tab-label">Selected</span></div>
      <div class="sel-top">${main ? ico(main, 64) : glyph(s.id, 64)}<div><div class="nm">${esc(a.name)}</div><div class="muted">Level ${a.level} · ${fmt(a.xp)} XP · ${(r.interval / 1000).toFixed(2)}s</div>
      <div class="muted" style="font-size:12px">Mastery <b data-mlvl="${s.id}|${a.id}"></b> / 99</div></div></div>
      <div class="bar gold" style="margin-top:6px"><i data-mpct="${s.id}|${a.id}"></i></div>`;
    if (a.inputs) {
      h += `<div class="io-title">Input</div><table class="io"><tr><th>Item</th><th class="num">Qty</th><th class="num">You Have</th></tr>`;
      for (const k in a.inputs) h += `<tr><td><div class="row" data-item="${k}">${ico(k, 22)}${esc(iname(k))}</div></td><td class="num">${a.inputs[k]}</td><td class="num" data-qty="${k}" data-need="${a.inputs[k]}">${fmt(G.qty(k))}</td></tr>`;
      h += '</table>';
    }
    if ((a.outputs || []).length) {
      h += `<div class="io-title">Output</div><table class="io"><tr><th>Item</th><th class="num">Qty</th><th class="num">You Have</th></tr>`;
      a.outputs.forEach(o => { h += `<tr><td><div class="row" data-item="${o.item}">${ico(o.item, 22)}${esc(iname(o.item))}</div></td><td class="num">${o.qty}</td><td class="num" data-qty="${o.item}">${fmt(G.qty(o.item))}</td></tr>`; });
      h += '</table>';
    }
    if (a.prayerPoints) h += `<div class="opt-row">Grants <b>${a.prayerPoints}</b> prayer points. You have <b data-pp>${fmt(G.S.prayerPts)}</b>.</div>`;
    const bits = [];
    if (G.preserveChance(a, ctx)) bits.push(`${Math.round(G.preserveChance(a, ctx) * 100)}% preserve`);
    if (G.doubleChance(a, ctx)) bits.push(`${Math.round(G.doubleChance(a, ctx) * 100)}% double`);
    if (a.burn) bits.push(`${Math.round(G.burnChance(a, ctx) * 100)}% burn`);
    if (a.crit) bits.push(`${Math.round((a.crit + G.smod('crit', s.id, ctx) / 100) * 100)}% critical`);
    h += `<div class="opt-row">${fmt(r.xp)} XP/hr · ${fmt(r.actions)} actions/hr${main ? ` · ${fmt(r.items[main] || 0)} ${esc(iname(main))}/hr` : ''}${bits.length ? '<br>' + bits.join(' · ') : ''}</div>`;
    h += rareRow(a);
    h += `<div class="bar green" style="margin-top:10px"><i data-prog="${s.id}|${a.id}"></i></div>`;
    h += can.ok ? `<button class="btn ${act ? 'btn-red' : 'btn-green'} btn-create" data-act="toggle" data-skill="${s.id}" data-id="${a.id}">${act ? 'Stop' : esc(s.verb || 'Create')}</button>`
      : `<div class="opt-row orange center">${esc(can.msg)}</div>`;
    return h + '</div>';
  };

  // ------------------------------------------------------------- farming
  UI.farmingBody = function () {
    let h = '';
    R.farming.plots.forEach(plot => {
      h += `<div class="section-h">${glyph('farming', 20)}${esc(plot.name)}s <span class="muted" style="font-size:12px;font-weight:400">${G.seedCost(plot.cat)} seeds per planting</span></div><div class="grid farm-grid">`;
      plot.levels.forEach((lv, i) => {
        const key = G.plotKey(plot.cat, i), p = G.S.farm[key];
        if (!G.plotUnlocked(plot, i)) { h += `<div class="panel plot locked"><div class="soil">${glyph('lock', 40)}</div><div class="orange">Unlocks at Farming ${lv}</div></div>`; return; }
        if (p) {
          const c = G.cropFor(p.seed), ready = Date.now() >= p.planted + p.time;
          h += `<div class="panel plot"><div class="soil">${ico(c.crop, 80)}</div><b>${esc(iname(c.crop))}</b><div class="muted" data-farm="${key}"></div>
            <div class="bar green" style="width:100%"><i data-farmbar="${key}"></i></div>${p.compost ? `<div class="good" style="font-size:12px">${p.compost === 2 ? 'Supercompost' : 'Compost'} applied</div>` : ''}
            <button class="btn ${ready ? 'btn-green' : ''} btn-block" data-act="harvest" data-key="${key}" ${ready ? '' : 'disabled'}>Harvest</button></div>`;
          return;
        }
        const seeds = plot.crops.filter(c => G.level('farming') >= c.level && G.qty(c.seed) >= G.seedCost(plot.cat));
        const st = UI.state.farm = UI.state.farm || {};
        const cur = st[key] && seeds.find(c => c.seed === st[key]) ? st[key] : (seeds[0] && seeds[0].seed);
        const comp = st['c' + key] || 0;
        h += `<div class="panel plot"><div class="soil">${cur ? ico(cur, 64) : ''}</div>
          ${seeds.length ? `<select data-change="farm-seed" data-key="${key}">${seeds.map(c => `<option value="${c.seed}" ${c.seed === cur ? 'selected' : ''}>${esc(iname(c.seed))} (${fmt(G.qty(c.seed))}) · Lv ${c.level} · ${fmtTime(c.time * 1000)}</option>`).join('')}</select>
          <div class="seg-btns">${['None', 'Compost', 'Super'].map((n, k) => `<button class="${comp === k ? 'on' : ''}" data-act="farm-comp" data-key="${key}" data-v="${k}">${n}${k ? ` (${fmt(G.qty(k === 2 ? 'supercompost' : 'compost'))})` : ''}</button>`).join('')}</div>
          <button class="btn btn-green btn-block" data-act="plant" data-cat="${plot.cat}" data-i="${i}" data-key="${key}">Plant</button>`
          : `<div class="muted" style="font-size:12px">No seeds you can plant. Seeds drop from Woodcutting, Foraging, Thieving and combat, and the Shop sells some.</div>`}</div>`;
      });
      h += '</div>';
      h += `<details class="panel" style="padding:10px 14px;margin-top:10px"><summary class="muted">${esc(plot.name)} crops</summary><table class="plain"><tr><th>Seed</th><th>Level</th><th>Grow time</th><th>Yield</th><th class="r">XP</th></tr>
        ${plot.crops.map(c => `<tr><td><div class="row">${ico(c.seed, 20)}${esc(iname(c.seed))}</div></td><td>${c.level}</td><td>${fmtTime(c.time * 1000)}</td><td><div class="row">${ico(c.crop, 20)}${c.qty[0]}-${c.qty[1]} ${esc(iname(c.crop))}</div></td><td class="r">${fmt(c.xp)}</td></tr>`).join('')}</table></details>`;
    });
    return h;
  };
  ACT['farm-seed'] = el => { UI.state.farm[el.dataset.key] = el.value; UI.refresh(); };
  ACT['farm-comp'] = el => { UI.state.farm['c' + el.dataset.key] = +el.dataset.v; UI.refresh(); };
  ACT.plant = el => { const st = UI.state.farm || {}; const sel = $(`select[data-key="${el.dataset.key}"]`); const r = G.plant(el.dataset.cat, +el.dataset.i, sel ? sel.value : st[el.dataset.key], st['c' + el.dataset.key] || 0); UI.refresh(); return r; };
  ACT.harvest = el => { const r = G.harvest(el.dataset.key); UI.refresh(); return r; };

  // ------------------------------------------------------------- astrology
  UI.astrologyBody = function () {
    const S = G.S;
    let h = `<div class="section-h" id="astro-bonuses">${glyph('astrology', 20)}Constellation bonuses <span class="muted" style="font-size:12px;font-weight:400">Insight <b class="astro-insight" data-insight></b> · discover stars to unlock stronger bonuses</span></div><div class="grid astro-grid">`;
    let lockedShown = 0;
    R.astrology.forEach(c => {
      const locked = G.level('astrology') < c.level;
      if (locked && lockedShown++ >= 1) return;
      const st = S.stars[c.id] || 0;
      h += `<div class="panel astro-card ${locked ? 'locked' : ''}"><div class="astro-top">${Icons.art({ type: 'constellation', seed: R.actions.astrology.findIndex(a => a.id === c.id), lit: locked ? 0 : st }, locked, 56)}
        <div style="flex:1;min-width:0"><b>${esc(c.name)}</b><div class="muted">${c.skills.map(k => esc(R.skills[k].name)).join(', ')}</div></div>
        ${locked ? `<span class="orange">Level ${c.level}</span>` : `<span class="chip" data-tip="Stars discovered">&#9733; ${st} / ${R.ASTRO_STARS}</span>`}</div>`;
      if (!locked) c.bonuses.forEach(b => {
        const n = S.astro[b.id] || 0, cost = G.astroCost(b), need = st < b.stars;
        h += `<div class="astro-bonus ${need ? 'dim' : ''}"><div style="flex:1">${esc(modLabel(b.mod, b.per))} <span class="muted">per rank</span><div class="pips">${Array.from({ length: b.max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>
          ${n >= b.max ? '<span class="good">Max</span>' : need ? `<span class="muted" style="font-size:12px">&#9733; ${b.stars} needed</span>`
          : `<button class="btn btn-sm btn-blue" data-act="astro" data-id="${b.id}">${fmt(cost)} insight</button>`}</div>`;
      });
      h += '</div>';
    });
    return h + '</div>';
  };
  ACT.astro = el => { const r = G.buyAstro(el.dataset.id); UI.refresh(); return r; };

  // ------------------------------------------------------------- upgrades (agility obstacles, ship parts, rooms)
  UI.upgradesBody = function (s) {
    const ups = R.upgrades[s.id];
    const title = { agility: 'Obstacles', sailing: 'Ship upgrades', construction: 'Rooms' }[s.id] || 'Upgrades';
    let h = `<div class="section-h">${glyph('upgrades', 20)}${title} <span class="muted" style="font-size:12px;font-weight:400">${ups.filter(u => G.S.upgrades[u.id]).length} / ${ups.length} built · permanent bonuses</span></div><div class="grid up-grid">`;
    let shownLocked = 0;
    ups.forEach(u => {
      const done = !!G.S.upgrades[u.id], c = G.canUpgrade(u);
      if (!done && G.level(s.id) < u.level && shownLocked++ >= 3) return;
      h += `<div class="panel up-card ${done ? 'done' : ''}"><div class="g">${esc(u.group || '')} · Level ${u.level}</div><div class="t">${esc(u.name)}</div>
        <div class="m">${esc(modsText(u.mods) || u.desc || '')}</div>
        ${done ? '<div class="good">Built</div>' : `<div class="costs">${u.costs.gold ? `<div class="islot sm" data-tip="${fmt(u.costs.gold)} gold">${glyph('gold', 24)}<span class="q">${fmt(u.costs.gold)}</span></div>` : ''}${Object.entries(u.costs.items || {}).map(([k, n]) => islot(k, n, { sm: true })).join('')}</div>
        <button class="btn ${c.ok ? 'btn-green' : ''} btn-sm" data-act="upgrade" data-id="${u.id}" ${c.ok ? '' : 'disabled'}>${c.ok ? 'Build' : esc(c.msg)}</button>`}</div>`;
    });
    return h + '</div>';
  };
  ACT.upgrade = el => { const r = G.buyUpgrade(el.dataset.id); UI.refresh(); return r; };

  UI.prayerList = function () {
    return `<div class="section-h">${glyph('prayer', 20)}Prayers <span class="muted" style="font-size:12px;font-weight:400">Toggle up to two on the Combat page. Points: <b data-pp>${fmt(G.S.prayerPts)}</b></span></div>
      <div class="panel" style="padding:10px"><div class="prayer-grid">${R.prayers.map(p => `<div class="prayer ${G.level('prayer') < p.level ? 'locked' : ''}" data-tip="${esc(modsText(p.mods))}. Costs ${p.cost} point(s) per attack."><b>${esc(p.name)}</b><div class="muted">Level ${p.level}</div></div>`).join('')}</div></div>`;
  };
  UI.spellList = function () {
    return `<div class="section-h">${glyph('magic', 20)}Combat spells <span class="muted" style="font-size:12px;font-weight:400">Equip a staff or wand and choose a spell on the Combat page.</span></div>
      <div class="panel" style="padding:10px"><table class="plain"><tr><th>Spell</th><th>Level</th><th>Max hit</th><th>Runes per cast</th></tr>${R.spells.map(sp => `<tr class="${G.level('magic') < sp.level ? 'dim' : ''}"><td>${esc(sp.name)}</td><td>${sp.level}</td><td>${fmt(sp.maxHit)}</td><td><div class="row">${Object.entries(sp.runes).map(([k, n]) => islot(k, n, { sm: true })).join('')}</div></td></tr>`).join('')}</table></div>`;
  };

  // ------------------------------------------------------------- slot pickers (tool / potion / companion)
  function picker(title, ids, act, extra) {
    const list = ids.length ? `<div class="pick-grid">${ids.map(id => `<div class="bslot" data-act="${act}" data-id="${id}" ${extra || ''} data-item="${id}">${ico(id)}<span class="q">${fmt(G.qty(id))}</span></div>`).join('')}</div>` : '<div class="muted center" style="padding:20px">Nothing suitable in your bank.</div>';
    UI.modal(`<h2>${esc(title)}</h2>${list}<div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`);
  }
  ACT['pick-tool'] = el => {
    const sk = el.dataset.skill; UI._pickSkill = sk;
    const ids = G.S.bankOrder.filter(id => R.items[id].equip && R.items[id].equip.slot === 'tool' && R.items[id].equip.skill === sk);
    picker(`${R.skills[sk].name} tool`, ids, 'equip-pick');
    if (G.S.tools[sk]) $('.modal .foot').insertAdjacentHTML('afterbegin', `<button class="btn btn-red" data-act="unequip-tool" data-skill="${sk}">Unequip current</button>`);
  };
  ACT['equip-pick'] = el => { const r = G.equip(el.dataset.id); UI.closeModal(); UI.refresh(); return r; };
  ACT['unequip-tool'] = el => { G.unequipTool(el.dataset.skill); UI.closeModal(); UI.refresh(); };
  ACT['pick-potion'] = el => {
    const sk = el.dataset.skill;
    const ids = G.S.bankOrder.filter(id => R.items[id].potion && (R.items[id].potion.skill === sk || R.items[id].potion.skill === 'global'));
    picker(`Potion for ${R.skills[sk] ? R.skills[sk].name : 'Combat'}`, ids, 'potion-pick');
  };
  ACT['potion-pick'] = el => { G.usePotion(el.dataset.id); UI.closeModal(); UI.refresh(); };
  ACT['pick-companion'] = el => {
    const i = +el.dataset.i; UI._compSlot = i;
    const ids = G.S.bankOrder.filter(id => R.items[id].familiar);
    picker(`Companion slot ${i + 1}`, ids, 'companion-pick');
    if (G.S.companions[i]) $('.modal .foot').insertAdjacentHTML('afterbegin', `<button class="btn btn-red" data-act="unequip-comp" data-i="${i}">Unequip current</button>`);
  };
  ACT['companion-pick'] = el => { G.equipCompanion(el.dataset.id, UI._compSlot); UI.closeModal(); UI.refresh(); };
  ACT['unequip-comp'] = el => { G.unequipCompanion(+el.dataset.i); UI.closeModal(); UI.refresh(); };

  // ------------------------------------------------------------- mastery modal
  UI.masteryModal = function (sk) {
    const s = R.skills[sk];
    if (!s || !R.skillAch[sk]) { UI.toast({ kind: 'warn', text: 'Open a skill page first.' }); return; }
    const S = G.S, pts = G.skillPts(sk), max = R.skillMaxPts[sk], acts = R.actions[sk] || [];
    let h = `<h2>${glyph(sk, 26)} ${esc(s.name)} Mastery</h2>
      <div class="row"><b>Skill mastery ${pts} / ${max}</b><span class="spacer"></span><span class="muted">Complete ${esc(s.name)} achievements to earn points</span></div>${bar(pct(pts, max), 'gold')}
      <div class="io-title">Permanent buffs</div><div class="ms-list"><div class="ms-item ${pts >= 20 ? 'got' : ''}"><span class="lv">Every ${R.skillStep[sk].every} pts</span><div>${esc(UI.modsText(R.skillStep[sk].mods))}<div class="muted">Unlocked ${Math.floor(pts / R.skillStep[sk].every)} of ${Math.floor(max / R.skillStep[sk].every)} times${pts >= 20 ? ': ' + esc(UI.modsText(Object.fromEntries(Object.entries(R.skillStep[sk].mods).map(([k, v]) => [k, Math.round(v * Math.floor(pts / R.skillStep[sk].every) * 100) / 100])))) + ' so far' : ''}</div></div></div>${R.skillBuffs[sk].map(b => `<div class="ms-item ${pts >= b.pts ? 'got' : ''}"><span class="lv">${b.pts} pts</span>${esc(UI.modsText(b.mods))}</div>`).join('')}</div>
      <div class="io-title">Achievements</div><div class="tier-list">`;
    R.TIERS.forEach((t, ti) => {
      const list = R.skillAch[sk].filter(a => a.tier === ti), got = list.filter(a => S.ach[a.id]).length;
      h += `<div class="tier"><div class="tier-h" style="color:${t.color}"><b>${t.name}</b><span class="muted">${got} / ${list.length} · ${t.pts} pt${t.pts > 1 ? 's' : ''} each</span></div>
        ${list.map(a => { const v = G.sachValue(a.check), done = !!S.ach[a.id]; return `<div class="sach ${done ? 'done' : ''}"><span class="ck">${done ? '&#10003;' : ''}</span><div style="flex:1;min-width:0">${esc(a.desc)}${done ? '' : `<div class="bar thin" style="margin-top:3px"><i style="width:${pct(v, a.check.n)}%;background:${t.color}"></i></div>`}</div><span class="muted sach-n">${done ? '' : (a.check.type === 'sPool' ? Math.min(v, a.check.n).toFixed(1) + '% / ' + a.check.n + '%' : fmt(Math.floor(Math.min(v, a.check.n))) + ' / ' + fmt(a.check.n))}</span></div>`; }).join('')}</div>`;
    });
    h += '</div>';
    if (acts.length) {
      const kind = R.milestones[s.kind] ? s.kind : 'produce';
      h += `<div class="io-title">Action mastery</div><div class="row"><span>Mastery pool ${G.pool(sk)}%</span><span class="spacer"></span><span class="muted">Average mastery across ${acts.length} actions</span></div>${bar(G.pool(sk), 'thin gold')}
      <div class="ms-list" style="margin-top:8px">${R.milestones[kind].map(m => `<div class="ms-item"><span class="lv">Level ${m.level}</span>${esc(m.label)}</div>`).join('')}</div>
      <div class="io-title">Relic</div><div class="ms-item ${S.relics[sk] ? 'got' : ''}"><span class="lv">${S.relics[sk] ? 'Unlocked' : 'All 99'}</span><div><b>${esc(R.relics[sk].name)}</b><div class="muted">${esc(R.relics[sk].label)}</div></div></div>
      <div class="io-title">Actions</div><table class="plain"><tr><th>Action</th><th>Level</th><th>Mastery</th><th style="width:40%">Progress</th></tr>
      ${acts.map(a => { const l = G.mLevel(sk, a.id), x = G.mXp(sk, a.id); return `<tr class="${G.level(sk) < a.level ? 'dim' : ''}"><td>${esc(a.name)}</td><td>${a.level}</td><td>${l}</td><td>${bar(l >= 99 ? 100 : pct(x - G.MXP[l], G.MXP[l + 1] - G.MXP[l]), 'thin gold')}</td></tr>`; }).join('')}</table>`;
    }
    h += `<div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`;
    UI.modal(h, 'wide');
  };
})();
