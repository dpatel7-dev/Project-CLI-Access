'use strict';
// Project CLI Access: one screen, every project. Pick one and open it.
//
//      project cli access                                       v1.0.0
//
//      ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
//      │      [Pebble]      │  │      [Rowan]       │  │       [Coo]        │
//      │  gossip            │  │  tree of thought   │  │  pigeon            │
//      │  encrypted chat    │  │  many AI models    │  │  files between …   │
//      │  ✓ v0.9.0          │  │  not installed     │  │  ✓ v1.0.0          │
//      └────────────────────┘  └────────────────────┘  └────────────────────┘
//
//      ← → choose · enter open · u update · x remove · q quit

const A = require('./ansi');
const S = require('./sprite');
const Apps = require('./apps');
const U = require('./updates');
const { Tui, fit, center, spread } = require('./tui');
const pkg = require('../package.json');

const Look = require('./look');

// pca paints its own background: dark, or light (press L; every app follows)
const PAPERS = {
  dark: { bg: '#121417', fg: '#e4e6ea', dim: '#80868f', faint: '#41464e' },
  light: { bg: '#f6f5f2', fg: '#1d1c1a', dim: '#6b6f78', faint: '#a9a49a' },
};
let P = PAPERS.dark;
const dim = (s) => A.paint(s, { fg: P.dim });
const faint = (s) => A.paint(s, { fg: P.faint });
/** An app's colour, darkened when it would be too pale to read on light paper. */
function tone(c) {
  if (P !== PAPERS.light) return c;
  const n = parseInt(String(c).slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum < 0.55) return c;
  const k = 0.55 / lum * 0.82;
  r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k);
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const LOOK_SAY = {
  light: 'Light, for every app: pca, their windows and side panels. Press L again for dark.',
  dark: 'Dark, for every app: pca, their windows and side panels. Press L again to follow your Mac.',
  auto: 'Following your Mac: light by day, dark at night (if your Mac does that). Press L for light.',
};

class App {
  constructor({ input = process.stdin, output = process.stdout, exit = (code) => process.exit(code) } = {}) {
    this.sel = 0;
    this.exit = exit;
    this.input = input;
    this.flash = null;
    this.armed = null;
    this.refresh();
    this.look = Look.read();
    P = PAPERS[Look.resolved()];
    this.ui = new Tui({ input, output, paper: { bg: P.bg, fg: P.fg }, render: (w, h) => this.frame(w, h) });
    this.ui.on('key', (s, k) => this.onKey(s, k));
    this.ui.on('mouse', (m) => { if (m.click && this.hit) { const i = this.hit(m.x, m.y); if (i >= 0) { if (i === this.sel) this.open(); else this.sel = i; this.ui.schedule(); } } });
  }

  refresh() { this.state = Apps.APPS.map((a) => Apps.status(a)); }

  run() {
    return new Promise((resolve) => {
      this.done = resolve;
      this.ui.start();
      this.tick();
      this.autoUpdate();
    });
  }

  tick() {
    this.ticker = setInterval(() => { if (this.flash && this.flash.until < Date.now()) { this.flash = null; this.ui.schedule(); } }, 300);
    // following the Mac: notice when it switches between light and dark
    this.lookTicker = setInterval(() => { if (Look.read() === 'auto' && PAPERS[Look.resolved()] !== P) this.paint(); }, 15000);
  }

  /** Wait until the updates running in the background have finished. */
  afterUpdates() {
    if (!this.updating) return Promise.resolve();
    return new Promise((r) => { const before = this.waiting; this.waiting = () => { if (before) before(); r(); }; });
  }

