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
  pca uninstall --perm    the same: shows it all, then asks you to type delete everything
  pca uninstall --perm --0trace   all of it at once with no trace: no questions, nothing printed, window cleared
  pca auto on|off         update by itself when it starts (on unless you turn it off)
  pca auto daily|nodaily  also update once a day, even when pca isn't opened
  pca look light|dark|auto   light or dark for every app (auto: like your Mac). In pca: press L
  pca --version

  Projects: ${Apps.APPS.map((a) => `${a.cmd} (${a.name})`).join(', ')}
`;

const say = (...lines) => process.stdout.write((lines.length ? lines : ['']).join('\n') + '\n');

/** Ask one question and wait for the answer (Enter, Ctrl+C or Ctrl+D with nothing typed is no answer). */
function ask(question, { input = process.stdin, output = process.stdout } = {}) {
  return new Promise((resolve) => {
    const rl = require('readline').createInterface({ input, output });
    let answered = false;
    // the answer has to be kept before the question closes: closing says "no answer" straight away
    const done = (a) => { if (!answered) { answered = true; resolve(a); } };
    rl.once('close', () => done(''));
    rl.on('SIGINT', () => { output.write('\n'); rl.close(); });
    rl.question(question, (a) => { done(a); rl.close(); });
  });
}

/** Did they type the words? Any capitals, extra spaces or quotes around it are fine. */
function typed(answer, words) {
  const a = String(answer).trim().toLowerCase().replace(/^["'`“”‘’]+|["'`“”‘’.!]+$/g, '').replace(/\s+/g, ' ').trim();
  return a === words;
}

/**
 * Every app, everything they saved, every trace they left, and pca itself.
 * Normally it shows it all first and asks; with --0trace it asks nothing, says nothing
 * (unless something couldn't be removed), clears the window and closes its shell.
 * Returns { code, deleted, note }.
 */
async function runDeleteEverything(args = [], { input = process.stdin, output = process.stdout } = {}) {
  const W = require('./wipe');
  const out = (...lines) => output.write((lines.length ? lines : ['']).join('\n') + '\n');
  const closeShell = () => {
    if (args.includes('--keep-window')) return null;
    const shell = W.parentShell();
    if (shell) { try { process.kill(shell, 'SIGKILL'); } catch { /* it's gone already */ } }
    return shell;
  };
  const p = W.survey();

  if (args.includes('--0trace')) {
    const r = W.wipe(p, { quiet: true });
    const left = [...r.failed.map((f) => `${f}: couldn't be removed, delete it yourself`), ...r.manual.filter((m) => !W.CHROME.includes(m))];
    if (output.isTTY) output.write('\x1b[H\x1b[2J\x1b[3J'); // the window and its scrollback
    if (left.length) { out("  pca couldn't reach these, so they're yours to do:"); for (const l of left) out('    · ' + l); }
    closeShell();
    return { code: r.failed.length ? 1 : 0, deleted: true };
  }

  const red = (t) => A.paint(t, { bold: true, fg: '#ff5f57' });
  out('');
  out('  ' + red('Delete everything'));
  out("  Every app from here, everything they saved, and every trace they left on this computer. This can't be undone.");
  if (!W.count(p) && !p.folders.length) { out('', '  There\'s nothing from these apps on this computer.'); }
  for (const l of W.describe(p)) out(l);
  const warn = [];
  if (p.folders.some((f) => f.app === 'locket')) warn.push("locket's folder is your password vault. When it's gone, your saved passwords are gone too: copy out any you need first.");
  if (p.folders.some((f) => /[\\/]Pigeon$/.test(f.path))) warn.push('The files in your Pigeon folder go too. Move anything you want to keep out of it first.');
  if (p.folders.some((f) => f.app === 'gossip')) warn.push("gossip's account keys go: to chat again you'd make a new account.");
  if (warn.length) { out(''); for (const w of warn) out('  ' + red('!') + ' ' + w); }
  out('', "  Afterwards there are things pca can't reach, so they're yours to do:");
  for (const m of p.manual) out('    · ' + m);
  if (args.includes('--list') || args.includes('--show')) return { code: 0, deleted: false, note: '' };
  if (!args.includes('--yes')) {
    if (!input.isTTY) throw new Error('To delete everything without being asked, add --yes (or: pca uninstall --perm --0trace).');
    out('');
    const a = await ask('  Type ' + A.paint('delete everything', { bold: true }) + ' and press Enter to go ahead, or just press Enter to stop: ', { input, output });
    if (!typed(a, 'delete everything')) {
      const note = a.trim() ? 'Nothing was deleted: to go ahead, type the words delete everything exactly.' : 'Nothing was deleted.';
      out('  ' + note);
      return { code: 0, deleted: false, note };
    }
  }
  out('');
  const r = W.wipe(p, { say: (t) => out('  ' + t) });
  out('', `  Done: ${r.removed} things removed.`);
  if (r.failed.length) { out('  These couldn\'t be removed (delete them yourself):'); for (const f of r.failed) out('    · ' + f); }
  if (r.manual.length) { out('', '  Still yours to do:'); for (const m of r.manual) out('    · ' + m); }
  if (!args.includes('--keep-window') && W.parentShell()) {
    out('', "  Closing this window's shell now without saving, so these commands don't go back into the history. You can close the window.", '');
    closeShell();
  }
  return { code: r.failed.length ? 1 : 0, deleted: true };
}

/** The same, for the command line: just the exit code. */
async function deleteEverything(args = [], io) {
  return (await runDeleteEverything(args, io)).code;
}

const UNINSTALL_FLAGS = ['--perm', '--0trace', '--keep-window', '--list', '--show', '--yes'];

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
    const flags = rest.map((a) => a.toLowerCase());
    const odd = flags.filter((a) => !UNINSTALL_FLAGS.includes(a));
    if (odd.length) throw new Error(`pca uninstall doesn't know ${odd.join(' ')}. Use: pca uninstall (just pca), pca uninstall --perm (everything, asks first) or pca uninstall --perm --0trace (everything, no trace)`);
    if (flags.includes('--0trace') && !flags.includes('--perm')) throw new Error('--0trace goes with --perm: pca uninstall --perm --0trace deletes everything, with no trace.');
    // everything, permanently: the same as delete everything
    if (flags.includes('--perm')) return deleteEverything(flags.filter((a) => a !== '--perm'));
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

module.exports = { main, HELP, deleteEverything, runDeleteEverything, ask, typed };
