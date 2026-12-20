'use strict';
// The projects Project CLI Access knows about: how to tell whether each one is
// installed, how to install, open, update and remove it - and its mascot.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, spawn } = require('child_process');

const DEFAULT_SITE = 'https://djp7.pythonanywhere.com';
const home = () => process.env.PCA_HOME || path.join(os.homedir(), '.pca');

/** The website everything installs from: PCA_SITE, else where pca came from, else the default. */
function site() {
  if (process.env.PCA_SITE) return process.env.PCA_SITE.replace(/\/+$/, '');
  try {
    const s = fs.readFileSync(path.join(home(), 'hub'), 'utf8').trim();
    if (/^https?:\/\//.test(s)) return s.replace(/\/+$/, '');
  } catch { /* installed from GitHub */ }
  return DEFAULT_SITE;
}

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt));
  return '#' + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
};

const APPS = [
  {
    id: 'gossip', name: 'gossip', cmd: 'gossip', folder: '.gossip', color: '#7cc4ff', path: '',
    about: 'encrypted chat', more: 'people, servers, calls',
    repo: 'dpatel7-dev/gossip',
    grid: [
      '..........................', '.....' + '......BBBB......' + '.....', '.....' + '....BBBBBBBB....' + '.....', '.....' + '...BBBBBBBBBB...' + '.....', '.....' + '..BBWWWBBWWWBB..' + '.....',
      '.....' + '..BWWEWWWWEWWB..' + '.....', '.....' + '..BWWWWOOWWWWB..' + '.....', '.....' + '..BBWWWooWWWBB..' + '.....', '.....' + '...RRRRRRRRRR...' + '.....',
      '.....' + '..BBrRWWWWWWBB..' + '.....', '.....' + '.BBBRRWWWWWWBBB.' + '.....', '.....' + 'BBB.RWWWWWWW.BBB' + '.....', '.....' + 'BB..WWWWWWWW..BB' + '.....',
      '.....' + '....BWWWWWWB....' + '.....', '.....' + '....BBwwwwBB....' + '.....', '.....' + '...OOOBBBBOOO...' + '.....', '.....' + '..OOOO....OOOO..' + '.....',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['..BBBBB..', '.BWWBWWB.', '.BWEWEWB.', '.BWWOWWB.', '.RRRRRRR.', 'BBWWWWWBB', '.BWWWWWB.', '.OO...OO.'],
    ink: { B: '#567ab0', D: '#3a5480', W: '#f4f7fc', w: '#d6deeb', O: '#ffb048', o: '#e48a34', E: '#1a1e2a', R: '#ff707a', r: '#d45262' },
    mascot: 'Pebble',
  },
  {
    id: 'tot', name: 'tree of thought', cmd: 'tot', folder: '.tot', color: '#8fd16a', path: '/tot',
    about: 'many AIs, one garden', more: 'every answer, a branch',
    repo: 'dpatel7-dev/Tree-Of-Thought',
    grid: [
      '..........................',
      '...' + '.......LLLL.........' + '...', '...' + '.....LLHHLLLL.......' + '...', '...' + '....LHHLLLLLLL......' + '...', '...' + '...LLHLLLLLLLLl.....' + '...',
      '...' + '..LLLLLLLLLLLLLl....' + '...', '...' + '..LLLLLLLLLLLLll....' + '...', '...' + '.LLLLLLLLLLLLLLll...' + '...', '...' + '.lLLLLLLLLLLLLLll...' + '...',
      '...' + '..lLLLLLLLLLLLll....' + '...', '...' + '...llLLTTTTLLll.....' + '...', '...' + '.....lTTTTTTl.......' + '...', '...' + '......TETTET........' + '...',
      '...' + '......TTmmTT........' + '...', '...' + '......TTTTtT........' + '...', '...' + '.....TTTttTTT.......' + '...', '...' + 'GgGGTTTGGGGTTTGgG...' + '...',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['...LLLLL...', '.LLHHLLLLL.', 'LLHLLLLLLLl', 'LLLLLLLLLll', '.lLLLLLLll.', '...lTTTl...', '....TTT....', '...TETET...', '...TTmTT...', '.GGTTTTTGG.'],
    ink: { L: '#8fd16a', l: shade('#8fd16a', -0.32), H: shade('#8fd16a', 0.35), T: '#b88a62', t: shade('#b88a62', -0.3), E: '#1b1410', m: shade('#b88a62', -0.45), G: shade('#8fd16a', -0.15), g: shade('#8fd16a', -0.4) },
    mascot: 'Rowan',
  },
  {
    id: 'pigeon', name: 'pigeon', cmd: 'pigeon', folder: '.pigeon', color: '#2bc4b2', path: '/pigeon',
    about: 'your own locked drive', more: 'files fly to devices',
    repo: 'dpatel7-dev/pigeon',
    grid: [
      '..........................',
      '...' + '....................' + '...', '...' + '...........GGG......' + '...', '...' + '..........GGGGG.....' + '...', '...' + '..........GEKGGB....' + '...',
      '...' + '..........GGGGGBB...' + '...', '...' + '.........NnNGG......' + '...', '...' + '........NnNnN.......' + '...', '...' + '...GGGGGNnNnG.......' + '...',
      '...' + '..GGWWWWGGGGGG......' + '...', '...' + '.TGWWWWWWGGGGG......' + '...', '...' + 'TTGGWWWWWWGGGG......' + '...', '...' + 'TTTGGGGGGGGGG.......' + '...',
      '...' + '...TTGGGGGGG........' + '...', '...' + '.......F..F.........' + '...', '...' + '......FF.FF.........' + '...', '...' + '....................' + '...',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.......GGG.', '......GGEGB', '......NnG..', '..GGGGNnN..', '.GWWWWGGGG.', 'TGGWWWGGGG.', 'TT.GGGGGG..', '......F.F..'],
    ink: { G: '#8f9aab', W: '#c8d0dc', N: '#22b3a2', n: '#8a5cf6', E: '#ff8a3d', K: '#151a22', B: '#4a505c', F: '#ff8a3d', T: '#56606f' },
    mascot: 'Coo',
  },
  {
    id: 'tidy', name: 'tidy', cmd: 'tidy', folder: '.tidy', color: '#e8913a', path: '/tidy',
    about: 'an AI that tidies', more: 'plans first · undo',
    repo: 'dpatel7-dev/tidy',
    grid: [
      '..........................',
      '...' + '....................' + '...',
      '...' + '...TTTT.............' + '...',
      '...' + '..TTTTTT.....oO.oO..' + '...',
      '...' + '.TTTooTTT....OOOOOO.' + '...',
      '...' + '.TTo..oTT...OOOOOOO.' + '...',
      '...' + '.TTo...TT...OOEOOON.' + '...',
      '...' + '..To...TT..OOOOOOOO.' + '...',
      '...' + '...o..TTT..OOCCOOO..' + '...',
      '...' + '.....TTT..OOCCCC....' + '...',
      '...' + '....TTT.OOOOCCCaA...' + '...',
      '...' + '...TTT.OOOOOCCaaaA..' + '...',
      '...' + '...TT.OOOOOOCCaaaA..' + '...',
      '...' + '...TT.OOOOOOOCCaa...' + '...',
      '...' + '....TTOOOOOOOOCC....' + '...',
      '...' + '.....toOOOoo.oOOo...' + '...',
      '...' + '....tttoo....ooo....' + '...',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.TT.....O.O.', 'TTtT....OOOO', 'TT.TT..OOEON', 'T...T.OOOOOO', '.T.TTOOCCOO.', '..TTOOCCCAA.', '..TTOOOCCaa.', '...TOOOOOO..', '....oo...oo.'],
    ink: { O: '#d9823b', o: '#a2581f', T: '#eda865', t: '#c97a35', C: '#f3e0c2', E: '#1b1410', N: '#3a2418', A: '#6e4a2c', a: '#c99a58' },
    mascot: 'Hazel',
  },
  {
    id: 'den', name: 'den', cmd: 'den', folder: '.den', color: '#f0843c', path: '/den',
    about: 'a cozy code editor', more: 'Run · preview · help',
    repo: 'dpatel7-dev/Den',
    grid: [
      '..........................',
      '....K...............K.....',
      '....KK.............KK.....',
      '....KWK...........KWK.....',
      '....OWWO.........OWWO.....',
      '...OOOOOOOOOOOOOOOOOOO....',
      '...OOOOWEOOOOOOOWEOOOO....',
      '...WWOOEEOOOOOOOEEOOWW....',
      '....WWWOOOOOOOOOOOWWW.....',
      '.....WWWWWWWWWWWWWWW......',
      '.......WWWWWNWWWWW........',
      '.........WWWWWWW....OOo...',
      '........OOWWWWWOO..OOOWW..',
      '.......OOOOWWWWWOOOOOOWWW.',
      '.......OOOOOWWWOOOOOOWWWW.',
      '.......oOOOOOOOOOOOOOWWW..',
      '........KKK.oOOOo.KKKoW...',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['K.........K.', 'KK.......KK.', 'OWO.....OWO.', 'OOOOOOOOOOO.', 'OEOOOOOOOEO.', 'WWWOONOOWWW.', '.WWWWWWWWW..', '..OOWWWOO.OW', '..OOOOOOOOWW', '..KK...KK...'],
    ink: { O: '#f0843c', o: '#c4602a', W: '#f6ead8', E: '#1b1410', N: '#2a1a12', K: '#4a2c1c' },
    mascot: 'Ember',
  },
  {
    id: 'scout', name: 'scout', cmd: 'scout', folder: '.scout', color: '#7c9cff', path: '/scout',
    about: 'ask anything', more: 'it searches the web for you',
    repo: 'dpatel7-dev/scout',
    grid: [
      '..........................',
      '.......D..........D.......',
      '.......DD........DD.......',
      '.......DBBBBBBBBBBD.......',
      '......DBWWWWBBWWWWBD......',
      '......DWYYYWBBWYYYWD......',
      '......DWYKYWBBWYKYWD......',
      '......DWYYYWOOWYYYWD......',
      '......DBWWWBOOBWWWBD......',
      '......DBBCCCCCCCCBBD......',
      '.....DBBCBCCBCCBCCBBD.....',
      '.....DBBCCCCCCCCCCBBD.....',
      '.....DBBCCBCCBCCBCBBD.....',
      '......DBBCCCCCCCCBBD......',
      '.......DBBBBBBBBBBD.......',
      '........FF......FF........',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.D........D.', '.DBBBBBBBBD.', '.BWYWBBWYWB.', '.BWKWOOWKWB.', '.BBWWBBWWBB.', '.BBCCCCCCBB.', '..BCBCCBCB..', '...FF..FF...'],
    ink: { D: '#4a2f1f', B: '#8a5a3c', W: '#f3e6cc', Y: '#f2b632', K: '#1b1410', O: '#e8792b', C: '#e2c391', F: '#e8792b' },
    mascot: 'Pip',
  },
  {
    id: 'roomy', name: 'roomy', cmd: 'roomy', folder: '.roomy', color: '#ff7a59', path: '/roomy',
    about: 'makes room on your disk', more: 'to the Trash first · undo',
    repo: 'dpatel7-dev/roomy',
    grid: [
      '..........................',
      '..........................',
      '..........................',
      '......K...K...............',
      '......R...R....SSSSS......',
      '......R...R...SSsssSS.....',
      '.......R.R...SSsSSSsSS....',
      '....CC..RR..SSsSsssSsS....',
      '...CCCC.RRRRSSsSsSSsSS....',
      '....CCRRRRRRSSsSSssSSS....',
      '.....CRRRRRRRSSsssSSS.....',
      '......RRRRRRRRSSSSSS......',
      '......R.R.R.R.............',
      '.....R..R..R..R...........',
      '..........................',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.K.K........', '.R.R..SSSS..', '..RR.SSssSS.', 'CC.RRSsSSsS.', 'CCRRRRSssSS.', '.RRRRRSSSS..', '.R.R.R......'],
    ink: { K: '#1b1410', R: '#e5553b', C: '#f07a52', S: '#e3c08f', s: '#9a6a44' },
    mascot: 'Shelly',
  },
  {
    id: 'hey', name: 'hey', cmd: 'hey', folder: '.hey', color: '#f2c14e', path: '/hey',
    about: 'say it, get the command', more: 'explains · asks first',
    repo: 'dpatel7-dev/hey',
    grid: [
      '..........................',
      '.......BBBBBBBBBBBB.......',
      '.......BBBBBBBBBBBB.......',
      '.....EEBBBBBBBBBBBBEE.....',
      '.....EEBBBBBBBBBBBBEE.....',
      '...EEEEBBKKBBBBKKBBEEEE...',
      '...EEEEBBKKBBBBKKBBEEEE...',
      '...EEEEBBBBBBBBBBBBEEEE...',
      '...EEEEBBBBBBBBBBBBEEEE...',
      '...EE..BBWWNNNNWWBB..EE...',
      '...EE..BBWWNNNNWWBB..EE...',
      '.......BBWWWWWWWWBB.......',
      '.......BBWWWWWWWWBB.......',
      '.........WWPPPPWW.........',
      '.........WWPPPPWW.........',
      '...........PPPP...........',
      '...........PPPP...........',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['...BBBBBB...', '..EBBBBBBE..', '.EEBKBBKBEE.', '.EEBBBBBBEE.', '.E.BWNNWB.E.', '...BWWWWB...', '....WPPW....'],
    ink: { E: '#8a5a2b', B: '#d9a05b', K: '#1b1410', N: '#1b1410', W: '#f6e7cf', P: '#f08a9a' },
    mascot: 'Biscuit',
  },
  {
    id: 'morph', name: 'morph', cmd: 'morph', folder: '.morph', color: '#d39cf5', path: '/morph',
    about: 'convert any file', more: 'any format · needs Python',
    repo: 'dpatel7-dev/morph',
    grid: [
      '..........................',
      '.........bbbbbbbb.........',
      '.......bbBBBBBBBBbb.......',
      '......bBBBBBBBBBBBBb......',
      '.....bBHHBBBBBBBBBBBb.....',
      '.....bBHBBBBBBBBBBBBb.....',
      '....bBBBBBBBBBBBBBBBBb....',
      '....bBBBEEBBBBBBEEBBBb....',
      '...bBBBBEEBBBBBBEEBBBBb...',
      '...bBBPPBBBBMMBBBBPPBBb...',
      '...bBBBBBBBBBBBBBBBBBBb...',
      '...bb.bb.bb.bb.bb.bb.bb...',
      '....T..T..AA..AA..T..T....',
      '...T....T.AA..AA.T....T...',
      '....T..T.AA....AA.T..T....',
      '.....T.T..AA..AA..T.T.....',
      '....t...t.aa..aa.t...t....',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['...bbbbbb...', '..bBBBBBBb..', '.bBHBBBBBBb.', '.bBEBBBBEBb.', '.bPBBMMBBPb.', '.bb.bbbb.bb.', '..T.A..A.T..', '.T..A..A..T.', '..t.a..a.t..'],
    ink: { B: '#e6e0ff', b: '#b9a8f2', H: '#ffffff', E: '#1b1430', M: '#1b1430', P: '#ff9cc8', A: '#f29ad6', a: '#c96fb0', T: '#8fd4f2', t: '#5aa9d9' },
    mascot: 'Luma',
  },
  {
    id: 'shoo', name: 'shoo', cmd: 'shoo', folder: '.shoo', color: '#d9a877', path: '/shoo',
    about: 'block ads in your browser', more: 'YouTube too · Mac and Windows',
    repo: 'dpatel7-dev/shoo',
    grid: [
      '..........................',
      '..........................',
      '.........k...k............',
      '......k.kSk.kSk.k.........',
      '.....kSkSSSkSSSkSk........',
      '...k.SSSSsSSSSsSSSk.......',
      '..kSSSsSSSSSsSSSSSSk......',
      '.kSSsSSSSsSSSSSsSSSSFf....',
      '.SSSSSSsSSSSsSSSSSSFFFFf..',
      'kSsSSSSSSSSSSSSsSSFFEHFFf.',
      'SSSSSsSSSsSSSSSSSSFFEEFFFN',
      'SSsSSSSSSSSSsSSSSFFFFFFFFN',
      '.SSSSSSsSSSSSSSSFFPPFFFFf.',
      '..fFFFFFFFFFFFFFFFFFFFFf..',
      '...fFFFFFFFFFFFFFFFFFff...',
      '....LL..LL.......LL..LL...',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '...k.k.k....', '..kSkSkSk...', '.kSSSSSSSFf.', 'kSSsSSSSFEFN', 'SSSSSSSFFFFN', '.fFFFFFFPFf.', '..L.L..L.L..', '............'],
    ink: { S: '#5e4030', s: '#7d5a40', k: '#b08a64', F: '#f2dcb8', f: '#dcbc90', E: '#1d1410', N: '#2a1a14', P: '#f2a0a6', L: '#a8784e', H: '#ffffff' },
    mascot: 'Bramble',
  },
  {
    id: 'magpie', name: 'magpie', cmd: 'magpie', folder: '.magpie', color: '#6a9be6', path: '/magpie',
    about: 'remembers what you copy', more: 'find it · pin it · copy it again',
    repo: 'dpatel7-dev/magpie',
    grid: [
      '..........................',
      '...................kkk....',
      '..................kKKKk...',
      '.................kKKEKKk..',
      '.................KKKKKKYYY',
      '.................KKKKKKk..',
      '................kKKKKKk...',
      '...............kKKKKWW....',
      '............kBBbKKWWWWW...',
      '..........kBBbbWWBWWWWW...',
      '........kBBBBBWWWBBWWWw...',
      '.....GGkBBBBBBBBBBWWWw....',
      '...gGGGGkkKKKKKKKKKww.....',
      '.gGGG..........L..L.......',
      'gGG............L..L.......',
      'g.............LL.LL.......',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '........kkk.', '.......kKEKY', '.......KKKk.', '.....kBbKWW.', '..GkBBWBWWW.', 'gGGkKKKKww..', 'g......L.L..', '............'],
    ink: { K: '#2a3042', k: '#6a7694', W: '#f7f7f4', w: '#c9ced6', B: '#2f62b8', b: '#6a9be6', G: '#1f7f78', g: '#45bfae', E: '#ffffff', L: '#4a505c', Y: '#59606e' },
    mascot: 'Pica',
  },
  {
    id: 'medic', name: 'medic', cmd: 'medic', folder: '.medic', color: '#f6a6b8', path: '/medic',
    about: 'a checkup for your computer', more: 'slow, hot, battery · Mac and Windows',
    repo: 'dpatel7-dev/medic',
    grid: [
      '..........................',
      '..........r...............',
      '...........R..r...........',
      '..........rR.R..r.........',
      '............RR.R.R........',
      '..............RRQPPPPP....',
      '........rRRRRRQPPPPPPPP...',
      '..............QPPPPPPPEPP.',
      '............rRQPPPPPPPPPP.',
      '....f......r.QPPPPPPPPMMP.',
      '..ffFf......QPPPPPPPPPPPP.',
      '.fFFFPPPPPPPPPPPPpppppppQ.',
      'fFFPPPPPPPPPPPPpppppppQQ..',
      '.fFFQQPPPPPPPPPPPPPPQQ....',
      '..ff..QQLLQQQQQQLLQ.......',
      '.......LL......LL.........',
      '......LL......LL..........',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '.....r.r....', '......RRPPP.', '...rRRQPPEP.', '.f...QPPPPMP', 'fFPPPPPpppQ.', '.fQQPPPPPQ..', '...L...L....', '............'],
    ink: { P: '#f6a6b8', p: '#ffd3dd', Q: '#e5859c', R: '#d84a7a', r: '#f27aa6', E: '#1d1416', e: '#ffffff', M: '#b8506c', F: '#fbc4d1', f: '#e98aa5', L: '#e5859c' },
    mascot: 'Lotl',
  },
  {
    id: 'flash', name: 'flash', cmd: 'flash', folder: '.flash', color: '#d7f07a', path: '/flash',
    about: 'study cards', more: 'test dates · four ways to study',
    repo: 'dpatel7-dev/flash',
    grid: [
      '..........................',
      '............www...........',
      '...........wwWww..www.....',
      '..........wwWWWwwwWww.....',
      '..........wWWWWwWWWw......',
      '...........wwWWWWWw.....a.',
      '............oOOOOOOO...a..',
      '.....g.....oOOOOOOOORKKa..',
      '...g..YYYYOOOOOOOOOORKKKa.',
      '..g..YYGGYYOOOOOOOORRKEK..',
      '...g.YYGGYYdddddddddKKK...',
      '..g..yYYYYyddddddddd......',
      '.......yyy..l..l..l.......',
      '....g......l..l..l........',
      '..........................',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '....ww.ww...', '...wWWwWw...', '....oOOOO.a.', '..YYOOOORKa.', 'g.YGYOOORKE.', '..yYYdddd...', 'g....l.l....', '............'],
    ink: { O: '#7a6646', o: '#9a8460', K: '#4d453a', R: '#d9553b', Y: '#e8f25c', y: '#c9e03a', G: '#f6ff9a', g: '#d7f07a', W: '#b7c9d9', w: '#e3edf5', E: '#ffffff', a: '#8f7c5a', l: '#8f7c5a', d: '#a8926a' },
    mascot: 'Blink',
  },
  {
    id: 'hum', name: 'hum', cmd: 'hum', folder: '.hum', color: '#f5c431', path: '/hum',
    about: "your music in a side panel", more: "playlists \u00b7 YouTube \u00b7 dancing flowers",
    repo: 'dpatel7-dev/hum',
    grid: [
      '..........................',
      '.........ww....ww.........',
      '........wWWw..wWWw........',
      '........wWWWwwWWWw........',
      '.........wWWWWWWw.....a...',
      '..........wwKwww.....a....',
      '.......YYYYKKYYYKKk.a.....',
      '.....YYYYYYKKYYYKKKkkk....',
      '....yYYYYYYKKYYYKKKkkEk...',
      '...KyYYYYYYKKYYYKKKkkkk...',
      '....yYYYYYYKKYYYKKKkkkk...',
      '.....yyYYYYKKYYYKKKkkk....',
      '.......yyyyKKyyyKKk.......',
      '..........l..l..l.........',
      '.........l..l..l..........',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '...ww.ww....', '...wWwWw..a.', '..YYKYYKkka.', '.yYYKYYKkEk.', 'KyYYKYYKkkk.', '..yyKyyKkk..', '....l.l.....', '............'],
    ink: { Y: '#f5c431', y: '#d99e17', K: '#4a4038', k: '#5c5046', E: '#ffffff', W: '#eef6fc', w: '#a9c7df', a: '#6e6153', l: '#6e6153' },
    mascot: 'Bumble',
  },
  {
    id: 'usual', name: 'usual', cmd: 'usual', folder: '.usual', color: '#ff7a5c', path: '/usual',
    about: "order the usual", more: "your details \u00b7 who it's for",
    repo: 'dpatel7-dev/usual',
    grid: [
      '..........................',
      '...................g....g.',
      '..................gGg..gGg',
      '..................GGGGGGGG',
      '.................WGGGGGGGW',
      '.................WKKKgKKKW',
      '.................KKeKgKeKK',
      '.................WWWWgWWWN',
      '..TT..............WWWWWWW.',
      '.TttT...........GGGGGGG...',
      '.TTTT.........GGGGGGGGGG..',
      '..tttt......GGGGGGGGGGGG..',
      '...TTTT...GGGGGgggGGGGGG..',
      '....tttGGGGGGgggggGGGG....',
      '......TGGGGGGgggggGGGG....',
      '........GGGGGGGGGGGGG.....',
      '.........KK..KK...KK......',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['..g......g..', '.gGg....gGg.', '.GGGGGGGGGG.', 'WGGGGggGGGGW', 'WKKKKggKKKKW', 'KKeKKggKKeKK', '.KKWWWWWWKK.', '..WWWNNWWW..', '....WWWW....'],
    ink: { G: '#8a8f99', g: '#c3c7ce', W: '#f4f4f2', K: '#3d4149', e: '#ffffff', N: '#4a4f58', T: '#5a5f69', t: '#c3c7ce' },
    mascot: 'Rocco',
  },
  {
    id: 'locket', name: 'locket', cmd: 'locket', folder: '.locket', color: '#ef6a1f', path: '/locket',
    about: "your passwords", more: "Touch ID or Windows Hello \u00b7 check-up \u00b7 leaks",
    repo: 'dpatel7-dev/locket',
    grid: [
      '..........................',
      '..........................',
      '..........................',
      '.....................k....',
      '.........kkkk.......kEk...',
      '......kkkaabokkk....kEEk..',
      '....kkoobaaboobakk..kEEk..',
      '...krroobaaboobayykkHHHk..',
      '..krrroobaaboobayyykHeHHk.',
      '..krrroobaaboobayyykHHHHHk',
      '.kTkkkkkkkkkkkkkkkkkkHHHHn',
      'kTkkHHk.kHHk.kHHkkHHkkkkkk',
      'Tk.kHHk.kHHk.kHHkkHHk.....',
      '....kk...kk...kk..kk......',
      '..........................',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '.........k..', '..kkkkk.kEk.', '.krobaykkHHk', 'krrobayykHeH', 'krrobayykHHn', 'kTkkkkkkkkkk', 'T.kHk.kHk...', '...k...k....'],
    ink: { k: '#6b5446', y: '#ffd23f', a: '#ffae1a', o: '#ff8a1f', b: '#c4541a', r: '#f2541b', H: '#e8b89a', E: '#d48f72', e: '#1a1310', n: '#1a1310', t: '#c9885a', T: '#e0a07c' },
    mascot: 'Bastion',
  },
  {
    id: 'dicelink', name: 'dicelink', cmd: 'dicelink', folder: '.dicelink', color: '#8fb6ff', path: '/dicelink',
    about: "your Dice PC, from anywhere", more: "wakes it up \u00b7 sharp picture \u00b7 sound",
    repo: 'dpatel7-dev/dicelink',
    grid: [
      '..........................',
      '............oo............',
      '............oo...b........',
      '.............s....b.......',
      '.......WWWWWWWWWWW..b.....',
      '......WWWWWWWWWWWWW..b....',
      '......WWEEWWWWWEEWW..b....',
      '......WWEEWWWWWEEWW.b.....',
      '......WPWWWWmWWWWPW.......',
      '......WWWWWmmmWWWWW.......',
      '......WWWWWWWWWWWWW.......',
      '......WWDWWWWWWWDWW.......',
      '......SWWWWWDWWWWWS.......',
      '.......SSSSSSSSSSS........',
      '........FF.....FF.........',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.....o......', '.....s..b...', '..WWWWWW..b.', '..WEWWEW..b.', '..WWmmWW.b..', '..WDWWDW....', '..SSSSSS....', '...F..F.....', '............'],
    ink: { W: '#f4f6fb', S: '#c3cbdd', E: '#1d2433', P: '#ff8fa0', m: '#d4566a', D: '#5a8dee', o: '#ffb347', s: '#8a94a8', b: '#7cc4ff', F: '#5a6478' },
    mascot: 'Ping',
  },
  {
    id: 'tinted', name: 'tinted', cmd: 'tinted', folder: '.tinted', color: '#ec6f97', path: '/tinted',
    about: "Windows apps, anywhere", more: "Wine on a Mac \u00b7 an app shelf on Windows \u00b7 no password",
    repo: 'dpatel7-dev/tinted',
    grid: [
      '..........................',
      '..........................',
      '.................RR.......',
      '..........rrrrr.RRRR......',
      '........vvVVmmRrRRRRR.....',
      '.......VVVVmVmRRRRRRRR....',
      '......VVvVVmmRmrRRRRWWWR..',
      '.....TVVVVmVmRRRRRRWWKKWR.',
      '....TTVVvVmmRmRrRRRWKKKWRR',
      'TTTTTTVVVmVmRRRRRRRRWWWRRR',
      'T...TTVVVVmmRmRrRRRRRMMMR.',
      'T.TT..LLLLLLLLLLLLRRRRRR..',
      'T..T...VV....mm.RR........',
      '.TT....VV....mm.RR........',
      'BBBBBBBVVBBBBmmBBRRBBBBBBB',
      'bbbbbbbbbbbbbbbbbbbbbbbbbb',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.......RR...', '.....RRRRR..', '..vVVmRRWWR.', '.VVVmRRRWKKR', 'TTVmRRRRRWRM', 'T.LLLLLLLL..', '.T..V..m.R..', 'BBBBBBBBBBBB', '............'],
    ink: { R: '#ee7f9c', r: '#c8557a', m: '#c587cf', V: '#9d86f0', v: '#7a62d0', T: '#4fc3b4', L: '#ffd0db', W: '#fff4ee', K: '#2b1d2e', M: '#a8395e', B: '#9a6a44', b: '#6e4a30' },
    mascot: 'Rosé',
  },
  {
    id: 'helios', name: 'helios', cmd: 'helios', folder: '.helios', color: '#ffc845', path: '/helios',
    about: 'every Hyperion model', more: 'talk, plan, decide, trade \u00b7 for you or a company',
    repo: 'dpatel7-dev/Helios',
    grid: [
      '..........................',
      '............RR............',
      '....R.......RR.......R....',
      '.....R..............R.....',
      '.........yyyyyyyy.........',
      '.......yHHYYYYYYYYy.......',
      '......yHYYYYYYYYYYYy......',
      '.....yYYYEYYYYYYEYYYy.....',
      '.RR..yYYYYYYYYYYYYYYy..RR.',
      '.....yYCYYMYYYYMYYCYy.....',
      '......yYYYYMMMMYYYYy......',
      '.......yYYYYYYYYYYy.......',
      '.........yyyyyyyy.........',
      '.....R..............R.....',
      '....R.......RR.......R....',
      '............RR............',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['....RR....', '.R.yyyy.R.', '..yYYYYy..', 'RyYEYYEYyR', 'RyCYMMYCyR', '..yYYYYy..', '.R.yyyy.R.', '....RR....'],
    ink: { Y: '#ffd23f', y: '#f0a92e', H: '#fff6c2', R: '#ffb347', E: '#3b2410', C: '#ff8f7a', M: '#7a3b10' },
    mascot: 'Sol',
  },
  {
    id: 'workstation', name: 'dice workstation', cmd: 'dice', folder: '.dice-workstation', color: '#ff707a', path: '/workstation',
    about: "your Dice, on any computer", more: "Mac or Windows \u00b7 your Dice PC and Dice Cloud \u00b7 leaves nothing behind \u00b7 no admin",
    repo: 'dpatel7-dev/DiceOS', dir: 'workstation', // (its installer and version live in DiceOS's workstation/ folder)
    grid: [
      '..........................',
      '.........KKKKKKKKKKKKK....',
      '........KTTTTTTTTPTTTSK...',
      '.......KTTTTTTTTTTTTSSK...',
      '......KttttttttttttSSSK...',
      '......KWWWWWWWWWWWWSSSK...',
      '......KWWWWWWWWWWWWSBSK...',
      '......KWWWWWWWWWWWWSSSK...',
      '......KWWEeWWWWEeWWSSSK...',
      '......KWWEEWWWWEEWWSSSK...',
      '......KWWWWWWWWWWWWSGSK...',
      '......KWRWWMWWWMWWRSSSK...',
      '......KWWWWWMMMWWWWSSK....',
      '......KWWWWWWWWWWWWSK.....',
      '......KKKKKKKKKKKKKKK.....',
      '.......KFFFK...KFFFK......',
      '......KffffK...KffffK.....',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['............', '..KKKKKKKK..', '..KTTTTTPSK.', '..KWWWWWWSK.', '..KWEWWEWSK.', '..KRWMMWRSK.', '..KKKKKKKK..', '...KFK.KFK..', '............'],
    ink: { K: '#2a2833', T: '#ffffff', t: '#e6e1d6', W: '#f7f4ec', S: '#cdc5b4', E: '#1a1e2a', e: '#ffffff', P: '#ff707a', B: '#7cc4ff', G: '#8fd16a',
      R: '#ffb3b8', M: '#1a1e2a', F: '#ffb048', f: '#e48a34' },
    mascot: 'Cubby',
  },
  {
    id: 'contrail', name: 'contrail', cmd: 'contrail', folder: '.contrail', color: '#b48cff', path: '/contrail',
    about: 'jet dogfights with friends', more: 'host it here · friends on your Wi-Fi join',
    repo: 'dpatel7-dev/contrail', site: false, // (installs straight from GitHub)
    grid: [
      '..........................',
      '..........................',
      '..........................',
      '......TT..................',
      '......TTt.................',
      '......TTTt........cC......',
      '.....bTTTTBBBBBBBcCCCB....',
      '.....BBBBBBBBBBBBBBBBBBB..',
      'vv.FfBBBBBBBBBBBBBBEEBBBN.',
      'ww.ffBBHHHHHBBBBBBBEEBBBNN',
      'vv.FfBBBBBBBBBBBBBBBBMMBN.',
      '.....bBBBBBBWWWWWBBBBBBb..',
      '......bbbbbWWWWWWWbbbbb...',
      '..........WWWWWWW.........',
      '...........WWWW...........',
      '..........................',
      '..........................',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['..T.........', '..TT....cC..', '.bTTBBBBCCB.', 'wFBBBBBBBEBN', 'wfBHHBBBBBMN', '.bBBBWWWBBb.', '..bbWWWWbb..', '.....WW.....'],
    ink: { B: '#d9e2ef', b: '#97a6bc', H: '#ffffff', C: '#62c8ff', c: '#d8f4ff', T: '#b48cff', t: '#8a63d9', W: '#b3c0d4', E: '#151a22', M: '#151a22', N: '#ff7a59', F: '#ffb048', f: '#f05b28', w: '#f4f7fc', v: '#aab6c8' },
    mascot: 'Wisp',
  },
  {
    id: 'nudge', name: 'nudge', cmd: 'nudge', folder: '.nudge', color: '#5ccf98', path: '/nudge',
    about: 'no more AFK kicks in Roblox', more: 'a key every few min \u00b7 sleep or shut down after',
    repo: 'dpatel7-dev/nudge', site: false, // (installs straight from GitHub)
    grid: [
      '....................TTtTTT',
      '.............rRRr...TtTTtT',
      '............rRRRRRr.TTTtTT',
      '...........GRRRRRRR.TtTTTt',
      '..........GGGRRRRRR.TTtTTT',
      '..........GGCCCECCBBBtTTtT',
      '..........GGGCCCKKbbTTTtTT',
      '..........GGGGgGCCC.TtTTTt',
      '.........GGgGGgGCCCCTTtTTT',
      '.........GgGGgGGCCCFTtTTtT',
      '.........GGgGGgGCCCCTTTtTT',
      '.........YGGgGGGCCCFTtTTTt',
      '..........YYGGGGCCCCTTtTTT',
      '...........YYgGGCCC.TtTTtT',
      '.............ggGgCg.TTTtTT',
      '...............gggg.TtTTTt',
      '.................gg.TTtTTT',
    ],
    // the small picture, made of whole cells (macOS Terminal)
    mini: ['.....rRr..Tt', '....rRRRRrTT', '...GGCECCBBt', '...GGGCCKbtT', '..GgGGgCCFTT', '..GgGgGCCCTt', '..YYGGCCCFTT', '....YgggC.tT', '......ggg.TT'],
    ink: { R: '#e5484d', r: '#b8323a', G: '#6fbf62', g: '#3f8a45', Y: '#d9e35a', C: '#eef0d0', K: '#1d2420', E: '#1d2420', B: '#6b717c', b: '#454a53', F: '#8a9099', T: '#8a6a4f', t: '#5e4634' },
    mascot: 'Tock',
  },
];

const byId = (id) => APPS.find((a) => a.id === id || a.cmd === id || a.name === id || (id === 'tree' && a.id === 'tot') || (id === 'tree-of-thought' && a.id === 'tot'));

/** Where an app lives on this computer, and which version - or null if it isn't installed. */
function status(app) {
  const root = path.join(process.env.HOME || os.homedir(), app.folder);
  let version = null;
  try { version = JSON.parse(fs.readFileSync(path.join(root, 'app', 'package.json'), 'utf8')).version; } catch { /* not there */ }
  let launcher = null;
  try { launcher = fs.readFileSync(path.join(root, 'launcher'), 'utf8').trim(); } catch { /* not from an installer */ }
  if (launcher && !fs.existsSync(launcher)) launcher = null;
  const win = process.platform === 'win32';
  const winCmd = path.join(root, 'bin', app.cmd + '.cmd');
  if (!launcher && win && fs.existsSync(winCmd)) launcher = winCmd;
  return version ? { version, launcher, root } : null;
}

function installUrl(app, kind) {
  return `${site()}${app.path}/install.${kind}`;
}

/** The same installer, straight from GitHub (for when the website is down, blocked, or not updated yet). */
function githubUrl(app, kind) {
  return `https://raw.githubusercontent.com/${app.repo}/main/${app.dir ? app.dir + '/' : ''}install.${kind}`;
}

/**
 * The command that installs (or updates) an app: from the website, and if
 * that doesn't work (blocked at school, a 404 because the site hasn't been
 * updated yet, offline), from GitHub instead. The script is downloaded in
 * full before it runs, so a half-finished download never runs.
 */
function installCommand(app, win = process.platform === 'win32') {
  const a = installUrl(app, win ? 'ps1' : 'sh');
  const b = githubUrl(app, win ? 'ps1' : 'sh');
  if (app.site === false) {
    // this one isn't on the website: GitHub only
    return win
      ? ['powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `iex (irm '${b}')`]]
      : ['sh', ['-c', `s=$(curl -fsSL "${b}") || exit 1; printf '%s\\n' "$s" | sh`]];
  }
  if (win) {
    return ['powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
      `try { $s = irm '${a}' } catch { Write-Host "  The website didn't answer, so this comes from GitHub instead."; $s = irm '${b}' }; iex $s`]];
  }
  return ['sh', ['-c', `s=$(curl -fsSL "${a}" 2>/dev/null) || { echo "  The website didn't answer, so this comes from GitHub instead." >&2; s=$(curl -fsSL "${b}") || exit 1; }; printf '%s\\n' "$s" | sh`]];
}

/** Install (or update - the installers do both) an app, showing the installer's own output. */
function install(app) {
  const [cmd, args] = installCommand(app);
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  return r.status === 0;
}

/**
 * How to run a launcher. On Windows a .cmd launcher goes through cmd.exe, which
 * would split "my photo.png" into two words: so there every part is quoted.
 * → [command, args, options]
 */
function runnable(exe, args, platform = process.platform) {
  if (platform !== 'win32' || !/\.(cmd|bat)$/i.test(exe)) return [exe, args, {}];
  const q = (x) => { const v = String(x); return v && !/[\s"&|<>^%()!]/.test(v) ? v : '"' + v.replace(/"/g, '""') + '"'; };
  return [[exe, ...args].map(q).join(' '), [], { shell: true }];
}

/** Run an app in this terminal; resolves with its exit code when you leave it. */
function launch(app, args = []) {
  const st = status(app);
  const exe = (st && st.launcher) || app.cmd;
  // Ctrl+C is for the app (to stop it); pca stays open and you land back in the picker.
  const stay = () => {};
  process.on('SIGINT', stay);
  return new Promise((resolve) => {
    const done = (code) => { process.off('SIGINT', stay); resolve(code); };
    const [cmd, argv, opts] = runnable(exe, args);
    const child = spawn(cmd, argv, { stdio: 'inherit', ...opts, env: { ...process.env, PCA_OPENED: '1' } });
    child.on('error', () => done(127));
    child.on('exit', (code) => done(code === null ? 0 : code));
  });
}

/** The newest section of an app's changelog (from GitHub), as plain text. */
async function changes(app, { timeout = 6000 } = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const repo = app.repo || 'dpatel7-dev/Project-CLI-Access';
    const res = await fetch(`https://raw.githubusercontent.com/${repo}/main/CHANGELOG.md`, { signal: ac.signal });
    if (!res.ok) throw new Error(`GitHub said ${res.status}`);
    const md = await res.text();
    const parts = md.split(/\n(?=## )/).filter((x) => /^## /.test(x));
    return (parts[0] || md).trim();
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'no answer' : e.message);
  } finally { clearTimeout(t); }
}

function uninstall(app) {
  const st = status(app);
  if (!st) return true;
  const [cmd, argv, opts] = runnable(st.launcher || app.cmd, ['uninstall']);
  const r = spawnSync(cmd, argv, { stdio: 'inherit', shell: process.platform === 'win32', ...opts });
  if (process.platform === 'win32' && st.launcher && !fs.existsSync(st.launcher) && status(app)) {
    // its uninstall went ahead (its command is gone) but its program files are still here: Windows won't
    // let a program delete itself while it runs (an app's own node.exe). Now that it has stopped, finish
    // the job (its program files only: what it saved stays as it chose)
    for (const d of ['app', 'node', 'bin']) { try { fs.rmSync(path.join(st.root, d), { recursive: true, force: true }); } catch { /* still in use */ } }
    return !status(app);
  }
  return r.status === 0;
}

module.exports = { runnable, changes, installCommand, githubUrl, APPS, byId, status, install, launch, uninstall, site, home, installUrl, DEFAULT_SITE };