  /** Bring everything that's behind up to date, quietly, while you look around. */
  async autoUpdate({ force = false } = {}) {
    this.behind = {};
    let list = [];
    try { list = await U.check({ force }); } catch { return; }
    for (const u of list) this.behind[u.app.id] = u.want;
    this.ui.schedule();
    if (!list.length) { if (force) this.say('Everything is up to date.'); return; }
    if (!U.autoOn() && !force) return this.say(`Updates are ready: ${list.map((u) => `${u.app.cmd} ${u.want}`).join(', ')}. Press U to get them.`, 6000);
    this.updating = true;
    const done = [];
    for (const u of list) {
      // never swap an app's files while you're using it: wait until you leave it
      while (this.inApp === u.app.id) await new Promise((r) => { this.left = r; });
      this.busy = { id: u.app.id, text: `Updating ${u.app.name} to ${u.want}…` };
      this.ui.schedule();
      const ok = await U.quietInstall(u.app, (line) => { this.busy = { id: u.app.id, text: `Updating ${u.app.name} to ${u.want}: ${line}` }; this.ui.schedule(); });
      if (ok) { done.push(`${u.app.cmd} ${u.want}`); delete this.behind[u.app.id]; }
      else this.say(`Couldn't update ${u.app.name} right now. Press u on it to see why.`, 6000);
    }
    this.busy = null;
    this.updating = false;
    this.refresh();
    // a new pca: start it - but not while an app is open, or both would read your keys
    if (done.some((d) => d.startsWith('pca '))) { if (this.inApp) { this.restartLater = true; return; } return this.restart(); }
    if (done.length) this.say(`Updated ${done.join(', ')}.`, 6000);
    if (this.waiting) { const w = this.waiting; this.waiting = null; w(); }
  }

  /** pca itself was just updated: start the new one in its place. */
  restart() {
    clearInterval(this.ticker); clearInterval(this.lookTicker);
    this.ui.stop();
    process.stdout.write('\n  Project CLI Access was updated. Starting the new one…\n');
    const { spawnSync } = require('child_process');
    const r = spawnSync(process.execPath, [process.argv[1]], { stdio: 'inherit', env: { ...process.env, PCA_UPDATED: '1' } });
    process.exit(r.status === null ? 1 : r.status);
  }

  quit() {
    clearInterval(this.ticker); clearInterval(this.lookTicker);
    this.ui.stop();
    if (this.done) this.done();
  }

  say(text, ms = 4000) { this.flash = { text, until: Date.now() + ms }; this.ui.schedule(); }

  /** Open the chosen project (installing it first if it isn't here yet). */
  async open() {
    const app = Apps.APPS[this.sel];
    if (this.updating && this.busy) { this.say(`One moment: finishing updates first (${this.busy.text.split(':')[0]}).`, 3000); await this.afterUpdates(); }
    await this.ui.suspend(async () => {
      if (!Apps.status(app)) {
        process.stdout.write(`\n  ${app.name} isn't installed yet - installing it now.\n`);
        if (!Apps.install(app)) { await pause(); return; }
      }
      this.inApp = app.id;
      let code;
      const began = Date.now();
      try { code = await Apps.launch(app); } finally { this.inApp = null; if (this.left) { const l = this.left; this.left = null; l(); } }
      if (code === 127) { process.stdout.write(`\n  Couldn't start ${app.name}. Try installing it again (u).\n`); await pause(); }
      // it stopped with an error, or finished so fast you couldn't have read it: keep it on screen
      else if (code !== 0 && code !== 130) { process.stdout.write(`\n  ${app.name} stopped with a problem (the message is above). Updating it often fixes it: press u on it in pca.\n`); await pause(this.input); }
      else if (Date.now() - began < 4000) await pause(this.input);
    });
    if (this.restartLater) return this.restart();
    this.refresh();
    this.say(`Back from ${app.name}.`, 2000);
  }

  async update(all) {
    if (this.updating) return this.say('Already updating: one moment.');
    if (all) return this.autoUpdate({ force: true });
    const list = [Apps.APPS[this.sel]];
    if (!list.length) return this.say('Nothing installed yet. Press enter to install one.');
    await this.ui.suspend(async () => {
      let ok = true;
      for (const a of list) { process.stdout.write(`\n  ── ${a.name} ──\n`); ok = Apps.install(a) && ok; }
      if (!ok) await pause();
    });
    this.refresh();
    this.say(`Updated ${list.map((a) => a.name).join(', ')}.`);
  }

  async remove() {
    const app = Apps.APPS[this.sel];
    if (!this.state[this.sel]) return this.say(`${app.name} isn't installed.`);
    if (this.armed !== app.id) { this.armed = app.id; return this.say(`Press x again to uninstall ${app.name} from this computer.`, 3000); }
    this.armed = null;
    await this.ui.suspend(async () => { Apps.uninstall(app); });
    this.refresh();
    this.say(`Uninstalled ${app.name}.`);
  }

