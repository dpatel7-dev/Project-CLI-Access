'use strict';
// `pca` and its sub-commands.

const fs = require('fs');
const path = require('path');
const A = require('./ansi');
const Apps = require('./apps');
const U = require('./updates');
const pkg = require('../package.json');

const HELP = `
  Project CLI Access ${pkg.version} - one command for every project

  pca                     pick a project and open it (installs it first if needed)
  pca gossip [args]       open gossip            (also: pca tot, pca pigeon, pca tidy, pca den)
  pca list                what's installed
  pca install <name|all>  install a project      pca update [name]       get the newest now
  pca remove <name>       uninstall a project    pca uninstall           remove pca itself
  pca delete-everything   every app, everything they saved, every trace they left, and pca (or X in pca)
  pca auto on|off         update by itself when it starts (on unless you turn it off)
  pca auto daily|nodaily  also update once a day, even when pca isn't opened
  pca look light|dark|auto   light or dark for every app (auto: like your Mac). In pca: press L
  pca --version

  Projects: ${Apps.APPS.map((a) => `${a.cmd} (${a.name})`).join(', ')}
`;

const say = (...lines) => process.stdout.write((lines.length ? lines : ['']).join('\n') + '\n');

function ask(question) {
  return new Promise((resolve) => {
    const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
    rl.once('close', () => resolve(''));
    rl.question(question, (a) => { rl.close(); resolve(a); });
  });
}

