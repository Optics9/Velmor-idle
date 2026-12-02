/* Velmor Idle - user interface. */
(function () {
  'use strict';
  const D = window.Data, G = window.Game, C = window.Combat, IC = window.Icons;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const ui = {
    page: 'woodcutting', lastSkill: 'woodcutting', filter: {}, cat: {}, sel: {}, bankSel: null, bankSearch: '',
    bankSellQty: 1, openArea: 'mosswater', dirty: false, bankDirty: false, masterySkill: null,
  };

  // ------------------------------------------------------------------ helpers
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmt(n) { return Math.floor(n).toLocaleString('en-GB'); }
  function fmtC(n) {
    n = Math.floor(n);
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return fmt(n);
  }
  function fmtTime(ms) {
    if (!isFinite(ms)) return '--';
    let s = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }
  function pct(n) { return (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '') + '%'; }
  function secs(ms) { return (ms / 1000).toFixed(2) + 's'; }
  const S = () => G.state;
  function item(id) { return D.ITEMS[id]; }
  function slot(id, q, o) {
    o = o || {};
    const it = item(id);
    if (!it) return '';
    return `<div class="islot ${o.sm ? 'sm' : ''} ${it.rare ? 'rare' : ''}" data-tip="item:${id}">
      ${o.pct !== undefined ? `<span class="pct">${o.pct}</span>` : ''}${IC.item(it, o.sm ? 24 : 34)}
      ${q !== undefined && q !== null ? `<span class="q" ${o.bind ? `data-qty="${id}"` : ''}>${q}</span>` : ''}</div>`;
  }
  function chip(content, cls, tip) { return `<span class="chip ${cls || ''}" ${tip ? `data-tip="text:${esc(tip)}"` : ''}>${content}</span>`; }
  function xpChip(xp) { return chip(`${IC.glyph('xp', 14)} +${fmt(xp)}`, '', 'Skill XP per action'); }
  function timeChip(ms) { return chip(`${IC.glyph('clock', 14)} ${secs(ms)}`, '', 'Action interval'); }
  function masteryChip(skill, id) { return chip(`${IC.glyph('mastery', 14)} ${G.mastery(skill, id)}`, '', 'Mastery level'); }
  function skillIcon(id, size) { return IC.glyph(id, size || 22); }
  function isActive(skill, id) { const a = S().action; return !!a && a.skill === skill && a.id === id; }
  function lvl(id) { return G.level(id); }

  function ring(level, frac, size) {
    const r = 21, c = 2 * Math.PI * r;
    return `<div class="ring"><svg width="${size || 50}" height="${size || 50}" viewBox="0 0 50 50">
      <circle cx="25" cy="25" r="${r}" fill="#1a1b1f" stroke="#2c2e34" stroke-width="4"/>
      <circle class="ring-arc" cx="25" cy="25" r="${r}" fill="none" stroke="#3fa9e6" stroke-width="4" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}" stroke-linecap="round"/></svg>
      <div class="ring-txt"><b class="ring-lvl">${level}</b><span>99</span></div></div>`;
  }
  function skillProgress(id) {
    const xp = S().skills[id].xp, l = G.levelForXp(xp);
    if (l >= G.MAX_LEVEL) return { l, frac: 1, xp, next: G.xpForLevel(l) };
    const a = G.xpForLevel(l), b = G.xpForLevel(l + 1);
    return { l, frac: (xp - a) / (b - a), xp, next: b };
  }

  // ------------------------------------------------------------------ top bar
  const TOP_LEFT = [
    { page: 'bank', label: 'Bank', glyph: 'bank', sub: () => `<span id="tb-bank">${G.bankCount()} / ${S().bankSlots}</span>` },
    { page: 'shop', label: 'Shop', glyph: 'shop', sub: () => `${IC.glyph('shop', 12)}<span id="tb-gold">${fmtC(S().gold)}</span>` },
    { page: 'quests', label: 'Quests', glyph: 'quests' },
    { page: 'completion', label: 'Completion', glyph: 'completion' },
  ];
  const TOP_RIGHT = [
    { page: 'unlocks', label: 'Unlocks', glyph: 'unlocks' },
    { page: 'mastery', label: 'Mastery', glyph: 'mastery' },
    { page: 'statistics', label: 'Statistics', glyph: 'statistics' },
    { page: 'guide', label: 'Guide', glyph: 'guide' },
  ];
  function navBtn(b) {
    return `<button class="topnav-btn ${ui.page === b.page ? 'active' : ''}" data-act="nav" data-page="${b.page}" title="${b.label}">
      ${IC.glyph(b.glyph, 26)}${b.sub ? `<span class="sub">${b.sub()}</span>` : `<span class="lbl-txt">${b.label}</span>`}</button>`;
  }
  function renderTop() {
    $('#topnav-left').innerHTML = `<button class="topnav-btn menu-toggle" data-act="toggle-side" title="Skills">&#9776;</button>` + TOP_LEFT.map(navBtn).join('');
    $('#topnav-right').innerHTML = TOP_RIGHT.map(navBtn).join('');
    renderCurrentSkill();
  }
  function renderCurrentSkill() {
    const id = ui.lastSkill, sk = D.SKILL[id];
    const p = skillProgress(id);
    $('#current-skill').innerHTML = `<div class="cs-icon">${skillIcon(id, 34)}</div><div class="cs-name">${sk.name}</div>
      <div class="cs-xp"><div class="lbl">Velmor Idle v${D.VERSION}</div><div class="lbl">Skill XP ${IC.glyph('xp', 12)}</div><div class="val" id="cs-xp">${fmt(p.xp)} / ${fmt(p.next)}</div></div>
      ${ring(p.l, p.frac)}`;
  }
  function updateCurrentSkill() {
    const p = skillProgress(ui.lastSkill);
    const v = $('#cs-xp'); if (v) v.textContent = `${fmt(p.xp)} / ${fmt(p.next)}`;
    const arc = $('#current-skill .ring-arc');
    if (arc) { const c = 2 * Math.PI * 21; arc.setAttribute('stroke-dashoffset', c * (1 - p.frac)); }
    const l = $('#current-skill .ring-lvl'); if (l) l.textContent = p.l;
  }

  // ------------------------------------------------------------------ sidebar
  function renderSide() {
    const groups = ['Combat', 'Passive', 'Non-Combat'];
    const st = S(), mh = G.maxHp();
    let html = `<div class="side-hp"><div class="row"><span>${IC.glyph('hitpoints', 14)}</span><span>Hitpoints</span><span class="spacer"></span><span id="side-hp-txt">${fmt(st.hp)} / ${fmt(mh)}</span></div>
      <div class="bar red thin"><i id="side-hp-bar" style="width:${st.hp / mh * 100}%"></i></div>
      <div class="row" style="margin-top:6px"><span>Combat Lv</span><span class="spacer"></span><b>${C.combatLevel()}</b></div></div>`;
    html += `<div class="side-item ${ui.page === 'combat' ? 'current' : ''}" data-act="nav" data-page="combat">${IC.glyph('combat', 20)}<span class="side-name">Combat</span><span class="side-lvl"></span></div>`;
    groups.forEach(g => {
      html += `<div class="side-group">${g}</div>`;
      D.SKILLS.filter(s => s.group === g).forEach(s => {
        const act = st.action && (st.action.skill === s.id || (st.action.skill === 'combat' && (s.id === st.style || s.id === 'hitpoints')));
        if (s.type === 'soon') {
          html += `<div class="side-item soon" data-act="nav" data-page="${s.id}">${skillIcon(s.id, 20)}<span class="side-name">${s.name}</span><span class="side-lvl">Soon</span></div>`;
          return;
        }
        const p = skillProgress(s.id);
        html += `<div class="side-item ${ui.page === s.id ? 'current' : ''} ${act ? 'active-skill' : ''}" data-act="nav" data-page="${s.id}" data-tip="skill:${s.id}">
          ${skillIcon(s.id, 20)}<span class="side-name">${s.name}</span><span class="side-lvl" data-side-lvl="${s.id}">${p.l}/99</span>
          <div class="side-bar"><i data-side-bar="${s.id}" style="width:${p.frac * 100}%"></i></div></div>`;
      });
    });
    $('#sidebar').innerHTML = html;
  }
  function updateSide() {
    D.SKILLS.forEach(s => {
      if (s.type === 'soon') return;
      const p = skillProgress(s.id);
      const b = $(`[data-side-bar="${s.id}"]`); if (b) b.style.width = (p.frac * 100) + '%';
    });
    const st = S(), mh = G.maxHp();
    const t = $('#side-hp-txt'); if (t) t.textContent = `${fmt(st.hp)} / ${fmt(mh)}`;
    const b = $('#side-hp-bar'); if (b) b.style.width = (st.hp / mh * 100) + '%';
  }

  // ------------------------------------------------------------------ page router
  const PAGES = {};
  function render() {
    renderTop();
    renderSide();
    const sk = D.SKILL[ui.page];
    let bg = 'bg-plain';
    if (sk) bg = sk.bg;
    if (ui.page === 'combat') bg = 'bg-arena';
    if (ui.page === 'bank' || ui.page === 'shop') bg = 'bg-town';
    $('#main').className = bg;
    const pageEl = $('#page');
    const scroll = pageEl.scrollTop;
    let fn = PAGES[ui.page];
    if (!fn && sk) fn = sk.type === 'combat' ? PAGES.combat : sk.type === 'soon' ? PAGES.soon : PAGES[sk.type];
    pageEl.innerHTML = fn ? fn() : '';
    pageEl.scrollTop = scroll;
    renderBottom();
    update();
    ui.dirty = false;
  }
  function nav(page) {
    const changed = page !== ui.page;
    ui.page = page;
    const sk = D.SKILL[page];
    if (sk && sk.type !== 'soon') ui.lastSkill = page;
    if (page === 'combat') ui.lastSkill = S().style;
    S().page = page;
    $('#app').classList.remove('side-open');
    render();
    if (changed) $('#page').scrollTop = 0;
  }

  // ------------------------------------------------------------------ filter bar
  function filterBar(skill, kinds) {
    const f = ui.filter[skill] || 'All';
    const opts = ['All'].concat(kinds || []).concat(['Unlocked', 'Locked']);
    return `<div class="page-top"><div class="filterbar"><div><div class="fl">Filter</div><div class="fbtns">
      ${opts.map(o => `<button class="${f === o ? 'on' : ''}" data-act="filter" data-skill="${skill}" data-val="${o}">${o}</button>`).join('')}
      </div></div></div></div>`;
  }
  function passFilter(skill, a) {
    const f = ui.filter[skill] || 'All';
    const unlocked = lvl(skill) >= a.level;
    if (f === 'All') return true;
    if (f === 'Unlocked') return unlocked;
    if (f === 'Locked') return !unlocked;
    return a.kind === f;
  }
  function lockedReq(skill, level) {
    return `<div class="locked-title">Locked</div><div class="locked-req">Unlock Requirements:<br>
      <span class="row" style="justify-content:center;gap:4px">${skillIcon(skill, 16)}<b>${D.SKILL[skill].name} Level ${level}</b></span></div>`;
  }
  function art(a, sil, size) {
    const o = Object.assign({ size }, a.art);
    if (o.type === 'tree') return IC.tree(o, sil);
    if (o.type === 'rock') return IC.rock(o, sil);
    if (o.type === 'fishspot') return IC.fishspot(o, sil);
    return '';
  }
  function rareSlots(a) {
    return (a.rare || []).map(r => {
      if (r.gem) return `<div class="islot" data-tip="text:A random rough gem (Amber, Sapphire, Ruby, Emerald or Starstone)"><span class="pct">${pct(r.chance * 100)}</span>${IC.item({ icon: 'gem', c1: '#9a7ad6' }, 34)}<span class="q">1</span></div>`;
      return slot(r.item, 1, { pct: pct(r.chance * 100) });
    }).join('');
  }

  // ------------------------------------------------------------------ gather pages
  function gatherSidePanel(skill) {
    const sk = D.SKILL[skill], st = S();
    const tool = D.TOOL_TIERS[st.tools[sk.tool]];
    let html = '';
    if (st.action && st.action.skill === skill) {
      const a = G.findAction(skill, st.action.id);
      const iv = G.interval(skill, a), mb = G.masteryBonus(skill, a.id);
      html += `<div class="center">${art(a, false, 90)}</div><h3 class="center">${a.name}</h3>
        <div class="bar green thick"><i data-prog="${skill}:${a.id}"></i></div>
        <div class="fighter"><div class="stats" style="padding:0">
          <span>Skill XP / hr</span><b>${fmt(a.xp * 3600000 / iv)}</b>
          <span>${item(a.output).name} / hr</span><b>${fmt(3600000 / iv * (1 + mb.double / 100))}</b>
          <span>Mastery level</span><b>${G.mastery(skill, a.id)} / 99</b>
          <span>Double chance</span><b>${pct(mb.double)}</b>
          <span>Mastery speed</span><b>-${pct(mb.speed)}</b>
        </div></div>
        <button class="btn btn-red btn-block" data-act="stop">Stop</button>`;
    } else {
      html += `<div class="empty">Select a ${sk.noun} to begin ${sk.name}.</div>`;
    }
    html += `<div class="opt-row row">${IC.item({ icon: D.TOOLS[sk.tool].icon, c1: ['#c27a3a', '#8e98a3', '#b9c3cf', '#3a6fd6', '#2fbf9a', '#c56cf0'][st.tools[sk.tool]] }, 30)}
      <div><div>${tool.name} ${D.TOOLS[sk.tool].name}</div><div class="dim">-${Math.round(tool.speed * 100)}% action time</div></div>
      <span class="spacer"></span><button class="btn btn-sm" data-act="nav" data-page="shop">Upgrade</button></div>`;
    return `<div class="panel side-panel">${html}</div>`;
  }
  function masteryMini(skill, id) {
    const m = S().skills[skill].mastery[id] || 0, l = G.masteryLevel(m);
    const a = G.masteryXpFor(l), b = G.masteryXpFor(Math.min(99, l + 1));
    const frac = l >= 99 ? 1 : (m - a) / (b - a);
    return `<div class="mastery-mini"><div class="row"><span>Mastery ${l}</span><span class="spacer"></span><span>${l >= 99 ? 'MAX' : pct(frac * 100)}</span></div><div class="bar gold thin"><i style="width:${frac * 100}%"></i></div></div>`;
  }
  PAGES.gather = function () {
    const skill = ui.page;
    return skill === 'woodcutting' ? gatherWide(skill) : gatherTall(skill);
  };
  function gatherWide(skill) {
    const sk = D.SKILL[skill], list = D.ACTIONS[skill].filter(a => passFilter(skill, a));
    const cards = list.map(a => {
      if (lvl(skill) < a.level) {
        return `<div class="wcard locked"><div class="art">${art(a, true, 104)}</div><div class="info">${lockedReq(skill, a.level)}</div></div>`;
      }
      const iv = G.interval(skill, a), active = isActive(skill, a.id);
      return `<div class="wcard ${active ? 'active' : ''}">
        <div class="art">${art(a, false, 104)}<button class="btn ${active ? 'btn-red' : 'btn-green'}" data-act="gather" data-skill="${skill}" data-id="${a.id}">${active ? 'Stop' : sk.verb}</button></div>
        <div class="info"><div class="head"><div><div class="kind">${a.kind}</div><div class="nm">${a.name}</div></div>
          <div class="chips">${masteryChip(skill, a.id)}${xpChip(a.xp)}${timeChip(iv)}</div></div>
          <div class="body"><div><div class="lbl">Reward</div><div class="slots">${slot(a.output, a.qty, {})}</div></div>
          <div><div class="lbl">Rare</div><div class="slots">${rareSlots(a)}</div></div></div>
          <div class="prog"><div class="bar green"><i data-prog="${skill}:${a.id}"></i></div><div style="margin-top:4px">${masteryMini(skill, a.id)}</div></div>
        </div></div>`;
    }).join('');
    return `${filterBar(skill)}<div class="skill-layout"><div class="grid wide-grid">${cards}</div>${gatherSidePanel(skill)}</div>`;
  }
  function gatherTall(skill) {
    const sk = D.SKILL[skill], list = D.ACTIONS[skill].filter(a => passFilter(skill, a));
    const cards = list.map(a => {
      if (lvl(skill) < a.level) {
        return `<div class="panel tcard locked">${art(a, true, 110).replace('class="ico"', 'class="ico big"')}<div class="nm dim">???</div>${lockedReq(skill, a.level)}</div>`;
      }
      const iv = G.interval(skill, a), active = isActive(skill, a.id);
      return `<div class="panel tcard ${active ? 'active' : ''}">
        ${art(a, false, 110).replace('class="ico"', 'class="ico big"')}
        <div class="nm">${a.name}</div>
        <div class="chips">${chip(a.kind, skill === 'mining' ? 'chip-ore' : 'chip-teal')}${timeChip(iv)}</div>
        <div class="chips">${xpChip(a.xp)}${masteryChip(skill, a.id)}</div>
        <div class="lbl">Rewards</div><div class="row" style="justify-content:center">${slot(a.output, a.qty)}</div>
        <div class="lbl" style="margin-top:8px">Rare Rewards</div><div class="row" style="justify-content:center;margin-top:6px">${rareSlots(a)}</div>
        <div class="bar green" style="width:100%;margin-top:10px"><i data-prog="${skill}:${a.id}"></i></div>
        ${masteryMini(skill, a.id)}
        <button class="btn ${active ? 'btn-red' : 'btn-green'}" data-act="gather" data-skill="${skill}" data-id="${a.id}">${active ? 'Stop' : sk.verb}</button>
      </div>`;
    }).join('');
    return `${filterBar(skill)}<div class="skill-layout"><div class="grid tall-grid">${cards}</div>${gatherSidePanel(skill)}</div>`;
  }

  // ------------------------------------------------------------------ thieving
  PAGES.thieving = function () {
    const skill = 'thieving', st = S();
    const cards = D.THIEVING.filter(a => passFilter(skill, a)).map(t => {
      if (lvl(skill) < t.level) return `<div class="panel tcard npc-card locked">${IC.npc({ color: t.color, size: 100 }, true).replace('class="ico"', 'class="ico big"')}<div class="nm dim">???</div>${lockedReq(skill, t.level)}</div>`;
      const active = isActive(skill, t.id), iv = G.interval(skill, t);
      const drops = t.drops.map(d => d[0] === 'gem'
        ? `<div class="islot sm" data-tip="text:Random rough gem"><span class="pct">${pct(d[2] * 100)}</span>${IC.item({ icon: 'gem', c1: '#9a7ad6' }, 24)}</div>`
        : slot(d[0], d[1], { sm: true, pct: pct(d[2] * 100) })).join('');
      return `<div class="panel tcard npc-card ${active ? 'active' : ''}">
        ${IC.npc({ color: t.color, size: 100 }).replace('class="ico"', 'class="ico big"')}
        <div class="nm">${t.name}</div>
        <div class="chips">${chip(`Success ${pct(G.thievingChance(t) * 100)}`, 'chip-teal', 'Chance to succeed. Failing stuns you for 3s.')}${timeChip(iv)}</div>
        <div class="chips">${xpChip(t.xp)}${masteryChip(skill, t.id)}${chip(`${IC.glyph('shop', 14)} ${t.gold[0]}-${t.gold[1]}`, '', 'Gold per success')}</div>
        <div class="lbl">Possible loot</div><div class="row wrap" style="justify-content:center;gap:14px 6px;margin-top:8px">${drops}</div>
        <div class="bar green" style="width:100%;margin-top:10px"><i data-prog="${skill}:${t.id}"></i></div>
        ${masteryMini(skill, t.id)}
        <button class="btn ${active ? 'btn-red' : 'btn-green'}" data-act="gather" data-skill="${skill}" data-id="${t.id}">${active ? 'Stop' : 'Pickpocket'}</button>
      </div>`;
    }).join('');
    let side = '';
    if (st.action && st.action.skill === skill) {
      const t = G.findAction(skill, st.action.id), iv = G.interval(skill, t), ch = G.thievingChance(t);
      side = `<div class="center">${IC.npc({ color: t.color, size: 90 })}</div><h3 class="center">${t.name}</h3>
        <div class="bar green thick"><i data-prog="${skill}:${t.id}"></i></div><div class="center muted" id="stun-txt" style="margin:6px 0;min-height:18px"></div>
        <div class="fighter"><div class="stats" style="padding:0">
          <span>Success chance</span><b>${pct(ch * 100)}</b>
          <span>Avg gold / hr</span><b>${fmt((t.gold[0] + t.gold[1]) / 2 * ch * 3600000 / (iv + (1 - ch) * 3000))}</b>
          <span>Skill XP / hr</span><b>${fmt(t.xp * ch * 3600000 / (iv + (1 - ch) * 3000))}</b>
          <span>Mastery level</span><b>${G.mastery(skill, t.id)} / 99</b>
        </div></div><button class="btn btn-red btn-block" data-act="stop">Stop</button>`;
    } else side = `<div class="empty">Select a target to begin Thieving.</div><p class="muted" style="font-size:13px">Failing a pickpocket stuns you for 3 seconds and costs a little health.</p>`;
    return `${filterBar(skill)}<div class="skill-layout"><div class="grid tall-grid">${cards}</div><div class="panel side-panel">${side}</div></div>`;
  };

  // ------------------------------------------------------------------ production
  PAGES.produce = function () {
    const skill = ui.page, cats = D.PRODUCE_CATS[skill], recipes = D.PRODUCE[skill];
    if (!ui.cat[skill]) ui.cat[skill] = cats[0];
    const cat = ui.cat[skill];
    if (!ui.sel[skill]) {
      const st = S();
      ui.sel[skill] = st.action && st.action.skill === skill ? st.action.id : recipes[0].id;
    }
    const catHtml = cats.length > 1 ? `<div class="cat-list">${cats.map(c => {
      const rs = recipes.filter(r => r.cat === c);
      const minLv = Math.min(...rs.map(r => r.level));
      if (lvl(skill) < minLv) return `<div class="cat-btn locked panel">Unlock <b>${c}</b><span>at ${D.SKILL[skill].name} Level ${minLv}</span></div>`;
      const un = rs.filter(r => lvl(skill) >= r.level).length;
      const rep = item(rs[rs.length > 1 ? 1 : 0].output);
      return `<button class="cat-btn ${cat === c ? 'on' : ''}" data-act="cat" data-skill="${skill}" data-val="${esc(c)}">${rep ? IC.item(rep, 32) : ''}<div><div class="t">${c}</div><div class="s">Unlocked: ${un} / ${rs.length}</div></div></button>`;
    }).join('')}</div>` : '<div></div>';

    const inCat = recipes.filter(r => r.cat === cat);
    const subs = [...new Set(inCat.map(r => r.sub))];
    const secHtml = subs.map(sub => `<div class="recipe-section"><div class="sec-h">${sub}</div><div class="recipe-grid">
      ${inCat.filter(r => r.sub === sub).map(r => recipeCard(skill, r)).join('')}</div></div>`).join('');
    const pageLayout = cats.length > 1 ? '' : 'style="grid-template-columns:minmax(0,1fr) 320px"';
    return `<div class="produce-layout" ${pageLayout}>${cats.length > 1 ? catHtml : ''}
      <div class="panel recipe-panel"><div class="hdr"><span class="tab-label">Choose Recipe</span></div>${secHtml}</div>
      ${selectedPanel(skill)}</div>`;
  };
  function recipeIcon(skill, r, size) {
    if (r.output) return IC.item(item(r.output), size);
    const k = Object.keys(r.inputs)[0];
    return IC.item(item(k), size);
  }
  function recipeCard(skill, r) {
    const locked = lvl(skill) < r.level;
    const sel = ui.sel[skill] === r.id, active = isActive(skill, r.id);
    if (locked) {
      return `<div class="rcard locked">${recipeIcon(skill, r, 52).replace('class="ico"', 'class="ico main"')}<div><div class="nm">${r.name}</div><div class="locked-req"><b>Level ${r.level}</b></div></div></div>`;
    }
    const ins = Object.entries(r.inputs).map(([k, n]) => `<div class="row" style="gap:2px" data-tip="item:${k}">${IC.item(item(k), 20)}<span style="font-size:11px"><span data-qty="${k}">${fmtC(G.qty(k))}</span>/${n}</span></div>`).join('');
    return `<div class="rcard ${sel ? 'sel' : ''} ${active ? 'active' : ''}" data-act="select-recipe" data-skill="${skill}" data-id="${r.id}">
      ${recipeIcon(skill, r, 52).replace('class="ico"', 'class="ico main"')}
      <div><div class="nm">${r.name}</div><div class="ins">${ins}</div></div>
      <span class="xpchip">${IC.glyph('xp', 12)} +${r.xp}</span></div>`;
  }
  function selectedPanel(skill) {
    const r = D.PRODUCE[skill].find(x => x.id === ui.sel[skill]) || D.PRODUCE[skill][0];
    const locked = lvl(skill) < r.level, active = isActive(skill, r.id);
    const iv = G.interval(skill, r), mb = G.masteryBonus(skill, r.id);
    const outIt = r.output ? item(r.output) : null;
    const inRows = Object.entries(r.inputs).map(([k, n]) => `<tr><td><div class="row">${IC.item(item(k), 22)}${item(k).name}</div></td><td class="num">${n}</td>
      <td class="num"><span data-qty="${k}" data-need="${n}">${fmt(G.qty(k))}</span></td></tr>`).join('');
    let outRows = outIt ? `<tr><td><div class="row">${IC.item(outIt, 22)}${outIt.name}</div></td><td class="num">${r.qty}</td><td class="num"><span data-qty="${r.output}">${fmt(G.qty(r.output))}</span></td></tr>` : '';
    (r.extra || []).forEach(e => { outRows += `<tr><td><div class="row">${IC.item(item(e.item), 22)}${item(e.item).name} <span class="dim">(${pct(e.chance * 100)})</span></div></td><td class="num">1</td><td class="num"><span data-qty="${e.item}">${fmt(G.qty(e.item))}</span></td></tr>`; });
    const extra = r.burn ? `<div class="opt-row row"><span>Burn chance</span><span class="spacer"></span><b class="${G.burnChance(r) > 0 ? 'bad' : 'good'}">${pct(G.burnChance(r) * 100)}</b></div>` : '';
    const sellChip = outIt ? chip(`${IC.glyph('shop', 14)} ${outIt.sell}`, '', 'Sell value') : '';
    return `<div class="panel selected-panel"><div class="hdr"><span class="tab-label">Selected</span></div>
      <div class="sel-top">${recipeIcon(skill, r, 64)}<div><div class="nm">${r.name}</div>
        <div class="row wrap" style="gap:4px;margin-top:4px">${sellChip}${xpChip(r.xp)}${masteryChip(skill, r.id)}${timeChip(iv)}</div></div></div>
      <div class="io-title">Input</div><table class="io"><tr><th>Input</th><th class="center">Qty</th><th class="center">You Have</th></tr>${inRows}</table>
      ${outRows ? `<div class="io-title">Output</div><table class="io"><tr><th>Output</th><th class="center">Qty</th><th class="center">You Have</th></tr>${outRows}</table>` : ''}
      <div class="opt-row row"><span>Mastery ${G.mastery(skill, r.id)}: preserve resources</span><span class="spacer"></span><b>${pct(mb.preserve)}</b></div>
      ${extra}
      <div class="bar green thick" style="margin-top:12px"><i data-prog="${skill}:${r.id}"></i></div>
      ${locked ? `<button class="btn btn-create" disabled>Requires level ${r.level}</button>`
        : `<button class="btn btn-create ${active ? 'btn-red' : 'btn-green'}" data-act="gather" data-skill="${skill}" data-id="${r.id}">${active ? 'Stop' : D.SKILL[skill].verb}</button>`}
    </div>`;
  }

  // ------------------------------------------------------------------ combat
  PAGES.combat = function () {
    const st = S(), p = C.player();
    const c = st.combat, m = c ? D.MONSTERS[c.monster] : null;
    const foods = st.bankOrder.filter(id => item(id).type === 'food');
    const styles = D.STYLES.map(s => `<button class="btn ${st.style === s.id ? 'on' : ''}" data-act="style" data-val="${s.id}" data-tip="text:${esc(s.desc)}">${s.name}</button>`).join('');
    const eq = ['', 'helmet', '', 'amulet', 'body', 'ring', 'weapon', 'legs', 'shield', '', 'gloves', '', '', 'boots', ''];
    // grid of 3 x 5
    const eqHtml = eq.map(s => {
      if (!s) return '<div class="eslot empty-slot"></div>';
      const id = st.equipment[s];
      return id ? `<div class="eslot filled" data-act="unequip" data-val="${s}" data-tip="item:${id}">${IC.item(item(id), 40)}</div>`
        : `<div class="eslot" data-tip="text:${s} slot (empty)">${s}</div>`;
    }).join('');
    const playerPanel = `<div class="panel fighter"><h3 class="row">${IC.glyph('hitpoints', 20)} You <span class="spacer"></span><span class="muted" style="font-size:12px">Combat Lv ${C.combatLevel()}</span></h3>
      <div class="hp-text"><span>Hitpoints</span><span id="p-hp">${fmt(st.hp)} / ${fmt(G.maxHp())}</span></div>
      <div class="bar red thick"><i id="p-hp-bar"></i></div>
      <div class="atk-timer"><div class="hp-text"><span class="muted">Attack</span><span class="muted">${secs(p.speed)}</span></div><div class="bar thin"><i id="p-timer"></i></div></div>
      <div class="style-btns">${styles}</div>
      <div class="stats">
        <span>Max hit</span><b>${fmt(p.maxHit)}</b><span>Accuracy rating</span><b>${fmt(p.accuracy)}</b><span>Evasion rating</span><b>${fmt(p.evasion)}</b>
        <span>Damage reduction</span><b>${p.dr}%</b><span>Gear bonus (Acc / Str / Def)</span><b>${p.gear.acc} / ${p.gear.str} / ${p.gear.def}</b>
      </div>
      <div class="food-box">${st.food ? IC.item(item(st.food), 28) : IC.item({ icon: 'meat', c1: '#555' }, 28)}
        <select data-act="food" data-count="${foods.length}">${foods.length ? '' : '<option value="">No food in bank</option>'}${foods.map(id => `<option value="${id}" ${st.food === id ? 'selected' : ''}>${item(id).name} (${fmtC(G.qty(id))}) +${item(id).heal}</option>`).join('')}</select>
        <button class="btn btn-green btn-sm" data-act="eat">Eat</button></div>
      <div class="muted" style="font-size:12px;margin-top:6px">Auto eat: <b>${D.AUTO_EAT[st.autoEat].name}</b> (below ${D.AUTO_EAT[st.autoEat].threshold * 100}% HP)${st.autoEat < D.AUTO_EAT.length - 1 ? ' - upgrade in the Shop' : ''}</div>
      <div class="io-title">Equipment</div><div class="equip-grid">${eqHtml}</div>
      <div class="center muted" style="font-size:12px">Click a slot to unequip. Equip gear from the Bank.</div></div>`;

    let enemyPanel;
    if (m) {
      const e = C.enemy(m);
      enemyPanel = `<div class="panel fighter" id="enemy-panel"><h3 class="row">${esc(m.name)}<span class="spacer"></span><span class="muted" style="font-size:12px">Lv ${m.level}</span></h3>
        <div class="portrait" style="position:relative" id="enemy-portrait">${IC.monster(Object.assign({ size: 130 }, m))}</div>
        <div class="hp-text"><span>Hitpoints</span><span id="e-hp"></span></div>
        <div class="bar red thick"><i id="e-hp-bar"></i></div>
        <div class="atk-timer"><div class="hp-text"><span class="muted">Attack</span><span class="muted">${secs(m.interval)}</span></div><div class="bar thin"><i id="e-timer"></i></div></div>
        <div class="stats"><span>Max hit</span><b>${m.maxHit}</b><span>Your hit chance</span><b>${pct(C.hitChance(p.accuracy, e.evasion) * 100)}</b><span>Its hit chance</span><b>${pct(C.hitChance(e.accuracy, p.evasion) * 100)}</b><span>Kills</span><b id="e-kills">${fmt(st.kills[m.id] || 0)}</b></div>
        <div class="combat-log" id="combat-log"></div>
        <button class="btn btn-red btn-block" style="margin-top:10px" data-act="flee">Run</button></div>`;
    } else {
      enemyPanel = `<div class="panel fighter"><div class="empty center" style="padding:60px 0"><div class="row" style="justify-content:center">${IC.glyph('combat', 48)}</div><h3 style="margin-top:10px">Select a monster to begin Combat.</h3>
        <p class="muted">Combat trains Attack, Strength or Defence (based on your style) and Hitpoints.</p></div></div>`;
    }

    const areas = D.AREAS.map(a => {
      const open = ui.openArea === a.id;
      const mons = open ? a.monsters.map(id => {
        const mm = D.MONSTERS[id], active = c && c.monster === id;
        const drops = mm.drops.slice(0, 5).map(d => d[0] === 'gem' ? '' : slot(d[0], d[1], { sm: true })).join('');
        return `<div class="mon-row ${active ? 'active' : ''}">${IC.monster(Object.assign({ size: 54 }, mm))}
          <div style="flex:1"><div class="t">${mm.name}</div><div class="s">Lv ${mm.level} &middot; ${fmt(mm.hp)} HP &middot; max hit ${mm.maxHit}</div>
          <div class="row" style="gap:4px;margin-top:4px">${drops}</div>${mm.cost ? `<div class="s orange">Costs 1 ${item(mm.cost).name} (you have <span data-qty="${mm.cost}">${G.qty(mm.cost)}</span>)</div>` : ''}</div>
          ${active ? '<button class="btn btn-red btn-sm" data-act="flee">Run</button>' : `<button class="btn btn-green btn-sm" data-act="fight" data-area="${a.id}" data-id="${id}">Fight</button>`}</div>`;
      }).join('') : '';
      return `<div class="panel area"><div class="area-h" data-act="area" data-val="${a.id}"><span class="sw" style="background:${a.color}"></span>
        <div style="flex:1"><div class="t">${a.name}</div><div class="d">${a.desc}</div></div><span class="muted">${open ? '&#9650;' : '&#9660;'}</span></div>${mons}</div>`;
    }).join('');
    return `<div class="combat-layout">${playerPanel}${enemyPanel}<div class="area-col"><div class="area-list">${areas}</div></div></div>`;
  };
  function updateCombat() {
    const st = S();
    const ph = $('#p-hp'); if (!ph) return;
    ph.textContent = `${fmt(st.hp)} / ${fmt(G.maxHp())}`;
    $('#p-hp-bar').style.width = (st.hp / G.maxHp() * 100) + '%';
    const c = st.combat;
    const p = C.player();
    $('#p-timer').style.width = c && c.respawn <= 0 ? Math.min(100, c.pt / p.speed * 100) + '%' : '0%';
    if (c && $('#e-hp')) {
      const m = D.MONSTERS[c.monster];
      const hp = c.respawn > 0 ? 0 : c.enemyHp;
      $('#e-hp').textContent = c.respawn > 0 ? `Respawning ${fmtTime(c.respawn)}` : `${fmt(hp)} / ${fmt(m.hp)}`;
      $('#e-hp-bar').style.width = (hp / m.hp * 100) + '%';
      $('#e-timer').style.width = c.respawn > 0 ? '0%' : Math.min(100, c.et / m.interval * 100) + '%';
      $('#e-kills').textContent = fmt(st.kills[m.id] || 0);
      $('#combat-log').innerHTML = c.log.map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('');
    }
  }
  function splat(target, dmg) {
    const host = target === 'enemy' ? $('#enemy-portrait') : null;
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'splat ' + (dmg ? 'bad' : 'muted');
    el.textContent = dmg ? '-' + dmg : 'Miss';
    host.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // ------------------------------------------------------------------ bank
  PAGES.bank = function () {
    const st = S();
    const q = ui.bankSearch.toLowerCase();
    const ids = st.bankOrder.filter(id => !q || item(id).name.toLowerCase().includes(q));
    const value = st.bankOrder.reduce((a, id) => a + item(id).sell * G.qty(id), 0);
    if (ui.bankSel && !st.bank[ui.bankSel]) ui.bankSel = null;
    const grid = ids.map(id => `<div class="bslot ${ui.bankSel === id ? 'sel' : ''} ${item(id).rare ? 'rare' : ''}" data-act="bank-sel" data-id="${id}" data-tip="item:${id}">
      ${IC.item(item(id), 42)}<span class="q" data-qty="${id}">${fmtC(G.qty(id))}</span></div>`).join('');
    return `<div class="bank-layout"><div class="panel"><div class="bank-head"><h2 class="page-h" style="margin:0">${IC.glyph('bank', 28)} Bank</h2>
      <span class="muted">${G.bankCount()} / ${st.bankSlots} slots</span><span class="goldtxt">Value: ${fmtC(value)} gold</span><span class="spacer"></span>
      <input type="search" placeholder="Search items" value="${esc(ui.bankSearch)}" data-act="bank-search"></div>
      <div class="bank-grid">${grid || '<div class="muted">Your bank is empty.</div>'}</div></div>
      ${bankItemPanel()}</div>`;
  };
  function bankItemPanel() {
    const id = ui.bankSel;
    if (!id) return `<div class="panel item-panel"><div class="empty center muted" style="padding:30px 0">Select an item to see details.</div></div>`;
    const it = item(id), have = G.qty(id);
    const n = Math.min(Math.max(1, ui.bankSellQty), have);
    let stats = '';
    if (it.type === 'equipment') {
      const lab = { acc: 'Accuracy bonus', str: 'Strength bonus', def: 'Defence bonus' };
      stats = `<div class="statlist">${Object.entries(it.stats).map(([k, v]) => `<span>${lab[k]}</span><b>+${v}</b>`).join('')}
        ${it.speed ? `<span>Attack speed</span><b>${secs(it.speed)}</b>` : ''}<span>Slot</span><b style="text-transform:capitalize">${it.slot}${it.twoHanded ? ' (2H)' : ''}</b>
        ${Object.entries(it.req || {}).map(([k, v]) => `<span>Requires</span><b class="${lvl(k) >= v ? 'good' : 'bad'}">${D.SKILL[k].name} ${v}</b>`).join('')}</div>`;
    }
    if (it.type === 'food') stats = `<div class="statlist"><span>Heals</span><b class="good">${it.heal} HP</b></div>`;
    const acts = [];
    if (it.type === 'equipment') acts.push(`<button class="btn btn-blue" data-act="equip" data-id="${id}">Equip</button>`);
    if (it.type === 'food') {
      acts.push(`<button class="btn btn-blue" data-act="set-food" data-id="${id}">${S().food === id ? 'Selected as combat food' : 'Use as combat food'}</button>`);
      acts.push(`<button class="btn btn-green" data-act="eat-item" data-id="${id}">Eat one</button>`);
    }
    if (it.type === 'open') {
      acts.push(`<button class="btn btn-gold" data-act="open-item" data-id="${id}" data-n="1">Open one</button>`);
      if (have > 1) acts.push(`<button class="btn btn-gold" data-act="open-item" data-id="${id}" data-n="${have}">Open all (${fmt(have)})</button>`);
    }
    return `<div class="panel item-panel"><div class="top">${IC.item(it, 64)}<div><div class="nm">${it.name}</div><div class="muted">In bank: <span data-qty="${id}">${fmt(have)}</span></div>
      <div class="goldtxt">${IC.glyph('shop', 12).replace('class="ico"', 'class="ico" style="display:inline-block"')} ${fmt(it.sell)} each</div></div></div>
      <div class="desc">${esc(it.desc || '')}</div>${stats}
      <div class="actions">${acts.join('')}</div>
      ${it.sell > 0 ? `<div class="io-title">Sell</div>
      <input type="range" min="1" max="${have}" value="${n}" data-act="sell-qty"><div class="row"><span>Sell <b id="sell-n">${fmt(n)}</b></span><span class="spacer"></span><span class="goldtxt" id="sell-g">${fmt(n * it.sell)} gold</span></div>
      <div class="row" style="margin-top:8px"><button class="btn btn-red" style="flex:1" data-act="sell" data-id="${id}">Sell</button><button class="btn" data-act="sell-all" data-id="${id}">Sell all</button></div>` : ''}</div>`;
  }

  // ------------------------------------------------------------------ shop
  PAGES.shop = function () {
    const st = S();
    const coin = IC.glyph('shop', 16);
    const toolCols = ['#c27a3a', '#8e98a3', '#b9c3cf', '#3a6fd6', '#2fbf9a', '#c56cf0'];
    const tools = Object.entries(D.TOOLS).map(([k, t]) => {
      const cur = st.tools[k], next = D.TOOL_TIERS[cur + 1];
      const sk = D.SKILL[t.skill];
      if (!next) return `<div class="panel shop-card">${IC.item({ icon: t.icon, c1: toolCols[cur] }, 52)}<div><div class="t">${D.TOOL_TIERS[cur].name} ${t.name}</div><div class="s">Maximum tier reached.</div></div></div>`;
      const ok = lvl(t.skill) >= next.level;
      return `<div class="panel shop-card">${IC.item({ icon: t.icon, c1: toolCols[cur + 1] }, 52)}<div style="flex:1"><div class="t">${next.name} ${t.name}</div>
        <div class="s">-${Math.round(next.speed * 100)}% ${sk.name} time (current: ${D.TOOL_TIERS[cur].name})</div>
        <div class="s ${ok ? '' : 'orange'}">Requires ${sk.name} ${next.level}</div><div class="cost">${coin}${fmt(next.cost)}</div></div>
        <button class="btn btn-green btn-sm" data-act="buy-tool" data-val="${k}" ${ok && st.gold >= next.cost ? '' : 'disabled'}>Buy</button></div>`;
    }).join('');
    const ae = D.AUTO_EAT[st.autoEat + 1];
    const upgrades = `<div class="panel shop-card">${IC.glyph('bank', 52)}<div style="flex:1"><div class="t">Bank Expansion</div><div class="s">+8 bank slots (now ${st.bankSlots})</div><div class="cost">${coin}${fmt(G.bankSlotCost())}</div></div>
        <button class="btn btn-green btn-sm" data-act="buy-slots" ${st.gold >= G.bankSlotCost() ? '' : 'disabled'}>Buy</button></div>
      ${ae ? `<div class="panel shop-card">${IC.item({ icon: 'meat', c1: '#8a4a2a' }, 52)}<div style="flex:1"><div class="t">${ae.name}</div><div class="s">Automatically eat food in combat when below ${ae.threshold * 100}% HP.</div><div class="cost">${coin}${fmt(ae.cost)}</div></div>
        <button class="btn btn-green btn-sm" data-act="buy-autoeat" ${st.gold >= ae.cost ? '' : 'disabled'}>Buy</button></div>` : ''}`;
    const goods = D.SHOP_GOODS.map(g => `<div class="panel shop-card">${IC.item(item(g.item), 52)}<div style="flex:1"><div class="t" data-tip="item:${g.item}">${item(g.item).name}</div><div class="s">${esc(item(g.item).desc || '')}</div><div class="cost">${coin}${fmt(g.cost)}</div></div>
      <div class="row" style="flex-direction:column;gap:4px"><button class="btn btn-green btn-sm" data-act="buy-good" data-id="${g.item}" data-cost="${g.cost}" data-n="1" ${st.gold >= g.cost ? '' : 'disabled'}>Buy 1</button>
      <button class="btn btn-sm" data-act="buy-good" data-id="${g.item}" data-cost="${g.cost}" data-n="10" ${st.gold >= g.cost * 10 ? '' : 'disabled'}>Buy 10</button></div></div>`).join('');
    return `<h2 class="page-h">${IC.glyph('shop', 28)} Shop <span class="goldtxt" style="font-size:16px">${fmt(st.gold)} gold</span></h2>
      <div class="section-h">Tools</div><div class="grid shop-grid">${tools}</div>
      <div class="section-h">Upgrades</div><div class="grid shop-grid">${upgrades}</div>
      <div class="section-h">Brinwick General Store</div><div class="grid shop-grid">${goods}</div>`;
  };

  // ------------------------------------------------------------------ quests
  PAGES.quests = function () {
    const list = D.QUESTS.map(q => {
      const status = G.questStatus(q);
      const prog = G.questProgress(q);
      const ready = status === 'active' && prog.every(p => p.have >= p.need);
      const r = q.reward;
      const rewards = [];
      if (r.gold) rewards.push(`<span class="goldtxt">${fmt(r.gold)} gold</span>`);
      if (r.xp) for (const k in r.xp) rewards.push(`${fmt(r.xp[k])} ${D.SKILL[k].name} XP`);
      if (r.items) for (const k in r.items) rewards.push(`${r.items[k]} x ${item(k).name}`);
      const btn = status === 'done' ? '<button class="btn" disabled>Completed</button>'
        : status === 'available' ? `<button class="btn btn-blue" data-act="quest-start" data-id="${q.id}">Accept quest</button>`
          : `<button class="btn btn-green" data-act="quest-done" data-id="${q.id}" ${ready ? '' : 'disabled'}>${q.req.deliver ? 'Hand in' : 'Complete'}</button>`;
      return `<div class="panel quest ${status === 'done' ? 'done' : ''}"><div><div class="t">${q.name}</div><div class="g">${q.giver}</div><div class="muted">${q.text}</div>
        <div style="margin-top:8px"><b>Rewards:</b> ${rewards.join(', ')}</div></div>
        <div>${prog.map(p => `<div class="qreq"><span>${p.label}</span><b class="${p.have >= p.need ? 'good' : ''}">${status === 'available' && !p.item ? '-' : fmt(p.have)} / ${fmt(p.need)}</b></div>`).join('')}
        <div style="margin-top:10px">${btn}</div></div></div>`;
    }).join('');
    const done = D.QUESTS.filter(q => G.questStatus(q) === 'done').length;
    return `<h2 class="page-h">${IC.glyph('quests', 28)} Quests <span class="muted" style="font-size:14px">${done} / ${D.QUESTS.length} complete</span></h2><div class="grid">${list}</div>`;
  };

  // ------------------------------------------------------------------ completion
  function completion() {
    const st = S();
    const skills = D.SKILLS.filter(s => s.type !== 'soon');
    const skillPct = skills.reduce((a, s) => a + Math.min(99, lvl(s.id)), 0) / (skills.length * 99);
    const itemIds = Object.keys(D.ITEMS);
    const found = itemIds.filter(id => st.discovered[id]).length;
    let mTot = 0, mHave = 0;
    ['woodcutting', 'mining', 'fishing', 'thieving', 'smithing', 'cooking', 'firemaking'].forEach(sk => {
      const list = D.ACTIONS[sk] || D.PRODUCE[sk] || D.THIEVING;
      list.forEach(a => { mTot += 99; mHave += G.mastery(sk, a.id); });
    });
    const quests = D.QUESTS.filter(q => G.questStatus(q) === 'done').length;
    const mons = Object.keys(D.MONSTERS), killed = mons.filter(m => st.kills[m]).length;
    const parts = [
      { name: 'Skill levels', v: skillPct, txt: `${skills.reduce((a, s) => a + lvl(s.id), 0)} / ${skills.length * 99}` },
      { name: 'Items discovered', v: found / itemIds.length, txt: `${found} / ${itemIds.length}` },
      { name: 'Mastery', v: mHave / mTot, txt: `${fmt(mHave)} / ${fmt(mTot)}` },
      { name: 'Monsters defeated', v: killed / mons.length, txt: `${killed} / ${mons.length}` },
      { name: 'Quests', v: quests / D.QUESTS.length, txt: `${quests} / ${D.QUESTS.length}` },
    ];
    return { parts, total: parts.reduce((a, p) => a + p.v, 0) / parts.length };
  }
  PAGES.completion = function () {
    const c = completion(), st = S();
    const items = Object.values(D.ITEMS).map(it => st.discovered[it.id]
      ? `<div class="bslot ${it.rare ? 'rare' : ''}" data-tip="item:${it.id}">${IC.item(it, 42)}</div>`
      : `<div class="bslot" data-tip="text:Undiscovered item" style="opacity:.6">${IC.item(it, 42).replace(/fill="#[0-9a-f]{3,6}"/gi, 'fill="#0d0e10"').replace(/stroke="#[0-9a-f]{3,6}"/gi, 'stroke="#0d0e10"')}</div>`).join('');
    return `<h2 class="page-h">${IC.glyph('completion', 28)} Completion</h2>
      <div class="grid stat-grid"><div class="panel stat-card center"><div class="muted">Overall completion</div><div class="big-num">${pct(c.total * 100)}</div><div class="bar gold thick"><i style="width:${c.total * 100}%"></i></div></div>
      <div class="panel stat-card">${c.parts.map(p => `<div style="margin-bottom:8px"><div class="kv"><span>${p.name}</span><b>${p.txt}</b></div><div class="bar gold thin" style="margin-top:3px"><i style="width:${p.v * 100}%"></i></div></div>`).join('')}</div></div>
      <div class="section-h">Item log</div><div class="panel"><div class="bank-grid">${items}</div></div>`;
  };

  // ------------------------------------------------------------------ unlocks
  function unlocksFor(skillId) {
    const sk = D.SKILL[skillId];
    const out = [];
    if (sk.type === 'gather') D.ACTIONS[skillId].forEach(a => out.push({ level: a.level, text: a.name, icon: IC.item(item(a.output), 24) }));
    if (sk.type === 'produce') D.PRODUCE[skillId].forEach(a => out.push({ level: a.level, text: a.name, icon: a.output ? IC.item(item(a.output), 24) : IC.item(item(Object.keys(a.inputs)[0]), 24) }));
    if (sk.type === 'thieving') D.THIEVING.forEach(a => out.push({ level: a.level, text: 'Pickpocket ' + a.name, icon: IC.npc({ color: a.color, size: 24 }) }));
    if (sk.tool) D.TOOL_TIERS.slice(1).forEach(t => out.push({ level: t.level, text: `${t.name} ${D.TOOLS[sk.tool].name} in the Shop`, icon: IC.item({ icon: D.TOOLS[sk.tool].icon, c1: '#aaa' }, 24) }));
    if (skillId === 'attack' || skillId === 'defence') D.TIERS.forEach(t => out.push({ level: t.eq, text: `Equip ${t.name} ${skillId === 'attack' ? 'weapons' : 'armour'}`, icon: IC.item(item(t.id + (skillId === 'attack' ? '_sword' : '_body')), 24) }));
    if (skillId === 'hitpoints') out.push({ level: 10, text: 'Start with 100 HP; every level adds 10 HP', icon: IC.glyph('hitpoints', 24) });
    if (skillId === 'strength') out.push({ level: 25, text: 'Wear the Band of Embers', icon: IC.item(item('band_of_embers'), 24) });
    return out.sort((a, b) => a.level - b.level);
  }
  PAGES.unlocks = function () {
    const sid = ui.lastSkill;
    const tabs = D.SKILLS.filter(s => s.type !== 'soon').map(s => `<button class="btn btn-sm ${s.id === sid ? 'btn-green' : ''}" data-act="unlock-skill" data-val="${s.id}">${s.name}</button>`).join('');
    const rows = unlocksFor(sid).map(u => `<div class="unlock-row ${lvl(sid) >= u.level ? 'got' : ''}"><span class="lv">Level ${u.level}</span>${u.icon}<span>${u.text}</span><span class="spacer"></span>${lvl(sid) >= u.level ? '<span class="good">Unlocked</span>' : '<span class="dim">Locked</span>'}</div>`).join('');
    return `<h2 class="page-h">${IC.glyph('unlocks', 28)} Unlocks</h2><div class="row wrap" style="margin-bottom:12px">${tabs}</div>
      <div class="panel" style="max-width:760px">${rows || '<div class="muted" style="padding:14px">Nothing to unlock here yet.</div>'}</div>`;
  };

  // ------------------------------------------------------------------ mastery
  PAGES.mastery = function () {
    const mastSkills = ['woodcutting', 'fishing', 'firemaking', 'cooking', 'mining', 'smithing', 'thieving'];
    let sid = ui.masterySkill || (mastSkills.includes(ui.lastSkill) ? ui.lastSkill : 'woodcutting');
    const tabs = mastSkills.map(s => `<button class="btn btn-sm ${s === sid ? 'btn-green' : ''}" data-act="mastery-skill" data-val="${s}">${D.SKILL[s].name}</button>`).join('');
    const sk = D.SKILL[sid];
    const list = sk.type === 'gather' ? D.ACTIONS[sid] : sk.type === 'produce' ? D.PRODUCE[sid] : D.THIEVING;
    const bonusTxt = sk.type === 'gather' ? 'Each mastery level: +0.2% chance to double items, -0.1% action time.'
      : sk.type === 'produce' ? 'Each mastery level: +0.2% chance to preserve resources, -0.1% action time.'
        : 'Each mastery level: +0.1% success chance, +0.15% chance to double gold, -0.1% action time.';
    const rows = list.filter(a => lvl(sid) >= a.level).map(a => {
      const m = S().skills[sid].mastery[a.id] || 0, l = G.masteryLevel(m);
      const lo = G.masteryXpFor(l), hi = G.masteryXpFor(Math.min(99, l + 1));
      const frac = l >= 99 ? 1 : (m - lo) / (hi - lo);
      return `<tr><td style="width:40px">${a.output ? IC.item(item(a.output), 32) : a.inputs ? IC.item(item(Object.keys(a.inputs)[0]), 32) : IC.npc({ color: a.color, size: 32 })}</td>
        <td>${a.name}</td><td style="width:90px"><b>${l}</b> / 99</td><td style="width:40%"><div class="bar gold"><i style="width:${frac * 100}%"></i></div><div class="dim" style="font-size:11px">${fmt(m)} / ${fmt(hi)} XP</div></td></tr>`;
    }).join('');
    return `<h2 class="page-h">${IC.glyph('mastery', 28)} Mastery</h2><div class="row wrap" style="margin-bottom:12px">${tabs}</div>
      <div class="panel" style="padding:14px"><h3>${sk.name} mastery</h3><p class="muted" style="margin-top:0">${bonusTxt} Mastery XP is earned on every action you complete.</p>
      <table class="mastery-table">${rows || '<tr><td class="muted">Unlock an action to start earning mastery.</td></tr>'}</table></div>`;
  };

  // ------------------------------------------------------------------ statistics
  PAGES.statistics = function () {
    const st = S(), s = st.stats;
    const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
    const general = [kv('Time played', fmtTime(s.time)), kv('Gold earned', fmt(s.gold)), kv('Current gold', fmt(st.gold)), kv('Items discovered', `${Object.keys(st.discovered).length} / ${Object.keys(D.ITEMS).length}`), kv('Items crafted', fmt(s.crafted)), kv('Logs burned', fmt(s.burned)), kv('Food eaten', fmt(s.eaten))].join('');
    const combat = [kv('Monsters defeated', fmt(s.kills)), kv('Deaths', fmt(s.deaths)), kv('Damage dealt', fmt(s.dmgDealt)), kv('Damage taken', fmt(s.dmgTaken)), kv('Gold stolen', fmt(s.stolen)), kv('Failed pickpockets', fmt(s.failed))].join('');
    const skills = D.SKILLS.filter(x => x.type !== 'soon').map(x => kv(x.name, `Lv ${lvl(x.id)} &middot; ${fmt(st.skills[x.id].xp)} XP${s.actions[x.id] ? ` &middot; ${fmt(s.actions[x.id])} actions` : ''}`)).join('');
    const kills = Object.entries(st.kills).map(([k, v]) => kv(D.MONSTERS[k].name, fmt(v))).join('') || '<div class="muted">No kills yet.</div>';
    return `<h2 class="page-h">${IC.glyph('statistics', 28)} Statistics</h2><div class="grid stat-grid">
      <div class="panel stat-card"><h3>General</h3>${general}</div><div class="panel stat-card"><h3>Combat & Thieving</h3>${combat}</div>
      <div class="panel stat-card"><h3>Skills</h3>${skills}</div><div class="panel stat-card"><h3>Kill log</h3>${kills}</div></div>`;
  };

  // ------------------------------------------------------------------ guide
  PAGES.guide = function () {
    return `<div class="panel guide"><h2 class="page-h">${IC.glyph('guide', 28)} Guide to Velmor</h2>
      ${D.LORE.map(p => `<p>${p}</p>`).join('')}
      <h3>How to play</h3>
      <p>Pick a skill from the left sidebar and start an action. Only one action runs at a time, and it keeps running while you do other things in the game, while the tab is closed (up to 24 hours of offline progress) and while you sleep.</p>
      <h3>Gathering</h3><p><b>Woodcutting</b>, <b>Mining</b> and <b>Fishing</b> collect raw materials. Better tools from the Shop make every action faster. Rare finds include Amberdrop Resin, rough gems and Sunken Chests.</p>
      <h3>Production</h3><p><b>Smithing</b> smelts ores into bars and forges bars into weapons and armour. <b>Cooking</b> turns raw fish and meat into food for combat. <b>Firemaking</b> burns logs for fast XP and the occasional Ember Shard.</p>
      <h3>Thieving</h3><p>Pickpocket the folk of Velmor for gold and loot. Failing stuns you for 3 seconds.</p>
      <h3>Combat</h3><p>Choose an area and a monster. Your style decides whether you train Attack (accuracy), Strength (max hit) or Defence (evasion and damage reduction). Hitpoints always trains. Bring food and buy Auto Eat so you survive while idle. Monsters in the Cindercrag and Saltmarsh drop Warden's Sigils, which let you challenge the boss Varkhul at the Hollow Throne.</p>
      <h3>Mastery</h3><p>Every action you repeat earns its own mastery XP. Higher mastery makes the action faster and grants bonus items or preserved materials.</p>
      <h3>Saving</h3><p>The game saves to your browser automatically every 10 seconds. Use the menu (top right) to export or import your save.</p>
      <h3>Coming soon</h3><p>Ranged, Arcana, Slayer, Farming, Fletching, Crafting, Alchemy and Exploration are planned for future updates, together with achievements and more bosses.</p></div>`;
  };

  // ------------------------------------------------------------------ settings
  PAGES.settings = function () {
    return `<div class="panel guide"><h2 class="page-h">${IC.glyph('settings', 28)} Settings & Save</h2>
      <p>Your progress is saved in this browser. Export it to keep a backup or move it to another device.</p>
      <div class="row wrap"><button class="btn btn-green" data-act="save-now">Save now</button><button class="btn btn-blue" data-act="export">Export save</button>
      <button class="btn" data-act="import">Import save</button><button class="btn btn-red" data-act="reset">Hard reset</button></div>
      <h3>About</h3><p class="muted">Velmor Idle v${D.VERSION}. An original idle RPG. All names, art and lore are original to this game.</p></div>`;
  };

  // ------------------------------------------------------------------ coming soon
  PAGES.soon = function () {
    const sk = D.SKILL[ui.page];
    return `<div class="panel soon-box">${skillIcon(sk.id, 80)}<h2>${sk.name}</h2><p>${sk.soon}</p><p class="muted">This skill is planned for a future update of Velmor Idle.</p></div>`;
  };

  // ------------------------------------------------------------------ bottom bar
  function renderBottom() {
    const st = S(), a = st.action;
    let html = '';
    if (!a) {
      html = `<div class="seg muted">${IC.glyph('clock', 18)} Idle - choose a skill to start an action</div>`;
    } else if (a.skill === 'combat') {
      const m = D.MONSTERS[a.id];
      html = `<div class="seg">${IC.glyph('combat', 18)} <b>Combat</b></div><div class="seg muted">${esc(m.name)}</div><div class="sep"></div>
        <div class="seg">${skillIcon(st.style, 18)} Level <b id="bb-lvl"></b></div><div class="seg lvlbar"><div class="bar" style="width:100%"><i id="bb-bar"></i></div></div>
        <div class="seg hide-sm"><span id="bb-left"></span></div>`;
    } else {
      const sk = D.SKILL[a.skill], act = G.findAction(a.skill, a.id);
      html = `<div class="seg">${skillIcon(a.skill, 18)} <b>${sk.name}</b></div><div class="seg muted">${esc(act.name)}</div><div class="sep"></div>
        <div class="seg">Level <b id="bb-lvl"></b></div><div class="seg lvlbar"><div class="bar" style="width:100%"><i id="bb-bar"></i></div></div>
        <div class="seg hide-sm"><span id="bb-left"></span></div><div class="seg hide-sm"><b id="bb-rate"></b> XP/hr</div>`;
    }
    html += `<div class="sep hide-sm"></div><div class="seg gold">${IC.glyph('shop', 18)} <span id="bb-gold"></span></div>
      <div class="seg hpseg hide-sm">${IC.glyph('hitpoints', 18)}<div class="bar red" style="flex:1"><i id="bb-hp"></i></div></div>
      <div class="spacer"></div>${a ? '<button class="btn btn-red btn-sm" data-act="stop">Stop</button>' : ''}`;
    $('#bottombar').innerHTML = html;
  }
  function updateBottom() {
    const st = S(), a = st.action;
    const g = $('#bb-gold'); if (g) g.textContent = fmt(st.gold);
    const hp = $('#bb-hp'); if (hp) hp.style.width = (st.hp / G.maxHp() * 100) + '%';
    if (!a) return;
    const skill = a.skill === 'combat' ? st.style : a.skill;
    const p = skillProgress(skill);
    const l = $('#bb-lvl'); if (l) l.textContent = p.l;
    const b = $('#bb-bar'); if (b) b.style.width = (p.frac * 100) + '%';
    let rate = 0;
    if (a.skill !== 'combat') {
      const act = G.findAction(a.skill, a.id);
      rate = act.xp * 3600000 / G.interval(a.skill, act);
      const r = $('#bb-rate'); if (r) r.textContent = fmt(rate);
    } else rate = ui.combatRate || 0;
    const left = $('#bb-left');
    if (left) left.textContent = p.l >= 99 ? 'Max level' : rate > 0 ? `${fmtTime((p.next - p.xp) / rate * 3600000)} left to Level ${p.l + 1}` : '';
  }

  // ------------------------------------------------------------------ update loop
  function update() {
    const st = S();
    // progress bars
    $$('[data-prog]').forEach(el => {
      const [skill, id] = el.getAttribute('data-prog').split(':');
      let w = 0;
      if (st.action && st.action.skill === skill && st.action.id === id) {
        const a = G.findAction(skill, id);
        w = Math.min(100, st.action.progress / G.interval(skill, a) * 100);
      }
      el.style.width = w + '%';
    });
    $$('[data-qty]').forEach(el => {
      const id = el.getAttribute('data-qty'), q = G.qty(id);
      const need = el.getAttribute('data-need');
      el.textContent = el.closest('.bslot,.rcard') ? fmtC(q) : fmt(q);
      if (need) el.className = q >= +need ? 'good' : 'bad';
    });
    const tg = $('#tb-gold'); if (tg) tg.textContent = fmtC(st.gold);
    const tb = $('#tb-bank'); if (tb) tb.textContent = `${G.bankCount()} / ${st.bankSlots}`;
    const stun = $('#stun-txt'); if (stun) stun.textContent = st.stun > 0 ? `Stunned! ${fmtTime(st.stun)}` : '';
    updateCurrentSkill();
    updateSide();
    updateBottom();
    updateCombat();
  }

  // ------------------------------------------------------------------ toasts
  const toastMap = {};
  function toast(html, cls, key, ttl) {
    const box = $('#toasts');
    if (key && toastMap[key] && toastMap[key].el.isConnected) {
      const e = toastMap[key];
      e.update(); clearTimeout(e.t);
      e.t = setTimeout(e.kill, ttl || 3000);
      return e.el;
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (cls || '');
    el.innerHTML = html;
    box.appendChild(el);
    while (box.children.length > 6) box.firstChild.remove();
    const kill = () => {
      el.classList.add('out'); setTimeout(() => el.remove(), 300);
      if (key && toastMap[key] && toastMap[key].el === el) delete toastMap[key];
    };
    const t = setTimeout(kill, ttl || 3000);
    if (key) toastMap[key] = { el, t, kill, update: () => {} };
    return el;
  }
  function lootToast(id, n) {
    const it = item(id), key = 'loot:' + id;
    if (toastMap[key] && toastMap[key].el.isConnected) {
      const e = toastMap[key];
      e.n += n;
      e.update = () => { e.el.querySelector('.a').innerHTML = `<span class="good">+${fmt(e.n)}</span> ${esc(it.name)}`; e.el.querySelector('.b').textContent = `${fmt(G.qty(id))} in Bank`; };
      toast('', '', key);
      return;
    }
    toast(`${IC.item(it, 28)}<div><div class="a"><span class="good">+${fmt(n)}</span> ${esc(it.name)}</div><div class="b">${fmt(G.qty(id))} in Bank</div></div>`, '', key);
    toastMap[key].n = n;
  }

  // ------------------------------------------------------------------ modal
  function modal(html) {
    $('#modal-root').innerHTML = `<div class="modal-back" data-act="modal-close-bg"><div class="panel modal">${html}</div></div>`;
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  function offlineModal(r) {
    const items = Object.entries(r.items).filter(([, n]) => n > 0).map(([k, n]) => slot(k, '+' + fmtC(n))).join('');
    const used = Object.entries(r.items).filter(([, n]) => n < 0).map(([k, n]) => slot(k, fmtC(n))).join('');
    const xp = Object.entries(r.xp).map(([k, v]) => `<div class="kv"><span class="row">${skillIcon(k, 18)} ${D.SKILL[k].name}</span><b>+${fmt(v)} XP</b></div>`).join('');
    const sk = r.action.skill === 'combat' ? 'Combat' : D.SKILL[r.action.skill].name;
    modal(`<h2>Welcome back</h2><p class="center muted">You were away for <b>${fmtTime(r.elapsed)}</b> while training <b>${sk}</b>.${r.stopped ? ' Your action stopped partway through.' : ''}</p>
      <div class="stat-card">${xp}${r.gold ? `<div class="kv"><span>Gold</span><b class="goldtxt">${r.gold > 0 ? '+' : ''}${fmt(r.gold)}</b></div>` : ''}
      ${r.kills ? `<div class="kv"><span>Monsters defeated</span><b>${fmt(r.kills)}</b></div>` : ''}${r.deaths ? `<div class="kv"><span>Deaths</span><b class="bad">${r.deaths}</b></div>` : ''}</div>
      ${items ? `<div class="io-title">Gained</div><div class="offline-items">${items}</div>` : ''}${used ? `<div class="io-title">Used</div><div class="offline-items">${used}</div>` : ''}
      <div class="foot"><button class="btn btn-green" data-act="modal-close">Continue</button></div>`);
  }

  // ------------------------------------------------------------------ tooltip
  function tipHtml(spec) {
    const i = spec.indexOf(':'), type = spec.slice(0, i), val = spec.slice(i + 1);
    if (type === 'text') return esc(val).replace(/&amp;/g, '&');
    if (type === 'item') {
      const it = item(val); if (!it) return '';
      let s = `<b>${esc(it.name)}</b><div class="muted">${esc(it.desc || '')}</div>`;
      if (it.heal) s += `<div class="good">Heals ${it.heal} HP</div>`;
      if (it.stats) s += `<div>${Object.entries(it.stats).map(([k, v]) => `+${v} ${{ acc: 'Accuracy', str: 'Strength', def: 'Defence' }[k]}`).join(', ')}</div>`;
      s += `<div class="goldtxt">Sells for ${fmt(it.sell)}</div><div class="dim">In bank: ${fmt(G.qty(val))}</div>`;
      return s;
    }
    if (type === 'skill') {
      const p = skillProgress(val);
      return `<b>${D.SKILL[val].name}</b><div>Level ${p.l} / 99</div><div class="muted">${fmt(p.xp)} / ${fmt(p.next)} XP</div>`;
    }
    return '';
  }
  function bindTooltip() {
    const tip = $('#tooltip');
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('[data-tip]');
      if (!t) { tip.style.display = 'none'; return; }
      tip.innerHTML = tipHtml(t.getAttribute('data-tip'));
      tip.style.display = tip.innerHTML ? 'block' : 'none';
    });
    document.addEventListener('mousemove', e => {
      if (tip.style.display !== 'block') return;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let x = e.clientX + 14, y = e.clientY + 14;
      if (x + w > innerWidth - 4) x = e.clientX - w - 10;
      if (y + h > innerHeight - 4) y = e.clientY - h - 10;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
  }

  // ------------------------------------------------------------------ actions (event delegation)
  const ACT = {
    nav: el => nav(el.dataset.page),
    'toggle-side': () => $('#app').classList.toggle('side-open'),
    filter: el => { ui.filter[el.dataset.skill] = el.dataset.val; render(); },
    gather: el => { G.startAction(el.dataset.skill, el.dataset.id); render(); },
    stop: () => { G.stopAction(); render(); },
    cat: el => { ui.cat[el.dataset.skill] = el.dataset.val; const r = D.PRODUCE[el.dataset.skill].find(x => x.cat === el.dataset.val); ui.sel[el.dataset.skill] = r.id; render(); },
    'select-recipe': el => { ui.sel[el.dataset.skill] = el.dataset.id; render(); },
    fight: el => { C.start(el.dataset.area, el.dataset.id); render(); },
    flee: () => { C.flee(); render(); },
    area: el => { ui.openArea = ui.openArea === el.dataset.val ? null : el.dataset.val; render(); },
    style: el => { S().style = el.dataset.val; ui.lastSkill = el.dataset.val; render(); },
    eat: () => { if (!G.eat()) toast('Nothing to eat or already at full health.', 'err'); },
    unequip: el => { G.unequip(el.dataset.val); render(); },
    'bank-sel': el => { ui.bankSel = el.dataset.id; ui.bankSellQty = 1; render(); },
    equip: el => { G.equip(el.dataset.id); render(); },
    'set-food': el => { S().food = el.dataset.id; render(); },
    'eat-item': el => { const prev = S().food; S().food = el.dataset.id; if (!G.eat()) toast('You are already at full health.', 'err'); S().food = prev || el.dataset.id; render(); },
    'open-item': el => { G.openItem(el.dataset.id, +el.dataset.n); render(); },
    sell: el => { G.sell(el.dataset.id, ui.bankSellQty); ui.bankSellQty = 1; render(); },
    'sell-all': el => { G.sell(el.dataset.id, G.qty(el.dataset.id)); render(); },
    'buy-tool': el => { G.buyTool(el.dataset.val); render(); },
    'buy-slots': () => { G.buyBankSlots(); render(); },
    'buy-autoeat': () => { G.buyAutoEat(); render(); },
    'buy-good': el => { G.buyGood(el.dataset.id, +el.dataset.cost, +el.dataset.n); render(); },
    'quest-start': el => { G.startQuest(el.dataset.id); render(); },
    'quest-done': el => { G.completeQuest(el.dataset.id); render(); },
    'unlock-skill': el => { ui.lastSkill = el.dataset.val; render(); },
    'mastery-skill': el => { ui.masterySkill = el.dataset.val; render(); },
    'save-now': () => { G.save(); toast('Game saved.', 'lvl'); },
    export: () => modal(`<h2>Export save</h2><p class="muted center">Copy this text somewhere safe.</p><textarea readonly>${G.exportSave()}</textarea><div class="foot"><button class="btn btn-green" data-act="modal-close">Done</button></div>`),
    import: () => modal(`<h2>Import save</h2><p class="muted center">Paste a save exported from Velmor Idle. This replaces your current progress.</p><textarea id="import-box"></textarea><div class="foot"><button class="btn" data-act="modal-close">Cancel</button><button class="btn btn-green" data-act="import-go">Import</button></div>`),
    'import-go': () => { try { G.importSave($('#import-box').value); closeModal(); ui.page = S().page || 'woodcutting'; render(); toast('Save imported.', 'lvl'); } catch (e) { toast('That save could not be read.', 'err'); } },
    reset: () => modal(`<h2>Hard reset?</h2><p class="center">This deletes all progress in this browser. It cannot be undone.</p><div class="foot"><button class="btn" data-act="modal-close">Cancel</button><button class="btn btn-red" data-act="reset-go">Delete everything</button></div>`),
    'reset-go': () => { G.reset(); closeModal(); ui.page = 'woodcutting'; ui.lastSkill = 'woodcutting'; render(); },
    'modal-close': () => closeModal(),
    'modal-close-bg': (el, e) => { if (e.target === el) closeModal(); },
  };
  function bindEvents() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
      const fn = ACT[el.dataset.act];
      if (fn) { fn(el, e); }
    });
    document.addEventListener('change', e => {
      const el = e.target;
      if (el.dataset.act === 'food') { S().food = el.value || null; render(); }
    });
    document.addEventListener('input', e => {
      const el = e.target;
      if (el.dataset.act === 'bank-search') {
        ui.bankSearch = el.value;
        const pos = el.selectionStart;
        render();
        const ni = $('[data-act="bank-search"]'); if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      }
      if (el.dataset.act === 'sell-qty') {
        ui.bankSellQty = +el.value;
        const it = item(ui.bankSel);
        $('#sell-n').textContent = fmt(ui.bankSellQty);
        $('#sell-g').textContent = fmt(ui.bankSellQty * it.sell) + ' gold';
      }
    });
  }

  // ------------------------------------------------------------------ game events
  function bindGame() {
    G.on('loot', (id, n) => { lootToast(id, n); });
    G.on('discover', () => { ui.bankDirty = true; });
    G.on('bank', () => { ui.bankDirty = true; });
    G.on('bankfull', id => toast(`${IC.item(item(id), 28)}<div><div class="a bad">Bank full</div><div class="b">${esc(item(id).name)} was lost</div></div>`, 'err', 'bankfull'));
    G.on('levelup', (skill, l) => {
      toast(`${skillIcon(skill, 28)}<div><div class="a">${D.SKILL[skill].name} level <b class="goldtxt">${l}</b></div><div class="b">Level up!</div></div>`, 'lvl', null, 5000);
      ui.dirty = true;
    });
    G.on('mastery', (skill, id, l) => { if (l % 10 === 0) toast(`${IC.glyph('mastery', 28)}<div><div class="a">Mastery ${l}</div><div class="b">${esc(G.findAction(skill, id).name)}</div></div>`, 'lvl'); ui.dirty = true; });
    G.on('action', (a, reason) => {
      ui.dirty = true;
      if (reason === 'death') toast(`${IC.glyph('skull', 28)}<div><div class="a bad">You were defeated</div><div class="b">You wake up in Brinwick with full health.</div></div>`, 'err', null, 6000);
    });
    G.on('error', msg => toast(`<div class="a bad">${esc(msg)}</div>`, 'err', 'err:' + msg));
    G.on('stunned', t => toast(`${IC.npc({ color: t.color, size: 28 })}<div><div class="a bad">Caught!</div><div class="b">Stunned for 3s</div></div>`, 'err', 'stun'));
    G.on('gold', n => { if (n > 0 && S().action && S().action.skill === 'thieving') { /* shown via loot-like toast */ goldToast(n); } else if (n > 0 && S().action && S().action.skill === 'combat') goldToast(n); });
    G.on('quest', (q, s) => { toast(`${IC.glyph('quests', 28)}<div><div class="a">${s === 'done' ? 'Quest complete' : 'Quest accepted'}</div><div class="b">${esc(q.name)}</div></div>`, 'lvl', null, 5000); });
    G.on('bought', name => toast(`${IC.glyph('shop', 28)}<div><div class="a">Purchased</div><div class="b">${esc(name)}</div></div>`, 'lvl'));
    G.on('opened', (id, n, gold) => { if (gold) toast(`${IC.glyph('shop', 28)}<div><div class="a goldtxt">+${fmt(gold)} gold</div><div class="b">from ${n} x ${esc(item(id).name)}</div></div>`, 'lvl'); });
    G.on('hit', (who, dmg) => splat(who, dmg));
    G.on('equip', () => { ui.dirty = true; });
    G.on('kill', () => { if (ui.page === 'combat' || D.SKILL[ui.page]?.type === 'combat') { /* kills update live */ } });
    G.on('offline', r => { offlineModal(r); });
    // combat xp/hr tracker
    let xpWindow = [];
    G.on('xp', (skill, amt) => {
      const st = S();
      if (!st.action || st.action.skill !== 'combat' || skill !== st.style) return;
      const now = performance.now();
      xpWindow.push([now, amt]);
      xpWindow = xpWindow.filter(x => now - x[0] < 60000);
      const span = Math.max(5000, now - xpWindow[0][0]);
      ui.combatRate = xpWindow.reduce((a, x) => a + x[1], 0) / span * 3600000;
    });
  }
  let goldAcc = 0;
  function goldToast(n) {
    const key = 'gold';
    goldAcc = toastMap[key] && toastMap[key].el.isConnected ? goldAcc + n : n;
    if (toastMap[key] && toastMap[key].el.isConnected) {
      toastMap[key].update = () => { toastMap[key].el.querySelector('.a').innerHTML = `<span class="goldtxt">+${fmt(goldAcc)} gold</span>`; };
      toast('', '', key);
    } else toast(`${IC.glyph('shop', 28)}<div><div class="a"><span class="goldtxt">+${fmt(n)} gold</span></div><div class="b">Coins</div></div>`, '', key);
  }

  function frame() {
    if (ui.dirty) render();
    else if (ui.bankDirty) {
      ui.bankDirty = false;
      if (ui.page === 'bank') {
        // re-render only when the set of items changed (keeps clicks stable)
        const n = $$('.bank-grid .bslot').length;
        if (n !== S().bankOrder.length && !ui.bankSearch) render();
      }
      const sel = $('select[data-act="food"]');
      if (sel && +sel.dataset.count !== S().bankOrder.filter(id => item(id).type === 'food').length) render();
    }
    update();
  }
  function clock() {
    const c = $('#clock');
    if (c) c.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  window.UI = { ui, render, nav, update, frame, bindEvents, bindGame, bindTooltip, toast, clock, offlineModal, fmt, fmtTime };
})();
