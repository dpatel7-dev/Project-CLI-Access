'use strict';
// "Delete everything": every app from here, everything they saved, and every
// trace they left on this computer. Gone, pca included.
//
//  1. Each installed app's own uninstall runs first, so it can undo what only it
//     knows how to: shoo's YouTube-only certificate and its whole-Mac setting,
//     the menu-bar helpers, background services and Mac app wrappers.
//  2. Then pca sweeps every place any of them writes to, in case something was
//     missed or an app was only half installed: their folders (with everything
//     saved in them), the commands in ~/.local/bin, background services, Mac
//     app wrappers, magpie's Quick Action, macOS's settings and caches for them,
//     the lines the installers added to your shell's start-up files, the lines
//     in your Terminal history that mention them, their temporary files, and on
//     Windows their PATH entries and pca's daily update task.
//  3. pca removes itself last, then closes this Terminal window's shell without
//     saving, so today's commands don't go back into the history.
//
// Nothing else is touched: other things in ~/.local/bin stay (and so does the
// PATH line, while they need it), and so do the rest of your history lines.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const Apps = require('./apps');

const ME = { id: 'pca', cmd: 'pca', folder: '.pca', name: 'pca' };
const EVERY = [...Apps.APPS, ME];
const CMDS = EVERY.map((a) => a.cmd);
// what each app's own uninstall needs to remove everything without asking
const HOW = { gossip: ['--yes', '--everything'], tot: ['--all'], tidy: ['--all'], scout: ['--all'], roomy: ['--all'], hey: ['--all'], den: ['all'], morph: ['all'], contrail: ['--all'] };
const ANSWER = { magpie: 'n\n', medic: 'n\n' }; // "keep what you saved?" no
// what's saved in each folder, so you know what you're about to lose
const SAVED = {
  gossip: 'your account keys, contacts and messages', tot: 'your chats and AI keys', pigeon: 'its settings and keys', tidy: 'its undo history', den: 'its settings and saved versions',
  scout: 'your questions and settings', roomy: 'its settings', hey: 'its settings', morph: 'its Python tools', shoo: 'its settings and YouTube-only certificate', magpie: 'everything you copied',
  medic: 'its diary of your Mac', flash: 'all your study cards', hum: 'your playlists, and music you dropped on it', usual: 'your details and usual orders', locket: 'YOUR PASSWORD VAULT',
  dicelink: 'its pairing with your Dice PC', tinted: 'your Windows apps, their bottles and all they saved, and Wine', workstation: "Dice Workstation's settings (your own files are never in it)", helios: 'its settings and everything it saved', contrail: 'the lobbies, accounts and stats of games you hosted', nudge: 'its settings and how many nudges so far', pca: 'pca itself',
};
const EXTRA = [
  ['.djp7', 'the light or dark setting every app shares'],
  ['.gossip-server', "gossip's server, if you ran one"],
  ['.gossip-turn', "gossip's call relay, if you ran one"],
  ['locket for Chrome', 'locket in Chrome'],
  ['Pigeon', "pigeon's synced folder, with the files in it"],
  [path.join('Applications', 'Tinted Apps'), "tinted's Windows apps in Launchpad"],
];
const SITE = /djp7\.pythonanywhere\.com|dpatel7-dev|Project-CLI-Access|locket for Chrome/i;
const MAC_LIBRARY = ['Preferences', 'Caches', 'WebKit', 'HTTPStorages', 'Saved Application State', 'Application Support', 'Logs', 'Cookies'];
const START_FILES = ['.zshrc', '.zprofile', '.zshenv', '.zlogin', '.bash_profile', '.bashrc', '.bash_login', '.profile', path.join('.config', 'fish', 'config.fish')];
const INSTALLER_NAMES = new Set([...EVERY.map((a) => a.name.toLowerCase()), ...CMDS, 'tree of thought', 'project cli access']);
const TEMP = new RegExp(`^(${CMDS.join('|')})-[A-Za-z0-9]{6}$`);