/** Every app, everything they saved, every trace they left, and pca itself. Shows it all first. */
async function deleteEverything(args = []) {
  const W = require('./wipe');
  const p = W.survey();
  const red = (t) => A.paint(t, { bold: true, fg: '#ff5f57' });
  say('');
  say('  ' + red('Delete everything'));
  say("  Every app from here, everything they saved, and every trace they left on this computer. This can't be undone.");
  if (!W.count(p) && !p.folders.length) { say('', '  There\'s nothing from these apps on this computer.'); }
  for (const l of W.describe(p)) say(l);
  const warn = [];
  if (p.folders.some((f) => f.app === 'locket')) warn.push("locket's folder is your password vault. When it's gone, your saved passwords are gone too: copy out any you need first.");
  if (p.folders.some((f) => /[\\/]Pigeon$/.test(f.path))) warn.push('The files in your Pigeon folder go too. Move anything you want to keep out of it first.');
  if (p.folders.some((f) => f.app === 'gossip')) warn.push("gossip's account keys go: to chat again you'd make a new account.");
  if (warn.length) { say(''); for (const w of warn) say('  ' + red('!') + ' ' + w); }
  say('', "  Afterwards there are things pca can't reach, so they're yours to do:");
  for (const m of p.manual) say('    · ' + m);
  if (args.includes('--list') || args.includes('--show')) return 0;
  if (!args.includes('--yes')) {
    if (!process.stdin.isTTY) throw new Error('To delete everything without being asked, add --yes.');
    say('');
    const a = await ask('  Type ' + A.paint('delete everything', { bold: true }) + ' to go ahead, or just press Enter to stop: ');
    if (a.trim().toLowerCase().replace(/\s+/g, ' ') !== 'delete everything') { say('  Nothing was deleted.'); return 0; }
  }
  say('');
  const r = W.wipe(p, { say: (t) => say('  ' + t) });
  say('', `  Done: ${r.removed} things removed.`);
  if (r.failed.length) { say('  These couldn\'t be removed (delete them yourself):'); for (const f of r.failed) say('    · ' + f); }
  if (r.manual.length) { say('', '  Still yours to do:'); for (const m of r.manual) say('    · ' + m); }
  if (!args.includes('--keep-window')) {
    const shell = W.parentShell();
    if (shell) {
      say('', "  Closing this window's shell now without saving, so these commands don't go back into the history. You can close the window.", '');
      try { process.kill(shell, 'SIGKILL'); } catch { /* it's gone already */ }
    }
  }
  return 0;
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  // the newest pca first, then everything else
  if (cmd === undefined || Apps.byId(cmd)) {
    const code = await U.updateSelf(argv, say);
    if (code !== null) return code;
  }
  if (cmd === undefined) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) { say(HELP); return 0; }
    const { App } = require('./app');
    await new App().run();
    return 0;
  }
  if (cmd === '--version' || cmd === '-v' || cmd === 'version') { say(`project-cli-access ${pkg.version}`); return 0; }
  if (cmd === 'help' || cmd === '--help' || cmd === '-h') { say(HELP); return 0; }
  if (cmd === 'list' || cmd === 'ls') {
    for (const a of Apps.APPS) {
      const st = Apps.status(a);
      say(`  ${A.paint('●', { fg: st ? a.color : '#555555' })} ${a.cmd.padEnd(8)} ${a.name.padEnd(17)} ${st ? `v${st.version}` : 'not installed'}`);
    }
    return 0;
  }
  if (cmd === 'look' || cmd === 'light' || cmd === 'dark' || cmd === 'theme') {
    const Look = require('./look');
    const want = cmd === 'light' || cmd === 'dark' ? cmd : rest[0];
    if (!want) { say(`  The look is ${Look.read()}${Look.read() === 'auto' ? ' (like your Mac)' : ''}. Change it: pca look light, pca look dark, pca look auto`); return 0; }
    if (!Look.LOOKS.includes(want)) { say('  Use: pca look light, pca look dark, or pca look auto'); return 1; }
    Look.write(want);
    say(`  ${want === 'auto' ? 'Following your Mac' : want === 'light' ? 'Light' : 'Dark'} for every app now. Open windows switch within a few seconds; the rest the next time you open them.`);
    return 0;
  }
  if (cmd === 'auto') {
    const what = rest[0];
    if (what === 'on' || what === 'off') { U.setAuto(what === 'on'); say(`  Updating by itself is ${what}.`); return 0; }
    if (what === 'daily' || what === 'nodaily') { say('  ' + U.daily(what === 'daily')); return 0; }
    say(`  Updating by itself is ${U.autoOn() ? 'on' : 'off'}. (pca auto on|off|daily|nodaily)`);
    return 0;
  }
  if (cmd === 'update' && (!rest[0] || rest[0] === 'all' || rest[0] === '--quiet')) {
    const quiet = rest.includes('--quiet');
    const list = await U.check({ force: true, timeout: 8000 });
    if (!list.length) { if (!quiet) say('  Everything is up to date.'); else say(`${new Date().toISOString()} up to date`); return 0; }
    let ok = true;
    for (const u of list) {
      say(`  ${quiet ? new Date().toISOString() + ' ' : ''}Updating ${u.app.name} ${u.have} → ${u.want}`);
      const done = quiet ? await U.quietInstall(u.app) : Apps.install(u.app);
      ok = done && ok;
    }
    return ok ? 0 : 1;
  }
  if (cmd === 'install' || cmd === 'update') {
    const want = rest[0] || (cmd === 'update' ? 'all' : '');
    const list = want === 'all' ? Apps.APPS.filter((a) => cmd === 'install' || Apps.status(a)) : [Apps.byId(want)].filter(Boolean);
    if (!list.length) throw new Error(want ? `There's no project called "${want}". Try: pca list` : `Which one? pca ${cmd} <${Apps.APPS.map((a) => a.cmd).join('|')}|all>`);
    let ok = true;
    for (const a of list) { say(`\n  ── ${a.name} ──`); ok = Apps.install(a) && ok; }
    return ok ? 0 : 1;
  }
  if (cmd === 'delete-everything' || cmd === 'wipe' || (cmd === 'delete' && rest[0] === 'everything')) {
    return deleteEverything(cmd === 'delete' ? rest.slice(1) : rest);
  }
  if (cmd === 'remove') {
    const a = Apps.byId(rest[0] || '');
    if (!a) throw new Error('Which one? pca remove <name>');
    return Apps.uninstall(a) ? 0 : 1;
  }
  if (cmd === 'uninstall') {
    const root = Apps.home();
    let launcher = '';
    try { launcher = fs.readFileSync(path.join(root, 'launcher'), 'utf8').trim(); } catch { /* not from the installer */ }
    fs.rmSync(root, { recursive: true, force: true });
    if (launcher && /pca(\.cmd)?$/.test(launcher)) fs.rmSync(launcher, { force: true });
    say('  Project CLI Access is uninstalled. (The projects themselves are still here: pca was only the doorway.)');
    return 0;
  }
  const app = Apps.byId(cmd);
  if (!app) throw new Error(`"${cmd}" isn't a project or a pca command. Try: pca help`);
  if (!Apps.status(app)) {
    say(`  ${app.name} isn't installed yet - installing it now.`);
    if (!Apps.install(app)) return 1;
  } else if (U.autoOn()) {
    try {
      const u = (await U.check()).find((x) => x.app.id === app.id);
      if (u) {
        process.stdout.write(`  Updating ${app.name} to ${u.want}…`);
        const ok = await U.quietInstall(app);
        say(ok ? ' done.' : ' (couldn\'t right now, opening the one you have).');
      }
    } catch { /* offline: open what's here */ }
  }
  return Apps.launch(app, rest);
}

module.exports = { main, HELP, deleteEverything };
