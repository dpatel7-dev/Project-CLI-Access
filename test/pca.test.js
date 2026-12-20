'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { PassThrough } = require('stream');
const { execFileSync } = require('child_process');

const BIN = path.join(__dirname, '..', 'bin', 'pca.js');
const WIN = process.platform === 'win32';
process.env.PCA_GITHUB = '0'; // the tests' pretend website is the only place versions come from
// …and no real website at all: otherwise the picker's quiet updates would really update the pretend apps
// (on a computer that can reach djp7.pythonanywhere.com), in the middle of the tests
const NO_SITE = 'http://127.0.0.1:9';
process.env.PCA_SITE = NO_SITE;

/** A pretend home folder. (On Windows the home folder and app data come from USERPROFILE and APPDATA.) */
function homeEnv(home) {
  return { HOME: home, USERPROFILE: home, APPDATA: path.join(home, 'AppData', 'Roaming'), LOCALAPPDATA: path.join(home, 'AppData', 'Local'), PCA_HOME: path.join(home, '.pca') };
}
function fakeHome() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'pca-'));
  Object.assign(process.env, homeEnv(home));
  return home;
}

/**
 * A pretend installed app. `script` is what its launcher does, in sh; on
 * Windows the launcher is a .cmd that does the same: these few things are all
 * the tests need (exit with a number; write its name and arguments to a file).
 */
