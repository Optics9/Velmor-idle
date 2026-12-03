/* Velmor Idle - boot: validate content, load the save, run offline progress, start the loop. */
(function () {
  'use strict';

  function boot() {
    const errors = R.validate();
    if (errors.length) console.warn(`Content validation found ${errors.length} problem(s):\n` + errors.slice(0, 50).join('\n'));
    const loaded = G.load();
    UI.buildShell();
    UI.bind();

    G.on('toast', t => UI.toast(t));
    G.on('levelup', d => UI.toast({ kind: 'level', glyph: d.skill, text: `${R.skills[d.skill].name} level ${d.level}!`, sub: 'Level up' }));
    G.on('rare', d => UI.toast({ kind: 'rare', item: d.item, text: `Rare drop: ${R.items[d.item] ? R.items[d.item].name : d.item}`, sub: 'Added to your collection log' }));
    G.on('stop', () => UI.refresh());
    // a level up can unlock actions, recipes, areas, upgrades and shop ranks on the open page: redraw it once
    let lvlRedraw = false;
    G.on('levelup', () => {
      if (lvlRedraw) return; lvlRedraw = true;
      requestAnimationFrame(() => {
        lvlRedraw = false;
        const f = document.activeElement;
        if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && document.getElementById('page').contains(f)) { f.addEventListener('blur', () => UI.refresh(), { once: true }); return; }
        UI.refresh();
      });
    });
    G.on('discover', () => { if (UI.page === 'astrology') UI.refresh(); });
    G.on('found', () => { if (UI.page === 'collection') UI.refresh(); });
    G.on('hit', h => {
      if (UI.page !== 'combat' && !(R.skills[UI.page] && R.skills[UI.page].page === 'combat')) return;
      const box = document.getElementById('splat-m'); if (!box || h.who !== 'player') return;
      const el = document.createElement('div'); el.className = 'splat'; el.style.color = h.dmg ? '#ff6b6b' : '#9aa0aa'; el.textContent = h.dmg ? h.dmg : 'Miss';
      box.appendChild(el); setTimeout(() => el.remove(), 800);
    });

    const start = R.skills[G.S.settings.page] || UI.pages[G.S.settings.page] ? G.S.settings.page : 'woodcutting';
    UI.page = start;
    if (window.Cloud) Cloud.bootPlayed = G.S.stats.timePlayed;
    const sum = loaded ? G.offlineProgress() : null;
    UI.render();
    if (sum && (sum.actions || sum.kills || Object.keys(sum.items).length || sum.stopped)) UI.offlineModal(sum);
    if (!loaded) UI.modal(`<h2>Welcome to Velmor</h2><p>Train ${R.skillList.length} skills, master every action and take on the monsters, dungeons and bosses of Velmor.</p>
      <p>You start with a bronze pickaxe, hatchet and harpoon equipped, a bronze dagger in hand, some food and a few potato seeds. Pick something to do. Progress continues while you are away.</p>
      <div class="foot"><button class="btn btn-green" data-act="modal-close">Start playing</button></div>`);

    // main loop: simulate elapsed real time, so a throttled tab catches up exactly
    let last = performance.now(), uiT = 0, saveT = 0, achT = 0;
    function frame(now) {
      const dt = Math.min(now - last, 6 * 3600000);
      last = now;
      if (dt > 0) {
        if (dt > 60000) { const s = G.simulate(dt); s.away = dt; s.capped = false; UI.render(); UI.offlineModal(s); }
        else G.tick(dt);
      }
      uiT += dt; saveT += dt; achT += dt;
      if (uiT >= 100) { uiT = 0; UI.live(); }
      UI.fast();
      if (achT >= 5000) { achT = 0; G.checkAchievements(); }
      if (saveT >= 10000) { saveT = 0; G.save(); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    // background tabs pause animation frames; a timer keeps the game ticking
    setInterval(() => { if (document.hidden) { const now = performance.now(); const dt = now - last; last = now; G.tick(dt); } }, 1000);
    addEventListener('beforeunload', () => G.save());
    if (window.Cloud) { Cloud.paint(); Cloud.start(); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