// what pca can't reach in Chrome (shown before and after, but not by --0trace, which prints nothing it doesn't have to)
const CHROME = [
  'In Chrome, if you added locket in Chrome: open chrome://extensions and click Remove on locket.',
  "To clear the websites from Chrome's history too: open chrome://history and search for djp7 and for 127.0.0.1, then delete them.",
];

const exists = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
const read = (p, enc = 'utf8') => { try { return fs.readFileSync(p, enc); } catch { return null; } };
const list = (d) => { try { return fs.readdirSync(d); } catch { return []; } };

/** How much is in a folder (and how many files), without taking forever on a huge one. */
function measure(p, cap = 60000) {
  let bytes = 0, files = 0, seen = 0;
  const walk = (q) => {
    if (seen++ > cap) return;
    let st;
    try { st = fs.lstatSync(q); } catch { return; }
    if (st.isDirectory()) { for (const n of list(q)) walk(path.join(q, n)); } else { bytes += st.size; files++; }
  };
  walk(p);
  return { bytes, files, more: seen > cap };
}
const size = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(b < 10485760 ? 1 : 0)} MB` : `${(b / 1073741824).toFixed(1)} GB`);

// ── the Terminal history ─────────────────────────────────────────────────────

/** Does this history line (a command someone typed) mention any of the apps? */
function mentions(command) {
  const c = command.replace(/^: \d+:\d+;/, '').replace(/^- cmd: /, '').trim(); // zsh's and fish's own bits
  if (SITE.test(c)) return true;
  if (EVERY.some((a) => c.includes(`/${a.folder}/`) || c.includes(`~/${a.folder}`))) return true;
  const first = c.replace(/^(sudo|exec|time|command|noglob)\s+/, '').split(/\s+/)[0] || '';
  return CMDS.includes(path.basename(first).replace(/\.cmd$/i, ''));
}

/** A history file without the commands that mention the apps: { text, dropped }. */
function scrub(text, kind = 'zsh') {
  const lines = text.split('\n');
  const keep = [];
  let dropped = 0;
  for (let i = 0; i < lines.length; i++) {
    if (kind === 'fish') {
      if (/^- cmd: /.test(lines[i])) {
        const entry = [lines[i]];
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) entry.push(lines[++i]);
        if (mentions(entry[0])) dropped++; else keep.push(...entry);
      } else keep.push(lines[i]);
      continue;
    }
    // a command can carry on over several lines (ending in \ , or ` in PowerShell)
    const entry = [lines[i]];
    const goesOn = (l) => (kind === 'ps' ? /`$/.test(l) : /(^|[^\\])(\\\\)*\\$/.test(l));
    while (goesOn(entry[entry.length - 1]) && i + 1 < lines.length) entry.push(lines[++i]);
    if (entry[0] && mentions(entry.join(' '))) {
      dropped++;
      if (kind === 'bash' && keep.length && /^#\d+$/.test(keep[keep.length - 1])) keep.pop(); // its time stamp
    } else keep.push(...entry);
  }
  return { text: keep.join('\n'), dropped };
}

function historyFiles(home, platform) {
  const out = [];
  const add = (file, kind) => { if (exists(file)) out.push({ file, kind }); };
  add(process.env.HISTFILE && process.env.HISTFILE.startsWith(home) ? process.env.HISTFILE : path.join(home, '.zsh_history'), 'zsh');
  if (!out.length || out[0].file !== path.join(home, '.zsh_history')) add(path.join(home, '.zsh_history'), 'zsh');
  add(path.join(home, '.bash_history'), 'bash');
  add(path.join(home, '.local', 'share', 'fish', 'fish_history'), 'fish');
  for (const n of list(path.join(home, '.zsh_sessions'))) if (/\.history/.test(n)) add(path.join(home, '.zsh_sessions', n), 'zsh');
  if (platform === 'win32') add(path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'PowerShell', 'PSReadLine', 'ConsoleHost_history.txt'), 'ps');
  return [...new Map(out.map((h) => [h.file, h])).values()];
}

// ── finding everything ───────────────────────────────────────────────────────

/** Everything there is to remove, found but not touched yet. */
function survey({ home = os.homedir(), platform = process.platform, tmp = os.tmpdir() } = {}) {
  const p = { home, platform, apps: [], folders: [], launchers: [], agents: [], bundles: [], library: [], services: [], startup: [], history: [], temp: [], winPath: [], manual: [] };
  const savedHome = process.env.HOME;
  // the apps that are installed, for their own uninstall
  try {
    process.env.HOME = home;
    for (const a of Apps.APPS) {
      const st = Apps.status(a);
      if (st) p.apps.push({ app: a, version: st.version, launcher: st.launcher || a.cmd, args: ['uninstall', ...(HOW[a.id] || [])], input: ANSWER[a.id] || null });
    }
  } finally { if (savedHome === undefined) delete process.env.HOME; else process.env.HOME = savedHome; }

  // their folders, with everything saved in them
  for (const a of EVERY) {
    const f = path.join(home, a.folder);
    if (exists(f)) p.folders.push({ path: f, label: a.id === 'pca' ? 'pca itself' : `${a.name}: ${SAVED[a.id]}`, app: a.id, ...measure(f) });
  }
  for (const [name, label] of EXTRA) {
    const f = path.join(home, name);
    if (exists(f)) p.folders.push({ path: f, label, ...measure(f) });
  }
  // the commands (only the ones the installers wrote)
  const bin = path.join(home, '.local', 'bin');
  for (const c of CMDS) {
    for (const f of [path.join(bin, c), path.join(bin, c + '.cmd')]) {
      const t = read(f);
      if (t !== null && (/launcher|_ROOT|\/\.[a-z]+\/(app|node)\//i.test(t) || EVERY.some((a) => t.includes(a.folder)))) p.launchers.push({ path: f });
    }
  }
  // and whatever an app's folder says is its launcher (the installers write that down)
  for (const a of EVERY) {
    const l = (read(path.join(home, a.folder, 'launcher')) || '').trim();
    if (l && l.startsWith(bin + path.sep) && exists(l) && !p.launchers.some((x) => x.path === l)) p.launchers.push({ path: l });
  }
  const ours = new Set(p.launchers.map((l) => path.basename(l.path)));
  p.binEmptyAfter = list(bin).every((n) => ours.has(n));

  if (platform === 'darwin') {
    const lib = path.join(home, 'Library');
    for (const n of list(path.join(lib, 'LaunchAgents'))) {
      if (/^dev\.dpatel7\..*\.plist$/.test(n)) p.agents.push({ path: path.join(lib, 'LaunchAgents', n), label: n.replace(/\.plist$/, '') });
    }
    for (const dir of [path.join(home, 'Applications'), '/Applications']) {
      for (const n of list(dir)) {
        if (!/\.app$/.test(n)) continue;
        const info = read(path.join(dir, n, 'Contents', 'Info.plist')) || '';
        const id = (/<key>CFBundleIdentifier<\/key>\s*<string>([^<]+)<\/string>/.exec(info) || [])[1] || '';
        if (/^dev\.dpatel7\./.test(id)) {
          if (dir === '/Applications') p.manual.push(`${path.join(dir, n)} is in the main Applications folder: drag it to the Bin (it may ask for an administrator's password).`);
          else p.bundles.push({ path: path.join(dir, n), id });
        }
      }
    }
    for (const n of list(path.join(lib, 'Services'))) {
      const wf = path.join(lib, 'Services', n);
      if (/\.workflow$/.test(n) && (n === 'Magpie.workflow' || /magpie|dev\.dpatel7\./i.test(read(path.join(wf, 'Contents', 'document.wflow')) || ''))) p.services.push({ path: wf });
    }
    for (const d of MAC_LIBRARY) for (const n of list(path.join(lib, d))) if (/^dev\.dpatel7\./.test(n)) p.library.push({ path: path.join(lib, d, n) });
  }

  // the lines the installers added to your shell's start-up files
  for (const name of START_FILES) {
    const file = path.join(home, name);
    const text = read(file, 'latin1');
    if (text === null) continue;
    const lines = text.split('\n');
    const drop = new Set();
    let pathLines = 0;
    lines.forEach((l, i) => {
      const m = /^# Added by the (.+) installer\s*$/.exec(l);
      if (!m || !INSTALLER_NAMES.has(m[1].toLowerCase())) return;
      drop.add(i);
      if (i > 0 && lines[i - 1].trim() === '') drop.add(i - 1);
      const next = lines[i + 1] || '';
      if (/\.local\/bin/.test(next) && /^(export PATH=|fish_add_path)/.test(next)) {
        pathLines++;
        if (p.binEmptyAfter) drop.add(i + 1);
      }
    });
    if (drop.size) p.startup.push({ file, drop: [...drop].sort((a, b) => a - b), keptPath: pathLines && !p.binEmptyAfter });
  }
  // the Terminal history
  for (const h of historyFiles(home, platform)) {
    const t = read(h.file, 'latin1');
    if (t === null) continue;
    const { dropped } = scrub(t, h.kind);
    if (dropped) p.history.push({ ...h, count: dropped });
  }
  // temporary files
  for (const n of list(tmp)) if (TEMP.test(n)) p.temp.push({ path: path.join(tmp, n) });
  // pip's download cache, which morph's Python packages went through
  if (p.folders.some((f) => f.app === 'morph') || p.apps.some((a) => a.app.id === 'morph')) {
    const pip = platform === 'darwin' ? path.join(home, 'Library', 'Caches', 'pip') : platform === 'win32' ? path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'pip', 'Cache') : path.join(home, '.cache', 'pip');
    if (exists(pip)) p.folders.push({ path: pip, label: "pip's download cache (morph's Python packages went through it; it's only a cache)", ...measure(pip) });
  }
  p.manual.push(...CHROME);
  return p;
}

