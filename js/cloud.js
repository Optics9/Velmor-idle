/* Velmor Idle - online save. When the game runs as a claude.ai artifact, each signed-in player's
 * progress is also kept in the artifact's database under their own private path, so it can be
 * picked up on another device. The browser save stays the working copy and the fallback: the game
 * plays the same with no connection, outside claude.ai, or signed out.
 *
 * Sync rules (one document per player: data/users/<id>/velmor_save):
 * - every upload records when it was written and by which device;
 * - on load, if the online save changed since this device last synced and this device has no
 *   newer progress of its own, the online save is loaded (with offline progress for the time since);
 * - if both changed, the player chooses which to keep;
 * - while playing, uploads happen every 30 seconds when something changed, and when the tab is hidden;
 * - if another device uploads while this one is open, uploads pause and the player chooses;
 * - an online save with no play in it never replaces a device that has progress;
 * - before any save is replaced (load, keep this device, import, reset), the save being replaced is
 *   kept as a one-step backup in this browser, and Settings can restore it. */
(function () {
  'use strict';
  const META_KEY = 'velmor_cloud_meta_v1';
  const BACKUP_KEY = 'velmor_save_backup_v1';
  const PUSH_EVERY = 30000;
  const C = window.Cloud = { status: 'off', detail: 'Online save is available when the game is opened on claude.ai while signed in.', lastPush: 0, busy: false, paused: false };

  const readMeta = () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } };
  const writeMeta = m => { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* ignore */ } };
  const meta = readMeta();
  if (!meta.device) { meta.device = Math.random().toString(36).slice(2, 10); writeMeta(meta); }

  function setStatus(status, detail) { C.status = status; C.detail = detail; paintButton(); if (window.UI && UI.page === 'settings') UI.refresh(); }
  // the "Sync now" button in the top bar: a coloured dot for the state and a short label
  const shortAgo = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`; };
  function paintButton() {
    const b = document.querySelector('[data-top="sync"]'), l = document.querySelector('[data-top="sync-lbl"]');
    if (!b || !l) return;
    const lbl = { off: 'Sync off', sync: 'Syncing...', conflict: 'Choose save', warn: 'Retrying', error: 'Sync error' }[C.status] || (meta.syncedAt ? `Synced ${shortAgo(meta.syncedAt)}` : 'Sync now');
    b.className = `topnav-btn sync-btn cloud-${C.status}`;
    b.title = `${C.detail} Click to save online now.`;
    if (l.textContent !== lbl) l.textContent = lbl;
  }
  C.paint = paintButton;
  const fmtAgo = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : new Date(t).toLocaleString(); };
  const totalLevel = S => Object.values(S.skills || {}).reduce((t, s) => t + G.levelFromXp(s.xp || 0), 0);
  const played = S => (S.stats && (S.stats.actions > 0 || S.stats.kills > 0));
  const markSynced = savedAt => { meta.syncedAt = savedAt; meta.syncedPlayed = G.S.stats.timePlayed; writeMeta(meta); };

  // ---- one-step backup of the save that was last replaced, so a load or overwrite can be undone
  const readBackup = () => { try { return JSON.parse(localStorage.getItem(BACKUP_KEY)); } catch (e) { return null; } };
  function backup(S, what) {
    if (!S || !played(S)) return; // nothing worth keeping
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), what, level: totalLevel(S), state: JSON.stringify(S) })); } catch (e) { /* ignore */ }
  }
  C.backup = what => backup(G.S, what);
  C.backupInfo = () => { const b = readBackup(); return b && b.state ? { what: b.what, level: b.level, ago: fmtAgo(b.at) } : null; };

  // ---- packing: gzip + base64 when the browser supports it (saves are ~10x smaller), plain JSON otherwise
  async function pack(S) {
    const json = JSON.stringify(S);
    if (window.CompressionStream) {
      const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      let bin = ''; const u = new Uint8Array(buf);
      for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return { z: btoa(bin) };
    }
    return { json };
  }
  async function unpack(d) {
    if (d.z) {
      const bin = atob(d.z), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const txt = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      return JSON.parse(txt);
    }
    return d.json ? JSON.parse(d.json) : null;
  }

  let ref = null, writing = false;
  async function push(force) {
    if (!ref || writing || (C.paused && !force)) return false;
    if (!force && G.S.lastSave <= C.lastPush) return false;
    writing = true;
    try {
      G.save();
      const body = await pack(G.S);
      const savedAt = Date.now();
      Object.assign(body, { savedAt, device: meta.device, totalLevel: totalLevel(G.S), v: 2 });
      if (JSON.stringify(body).length > 250000) { setStatus('error', 'Your save is too large to store online. It is still saved in this browser.'); return false; }
      await ref.set(body);
      C.lastPush = savedAt; markSynced(savedAt);
      C.paused = false;
      setStatus('ok', `Saved online ${fmtAgo(savedAt)}.`);
      return true;
    } catch (e) {
      if (e && e.code === 'invalid_argument') { ref = null; setStatus('error', 'This account cannot save to this game online. Progress is saved in this browser only.'); }
      else if (e && e.code === 'quota_exceeded') setStatus('error', 'Online storage is full. Progress is saved in this browser only.');
      else setStatus('warn', 'Could not reach online save. Will retry. Progress is saved in this browser.');
      return false;
    } finally { writing = false; }
  }

  async function adopt(d) {
    const S = await unpack(d);
    if (!S || S.v !== 2) throw new Error('bad save');
    backup(G.S, 'this device before the online save was loaded');
    G.adoptState(S);
    C.lastPush = Date.now(); C.paused = false;
    const sum = G.offlineProgress();
    markSynced(d.savedAt);
    UI.render();
    if (sum && (sum.actions || sum.kills || Object.keys(sum.items).length)) UI.offlineModal(sum);
    setStatus('ok', `Loaded your online save from ${fmtAgo(d.savedAt)}.`);
    UI.toast({ kind: 'info', text: 'Loaded your online save', sub: `Saved ${fmtAgo(d.savedAt)} on another device` });
  }

  // a choice between this device and the online save
  let pending = null;
  function askConflict(d, why) {
    pending = d; C.paused = true;
    setStatus('conflict', 'This device and your online save both have progress. Choose which to keep.');
    UI.modal(`<h2>Which save do you want?</h2><p class="center">${esc(why)}</p>
      <div class="cloud-choice"><div class="panel"><b>This device</b><div class="muted">Total level ${totalLevel(G.S)}</div><div class="muted">Last played ${fmtAgo(G.S.lastSave)}</div></div>
      <div class="panel"><b>Online save</b><div class="muted">Total level ${d.totalLevel || '?'}</div><div class="muted">Saved ${fmtAgo(d.savedAt)}</div></div></div>
      <p class="muted center" style="font-size:12px">The save you do not pick is replaced, but this browser keeps it as a backup that you can restore from Settings.</p>
      <div class="foot"><button class="btn btn-green" data-act="cloud-keep-online">Load online save</button><button class="btn btn-blue" data-act="cloud-keep-local">Keep this device</button></div>`);
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function start() {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    let db = null, user = null;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { return; }
    if (!db || !user) { setStatus('off', 'Sign in to claude.ai to save your progress online.'); return; }
    let uid = null;
    try { uid = await user.id(); } catch (e) { uid = null; }
    if (!uid) { setStatus('off', 'Sign in to claude.ai to save your progress online.'); return; }
    try { ref = db.doc(`data/users/${uid}/velmor_save`); } catch (e) { setStatus('error', 'Online save could not start.'); return; }
    setStatus('sync', 'Checking your online save...');
    let snap;
    try { snap = await ref.get(); } catch (e) { setStatus('warn', 'Could not reach online save. Progress is saved in this browser.'); snap = null; }
    if (snap && snap.exists) {
      const d = snap.data();
      const changedOnline = d.savedAt !== meta.syncedAt && d.device !== meta.device;
      const bootPlayed = C.bootPlayed != null ? C.bootPlayed : G.S.stats.timePlayed;
      const localProgress = played(G.S) && (meta.syncedPlayed == null || bootPlayed - meta.syncedPlayed > 60000);
      let onlinePlayed = true;
      if (changedOnline) { try { onlinePlayed = played(await unpack(d)); } catch (e) { onlinePlayed = true; } }
      if (changedOnline && !onlinePlayed && played(G.S)) await push(true);
      else if (changedOnline && !played(G.S)) await adopt(d).catch(() => setStatus('error', 'The online save could not be read.'));
      else if (changedOnline && !meta.syncedAt && localProgress) askConflict(d, 'This is the first time this device has synced, and both it and your online save have progress.');
      else if (changedOnline && localProgress) askConflict(d, 'You played on another device and on this one since they last synced.');
      else if (changedOnline) await adopt(d).catch(() => setStatus('error', 'The online save could not be read.'));
      else await push(true);
    } else if (snap) await push(true);
    // hear uploads from other devices while this one is open
    ref.onSnapshot(s => {
      if (!s.exists || s.metadata.hasPendingWrites) return;
      const d = s.data();
      if (d.device === meta.device || d.savedAt === meta.syncedAt || C.paused) return;
      askConflict(d, 'Your progress was just saved online from another device.');
    }, () => { /* the periodic upload reports problems */ });
    setInterval(() => { if (Date.now() - C.lastPush >= PUSH_EVERY) push(false); paintButton(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) push(false); });
  }

  // ---- settings actions (UI.ACT is created by ui.js before this file runs)
  const ACT = UI.ACT;
  ACT['cloud-sync'] = () => {
    if (!ref) { UI.toast({ kind: 'warn', text: 'Online save is off', sub: C.detail }); return; }
    if (C.status === 'conflict' && pending) { askConflict(pending, 'Choose which save to keep before syncing.'); return; }
    if (writing) return;
    setStatus('sync', 'Saving online...');
    push(true).then(ok => UI.toast(ok ? { kind: 'info', text: 'Saved online', sub: 'Your progress is safe in your account' } : { kind: 'warn', text: 'Could not save online', sub: C.detail }));
  };
  ACT['cloud-load'] = () => {
    if (!ref) { UI.toast({ kind: 'warn', text: C.detail }); return; }
    ref.get().then(s => { if (!s.exists) { UI.toast({ kind: 'warn', text: 'There is no online save yet' }); return; } askConflict(s.data(), 'Load your online save on this device?'); });
  };
  ACT['cloud-keep-online'] = () => { const d = pending; pending = null; UI.closeModal(); if (d) adopt(d).catch(() => setStatus('error', 'The online save could not be read.')); };
  ACT['cloud-keep-local'] = async () => {
    const d = pending; pending = null; UI.closeModal(); C.paused = false;
    if (d) { try { backup(await unpack(d), 'the online save before this device replaced it'); } catch (e) { /* ignore */ } }
    push(true);
  };
  ACT['save-undo'] = () => {
    const b = C.backupInfo(); if (!b) { UI.toast({ kind: 'warn', text: 'There is no earlier save to restore' }); return; }
    UI.modal(`<h2>Restore the earlier save?</h2><p class="center">This brings back ${esc(b.what)} (total level ${b.level}, kept ${esc(b.ago)}). The save you have now becomes the backup, so you can swap back.</p>
      <div class="foot"><button class="btn btn-green" data-act="do-save-undo">Restore</button><button class="btn" data-act="modal-close">Cancel</button></div>`);
  };
  ACT['do-save-undo'] = () => {
    const b = readBackup(); UI.closeModal(); if (!b || !b.state) return;
    let S; try { S = JSON.parse(b.state); } catch (e) { UI.toast({ kind: 'warn', text: 'The backup could not be read' }); return; }
    backup(G.S, 'the save you had before restoring');
    G.adoptState(S); C.paused = false; pending = null; UI.render();
    if (ref) push(true);
    UI.toast({ kind: 'info', text: 'Earlier save restored', sub: ref ? 'It is now your online save too' : '' });
  };

  C.start = start;
  C.push = push;
})();