function plant(home, folder, cmd, version, script) {
  fs.mkdirSync(path.join(home, folder, 'app'), { recursive: true });
  fs.writeFileSync(path.join(home, folder, 'app', 'package.json'), JSON.stringify({ version }));
  let exe;
  if (WIN) {
    exe = path.join(home, folder, 'bin', cmd + '.cmd');
    const lines = ['@echo off', 'set "ARGS=%*"', 'if defined ARGS set "ARGS= %ARGS:"=%"'];
    for (const part of script.split(';').map((x) => x.trim())) {
      let m;
      if ((m = /^exit (\d+)$/.exec(part))) lines.push(`exit /b ${m[1]}`);
      else if ((m = /^echo "?(\w+)( \$\*)?"? (>>?) "([^"]+)"$/.exec(part))) lines.push(`echo ${m[1]}${m[2] ? '%ARGS%' : ''}${m[3]}"${m[4]}"`);
      else throw new Error(`plant() doesn't know how to do this on Windows: ${part}`);
    }
    fs.mkdirSync(path.dirname(exe), { recursive: true });
    fs.writeFileSync(exe, lines.join('\r\n') + '\r\n');
  } else {
    exe = path.join(home, 'bin', cmd);
    fs.mkdirSync(path.dirname(exe), { recursive: true });
    fs.writeFileSync(exe, `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  }
  fs.writeFileSync(path.join(home, folder, 'launcher'), exe + '\n');
  return exe;
}

test('knows what is installed and where installs come from', () => {
  const home = fakeHome();
  delete process.env.PCA_SITE; // (the real addresses, for this one)
  delete require.cache[require.resolve('../src/apps')];
  const Apps = require('../src/apps');
  assert.strictEqual(Apps.APPS.length, 22);
  assert.deepStrictEqual(Apps.APPS.slice(5).map((a) => a.cmd), ['scout', 'roomy', 'hey', 'morph', 'shoo', 'magpie', 'medic', 'flash', 'hum', 'usual', 'locket', 'dicelink', 'tinted', 'helios', 'dice', 'contrail', 'nudge']);
  // (Dice Workstation's installer lives in DiceOS's workstation/ folder)
  assert.strictEqual(Apps.githubUrl(Apps.byId('dice'), 'sh'), 'https://raw.githubusercontent.com/dpatel7-dev/DiceOS/main/workstation/install.sh');
  assert.strictEqual(Apps.installUrl(Apps.byId('dice'), 'sh'), 'https://djp7.pythonanywhere.com/workstation/install.sh');
  for (const a of Apps.APPS) assert.ok(a.mini.every((r) => r.length === a.mini[0].length && [...r].every((ch) => ch === '.' || a.ink[ch])), `${a.id}'s small picture is even, with ink for each colour`);
  assert.strictEqual(Apps.githubUrl(Apps.byId('den'), 'sh'), 'https://raw.githubusercontent.com/dpatel7-dev/Den/main/install.sh');
  for (const a of Apps.APPS) assert.ok(a.grid.length === 17 && a.grid.every((r) => r.length === 26), `${a.id}'s picture is 26 x 17`);
  assert.strictEqual(Apps.status(Apps.byId('tot')), null);
  plant(home, '.tot', 'tot', '1.2.3', 'exit 0');
  const st = Apps.status(Apps.byId('tree'));
  assert.strictEqual(st.version, '1.2.3');
  assert.ok(st.launcher.split(path.sep).join('/').endsWith(WIN ? '/bin/tot.cmd' : '/bin/tot'));
  assert.strictEqual(Apps.installUrl(Apps.byId('pigeon'), 'sh'), 'https://djp7.pythonanywhere.com/pigeon/install.sh');
  assert.strictEqual(Apps.installUrl(Apps.byId('gossip'), 'ps1'), 'https://djp7.pythonanywhere.com/install.ps1');
  fs.mkdirSync(path.join(home, '.pca'), { recursive: true });
  fs.writeFileSync(path.join(home, '.pca', 'hub'), 'http://localhost:9/\n');
  assert.strictEqual(Apps.installUrl(Apps.byId('tot'), 'sh'), 'http://localhost:9/tot/install.sh');
  for (const a of Apps.APPS) for (const row of a.grid) for (const ch of row) assert.ok(ch === '.' || ch === ' ' || a.ink[ch], `${a.id} has ink for ${ch}`);
  process.env.PCA_SITE = NO_SITE;
});

test('the command line lists, launches and passes arguments through', () => {
  const home = fakeHome();
  const out = path.join(home, 'ran.txt');
  plant(home, '.pigeon', 'pigeon', '1.0.0', `echo "pigeon $*" > "${out}"; exit 3`);
  const env = { ...process.env, ...homeEnv(home), NO_COLOR: '1' };
  const list = execFileSync('node', [BIN, 'list'], { env, encoding: 'utf8' });
  assert.match(list, /pigeon\s+pigeon\s+v1\.0\.0/);
  assert.match(list, /tot\s+tree of thought\s+not installed/);
  let code = 0;
  try { execFileSync('node', [BIN, 'pigeon', 'send', 'a b.png'], { env, stdio: 'ignore' }); } catch (e) { code = e.status; }
  assert.strictEqual(code, 3, 'exit code comes back from the project');
  assert.strictEqual(fs.readFileSync(out, 'utf8').trim(), 'pigeon send a b.png');
  assert.match(execFileSync('node', [BIN, '--version'], { env, encoding: 'utf8' }), /project-cli-access \d+\.\d+\.\d+/);
  let err = '';
  try { execFileSync('node', [BIN, 'nope'], { env, stdio: 'pipe' }); } catch (e) { err = String(e.stderr); }
  assert.match(err, /isn't a project/);
});

test('the picker draws every project and opens the chosen one', async () => {
  const home = fakeHome();
  const out = path.join(home, 'ran.txt');
  plant(home, '.gossip', 'gossip', '0.9.0', `echo gossip > "${out}"`);
  plant(home, '.tot', 'tot', '1.0.0', `echo tot > "${out}"`);
  delete require.cache[require.resolve('../src/apps')];
  delete require.cache[require.resolve('../src/app')];
  const { App } = require('../src/app');
  const input = new PassThrough();
  input.isTTY = true; input.setRawMode = () => input;
  const output = new PassThrough();
  output.isTTY = true; output.columns = 110; output.rows = 32;
  let screen = '';
  output.on('data', (d) => { screen += d.toString(); });
  const app = new App({ input, output });
  const done = app.run();
  await new Promise((r) => setTimeout(r, 150));
  const plain = screen.replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g, '');
  for (const word of ['gossip', 'tree of thought', 'pigeon', 'v0.9.0', 'not installed yet']) assert.ok(plain.includes(word), `shows ${word}`);
  input.write('\x1b[C'); // → tree of thought
  await new Promise((r) => setTimeout(r, 50));
  input.write('\r');
  for (let i = 0; i < 40 && !fs.existsSync(out); i++) await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual(fs.readFileSync(out, 'utf8').trim(), 'tot');
  await new Promise((r) => setTimeout(r, 100));
  input.write('\r'); // it finished at once, so pca waits for Enter before coming back
  await new Promise((r) => setTimeout(r, 100));
  input.write('q');
  await done;
});

test('keeps everything up to date: finds what is behind and updates it quietly', async () => {
  const home = fakeHome();
  plant(home, '.tot', 'tot', '1.0.0', 'exit 0');
  plant(home, '.pigeon', 'pigeon', '2.0.0', 'exit 0');
  // a pretend website: newest versions, and a tot installer that "installs" 1.1.0
  const http = require('http');
  const server = http.createServer((req, res) => {
    if (req.url === '/versions.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ gossip: '0.9.0', tot: '1.1.0', pigeon: '2.0.0', pca: '1.0.0' })); }
    if (req.url === '/tot/install.sh') { res.writeHead(200); return res.end(`echo "Downloading Tree of Thought"\nprintf '{"version":"1.1.0"}' > "$HOME/.tot/app/package.json"\necho Done\n`); }
    if (req.url === '/tot/install.ps1') { res.writeHead(200); return res.end(`Write-Host "Downloading Tree of Thought"\n[IO.File]::WriteAllText("$env:USERPROFILE\\.tot\\app\\package.json", '{"version":"1.1.0"}')\nWrite-Host Done\n`); }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  process.env.PCA_SITE = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const m of ['../src/apps', '../src/updates']) delete require.cache[require.resolve(m)];
    const U = require('../src/updates');
    assert.ok(U.newer('1.10.0', '1.9.2') && !U.newer('1.0.0', '1.0.0') && !U.newer('0.9.0', '1.0.0'));
    const behind = await U.check({ force: true });
    assert.deepEqual(behind.map((u) => [u.app.id, u.have, u.want]), [['tot', '1.0.0', '1.1.0']], 'pca itself and pigeon are current');
    const lines = [];
    assert.equal(await U.quietInstall(behind[0].app, (l) => lines.push(l)), true);
    assert.deepEqual(lines, ['Downloading Tree of Thought', 'Done']);
    assert.equal((await U.check({ force: true })).length, 0, 'nothing left to do');
    U.setAuto(false);
    assert.equal(U.autoOn(), false);
    U.setAuto(true);
  } finally {
    process.env.PCA_SITE = NO_SITE;
    server.close();
  }
});

test('light or dark for every app: one setting, the right theme, and pages that follow it', () => {
  const fs = require('fs'), os = require('os'), path = require('path');
  process.env.DJP7_LOOK_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'look-')), 'look');
  delete process.env.DJP7_LOOK;
  const Look = require('../src/look');
  assert.strictEqual(Look.read(), 'auto');
  Look.write('light');
  assert.strictEqual(fs.readFileSync(process.env.DJP7_LOOK_FILE, 'utf8').trim(), 'light');
  const opts = { light: 'linen', dark: 'walnut', isLight: (n) => n === 'linen' };
  assert.strictEqual(Look.pick('walnut', opts), 'linen');
  Look.write('dark');
  assert.strictEqual(Look.pick('linen', opts), 'walnut');
  Look.write('auto');
  assert.strictEqual(Look.pick('linen', opts), 'linen', 'auto keeps your own choice');
  assert.throws(() => Look.write('purple'));
  const page = Look.inject('<!doctype html><html><head><title>x</title></head><body></body></html>', 'light', '/s/__look');
  assert.match(page, /<head><script>\(function\(\)\{var L="light",U="\/s\/__look"/);
  assert.match(Look.inject('<head>', 'dark', '', '/look.js'), /<script src="\/look.js"><\/script>/);
  new Function(Look.body('dark', '/x')); // valid JavaScript
});

test('delete everything: every trace goes, and nothing that isn\'t ours', { skip: WIN && 'the Mac and Linux traces (Windows has its own, checked by X in the picker)' }, () => {
  const W = require('../src/wipe');
  const H = fs.mkdtempSync(path.join(os.tmpdir(), 'pca-wipe-'));
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pca-wipe-tmp-'));
  const put = (rel, text = 'x') => { const f = path.join(H, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };
  // two installed apps (one with data), shared bits, pca itself
  put('.hum/app/package.json', '{"version":"1.2.0"}'); put('.hum/library.json', '{}'); put('.hum/launcher', path.join(H, '.local/bin/hum'));
  put('.locket/vault.json', 'secret'); put('.djp7/look', 'dark'); put('.pca/app/package.json', '{"version":"1.11.0"}');
  put('locket for Chrome/manifest.json'); put('Pigeon/homework.pdf', 'pdf');
  put('.local/bin/hum', '#!/bin/sh\n# hum launcher\nexec "$HOME/.hum/node/bin/node" "$HOME/.hum/app/bin/hum.js" "$@"\n');
  put('.local/bin/pca', '#!/bin/sh\n# pca launcher - written by install.sh\nROOT="$HOME/.pca"\n');
  put('.local/bin/othertool', '#!/bin/sh\necho mine\n');
  // macOS bits, ours and someone else's
  put('Library/LaunchAgents/dev.dpatel7.hum.plist'); put('Library/LaunchAgents/com.other.thing.plist');
  put('Applications/hum.app/Contents/Info.plist', '<key>CFBundleIdentifier</key>\n<string>dev.dpatel7.hum.app</string>');
  put('Applications/Other.app/Contents/Info.plist', '<key>CFBundleIdentifier</key>\n<string>com.other.app</string>');
  put('Library/Services/Magpie.workflow/Contents/document.wflow', 'magpie pick'); put('Library/Caches/dev.dpatel7.hum.app/x'); put('Library/Caches/com.other/x');
  // shell start-up and history
  put('.zshrc', 'export FOO=1\n\n# Added by the hum installer\nexport PATH="$HOME/.local/bin:$PATH"\nalias ll="ls -l"\n');
  put('.zsh_history', ': 1700:0;ls\n: 1701:0;hum\n: 1702:0;curl -fsSL https://djp7.pythonanywhere.com/pca/install.sh | sh\n: 1703:0;git status\n: 1704:0;pca update\n: 1705:0;echo one \\\n two\n');
  put('.bash_history', '#170\nhum add song.mp3\n#171\necho hi\n');
  put('.zsh_sessions/ABC.history', 'locket\ncd ~\n');
  fs.mkdirSync(path.join(TMP, 'flash-abc123')); fs.mkdirSync(path.join(TMP, 'other-abc123'));

  const p = W.survey({ home: H, platform: 'darwin', tmp: TMP });
  assert.deepStrictEqual(p.apps.map((a) => a.app.id), ['hum']);
  assert.deepStrictEqual(p.apps[0].args, ['uninstall']);
  assert.ok(!p.binEmptyAfter, 'othertool is still in ~/.local/bin');
  const shown = W.describe(p).join('\n');
  for (const want of ['~/.hum', '~/.locket', 'YOUR PASSWORD VAULT', '~/Pigeon', '~/locket for Chrome', 'hum.app', 'Magpie.workflow', '~/.zshrc: 2 lines', 'PATH line for ~/.local/bin stays', '~/.zsh_history: 3 commands', 'Temporary files']) assert.ok(shown.includes(want), want);

  const calls = [];
  const run = (cmd, args) => { calls.push([cmd, ...args].join(' ')); return { status: 0, stdout: '' }; };
  const r = W.wipe(p, { run });
  assert.deepStrictEqual(r.failed, []);
  assert.ok(calls.some((c) => /^\/?.*hum uninstall$/.test(c)), 'hum\'s own uninstall ran first');
  assert.ok(calls.some((c) => c.startsWith('launchctl bootout') && c.includes('dev.dpatel7.hum.plist')));
  assert.ok(calls.some((c) => c === 'tccutil reset All dev.dpatel7.hum.app'));
  const gone = ['.hum', '.locket', '.djp7', '.pca', 'locket for Chrome', 'Pigeon', '.local/bin/hum', '.local/bin/pca', 'Library/LaunchAgents/dev.dpatel7.hum.plist',
    'Applications/hum.app', 'Library/Services/Magpie.workflow', 'Library/Caches/dev.dpatel7.hum.app'];
  for (const g of gone) assert.ok(!fs.existsSync(path.join(H, g)), `${g} is gone`);
  const kept = ['.local/bin/othertool', 'Library/LaunchAgents/com.other.thing.plist', 'Applications/Other.app', 'Library/Caches/com.other'];
  for (const k of kept) assert.ok(fs.existsSync(path.join(H, k)), `${k} is still there`);
  assert.ok(!fs.existsSync(path.join(TMP, 'flash-abc123')) && fs.existsSync(path.join(TMP, 'other-abc123')));
  // the start-up file keeps everything else, and the PATH line other tools need
  assert.strictEqual(fs.readFileSync(path.join(H, '.zshrc'), 'utf8'), 'export FOO=1\nexport PATH="$HOME/.local/bin:$PATH"\nalias ll="ls -l"\n');
  // the history keeps everything else
  assert.strictEqual(fs.readFileSync(path.join(H, '.zsh_history'), 'utf8'), ': 1700:0;ls\n: 1703:0;git status\n: 1705:0;echo one \\\n two\n');
  assert.strictEqual(fs.readFileSync(path.join(H, '.bash_history'), 'utf8'), '#171\necho hi\n');
  assert.strictEqual(fs.readFileSync(path.join(H, '.zsh_sessions/ABC.history'), 'utf8'), 'cd ~\n');

  // with nothing else in ~/.local/bin, the PATH line and the folder go too
  fs.rmSync(path.join(H, '.local/bin/othertool'));
  put('.local/bin/hum', '#!/bin/sh\n# hum launcher\n');
  put('.zshrc', 'export FOO=1\n\n# Added by the hum installer\nexport PATH="$HOME/.local/bin:$PATH"\n');
  const p2 = W.survey({ home: H, platform: 'linux', tmp: TMP });
  assert.ok(p2.binEmptyAfter);
  W.wipe(p2, { run });
  assert.strictEqual(fs.readFileSync(path.join(H, '.zshrc'), 'utf8'), 'export FOO=1\n');
  assert.ok(!fs.existsSync(path.join(H, '.local')));
  // a fresh look finds nothing left
  const p3 = W.survey({ home: H, platform: 'darwin', tmp: TMP });
  assert.strictEqual(W.count(p3), 0);
  assert.ok(W.mentions('tidy ~/Downloads') && W.mentions('/Users/me/.local/bin/pca') && !W.mentions('git push') && !W.mentions('echo hummingbird'));
});

test('delete everything goes ahead when you type the words (the answer used to get lost)', async () => {
  const { ask, typed } = require('../src/cli');
  const input = new PassThrough();
  const output = new PassThrough();
  const answer = ask('go? ', { input, output });
  input.write('delete everything\n');
  assert.strictEqual(await answer, 'delete everything');
  for (const yes of ['delete everything', ' Delete  Everything ', '"delete everything"', 'DELETE EVERYTHING.']) assert.ok(typed(yes, 'delete everything'), yes);
  for (const no of ['', 'delete', 'delete everythin', 'yes']) assert.ok(!typed(no, 'delete everything'), no);
});

/** A home with two apps, their data, pca, a start-up line and history that mentions them. */
function homeToWipe() {
  const home = fakeHome();
  const tmp = path.join(home, 'tmp');
  fs.mkdirSync(tmp);
  const log = path.join(tmp, 'uninstalls.txt');
  plant(home, '.hum', 'hum', '1.2.0', `echo "hum $*" >> "${log}"`);
  plant(home, '.locket', 'locket', '1.0.0', `echo "locket $*" >> "${log}"`);
  fs.writeFileSync(path.join(home, '.locket', 'vault.json'), 'secret');
  fs.mkdirSync(path.join(home, '.pca', 'app'), { recursive: true });
  fs.writeFileSync(path.join(home, '.pca', 'app', 'package.json'), '{"version":"1.17.0"}');
  fs.writeFileSync(path.join(home, '.zshrc'), 'export FOO=1\n\n# Added by the hum installer\nexport PATH="$HOME/.local/bin:$PATH"\n');
  fs.writeFileSync(path.join(home, '.zsh_history'), ': 1:0;ls\n: 2:0;hum\n: 3:0;git status\n');
  return { home, tmp, log };
}

test('X in the picker: stops when you just press Enter, deletes everything when you type the words', async () => {
  const { home, tmp, log } = homeToWipe();
  const saved = { TMPDIR: process.env.TMPDIR, TEMP: process.env.TEMP, TMP: process.env.TMP };
  Object.assign(process.env, { TMPDIR: tmp, TEMP: tmp, TMP: tmp }); // so only this test's temporary files are looked at (TEMP and TMP: Windows)
  try {
    for (const m of ['../src/apps', '../src/app', '../src/cli', '../src/wipe']) delete require.cache[require.resolve(m)];
    const { App } = require('../src/app');
    const input = new PassThrough();
    input.isTTY = true; input.setRawMode = () => input;
    const output = new PassThrough();
    output.isTTY = true; output.columns = 140; output.rows = 32;
    let screen = '';
    output.on('data', (d) => { screen += d.toString(); });
    let exited = null;
    const app = new App({ input, output, exit: (code) => { exited = code; app.quit(); } });
    const done = app.run();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const until = async (ok) => { for (let i = 0; i < 60 && !ok(); i++) await wait(50); };
    await wait(150);
    // X, then just Enter: nothing goes, and pca says so
    input.write('X');
    await until(() => screen.includes('Type'));
    assert.match(screen, /Delete everything/);
    assert.match(screen, /YOUR PASSWORD VAULT/);
    input.write('\r');
    await until(() => app.flash);
    assert.match(app.flash.text, /Nothing was deleted/);
    assert.ok(fs.existsSync(path.join(home, '.locket', 'vault.json')), 'nothing was deleted');
    assert.strictEqual(exited, null);
    // now the words (from the picker, keeping this window's shell)
    screen = '';
    const deleting = app.deleteEverything(['--keep-window']);
    await until(() => screen.includes('Type'));
    input.write('delete everything\r');
    await deleting;
    await done;
    assert.strictEqual(exited, 0);
    assert.match(screen, /Done: \d+ things removed/);
    assert.deepStrictEqual(fs.readFileSync(log, 'utf8').trim().split(/\r?\n/).sort(), ['hum uninstall', 'locket uninstall'], "each app's own uninstall ran");
    if (WIN) for (let i = 0; i < 40 && fs.existsSync(path.join(home, '.pca')); i++) await wait(250); // (Windows: a moment after pca exits)
    for (const g of ['.hum', '.locket', '.pca']) assert.ok(!fs.existsSync(path.join(home, g)), `${g} is gone`);
    if (!WIN) assert.strictEqual(fs.readFileSync(path.join(home, '.zsh_history'), 'utf8'), ': 1:0;ls\n: 3:0;git status\n');
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

test('pca uninstall --perm --0trace: everything, permanently, with no questions and nothing printed', () => {
  const { home, tmp, log } = homeToWipe();
  const env = { ...process.env, ...homeEnv(home), TMPDIR: tmp, TEMP: tmp, TMP: tmp, NO_COLOR: '1' };
  delete env.HISTFILE;
  const fails = (args) => { try { execFileSync('node', [BIN, ...args], { env, stdio: 'pipe' }); return ''; } catch (e) { return String(e.stderr); } };
  // the careful versions don't go ahead on their own
  assert.match(fails(['uninstall', '--0trace']), /goes with --perm/);
  assert.match(fails(['uninstall', '--perm']), /without being asked/);
  assert.match(fails(['uninstall', '--prem']), /doesn't know --prem/);
  assert.ok(fs.existsSync(path.join(home, '.pca')) && fs.existsSync(path.join(home, '.locket', 'vault.json')), 'nothing went yet');
  // the command itself is in the history now, the way zsh saves it as you go
  fs.appendFileSync(path.join(home, '.zsh_history'), ': 4:0;pca uninstall --perm --0trace\n');
  const out = execFileSync('node', [BIN, 'uninstall', '--perm', '--0trace'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.strictEqual(out, '', 'it says nothing');
  assert.deepStrictEqual(fs.readFileSync(log, 'utf8').trim().split(/\r?\n/).sort(), ['hum uninstall', 'locket uninstall']);
  if (WIN) { const t = Date.now() + 10000; while (fs.existsSync(path.join(home, '.pca')) && Date.now() < t) execFileSync('ping', ['-n', '2', '127.0.0.1'], { stdio: 'ignore' }); }
  for (const g of ['.hum', '.locket', '.pca']) assert.ok(!fs.existsSync(path.join(home, g)), `${g} is gone`);
  if (WIN) return; // (the start-up files and the history below are zsh's: Mac and Linux)
  assert.strictEqual(fs.readFileSync(path.join(home, '.zshrc'), 'utf8'), 'export FOO=1\n', "the installer's lines go (nothing else needs ~/.local/bin)");
  assert.strictEqual(fs.readFileSync(path.join(home, '.zsh_history'), 'utf8'), ': 1:0;ls\n: 3:0;git status\n', 'even the command that did it');
});

test('on Windows, arguments with spaces reach the app in one piece', () => {
  const A = require('../src/apps');
  assert.deepStrictEqual(A.runnable('C:\\Users\\Sam Lee\\.pigeon\\bin\\pigeon.cmd', ['send', 'my photo.png'], 'win32'), ['"C:\\Users\\Sam Lee\\.pigeon\\bin\\pigeon.cmd" send "my photo.png"', [], { shell: true }]);
  assert.deepStrictEqual(A.runnable('/home/sam/.local/bin/pigeon', ['send', 'my photo.png'], 'linux'), ['/home/sam/.local/bin/pigeon', ['send', 'my photo.png'], {}]);
});
