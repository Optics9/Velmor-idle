/* Velmor Idle - non-skill pages: combat, slayer, bank, equipment, shop, collection log,
 * achievements, completion, statistics, guide, settings and the offline summary. */
(function () {
  'use strict';
  const { $, esc, fmt, fmtTime, pct, chanceTxt, ico, glyph, iname, islot, bar, modsText, ACT } = UI;
  const P = UI.pages;

  // item index: where each item comes from and where it is used (built once)
  let INDEX = null;
  function index() {
    if (INDEX) return INDEX;
    INDEX = { from: {}, uses: {} };
    const add = (t, id, v) => { (t[id] = t[id] || []).push(v); };
    for (const s in R.actions) R.actions[s].forEach(a => {
      const src = `${R.skills[s].name}: ${a.name}`;
      for (const k in (a.inputs || {})) add(INDEX.uses, k, src);
      (a.outputs || []).forEach(o => add(INDEX.from, o.item, src));
      (a.table || []).concat(a.loot || [], a.extra || [], a.rare || []).forEach(o => add(INDEX.from, o.item, src));
    });
    for (const m in R.monsters) R.monsters[m].drops.forEach(d => add(INDEX.from, d.item, 'Combat: ' + R.monsters[m].name));
    R.farming.plots.forEach(p => p.crops.forEach(c => { add(INDEX.from, c.crop, 'Farming: ' + iname(c.seed)); add(INDEX.uses, c.seed, 'Farming: ' + p.name); }));
    for (const s in R.upgrades) R.upgrades[s].forEach(u => { for (const k in (u.costs.items || {})) add(INDEX.uses, k, `${R.skills[s].name}: ${u.name}`); });
    R.itemList.forEach(it => { if (it.open && it.open.table) it.open.table.forEach(e => add(INDEX.from, e.item, 'Open ' + it.name)); });
    R.spells.forEach(sp => { for (const r in sp.runes) add(INDEX.uses, r, 'Spell: ' + sp.name); });
    R.shopItems.forEach(([id]) => add(INDEX.from, id, 'Shop'));
    return INDEX;
  }
  UI.itemIndex = index;

  // ============================================================= COMBAT
  const STYLE_SUBS = { melee: [['accurate', 'Accurate'], ['aggressive', 'Aggressive'], ['defensive', 'Defensive'], ['controlled', 'Controlled']], ranged: [['accurate', 'Accurate'], ['rapid', 'Rapid'], ['longrange', 'Longrange']], magic: [['standard', 'Standard'], ['defensive', 'Defensive']] };
  function monsterDrops(m) {
    let h = `<table class="drop-table">`;
    if (m.bones) h += `<tr><td><div class="row">${ico(m.bones, 22)}${esc(iname(m.bones))}</div></td><td class="r">${m.bonesQty || 1} · Always</td></tr>`;
    if (m.gold && m.gold[1]) h += `<tr><td><div class="row">${glyph('gold', 22)}Gold</div></td><td class="r">${fmt(m.gold[0])}-${fmt(m.gold[1])}</td></tr>`;
    m.drops.forEach(d => { const un = !G.S.found[d.item] && R.items[d.item] && R.items[d.item].rare; h += `<tr><td><div class="row" data-item="${d.item}" ${un ? 'class="unfound"' : ''}>${un ? `<span style="filter:brightness(0)">${ico(d.item, 22)}</span>???` : ico(d.item, 22) + esc(iname(d.item))}</div></td><td class="r">${d.qty[0]}${d.qty[1] !== d.qty[0] ? '-' + d.qty[1] : ''} · ${chanceTxt(d.chance)}</td></tr>`; });
    return h + '</table>';
  }
  P.combat = {
    render() {
      const S = G.S, A = S.active && S.active.type === 'combat' ? S.active : null, ps = G.playerStats();
      const t = S.combat.slayerTask;
      let top = `<div class="combat-top"><div class="panel slayer-box">${glyph('slayer', 26)}${t ? `<div>Slayer task: <b>${esc(R.monsters[t.monster].name)}</b> · ${t.left} / ${t.total} left</div><button class="btn btn-sm btn-green" data-act="fight" data-m="${t.monster}" data-area="${t.area}">Fight</button>` : `<div class="muted">No Slayer task.</div><button class="btn btn-sm btn-blue" data-act="go" data-page="slayer">Get a task</button>`}</div>
        <div class="panel slayer-box">Combat level <b>${G.combatLevel()}</b> · Prayer points <b data-pp>${fmt(S.prayerPts)}</b></div></div>`;
      // player
      const subs = STYLE_SUBS[ps.style];
      let pl = `<div class="panel fighter"><h3>${glyph('hitpoints', 20)} You</h3><div class="hp-text"><span>Hitpoints</span><span data-hptxt></span></div><div class="bar red thick"><i data-hp></i></div>
        <div class="atk-timer"><div class="hp-text"><span>Attack</span><span>${(ps.interval / 1000).toFixed(1)}s</span></div><div class="bar thin"><i data-patk></i></div></div>
        <div class="style-btns">${subs.map(([k, n]) => `<button class="btn ${S.combat.style[ps.style] === k ? 'on' : ''}" data-act="cstyle" data-style="${ps.style}" data-v="${k}">${n}</button>`).join('')}</div>`;
      if (ps.style === 'magic') {
        const sp = G.currentSpell();
        pl += `<select class="inp" style="width:100%" data-change="spell">${R.spells.filter(x => x.level <= G.level('magic')).map(x => `<option value="${x.id}" ${sp && sp.id === x.id ? 'selected' : ''}>${esc(x.name)} (max ${fmt(x.maxHit)})</option>`).join('')}</select>
          <div class="row wrap" style="margin-top:6px">${sp ? Object.entries(sp.runes).map(([k, n]) => islot(k, `${n}/${fmt(G.qty(k))}`, { sm: true })).join('') : ''}</div>`;
      }
      if (ps.style === 'ranged') { const am = S.equip.ammo; pl += `<div class="row" style="margin-top:6px">${am ? islot(am, G.qty(am), { sm: true }) : '<span class="bad">No ammo equipped</span>'}<span class="muted" style="font-size:12px">${ps.weapon.equip.ammoType === 'bolt' ? 'Uses bolts' : 'Uses arrows'}</span></div>`; }
      const foods = G.S.bankOrder.filter(id => R.items[id].heal);
      pl += `<div class="food-box">${S.combat.food && R.items[S.combat.food] ? ico(S.combat.food, 28) : glyph('food', 28)}<select data-change="food"><option value="">No food</option>${foods.map(id => `<option value="${id}" ${S.combat.food === id ? 'selected' : ''}>${esc(iname(id))} (${fmt(G.qty(id))}) +${G.foodHeal(id)}</option>`).join('')}</select>
        <button class="btn btn-sm" data-act="eat">Eat</button></div>
        <div style="font-size:12px;margin-top:6px" class="muted">Auto eat below <b>${Math.min(S.combat.autoEat, G.autoEatMax())}%</b> HP</div><input type="range" min="0" max="${G.autoEatMax()}" value="${Math.min(S.combat.autoEat, G.autoEatMax())}" data-change="autoeat" style="width:100%">
        <div class="stats"><span>Style</span><span>${ps.style}</span><span>Max hit</span><span>${fmt(ps.maxHit)}</span><span>Accuracy</span><span>${fmt(ps.acc)}</span>
        <span>Evasion (melee / ranged / magic)</span><span>${fmt(ps.ev.melee)} / ${fmt(ps.ev.ranged)} / ${fmt(ps.ev.magic)}</span><span>Damage reduction</span><span>${Math.round(ps.dr.melee)}% / ${Math.round(ps.dr.ranged)}% / ${Math.round(ps.dr.magic)}%</span></div>
        <div class="io-title">Prayers (max 2)</div><div class="prayer-grid">${R.prayers.filter(p => p.level <= G.level('prayer')).map(p => `<div class="prayer ${S.combat.prayers.includes(p.id) ? 'on' : ''}" data-act="prayer" data-id="${p.id}" data-tip="${esc(modsText(p.mods))}. ${p.cost} pt per attack."><b>${esc(p.name)}</b></div>`).join('') || '<span class="muted">Train Prayer to unlock prayers.</span>'}</div>
        <button class="btn btn-sm btn-blue btn-block" style="margin-top:10px" data-act="go" data-page="equipment">Equipment</button></div>`;
      // monster
      let mo;
      const mid = A ? A.monster : UI.state.viewMonster;
      if (mid && R.monsters[mid]) {
        const m = R.monsters[mid], est = G.combatEstimate(mid);
        const d = A && A.dungeon ? R.dungeons.find(x => x.id === A.dungeon) : null;
        mo = `<div class="panel fighter"><h3>${glyph(m.boss ? 'boss' : 'combat', 20)} ${esc(m.name)} <span class="muted" style="font-size:13px">Level ${m.level}</span></h3>
          ${d ? `<div class="muted">${esc(d.name)} · monster ${A.idx + 1} of ${d.monsters.length}</div><div class="dungeon-prog">${d.monsters.map((x, i) => `<i class="${i < A.idx ? 'done' : i === A.idx ? 'cur' : ''}"></i>`).join('')}</div>` : ''}
          <div class="portrait" style="position:relative">${Icons.art(m.art, false, 130)}<div id="splat-m"></div></div>
          <div class="hp-text"><span>Hitpoints</span><span data-mhptxt>${fmt(m.hp)} / ${fmt(m.hp)}</span></div><div class="bar red thick"><i data-mhp style="width:100%"></i></div>
          <div class="atk-timer"><div class="hp-text"><span>Attack (${m.attackType})</span><span>${(m.interval / 1000).toFixed(1)}s</span></div><div class="bar thin"><i data-matk></i></div></div>
          <div class="stats"><span>Attack style</span><span>${m.attackType}</span><span>Weak to</span><span>${m.weak || 'nothing'}</span><span>Max hit on you</span><span>${fmt(est.monsterMaxHit)}</span>
          <span>Your hit chance</span><span>${Math.round(est.hitChance * 100)}%</span><span>Its hit chance</span><span>${Math.round(est.monsterHitChance * 100)}%</span>
          <span>Time per kill</span><span>${fmtTime(est.killTime * 1000)}</span><span>Kills</span><span>${fmt(S.stats.killsBy[m.id] || 0)}</span></div>
          ${A ? `<button class="btn btn-red btn-block" style="margin-top:10px" data-act="stop">Run</button>` : `<button class="btn btn-green btn-block" style="margin-top:10px" data-act="fight" data-m="${m.id}" data-area="${UI.state.viewArea || ''}">Fight</button>`}
          <div class="io-title">Drops</div>${monsterDrops(m)}</div>`;
      } else mo = `<div class="panel fighter center muted" style="padding:40px 14px">${glyph('combat', 60)}<p>Choose a monster from an area to see its stats and drops.</p></div>`;
      // areas
      const tab = UI.state.combatTab;
      let ar = `<div class="area-col"><div class="tabs">${[['areas', 'Areas'], ['slayer', 'Slayer'], ['dungeons', 'Dungeons'], ['bosses', 'World Bosses']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-act="ctab" data-tab="${k}">${n}</button>`).join('')}</div><div class="area-list">`;
      if (tab === 'dungeons') {
        R.dungeons.forEach(d => {
          ar += `<div class="panel area"><div class="area-h"><div class="sw" style="background:${d.color}"></div><div style="flex:1"><div class="t">${esc(d.name)}</div><div class="d">Recommended combat ${d.level} · ${d.monsters.length} monsters · Completed ${fmt(S.stats.dungeons[d.id] || 0)}</div></div>
            ${A && A.dungeon === d.id ? '<button class="btn btn-sm btn-red" data-act="stop">Leave</button>' : `<button class="btn btn-sm btn-green" data-act="dungeon" data-id="${d.id}">Enter</button>`}</div>
            <div class="mon-row" style="flex-wrap:wrap">${d.monsters.map(m => `<span data-act="viewm" data-m="${m}" data-tip="${esc(R.monsters[m].name)} (level ${R.monsters[m].level})" style="cursor:pointer">${Icons.art(R.monsters[m].art, false, 40)}</span>`).join('')}</div>
            <div class="mon-row"><span class="muted" style="font-size:12px">Uniques:</span>${d.uniques.map(u => islot(u, null, { sm: true, unfound: !S.found[u] })).join('')}</div></div>`;
        });
      } else {
        const type = { areas: 'area', slayer: 'slayer', bosses: 'boss' }[tab];
        R.areas.filter(a => a.type === type).forEach(a => {
          const lock = a.slayerReq && G.level('slayer') < a.slayerReq;
          ar += `<div class="panel area"><div class="area-h"><div class="sw" style="background:${lock ? '#555' : '#2f8f3a'}"></div><div><div class="t">${esc(a.name)}</div><div class="d">${lock ? `<span class="orange">Requires Slayer ${a.slayerReq}</span>` : `Monster levels ${R.monsters[a.monsters[0]].level}-${R.monsters[a.monsters[a.monsters.length - 1]].level}`}</div></div></div>`;
          if (!lock) a.monsters.forEach(mid2 => {
            const m = R.monsters[mid2], act = A && !A.dungeon && A.monster === mid2;
            ar += `<div class="mon-row ${act ? 'active' : ''}"><span data-act="viewm" data-m="${mid2}" data-area="${a.id}" style="cursor:pointer">${Icons.art(m.art, false, 54)}</span><div style="flex:1;cursor:pointer" data-act="viewm" data-m="${mid2}" data-area="${a.id}"><div class="t">${esc(m.name)}</div><div class="s">Level ${m.level} · ${m.attackType} · ${fmt(m.hp)} HP</div></div>
              ${act ? '<button class="btn btn-sm btn-red" data-act="stop">Run</button>' : `<button class="btn btn-sm btn-green" data-act="fight" data-m="${mid2}" data-area="${a.id}">Fight</button>`}</div>`;
          });
          ar += '</div>';
        });
      }
      ar += '</div></div>';
      return top + `<div class="combat-layout ${G.S.active && G.S.active.type === 'combat' ? 'fighting' : ''}">${pl}${mo}${ar}</div>`;
    },
    live() {
      const A = G.S.active; if (!A || A.type !== 'combat') return;
      const m = R.monsters[A.monster], ps = G.playerStats();
      const e1 = $('[data-mhp]'); if (e1) e1.style.width = pct(A.mHp, m.hp) + '%';
      const e2 = $('[data-mhptxt]'); if (e2) e2.textContent = A.mHp > 0 ? `${fmt(A.mHp)} / ${fmt(m.hp)}` : 'Respawning...';
      if (UI._lastMonster !== A.monster) { UI._lastMonster = A.monster; UI.refresh(); }
    },
  };
  ACT.ctab = el => { UI.state.combatTab = el.dataset.tab; UI.refresh(); };
  ACT.viewm = el => { UI.state.viewMonster = el.dataset.m; UI.state.viewArea = el.dataset.area; if (G.S.active && G.S.active.type === 'combat') return; UI.refresh(); };
  ACT.fight = el => { const r = G.startCombat(el.dataset.m, el.dataset.area); if (r.ok) UI.go('combat'); return r; };
  ACT.dungeon = el => { const r = G.startDungeon(el.dataset.id); UI.refresh(); return r; };
  ACT.cstyle = el => { G.S.combat.style[el.dataset.style] = el.dataset.v; UI.refresh(); };
  ACT.spell = el => { G.S.combat.spell = el.value; UI.refresh(); };
  ACT.food = el => { G.S.combat.food = el.value || null; UI.refresh(); };
  ACT.autoeat = el => { G.S.combat.autoEat = +el.value; UI.refresh(); };
  ACT.prayer = el => { const r = G.togglePrayer(el.dataset.id); UI.refresh(); return r; };
  ACT.eat = () => {
    const id = G.S.combat.food; if (!id || !G.qty(id)) return { ok: false, msg: 'No food selected' };
    if (G.S.hp >= G.maxHp()) return { ok: false, msg: 'Already at full health' };
    G.removeItem(id, 1); G.S.hp = Math.min(G.maxHp(), G.S.hp + G.foodHeal(id)); UI.refresh();
  };

  // ============================================================= SLAYER
  P.slayer = P.slayerPage = {
    render() {
      const S = G.S, t = S.combat.slayerTask, coins = G.qty('slayer_coins');
      let h = UI.skillHead(R.skills.slayer);
      h += `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"><div class="panel" style="padding:14px"><h3>${glyph('slayer', 22)} Current task</h3>`;
      if (t) {
        const m = R.monsters[t.monster];
        h += `<div class="row">${Icons.art(m.art, false, 80)}<div><div style="font-size:18px;font-weight:600">${esc(m.name)}</div><div class="muted">${esc(G.areaById(t.area).name)} · Level ${m.level}</div><div>${t.left} of ${t.total} left</div></div></div>${bar(pct(t.total - t.left, t.total), 'green')}
          <div class="row" style="margin-top:10px"><button class="btn btn-green" data-act="fight" data-m="${t.monster}" data-area="${t.area}">Fight</button><button class="btn btn-red" data-act="slayer-skip">Skip (50 coins)</button></div>`;
      } else {
        h += `<p class="muted">Choose a task tier. Higher tiers give more Slayer coins per kill.</p>` + R.SLAYER_TIERS.map(tr => `<div class="row" style="padding:4px 0"><b style="width:70px">${tr.name}</b><span class="muted" style="flex:1">Monsters ${tr.minLevel}-${tr.maxLevel} · ${tr.coins} coins/kill${tr.slayer ? ` · Slayer ${tr.slayer}` : ''}</span><button class="btn btn-sm btn-blue" data-act="slayer-task" data-tier="${tr.id}" ${tr.slayer && G.level('slayer') < tr.slayer ? 'disabled' : ''}>Assign</button></div>`).join('');
      }
      h += `<p class="muted" style="font-size:12px">Tasks completed: ${fmt(S.stats.slayerTasks)}. Slayer XP comes from kills on task, plus a bonus when the task is done.</p></div>`;
      h += `<div class="panel" style="padding:14px"><h3>${glyph('shop', 22)} Slayer shop <span class="muted" style="font-size:13px">You have ${fmt(coins)} coins</span></h3>${R.slayerShop.map(e => `<div class="row" style="padding:5px 0;border-bottom:1px solid #2c2e34">${islot(e.item, null, { sm: true })}<div style="flex:1"><b>${esc(iname(e.item))}</b><div class="muted" style="font-size:12px">${esc(R.items[e.item].desc || '')}</div></div><button class="btn btn-sm btn-gold" data-act="buy-slayer" data-id="${e.item}">${fmt(e.cost)}</button></div>`).join('')}</div>`;
      h += `<div class="panel" style="padding:14px"><h3>${glyph('dungeon', 22)} Slayer areas</h3>${R.areas.filter(a => a.type === 'slayer').map(a => `<div class="row" style="padding:5px 0"><b style="flex:1">${esc(a.name)}</b><span class="${G.level('slayer') >= a.slayerReq ? 'good' : 'orange'}">Slayer ${a.slayerReq}</span></div>`).join('')}<button class="btn btn-sm btn-blue" data-act="slayer-areas">Open in Combat</button></div></div>`;
      return h;
    },
  };
  ACT['slayer-task'] = el => { const r = G.newSlayerTask(el.dataset.tier); UI.refresh(); return r; };
  ACT['slayer-skip'] = () => { const r = G.skipSlayerTask(); UI.refresh(); return r; };
  ACT['buy-slayer'] = el => { const r = G.buyItem(el.dataset.id, 1, 'slayer'); UI.refresh(); return r; };
  ACT['slayer-areas'] = () => { UI.state.combatTab = 'slayer'; UI.go('combat'); };

  // ============================================================= BANK
  P.bank = {
    render() {
      const S = G.S, st = UI.state;
      const cats = ['All'].concat(Array.from(new Set(S.bankOrder.map(id => R.items[id].cat))).sort());
      if (!cats.includes(st.bankCat)) st.bankCat = 'All';
      const q = st.search.toLowerCase();
      const ids = S.bankOrder.filter(id => (st.bankCat === 'All' || R.items[id].cat === st.bankCat) && (!q || R.items[id].name.toLowerCase().includes(q)));
      let h = `<div class="bank-layout"><div class="panel"><div class="bank-head"><b style="font-size:18px">${glyph('bank', 24)} Bank</b><span class="muted">${G.bankUsed()} / ${G.bankSlots()} slots · Value ${fmt(G.bankValue())} gold</span><span class="spacer"></span>
        <input id="bank-search" placeholder="Search" value="${esc(st.search)}" data-input="bank-search"><select class="inp" data-change="bank-cat">${cats.map(c => `<option ${c === st.bankCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="bank-grid">${ids.map(id => `<div class="bslot ${R.items[id].rare ? 'rare' : ''} ${st.bankSel === id ? 'sel' : ''}" data-act="bank-sel" data-id="${id}" data-item="${id}">${ico(id)}<span class="q" data-qty="${id}">${fmt(S.bank[id])}</span></div>`).join('') || '<div class="muted">Nothing here.</div>'}</div></div>`;
      return h + '</div>';
    },
    itemPanel(id) {
      if (!id) return `<div class="panel item-panel muted center">Select an item to see what it does, where it comes from and where it is used.</div>`;
      const it = R.items[id], n = G.qty(id), ix = index();
      let h = `<div class="panel item-panel"><div class="top">${ico(id, 64)}<div><div class="nm">${esc(it.name)}</div><div class="muted">${esc(it.cat)} · <span data-qty="${id}">${fmt(n)}</span> owned</div></div></div><div class="desc">${UI.itemTip(id).replace(/^<b>.*?<\/b><div class="muted">.*?<\/div>/, '')}</div><div class="actions">`;
      if (it.equip) h += `<button class="btn btn-blue" data-act="bank-equip" data-id="${id}">${it.equip.slot === 'ammo' ? 'Equip as ammo' : it.equip.slot === 'tool' ? 'Equip as tool' : 'Equip'}</button>`;
      if (it.potion) h += `<button class="btn btn-blue" data-act="bank-potion" data-id="${id}">Drink (${it.potion.skill === 'combat' ? 'combat' : it.potion.skill === 'global' ? 'all skills' : R.skills[it.potion.skill].name})</button>`;
      if (it.familiar) h += `<div class="row"><button class="btn btn-blue" style="flex:1" data-act="bank-comp" data-id="${id}" data-i="0">Companion slot 1</button><button class="btn btn-blue" style="flex:1" data-act="bank-comp" data-id="${id}" data-i="1">Slot 2</button></div>`;
      if (it.heal) h += `<button class="btn btn-blue" data-act="bank-food" data-id="${id}">Set as combat food</button>`;
      if (it.open) h += `<div class="row"><button class="btn btn-gold" style="flex:1" data-act="bank-open" data-id="${id}" data-n="1">Open 1</button><button class="btn btn-gold" style="flex:1" data-act="bank-open" data-id="${id}" data-n="${n}">Open all</button></div>`;
      const sn = Math.min(UI.state.sellN || 1, n);
      h += `<div><div class="row"><span>Sell</span><b id="sell-n">${fmt(sn)}</b><span class="spacer"></span><span class="goldtxt">${fmt(sn * it.sell)} gold</span></div><input type="range" min="1" max="${n}" value="${sn}" data-input="sell-n">
        <div class="row"><button class="btn btn-red btn-sm" style="flex:1" data-act="bank-sell" data-id="${id}">Sell</button><button class="btn btn-red btn-sm" style="flex:1" data-act="bank-sell-all" data-id="${id}">Sell all</button></div></div></div>`;
      const from = Array.from(new Set(ix.from[id] || [])), uses = Array.from(new Set(ix.uses[id] || []));
      if (from.length) h += `<div class="io-title">Obtained from</div><div style="font-size:12px" class="muted">${from.slice(0, 12).map(esc).join('<br>')}${from.length > 12 ? `<br>and ${from.length - 12} more` : ''}</div>`;
      if (uses.length) h += `<div class="io-title">Used in</div><div style="font-size:12px" class="muted">${uses.slice(0, 12).map(esc).join('<br>')}${uses.length > 12 ? `<br>and ${uses.length - 12} more` : ''}</div>`;
      return h + '</div>';
    },
  };
  ACT['bank-search'] = el => { UI.state.search = el.value; UI.refresh(); };
  ACT['bank-cat'] = el => { UI.state.bankCat = el.value; UI.refresh(); };
  P.bank.popup = () => {
    const id = UI.state.bankSel;
    if (!id || !G.S.bank[id]) { UI.closeModal(); return; }
    UI.modal(P.bank.itemPanel(id) + '<div class="foot"><button class="btn" data-act="modal-close">Close</button></div>', 'item-pop');
  };
  const popAfter = f => el => { const r = f(el); P.bank.popup(); UI.refresh(); return r; };
  ACT['bank-sel'] = el => { UI.state.bankSel = el.dataset.id; UI.state.sellN = 1; UI.refresh(); P.bank.popup(); };
  ACT['sell-n'] = el => { UI.state.sellN = +el.value; const it = R.items[UI.state.bankSel]; $('#sell-n').textContent = fmt(+el.value); el.parentElement.querySelector('.goldtxt').textContent = fmt(+el.value * it.sell) + ' gold'; };
  ACT['bank-sell'] = popAfter(el => { G.sell(el.dataset.id, UI.state.sellN || 1); UI.refresh(); });
  ACT['bank-sell-all'] = el => { const it = R.items[el.dataset.id]; if (it.rare || it.equip) { UI.modal(`<h2>Sell all ${esc(it.name)}?</h2><p class="center">You will get ${fmt(G.qty(it.id) * it.sell)} gold.</p><div class="foot"><button class="btn btn-red" data-act="confirm-sell" data-id="${it.id}">Sell all</button><button class="btn" data-act="modal-close">Cancel</button></div>`); return; } G.sell(it.id, G.qty(it.id)); P.bank.popup(); UI.refresh(); };
  ACT['confirm-sell'] = el => { G.sell(el.dataset.id, G.qty(el.dataset.id)); UI.closeModal(); UI.refresh(); };
  ACT['bank-equip'] = popAfter(el => { const r = G.equip(el.dataset.id); UI.refresh(); if (r.ok) UI.toast({ kind: 'info', text: `Equipped ${iname(el.dataset.id)}`, item: el.dataset.id }); return r; });
  ACT['bank-potion'] = popAfter(el => { G.usePotion(el.dataset.id); UI.refresh(); });
  ACT['bank-comp'] = popAfter(el => { const r = G.equipCompanion(el.dataset.id, +el.dataset.i); UI.refresh(); return r || { ok: false, msg: 'Could not equip' }; });
  ACT['bank-food'] = el => { G.S.combat.food = el.dataset.id; UI.toast({ kind: 'info', text: `${iname(el.dataset.id)} set as food`, item: el.dataset.id }); };
  ACT['bank-open'] = el => {
    const r = G.open(el.dataset.id, +el.dataset.n); if (!r) return;
    const got = Object.entries(r.got);
    UI.modal(`<h2>Opened ${r.opened} × ${esc(iname(el.dataset.id))}</h2><div class="offline-items">${got.map(([k, n]) => k === 'gold' ? `<div class="islot" data-tip="${fmt(n)} gold">${glyph('gold', 34)}<span class="q">${fmt(n)}</span></div>` : islot(k, n)).join('') || '<span class="muted">Nothing fit in your bank.</span>'}</div><div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`);
    UI.refresh();
  };

  // ============================================================= EQUIPMENT
  const DOLL = [null, 'helmet', null, 'cape', 'amulet', 'ammo', 'weapon', 'body', 'shield', null, 'legs', null, 'gloves', 'boots', 'ring'];
  P.equipment = {
    render() {
      const S = G.S, ps = G.playerStats(), sel = UI.state.equipSlot;
      const slotEl = s => {
        if (!s) return '<div class="eslot empty-slot"></div>';
        const id = S.equip[s];
        return `<div class="eslot ${id ? 'filled' : ''} ${sel === s ? 'sel' : ''}" data-act="eslot" data-slot="${s}" ${id ? `data-item="${id}"` : ''}>${id ? ico(id) : s}${s === 'ammo' && id ? `<span class="q" style="position:absolute;bottom:-6px;background:var(--teal);font-size:10px;padding:0 4px;border-radius:3px;color:#fff">${fmt(G.qty(id))}</span>` : ''}</div>`;
      };
      let h = `<div class="equip-page"><div class="panel" style="padding:14px"><h3>${glyph('equipment', 22)} Equipment</h3><div class="paperdoll">${DOLL.map(slotEl).join('')}</div>
        <div class="io-title">Passive slots</div><div class="row" style="justify-content:center">${['passive1', 'passive2', 'passive3'].map(slotEl).join('')}</div>
        <div class="io-title">Companions</div><div class="row" style="justify-content:center">${S.companions.map((c, i) => `<div class="mini-slot" data-act="pick-companion" data-i="${i}"><div class="box ${c ? 'filled' : ''}" ${c ? `data-item="${c.id}"` : ''}>${c ? ico(c.id) + `<span class="q">${fmt(c.qty)}</span>` : glyph('summoning', 20)}</div>Slot ${i + 1}</div>`).join('')}</div>
        <div class="io-title">Stats</div><div class="statbox">${Object.entries({ 'Melee accuracy': ps.st.acc, 'Melee strength': ps.st.str, 'Ranged accuracy': ps.st.racc, 'Ranged strength': ps.st.rstr, 'Magic accuracy': ps.st.macc, 'Magic damage': ps.st.mdmg + '%', 'Melee defence': ps.st.def, 'Ranged defence': ps.st.rdef, 'Magic defence': ps.st.mdef, 'Max hit': ps.maxHit, 'Attack speed': (ps.interval / 1000).toFixed(1) + 's', 'Combat level': G.combatLevel() }).map(([k, v]) => `<span>${k}</span><span>${typeof v === 'number' ? fmt(v) : v}</span>`).join('')}</div>
        <div class="io-title">Set bonuses</div>${G.activeSets().map(s => `<div class="good" style="font-size:13px">${esc(s.name)}: ${esc(modsText(s.mods))}</div>`).join('') || '<div class="muted" style="font-size:12px">Wear all five pieces of a set (helmet, body, legs, gloves, boots) for its bonus.</div>'}
        <div class="io-title">Active bonuses</div><div style="font-size:12px" class="muted">${esc(modsText(G.mods())) || 'None yet.'}</div></div>`;
      // right: picker + tools + potions
      h += `<div><div class="panel" style="padding:14px"><h3>${sel ? `Choose: ${esc(sel.replace(/\d/, ' $&'))}` : 'Select a slot to change it'}</h3>`;
      if (sel) {
        const base = sel.startsWith('passive') ? 'passive' : sel;
        const ids = S.bankOrder.filter(id => R.items[id].equip && R.items[id].equip.slot === base);
        h += `<div class="pick-grid">${ids.map(id => { const ok = G.meetsReq(R.items[id]).ok; return `<div class="bslot" style="${ok ? '' : 'opacity:.4'}" data-act="equip-slot" data-id="${id}" data-item="${id}">${ico(id)}<span class="q">${fmt(G.qty(id))}</span></div>`; }).join('') || '<span class="muted">No items for this slot in your bank.</span>'}</div>
          ${S.equip[sel] ? `<button class="btn btn-red btn-sm" data-act="unequip" data-slot="${sel}">Unequip ${esc(iname(S.equip[sel]))}</button>` : ''}`;
      }
      h += `</div><div class="panel" style="padding:14px;margin-top:14px"><h3>${glyph('mining', 22)} Tools</h3><div class="tools-grid">${R.skillList.filter(s => s.tool).map(s => { const t = S.tools[s.id]; return `<div class="tool-row" data-act="pick-tool" data-skill="${s.id}"><div class="islot" ${t ? `data-item="${t}"` : ''}>${t ? ico(t) : glyph(s.id, 26)}</div><div><b>${esc(s.name)}</b><div class="muted">${t ? esc(iname(t)) : 'No ' + esc(s.tool)}</div></div></div>`; }).join('')}</div></div>
        <div class="panel" style="padding:14px;margin-top:14px"><h3>${glyph('herblore', 22)} Active potions</h3>${Object.entries(S.potions).map(([k, p]) => `<div class="row" style="padding:3px 0">${islot(p.id, p.charges, { sm: true })}<span>${esc(iname(p.id))}</span><span class="muted">(${k === 'combat' ? 'Combat' : k === 'global' ? 'All skills' : R.skills[k].name})</span></div>`).join('') || '<div class="muted">No potions active. Drink one from the bank or a skill page.</div>'}</div></div></div>`;
      return h;
    },
  };
  ACT.eslot = el => { UI.state.equipSlot = el.dataset.slot; UI.refresh(); };
  ACT['equip-slot'] = el => { const r = G.equip(el.dataset.id, UI.state.equipSlot.startsWith('passive') ? UI.state.equipSlot : null); UI.refresh(); return r; };
  ACT.unequip = el => { const ok = G.unequip(el.dataset.slot); UI.refresh(); return ok ? { ok: true } : { ok: false, msg: 'Bank is full' }; };

  // ============================================================= SHOP
  P.shop = {
    render() {
      const S = G.S;
      let h = `<h2 class="page-h">${glyph('shop', 30)} Shop <span class="goldtxt" style="font-size:16px">${fmt(S.gold)} gold</span></h2>`;
      const tab = UI.state.shopTab || 'skills';
      h += `<div class="tabs"><button class="${tab === 'skills' ? 'on' : ''}" data-act="shoptab" data-t="skills">Skill upgrades</button><button class="${tab === 'general' ? 'on' : ''}" data-act="shoptab" data-t="general">General and supplies</button></div>`;
      if (tab === 'skills') return h + skillShopHtml();
      ['General', 'Skilling', 'Combat'].forEach(cat => {
        h += `<div class="section-h">${esc(cat)} upgrades</div><div class="grid shop-grid">`;
        R.shop.filter(x => x.cat === cat).forEach(sh => {
          const n = S.shop[sh.id] || 0, max = n >= sh.max, lock = sh.requires && !S.shop[sh.requires];
          h += `<div class="panel shop-card">${glyph(sh.icon || 'shop', 52)}<div style="flex:1"><div class="t">${esc(sh.name)}${sh.max > 1 ? ` <span class="muted">(${n}/${sh.max})</span>` : ''}</div><div class="s">${esc(sh.desc)}</div>
            ${max ? '<div class="good">Owned</div>' : lock ? '<div class="orange" style="font-size:12px">Buy the previous upgrade first</div>' : `<div class="cost">${glyph('gold', 16)}<span class="goldtxt">${fmt(G.shopCost(sh))}</span><span class="spacer"></span><button class="btn btn-sm btn-gold" data-act="buy-shop" data-id="${sh.id}">Buy</button></div>`}</div></div>`;
        });
        h += '</div>';
      });
      h += `<div class="section-h">Supplies</div><div class="grid shop-grid">${R.shopItems.map(([id, p]) => `<div class="panel shop-card">${ico(id, 44)}<div style="flex:1"><div class="t">${esc(iname(id))}</div><div class="cost">${glyph('gold', 16)}<span class="goldtxt">${fmt(p)}</span><span class="spacer"></span><button class="btn btn-sm btn-gold" data-act="buy-item" data-id="${id}" data-n="1">1</button><button class="btn btn-sm btn-gold" data-act="buy-item" data-id="${id}" data-n="10">10</button><button class="btn btn-sm btn-gold" data-act="buy-item" data-id="${id}" data-n="100">100</button></div></div></div>`).join('')}</div>`;
      return h;
    },
  };
  // skill upgrades: pick a skill, see its next rank and the whole line
  function skillShopHtml() {
    const S = G.S, list = R.skillList.filter(s => R.skillShop[s.id]);
    let cur = UI.state.shopSkill;
    if (!R.skillShop[cur]) { const c = UI.currentSkill(); cur = R.skillShop[c] ? c : list[0].id; }
    const total = R.SKILL_SHOP_RANKS;
    let h = `<p class="muted center" style="margin:-4px 0 12px">Each skill has ${total} small upgrades. Every rank needs a higher level in that skill, more gold, and better materials made by other skills.</p>`;
    h += `<div class="sshop-skills">${list.map(sk => { const n = G.skillShopRank(sk.id), can = G.canSkillShop(sk.id).ok;
      return `<button class="sshop-skill ${sk.id === cur ? 'on' : ''}" data-act="shopskill" data-s="${sk.id}">${glyph(sk.id, 22)}<span class="nm">${esc(sk.name)}</span><span class="n ${n >= total ? 'good' : ''}">${n}/${total}</span>${can ? '<i class="sshop-dot" title="An upgrade is ready to buy"></i>' : ''}</button>`; }).join('')}</div>`;
    const line = R.skillShop[cur], sk = R.skills[cur], n = G.skillShopRank(cur), next = line.ranks[n];
    // what the bought ranks add up to
    const sum = {}; line.ranks.slice(0, n).forEach(r => { for (const k in r.mods) sum[k] = Math.round(((sum[k] || 0) + r.mods[k]) * 100) / 100; });
    const all = {}; line.ranks.forEach(r => { for (const k in r.mods) all[k] = Math.round(((all[k] || 0) + r.mods[k]) * 100) / 100; });
    h += `<div class="panel sshop-head">${glyph(cur, 48)}<div style="flex:1;min-width:0"><div class="t">${esc(line.line)} <span class="muted">${n} / ${total}</span></div>
      ${bar(pct(n, total), 'green')}
      <div class="s">${n ? `Now: ${esc(modsText(sum))}` : 'No upgrades bought yet.'}</div><div class="s muted">All ${total}: ${esc(modsText(all))}</div></div></div>`;
    if (next) {
      const lvlOk = G.level(cur) >= next.level, goldOk = S.gold >= next.gold, c = G.canSkillShop(cur);
      const mats = Object.entries(next.items).map(([id, q]) => { const have = G.qty(id), ok = have >= q;
        return `<div class="sshop-mat">${ico(id, 32)}<div><div>${esc(iname(id))}</div><div class="${ok ? 'good' : 'bad'}" style="font-size:12px">${fmt(have)} / ${fmt(q)} <span class="muted">from ${esc(R.skills[R.items[id].skill] ? R.skills[R.items[id].skill].name : (R.skills[next.from] || {}).name || '')}</span></div></div></div>`; }).join('');
      h += `<div class="panel sshop-next"><div class="row wrap" style="gap:6px"><b>Next: ${esc(next.name)}</b><span class="spacer"></span><span class="chip ${lvlOk ? 'good' : 'bad'}">${esc(sk.name)} level ${next.level}</span></div>
        <div class="sshop-bonus">${esc(modsText(next.mods))}</div>
        <div class="sshop-costs"><div class="sshop-mat">${glyph('gold', 32)}<div><div>Gold</div><div class="${goldOk ? 'good' : 'bad'}" style="font-size:12px">${fmt(S.gold)} / ${fmt(next.gold)}</div></div></div>${mats}</div>
        <div class="row"><span class="muted" style="font-size:12px">${c.ok ? '' : esc(c.msg)}</span><span class="spacer"></span><button class="btn btn-gold" data-act="buy-sshop" data-s="${cur}" ${c.ok ? '' : 'disabled'}>Buy upgrade</button></div></div>`;
    } else h += `<div class="panel sshop-next center good">Every ${esc(sk.name)} upgrade is bought.</div>`;
    h += `<div class="panel sshop-list">${line.ranks.map((r, i) => { const st = i < n ? 'owned' : i === n ? 'next' : 'later';
      return `<div class="sshop-row ${st}"><span class="rk">${i < n ? '&#10003;' : r.rank}</span><span class="lv">Lv ${r.level}</span><span class="bn">${esc(modsText(r.mods))}</span>
        <span class="mt">${Object.entries(r.items).map(([id, q]) => `${ico(id, 20)}${fmt(q)}`).join(' ')}</span><span class="gd goldtxt">${fmt(r.gold)}</span></div>`; }).join('')}</div>`;
    return h;
  }
  ACT.shoptab = el => { UI.state.shopTab = el.dataset.t; UI.refresh(); showPicked(); };
  const showPicked = () => { const on = document.querySelector('.sshop-skill.on'); if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 8; };
  ACT.shopskill = el => { UI.state.shopSkill = el.dataset.s; UI.refresh(); showPicked(); };
  ACT['buy-sshop'] = el => { const r = G.buySkillShop(el.dataset.s); if (r.ok) UI.toast({ kind: 'info', text: 'Upgrade bought', sub: R.skillShop[el.dataset.s].ranks[G.skillShopRank(el.dataset.s) - 1].name }); else UI.toast({ kind: 'warn', text: r.msg }); UI.refresh(); return r; };
  ACT['buy-shop'] = el => { const r = G.buyShop(el.dataset.id); UI.refresh(); return r; };
  ACT['buy-item'] = el => { const r = G.buyItem(el.dataset.id, +el.dataset.n); UI.refresh(); return r; };

  // ============================================================= COLLECTION LOG
  P.collection = {
    render() {
      const S = G.S, st = UI.state;
      const groups = {};
      R.itemList.forEach(it => { const k = it.skill && R.skills[it.skill] ? R.skills[it.skill].name : it.skill === 'combat' ? 'Combat' : 'Other'; (groups[k] = groups[k] || []).push(it); });
      const keys = Object.keys(groups).sort();
      if (!st.collCat || !groups[st.collCat]) st.collCat = keys[0];
      const found = n => n.filter(i => S.found[i.id]).length;
      let h = `<h2 class="page-h">${glyph('collection', 30)} Collection Log <span class="muted" style="font-size:15px">${Object.keys(S.found).filter(id => R.items[id]).length} / ${R.itemList.length} items (${G.collectionPct()}%)</span></h2>
        <div class="tabs">${keys.map(k => `<button class="${k === st.collCat ? 'on' : ''}" data-act="coll" data-k="${esc(k)}">${esc(k)}<span class="n">${found(groups[k])}/${groups[k].length}</span></button>`).join('')}</div>`;
      const list = groups[st.collCat];
      const cats = Array.from(new Set(list.map(i => i.cat)));
      h += cats.map(c => { const l = list.filter(i => i.cat === c); return `<div class="panel" style="padding:10px 14px;margin-bottom:10px"><div class="row"><b>${esc(c)}</b><span class="muted">${found(l)} / ${l.length}</span></div><div class="coll-grid" style="margin-top:8px">${l.map(i => islot(i.id, null, { sm: false, unfound: !S.found[i.id] })).join('')}</div></div>`; }).join('');
      // monster log
      h += `<div class="section-h">${glyph('combat', 20)}Monster log</div><div class="panel" style="padding:10px 14px"><div class="coll-grid" style="grid-template-columns:repeat(auto-fill,60px)">${Object.values(R.monsters).map(m => `<div data-tip="${esc(m.name)}: ${fmt(S.stats.killsBy[m.id] || 0)} kills" style="text-align:center;font-size:10px">${Icons.art(m.art, !S.stats.killsBy[m.id], 54)}${fmt(S.stats.killsBy[m.id] || 0)}</div>`).join('')}</div></div>`;
      return h;
    },
  };
  ACT.coll = el => { UI.state.collCat = el.dataset.k; UI.refresh(); };

  // ============================================================= ACHIEVEMENTS
  P.achievements = {
    render() {
      const S = G.S, cats = Array.from(new Set(R.achievements.map(a => a.cat)));
      const done = R.achievements.filter(a => S.ach[a.id]);
      const pts = done.reduce((t, a) => t + a.pts, 0), tot = R.achievements.reduce((t, a) => t + a.pts, 0);
      cats.unshift('Skill Mastery');
      const cur = UI.state.achCat && cats.includes(UI.state.achCat) ? UI.state.achCat : cats[0];
      const allSkill = Object.values(R.skillAch).flat();
      let h = `<h2 class="page-h">${glyph('achievements', 30)} Achievements <span class="muted" style="font-size:15px">${G.achCount()} / ${G.achTotal()} · ${fmt(Math.round(pts))} / ${fmt(Math.round(tot))} points</span></h2>
        <div class="tabs">${cats.map(c => { const l = c === 'Skill Mastery' ? allSkill : R.achievements.filter(a => a.cat === c); return `<button class="${c === cur ? 'on' : ''}" data-act="achcat" data-c="${c}">${c}<span class="n">${l.filter(a => S.ach[a.id]).length}/${l.length}</span></button>`; }).join('')}</div>`;
      if (cur === 'Skill Mastery') {
        h += `<p class="muted">Each skill has 108 challenge achievements in six tiers, from Beginner to Elite. Plain training does not count. Harder tiers give more mastery points. Every 20 points gives a small buff, and six milestones give bigger permanent buffs. Pick a skill to see its tiers.</p><div class="grid sm-grid">`;
        R.skillList.forEach(sk => {
          const p = G.skillPts(sk.id), mx = R.skillMaxPts[sk.id], nb = R.skillBuffs[sk.id].filter(b => p >= b.pts).length;
          const tiers = R.TIERS.map((t, ti) => { const l = R.skillAch[sk.id].filter(a => a.tier === ti); const g = l.filter(a => S.ach[a.id]).length; return `<i style="background:${g === l.length ? t.color : '#3b3d45'}" title="${t.name} ${g}/${l.length}"></i>`; }).join('');
          h += `<div class="panel sm-card" data-act="mastery-modal-s" data-skill="${sk.id}">${glyph(sk.id, 28)}<div style="flex:1;min-width:0"><div class="row"><b>${esc(sk.name)}</b><span class="spacer"></span><span class="muted">${p} / ${mx}</span></div>${bar(pct(p, mx), 'thin gold')}<div class="row" style="margin-top:4px"><span class="tier-pips">${tiers}</span><span class="spacer"></span><span class="muted" style="font-size:12px">${nb} / 6 buffs</span></div></div></div>`;
        });
        return h + '</div>';
      }
      h += '<div class="panel">';
      h += R.achievements.filter(a => a.cat === cur).sort((a, b) => (!!S.ach[b.id]) - (!!S.ach[a.id])).map(a => `<div class="ach-row ${S.ach[a.id] ? 'done' : ''}">${glyph(S.ach[a.id] ? 'achievements' : 'lock', 28)}<div><b>${esc(a.name)}</b><div class="muted">${esc(a.desc)}</div></div><span class="pts">${Math.round(a.pts)}</span></div>`).join('');
      return h + '</div>';
    },
  };
  ACT.achcat = el => { UI.state.achCat = el.dataset.c; UI.refresh(); };

  // ============================================================= COMPLETION
  P.completion = {
    render() {
      const S = G.S;
      let h = `<h2 class="page-h">${glyph('completion', 30)} Completion</h2><div class="grid stat-grid">
        <div class="panel stat-card center"><div class="big-num">${G.completion()}%</div><div class="muted">Overall completion</div></div>
        <div class="panel stat-card"><div class="kv"><span>Total level</span><b>${G.totalLevel()} / ${R.skillList.length * 120}</b></div><div class="kv"><span>Skills at 99</span><b>${R.skillList.filter(s => G.level(s.id) >= 99).length} / ${R.skillList.length}</b></div>
        <div class="kv"><span>Items found</span><b>${G.collectionPct()}%</b></div><div class="kv"><span>Achievements</span><b>${G.achCount()} / ${G.achTotal()}</b></div><div class="kv"><span>Relics</span><b>${Object.keys(S.relics).length} / ${Object.keys(R.relics).length}</b></div></div></div>
        <div class="section-h">Skills</div><div class="panel" style="padding:10px 14px"><table class="plain"><tr><th>Skill</th><th>Level</th><th>Skill mastery</th><th>Actions</th><th class="r">Items</th></tr>`;
      R.skillList.forEach(s => {
        const items = R.itemList.filter(i => i.skill === s.id);
        h += `<tr><td><div class="row" style="cursor:pointer" data-act="go" data-page="${s.id}">${glyph(s.id, 20)}${esc(s.name)}</div></td><td>${G.level(s.id)}</td><td>${G.skillPts(s.id)} / ${R.skillMaxPts[s.id]}</td><td>${(R.actions[s.id] || []).length}</td><td class="r">${items.filter(i => S.found[i.id]).length} / ${items.length}</td></tr>`;
      });
      return h + '</table></div>';
    },
  };

  // ============================================================= STATISTICS
  P.statistics = {
    render() {
      const S = G.S, st = S.stats;
      const top = Object.entries(st.killsBy).sort((a, b) => b[1] - a[1]).slice(0, 12);
      let h = `<h2 class="page-h">${glyph('statistics', 30)} Statistics</h2><div class="grid stat-grid">
        <div class="panel stat-card"><h3>General</h3>${[['Time played', fmtTime(st.timePlayed)], ['Total level', G.totalLevel()], ['Combat level', G.combatLevel()], ['Gold earned', fmt(st.goldEarned)], ['Bank value', fmt(G.bankValue())], ['Skill actions', fmt(st.actions)], ['Monsters killed', fmt(st.kills)], ['Deaths', fmt(st.deaths)], ['Slayer tasks', fmt(st.slayerTasks)]].map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
        <div class="panel stat-card"><h3>Top kills</h3>${top.map(([m, n]) => `<div class="kv"><span>${esc(R.monsters[m] ? R.monsters[m].name : m)}</span><b>${fmt(n)}</b></div>`).join('') || '<div class="muted">No kills yet.</div>'}
        <h3 style="margin-top:12px">Dungeons</h3>${R.dungeons.map(d => `<div class="kv"><span>${esc(d.name)}</span><b>${fmt(st.dungeons[d.id] || 0)}</b></div>`).join('')}</div>
        <div class="panel stat-card"><h3>Content</h3>${[['Skills', R.skillList.length], ['Items', R.itemList.length], ['Actions and recipes', Object.values(R.actions).reduce((a, l) => a + l.length, 0)], ['Monsters', Object.keys(R.monsters).length], ['Dungeons', R.dungeons.length], ['Armour sets', Object.keys(R.sets).length], ['Upgrades', Object.keys(R.upgradeIndex).length], ['Achievements', R.achievements.length]].map(([k, v]) => `<div class="kv"><span>${k}</span><b>${fmt(v)}</b></div>`).join('')}</div></div>
        <div class="section-h">Skills</div><div class="panel" style="padding:10px 14px"><table class="plain"><tr><th>Skill</th><th>Level</th><th class="r">XP</th><th class="r">Actions</th></tr>${R.skillList.map(s => `<tr><td><div class="row">${glyph(s.id, 20)}${esc(s.name)}</div></td><td>${G.level(s.id)}</td><td class="r">${fmt(S.skills[s.id].xp)}</td><td class="r">${fmt((st.perSkill[s.id] || {}).actions || 0)}</td></tr>`).join('')}</table></div>`;
      return h;
    },
  };

  // ============================================================= GUIDE
  P.guide = {
    render() {
      return `<div class="panel guide"><h2 class="page-h">${glyph('guide', 30)} Guide</h2>
        <p>Velmor Idle is an idle game about mastering ${R.skillList.length} skills. Pick an action and it repeats on its own, even while you are away (up to ${Math.round(G.maxOfflineMs() / 3600000)} hours).</p>
        <h3>Skills</h3><p><b>Gathering</b> skills (Mining, Woodcutting, Fishing, Foraging, Hunting, Archaeology, Astrology, Farming) collect raw materials. <b>Production</b> skills turn them into bars, gear, food, potions, runes and more. <b>Utility</b> skills (Thieving, Agility, Sailing) earn gold, permanent upgrades and companions. <b>Combat</b> uses everything you make.</p>
        <h3>Mastery</h3><p>Every skill has 108 achievements (18 challenges in each of six tiers): Beginner, Novice, Intermediate, Advanced, Expert and Elite. They are challenges, not plain training: levels, action counts and XP never count. Skilling challenges ask you to train with potions and companions active (also while away and on high-level actions), to build up the skill's speed, XP, double and rare-find bonuses, and to chart its constellation and buy its Astrology bonuses. Combat challenges ask for flawless kills, boss and world boss kills, fights above your level, kills with potions and prayers, kills in a full armour set, dungeon runs and stronger gear. Each one adds mastery points to that skill's mastery bar, and harder tiers add more (1, 2, 3, 5, 8 and 12 points). Every 20 points gives the skill a small permanent buff (+0.5% XP and a little of its main bonus), and six milestones give bigger buffs. Every action also has its own mastery from 1 to 99, with milestones at 10, 25, 50, 75 and 99, and reaching 99 in every action of a skill unlocks its relic.</p>
        <h3>Tools, potions and companions</h3><p>Gathering skills have a tool slot (forge tools in Smithing). Each skill has a potion slot (brew potions in Herblore). Two companion slots hold familiars (Summoning); a familiar helps only its own skill.</p>
        <h3>Farming</h3><p>Plots grow in real time. Compost prevents crop failure and raises yield.</p>
        <h3>Upgrades</h3><p>Construction rooms, Agility obstacles and Sailing ship parts are built once and give permanent bonuses. Astrology produces no items: studying a constellation earns insight and can discover its stars, and insight buys permanent bonuses for the skills that constellation watches. More discovered stars unlock stronger bonuses.</p>
        <h3>Combat</h3><p>Melee beats ranged, ranged beats magic and magic beats melee: you deal 15% more damage and take 15% less from the weaker style. Ranged uses arrows or bolts and magic uses runes. Set food and auto eat before you fight. Prayers drain prayer points, which you get by burying bones. Slayer tasks give coins for the Slayer shop and unlock Slayer areas. Dungeons are chains of monsters ending in a boss with unique gear, set pieces and pets.</p>
        <h3>Rare items</h3><p>Every skill has rare drops shown as dark silhouettes until you find them. Chase items are the rarest of all. Track everything in the Collection Log.</p>
        <h3>Saving</h3><p>The game saves every 10 seconds in this browser. Use Settings to export a backup.</p></div>`;
    },
  };

  // ============================================================= SETTINGS
  P.settings = {
    render() {
      const S = G.S;
      return `<div class="panel guide"><h2 class="page-h">${glyph('settings', 30)} Settings</h2>
        <div class="row" style="padding:6px 0"><label class="row"><input type="checkbox" data-change="set-toasts" ${S.settings.toasts !== false ? 'checked' : ''}> Show item notifications</label></div>
        <div class="row" style="padding:6px 0">Offline progress cap: <b>${Math.round(G.maxOfflineMs() / 3600000)} hours</b></div>
        <h3 style="margin-top:16px">Online save</h3>
        <p class="cloud-status cloud-${window.Cloud ? Cloud.status : 'off'}">${esc(window.Cloud ? Cloud.detail : 'Online save is not available.')}</p>
        <p class="muted" style="font-size:12px">When you play on claude.ai while signed in, your progress is saved online to your account every 30 seconds and when you leave, so you can carry on from another device. It is private to you. This browser keeps its own copy too, so the game still works offline.</p>
        <div class="row wrap"><button class="btn btn-green" data-act="cloud-sync">Save online now</button><button class="btn" data-act="cloud-load">Load online save</button></div>
        ${(() => { const b = window.Cloud && Cloud.backupInfo && Cloud.backupInfo(); return b ? `<p class="muted" style="font-size:12px;margin-top:8px">Earlier save kept: ${esc(b.what)}, total level ${b.level}, ${esc(b.ago)}.</p><div class="row wrap"><button class="btn btn-blue" data-act="save-undo">Restore earlier save</button></div>` : ''; })()}
        <h3 style="margin-top:16px">This browser</h3>
        <div class="row wrap" style="margin-top:10px"><button class="btn btn-blue" data-act="save-now">Save now</button><button class="btn" data-act="export">Export save</button><button class="btn" data-act="import">Import save</button><button class="btn btn-red" data-act="reset">Reset game</button></div></div>`;
    },
  };
  ACT['set-toasts'] = el => { G.S.settings.toasts = el.checked; };
  ACT['save-now'] = () => { G.save(); UI.toast({ kind: 'info', text: 'Game saved' }); };
  ACT.export = () => UI.modal(`<h2>Export save</h2><textarea readonly>${esc(G.exportSave())}</textarea><div class="foot"><button class="btn" data-act="modal-close">Close</button></div>`);
  ACT.import = () => UI.modal(`<h2>Import save</h2><textarea id="import-box" placeholder="Paste a save here"></textarea><div class="foot"><button class="btn btn-green" data-act="do-import">Import</button><button class="btn" data-act="modal-close">Cancel</button></div>`);
  ACT['do-import'] = () => { if (window.Cloud && Cloud.backup) Cloud.backup('this device before the import'); const ok = G.importSave($('#import-box').value); UI.closeModal(); UI.toast({ kind: ok ? 'info' : 'warn', text: ok ? 'Save imported' : 'That save could not be read' }); UI.go(UI.page); };
  ACT.reset = () => UI.modal(`<h2>Reset the game?</h2><p class="center">This deletes all progress in this browser and, if you use online save, replaces your online save with the new game. You can restore it once from Settings in this browser.</p><div class="foot"><button class="btn btn-red" data-act="do-reset">Reset</button><button class="btn" data-act="modal-close">Cancel</button></div>`);
  ACT['do-reset'] = () => { if (window.Cloud && Cloud.backup) Cloud.backup('this device before the reset'); G.reset(); UI.closeModal(); UI.go('woodcutting'); };

  // ============================================================= OFFLINE SUMMARY
  UI.offlineModal = function (s) {
    if (!s) return;
    const xp = Object.entries(s.xp).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
    const items = Object.entries(s.items).sort((a, b) => b[1] - a[1]);
    const used = Object.entries(s.used).sort((a, b) => b[1] - a[1]);
    let what = 'You were idle.';
    const sa = s.startActive;
    if (sa && sa.type === 'skill') what = `${R.skills[sa.skill].name}: ${G.action(sa.skill, sa.action).name}`;
    else if (sa && sa.type === 'combat') what = sa.dungeon ? `Combat: ${R.dungeons.find(d => d.id === sa.dungeon).name}` : `Combat: ${R.monsters[sa.monster].name}`;
    let h = `<h2>Welcome back</h2><p class="center">You were away for <b>${fmtTime(s.away)}</b>${s.capped ? ` (progress is capped at ${fmtTime(s.ms)})` : ''}.<br><span class="muted">${esc(what)}</span></p>`;
    if (s.stopped) h += `<p class="center orange">Stopped: ${esc(s.stopped)}</p>`;
    if (Object.keys(s.levels).length) h += `<div class="io-title">Levels gained</div><div class="center">${Object.entries(s.levels).map(([k, [a, b]]) => `<span class="chip" style="margin:2px">${glyph(k, 14)}${esc(R.skills[k].name)} ${a} → ${b}</span>`).join('')}</div>`;
    if (xp.length) h += `<div class="io-title">XP gained</div><div class="center">${xp.map(([k, v]) => `<span class="chip" style="margin:2px">${glyph(k, 14)}${esc(R.skills[k].name)} +${fmt(v)}</span>`).join('')}</div>`;
    if (s.kills) h += `<p class="center">Monsters killed: <b>${fmt(s.kills)}</b>${s.food ? ` · Food eaten: <b>${fmt(s.food)}</b>` : ''}</p>`;
    if (s.insight || s.stars) h += `<p class="center">${glyph('astrology', 16)} +${fmt(s.insight || 0)} insight${s.stars ? ` · <b>${s.stars}</b> new star${s.stars > 1 ? 's' : ''} discovered` : ''}</p>`;
    if (s.gold) h += `<p class="center goldtxt">+${fmt(s.gold)} gold</p>`;
    if (items.length) h += `<div class="io-title">Items gained</div><div class="offline-items">${items.slice(0, 40).map(([k, n]) => islot(k, n)).join('')}</div>`;
    if (used.length) h += `<div class="io-title">Items used</div><div class="offline-items">${used.slice(0, 24).map(([k, n]) => islot(k, '-' + fmt(n))).join('')}</div>`;
    if (s.ach && s.ach.length) h += `<div class="io-title">Achievements</div><div class="center">${s.ach.map(a => `<span class="chip" style="margin:2px">${esc(a)}</span>`).join('')}</div>`;
    h += `<div class="foot"><button class="btn btn-green" data-act="modal-close">Continue</button></div>`;
    UI.modal(h);
  };
})();