/** How many separate things will go. */
function count(p) {
  return p.apps.length + p.folders.length + p.launchers.length + p.agents.length + p.bundles.length + p.services.length + p.library.length
    + p.startup.reduce((n, s) => n + s.drop.length, 0) + p.history.reduce((n, h) => n + h.count, 0) + p.temp.length;
}

/** The list to show before anything happens. */
function describe(p, { tilde = true } = {}) {
  const t = (f) => (tilde ? f.replace(p.home, '~') : f);
  const out = [];
  const head = (s) => out.push('', `  ${s}`);
  if (p.apps.length) {
    head('Apps (each one\'s own uninstall runs first)');
    out.push('    ' + p.apps.map((a) => `${a.app.name} ${a.version}`).join(', '));
  }
  if (p.folders.length) {
    head('Folders, with everything saved in them');
    const w = Math.max(...p.folders.map((f) => t(f.path).length));
    for (const f of p.folders) out.push(`    ${t(f.path).padEnd(w)}  ${size(f.bytes).padStart(7)}  ${f.label}${f.files ? ` (${f.files}${f.more ? '+' : ''} file${f.files === 1 && !f.more ? '' : 's'})` : ''}`);
  }
  const row = (label, items, show) => { if (items.length) out.push(`    ${label.padEnd(30)} ${show(items)}`); };
  if (p.launchers.length + p.agents.length + p.bundles.length + p.services.length + p.library.length + p.temp.length) head('Other bits they left');
  row('Commands in ~/.local/bin', p.launchers, (x) => x.map((l) => path.basename(l.path)).join(', '));
  row('Background services', p.agents, (x) => x.map((a) => a.label.replace('dev.dpatel7.', '')).join(', '));
  row('Mac app wrappers', p.bundles, (x) => x.map((b) => path.basename(b.path)).join(', '));
  row("magpie's Quick Action", p.services, (x) => x.map((s) => path.basename(s.path)).join(', '));
  row("macOS's settings and caches", p.library, (x) => `${x.length}`);
  row('Temporary files', p.temp, (x) => `${x.length}`);
  if (p.startup.length) {
    head("Lines the installers added to your shell's start-up files");
    for (const s of p.startup) out.push(`    ${t(s.file)}: ${s.drop.length} line${s.drop.length === 1 ? '' : 's'}${s.keptPath ? ' (the PATH line for ~/.local/bin stays: other things in there need it)' : ''}`);
  }
  if (p.history.length) {
    head('Your Terminal history');
    for (const h of p.history) out.push(`    ${t(h.file)}: ${h.count} command${h.count === 1 ? '' : 's'} that mention${h.count === 1 ? 's' : ''} these apps`);
  }
  head('Last of all');
  out.push('    pca itself, then this Terminal window\'s shell closes without saving,', '    so today\'s commands don\'t go back into the history.');
  return out;
}

