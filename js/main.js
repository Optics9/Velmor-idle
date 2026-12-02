/* Velmor Idle - boot and main loop. */
(function () {
  'use strict';
  const G = window.Game, UI = window.UI;

  function boot() {
    const had = G.load();
    UI.bindEvents();
    UI.bindGame();
    UI.bindTooltip();
    const st = G.state;
    UI.ui.page = st.page || 'woodcutting';
    const sk = window.Data.SKILL[UI.ui.page];
    if (sk && sk.type !== 'soon') UI.ui.lastSkill = UI.ui.page;
    UI.render();
    if (had) G.processOffline();
    else UI.toast('<div><div class="a">Welcome to Velmor</div><div class="b">Pick a skill on the left to begin.</div></div>', 'lvl', null, 6000);
    UI.render();

    let last = performance.now();
    setInterval(() => {
      const now = performance.now();
      let dt = now - last;
      last = now;
      if (dt > 5000) {
        // tab was asleep: catch up quietly in small steps
        G.silent = true;
        try {
          const step = G.state.action && G.state.action.skill === 'combat' ? 100 : 1000;
          while (dt > 0) { const d = Math.min(step, dt); G.tick(d); dt -= d; }
        } finally { G.silent = false; }
        UI.ui.dirty = true;
      } else G.tick(dt);
      G.state.lastTick = Date.now();
    }, 50);

    const draw = () => { UI.frame(); requestAnimationFrame(draw); };
    requestAnimationFrame(draw);

    UI.clock();
    setInterval(UI.clock, 15000);
    setInterval(() => G.save(), 10000);
    window.addEventListener('beforeunload', () => G.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