  /** Every app, everything they saved, every trace they left, and pca: shows it all, then asks. */
  async deleteEverything(args = []) {
    if (this.deleting) return;
    this.deleting = true;
    // an update finishing halfway through would put an app straight back
    if (this.updating) { this.say('One moment: finishing updates first, then delete everything.', 6000); await this.afterUpdates(); }
    clearInterval(this.ticker); clearInterval(this.lookTicker);
    this.ui.stop();
    let r;
    try { r = await require('./cli').runDeleteEverything(args, { input: this.input, output: this.ui.output }); } catch (e) { r = { code: 1, deleted: false, note: e.message }; }
    this.deleting = false;
    // it's all gone, pca too: leave what it did on the screen, don't go back to the picker
    if (r.deleted) return this.exit(r.code);
    this.ui.start();
    this.tick();
    this.refresh();
    if (r.note) this.say(r.note, 7000);
    this.ui.schedule();
  }

  /** What changed in the newest version of the chosen app (its changelog, from GitHub). */
  async whatsNew() {
    const app = Apps.APPS[this.sel];
    this.say(`Looking up what's new in ${app.name}…`, 3000);
    let text;
    try { text = await Apps.changes(app); } catch (e) { return this.say(`Couldn't get ${app.name}'s changelog right now (${e.message}).`, 6000); }
    await this.ui.suspend(async () => {
      const c = A.paint(app.name, { bold: true, fg: app.color });
      process.stdout.write(`\n  ${c} ${dim('· what\'s new')}\n\n`);
      for (const l of text.split('\n')) process.stdout.write('  ' + (/^## /.test(l) ? A.paint(l.replace(/^## /, ''), { bold: true, fg: app.color }) : l.replace(/^- /, '· ')) + '\n');
      await pause();
    });
  }

  /** Light, dark, or follow the Mac: for pca and every app. */
  cycleLook() {
    const next = { auto: 'light', light: 'dark', dark: 'auto' }[Look.read()] || 'light';
    Look.write(next);
    this.paint();
    this.say(LOOK_SAY[next], 7000);
  }
  paint() {
    P = PAPERS[Look.resolved()];
    this.ui.setPaper({ bg: P.bg, fg: P.fg });
  }

  onKey(s, k) {
    if (k.ctrl && (k.name === 'c' || k.name === 'd')) return this.quit();
    const n = Apps.APPS.length;
    if (k.name === 'left' || k.name === 'up' || (k.shift && k.name === 'tab')) this.sel = (this.sel - 1 + n) % n;
    else if (k.name === 'right' || k.name === 'down' || k.name === 'tab') this.sel = (this.sel + 1) % n;
    else if (/^[1-9]$/.test(s || '') && Number(s) <= n) { this.sel = Number(s) - 1; this.open(); }
    else if (k.name === 'return' || k.name === 'space') this.open();
    else if (s === 'u') this.update(false);
    else if (s === 'U') this.update(true);
    else if (s === 'x') this.remove();
    else if (s === 'X') return this.deleteEverything();
    else if (s === 'w' || s === 'n') this.whatsNew();
    else if (s === 'l' || s === 'L') this.cycleLook();
    else if (s === 'q' || k.name === 'escape') return this.quit();
    if (s !== 'x') this.armed = null;
    this.ui.schedule();
  }

  frame(W, H) {
    const lines = [];
    const n = Apps.APPS.length;
    // how big the pictures are in this terminal (small whole-cell ones in macOS Terminal)
    const pics = Apps.APPS.map((a) => S.size(a.grid, a.mini));
    const picW = Math.max(...pics.map((p) => p.w));
    const picH = Math.max(...pics.map((p) => p.h));
    const minW = Math.max(26, picW + 4);
    this.picH = picH;
    // one row when it fits; otherwise rows of cards, as many across as fit
    let cols = W >= n * minW + 6 ? n : Math.max(1, Math.min(n, Math.floor((W - 4) / (minW + 2))));
    if (cols > 1 && cols < n) cols = Math.ceil(n / Math.ceil(n / cols)); // even rows: 3 + 2, not 4 + 1
    const rows = Math.ceil(n / cols);
    const cardW = cols === 1 ? Math.min(W - 6, 48) : Math.min(32, Math.floor((W - 6 - 2 * (cols - 1)) / cols));
    const gridW = cols * cardW + 2 * (cols - 1);
    const left = Math.max(1, Math.floor((W - gridW) / 2));
    // mascots when there's room for them: on every card, or just the chosen one
    const allPics = rows * (picH + 6) + 9 <= H && cardW - 2 >= picW;
    const onePic = (rows - 1) * 6 + picH + 6 + 9 <= H && cardW - 2 >= picW;
    lines.push('');
    const span = Math.max(10, gridW);
    const tag = span >= 60 ? dim('  ·  one command, every project') : '';
    lines.push(' '.repeat(left) + spread(A.paint('project cli access', { bold: true }) + tag, faint(`v${pkg.version}`), span));
    lines.push('');
    const cards = Apps.APPS.map((a, i) => this.card(a, this.state[i], i === this.sel, cardW, allPics || (onePic && i === this.sel)));
    const rects = [];
    for (let r = 0; r < rows; r++) {
      const row = cards.slice(r * cols, (r + 1) * cols);
      const top = lines.length;
      const h = Math.max(...row.map((c) => c.length));
      for (let y = 0; y < h; y++) lines.push(' '.repeat(left) + row.map((c) => c[y] || ' '.repeat(cardW)).join('  '));
      row.forEach((c, k) => rects.push({ x: left + k * (cardW + 2), y: top, w: cardW, h: c.length }));
      if (r < rows - 1) lines.push('');
    }
    lines.push('');
    const app = Apps.APPS[this.sel];
    const st = this.state[this.sel];
    const what = st ? `enter opens ${app.cmd}` : `enter installs and opens ${app.cmd}`;
    const lk = { auto: 'follows Mac', light: 'light', dark: 'dark' }[Look.read()];
    const hint = W - left >= 134 ? `← → choose · ${what} · w what's new · u update · U update all · l look: ${lk} · x remove · X delete everything · q quit` : W - left >= 116 ? `← → choose · ${what} · w what's new · u update · U update all · l look: ${lk} · x remove · q quit` : `← → · enter open · w new · u update · l look: ${lk} · x remove · q quit`;
    const busyApp = this.busy && (Apps.APPS.find((a) => a.id === this.busy.id) || { color: '#d9d4e8' });
    const footer = this.flash ? A.paint(this.flash.text, { fg: tone(app.color) }) : this.busy ? A.paint('↻ ' + this.busy.text, { fg: tone(busyApp.color) }) : dim(hint);
    lines.push(' '.repeat(left) + A.clip(footer, Math.max(10, W - left - 1)));
    lines.push('');
    lines.push(' '.repeat(left) + faint(`from ${Apps.site().replace(/^https?:\/\//, '')}`));
    const extra = Math.max(0, Math.floor((H - lines.length) / 3)); // sit a little above the middle
    const out = Array(extra).fill('').concat(lines).slice(0, H);
    this.hit = (x, y) => rects.findIndex((r) => x >= r.x && x < r.x + r.w && y - extra >= r.y && y - extra < r.y + r.h);
    return { lines: out };
  }

  card(app, st, on, w, full) {
    const border = on ? tone(app.color) : P.faint;
    const B = (s) => A.paint(s, { fg: border });
    const inner = w - 2;
    const out = [];
    out.push(B('╭' + '─'.repeat(inner) + '╮'));
    if (full) {
      const pic = S.picture(app.grid, app.mini, app.ink, { bg: P.bg });
      // every card's picture sits on the same line, so the names line up
      for (let i = pic.length; i < (this.picH || 0); i++) out.push(B('│') + ' '.repeat(inner) + B('│'));
      for (const l of pic) out.push(B('│') + center(l, inner) + B('│'));
    }
    const row = (s) => out.push(B('│') + fit(' ' + A.clip(s, inner - 2), inner) + B('│'));
    row(A.paint(app.name, { bold: true, fg: on ? tone(app.color) : P.fg }));
    row(dim(app.about));
    if (full) row(faint(app.more));
    const want = this.behind && this.behind[app.id];
    const now = this.busy && this.busy.id === app.id;
    row(!st ? faint('not installed yet')
      : now ? A.paint('↻ ', { fg: tone(app.color) }) + dim(`v${st.version} → ${want || 'newest'}`)
        : want ? A.paint('↑ ', { fg: tone('#f2b33d') }) + dim(`v${st.version}`) + A.paint(`  ${want} is out`, { fg: tone('#f2b33d') })
          : A.paint('✓ ', { fg: tone(app.color) }) + dim(`v${st.version}`) + faint(`  ·  ${app.cmd}`));
    out.push(B('╰' + '─'.repeat(inner) + '╯'));
    return out;
  }
}

function pause(input = process.stdin) {
  return new Promise((resolve) => {
    process.stdout.write('\n  Press Enter to go back to pca.');
    const done = () => { input.removeListener('data', done); if (input.pause) input.pause(); resolve(); };
    if (input.resume) input.resume();
    input.once('data', done);
  });
}

module.exports = { App };