// ── removing it all ──────────────────────────────────────────────────────────

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function defaultRun(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: opts.timeout || 20000, ...opts });
  return { status: r.status, stdout: r.stdout || '', error: r.error };
}

/** The process ids of this one and the ones that started it (so pca doesn't stop itself). */
function family(run) {
  const mine = new Set([process.pid, process.ppid]);
  const r = run('ps', ['-axo', 'pid=,ppid=,command=']);
  const rows = (r.stdout || '').split('\n').map((l) => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cmd: m[3] }));
  let p = process.ppid;
  for (let i = 0; i < 20; i++) { const row = rows.find((x) => x.pid === p); if (!row) break; mine.add(row.ppid); p = row.ppid; }
  return { rows, mine };
}

/** Stop anything still running from the apps' folders (servers, panels, helpers). */
function stopAll(p, run) {
  if (p.platform === 'win32') return 0;
  const { rows, mine } = family(run);
  const marks = [...EVERY.map((a) => path.join(p.home, a.folder) + path.sep), path.join(p.home, '.gossip-server') + path.sep, 'dev.dpatel7.'];
  const them = rows.filter((r) => !mine.has(r.pid) && marks.some((m) => r.cmd.includes(m)));
  for (const r of them) { try { process.kill(r.pid, 'SIGTERM'); } catch { /* gone already */ } }
  if (them.length) sleep(700);
  for (const r of them) { try { process.kill(r.pid, 'SIGKILL'); } catch { /* gone */ } }
  return them.length;
}

/** Do it. say(line) reports as it goes (quiet: the apps' own uninstalls say nothing either); returns { removed, failed, manual }. */
function wipe(p, { run = defaultRun, say = () => {}, appsFirst = true, quiet = false } = {}) {
  const failed = [];
  let removed = 0;
  const rm = (f) => {
    try { fs.rmSync(f, { recursive: true, force: true, maxRetries: 2 }); removed++; } catch (e) { failed.push(`${f} (${e.code || e.message})`); }
  };

  // 1. each app's own uninstall
  if (appsFirst) {
    for (const a of p.apps) {
      say(`Removing ${a.app.name}…`);
      const [cmd, argv, opts] = Apps.runnable(a.launcher, a.args, p.platform);
      const r = run(cmd, argv, {
        stdio: [a.input ? 'pipe' : quiet ? 'ignore' : 'inherit', quiet ? 'ignore' : 'inherit', quiet ? 'ignore' : 'inherit'], input: a.input || undefined, timeout: a.app.id === 'shoo' ? 300000 : 120000,
        ...opts, env: { ...process.env, PCA_OPENED: '1' },
      });
      if (r.status !== 0) say(`  (${a.app.name}'s own uninstall didn't finish; pca removes what it left)`);
      if (r.status !== 0 && a.app.id === 'shoo' && p.platform === 'darwin') {
        p.manual.push("shoo's own uninstall didn't finish, so its YouTube-only certificate may still be trusted: open Keychain Access, search for shoo, and delete it. If you'd turned on shoo for the whole Mac, also check System Settings > Network > (your Wi-Fi) > Details > Proxies.");
      }
    }
  }
  // 2. the sweep
  say('Sweeping up everything they left…');
  stopAll(p, run);
  if (p.platform === 'darwin') {
    const uid = typeof process.getuid === 'function' ? process.getuid() : 501;
    for (const a of p.agents) { run('launchctl', ['bootout', `gui/${uid}`, a.path]); run('launchctl', ['remove', a.label]); rm(a.path); }
    const lsregister = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
    for (const b of p.bundles) { run(lsregister, ['-u', b.path]); run('tccutil', ['reset', 'All', b.id]); rm(b.path); }
    for (const s of p.services) rm(s.path);
    if (p.services.length) run('/System/Library/CoreServices/pbs', ['-update']);
    for (const l of p.library) {
      if (/\/Preferences\/dev\.dpatel7\..*\.plist$/.test(l.path)) run('defaults', ['delete', path.basename(l.path, '.plist')]);
      rm(l.path);
    }
  }
  if (p.platform === 'win32') {
    run('schtasks', ['/Delete', '/TN', 'pca-update', '/F']);
    const folders = EVERY.map((a) => path.join(p.home, a.folder).toLowerCase());
    const r = run('powershell', ['-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('Path','User')"]);
    const parts = (r.stdout || '').trim().split(';').filter(Boolean);
    const keep = parts.filter((x) => !folders.some((f) => x.toLowerCase().startsWith(f)));
    if (keep.length !== parts.length) {
      run('powershell', ['-NoProfile', '-Command', `[Environment]::SetEnvironmentVariable('Path', '${keep.join(';').replace(/'/g, "''")}', 'User')`]);
      removed += parts.length - keep.length;
    }
  }
  for (const t of p.temp) rm(t.path);
  for (const l of p.launchers) if (path.basename(l.path) !== 'pca' && path.basename(l.path) !== 'pca.cmd') rm(l.path);
  for (const f of p.folders) if (path.basename(f.path) !== '.pca') rm(f.path);
  // the start-up files
  for (const s of p.startup) {
    try {
      const lines = fs.readFileSync(s.file, 'latin1').split('\n');
      const drop = new Set(s.drop);
      fs.writeFileSync(s.file, lines.filter((_, i) => !drop.has(i)).join('\n'), 'latin1');
      removed += drop.size;
    } catch (e) { failed.push(`${s.file} (${e.code || e.message})`); }
  }
  // the Terminal history: every history file as it is now, so the command that started this goes too
  const histories = new Map(p.history.map((h) => [h.file, h]));
  for (const h of historyFiles(p.home, p.platform)) if (!histories.has(h.file)) histories.set(h.file, h);
  for (const h of histories.values()) {
    try {
      const { text, dropped } = scrub(fs.readFileSync(h.file, 'latin1'), h.kind);
      if (!dropped) continue;
      fs.writeFileSync(h.file, text, 'latin1');
      removed += dropped;
    } catch (e) { if (e.code !== 'ENOENT') failed.push(`${h.file} (${e.code || e.message})`); }
  }
  // 3. pca itself
  for (const l of p.launchers) if (/^pca(\.cmd)?$/.test(path.basename(l.path))) rm(l.path);
  const me = p.folders.find((f) => path.basename(f.path) === '.pca');
  if (me) {
    if (p.platform === 'win32') {
      // Windows won't delete a program while it's running: do it a moment after pca exits
      // (as typed: Node would otherwise put backslashes before the quotes, which cmd doesn't understand)
      const child = require('child_process').spawn('cmd', ['/d', '/c', `ping -n 3 127.0.0.1 >nul & rmdir /s /q "${me.path}"`], { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true });
      child.unref();
      removed++;
    } else rm(me.path);
  }
  const bin = path.join(p.home, '.local', 'bin');
  if (exists(bin) && !list(bin).length) { try { fs.rmdirSync(bin); } catch { /* fine */ } }
  const local = path.join(p.home, '.local');
  if (exists(local) && !list(local).length) { try { fs.rmdirSync(local); } catch { /* fine */ } }
  return { removed, failed, manual: p.manual };
}

/** This Terminal window's shell, if pca was started straight from one (to close it without saving history). */
function parentShell(run = defaultRun) {
  if (process.platform === 'win32') return null;
  const r = run('ps', ['-o', 'comm=', '-p', String(process.ppid)]);
  return /(^|\/|-)(zsh|bash|sh|fish|dash|ksh)$/.test((r.stdout || '').trim()) ? process.ppid : null;
}

module.exports = { survey, describe, wipe, count, scrub, mentions, parentShell, size, CMDS, CHROME };
