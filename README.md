# Project CLI Access

One command for every project. Type `pca`, pick one with the arrow keys, press Enter.

```
  project cli access  ·  one command, every project                        v1.2.0

  ╭──────────────────────╮  ╭──────────────────────╮  ╭──────────────────────╮
  │        Pebble        │  │        Rowan         │  │         Coo          │
  │ gossip               │  │ tree of thought      │  │ pigeon               │
  │ end-to-end encrypted │  │ many AI models, one  │  │ files between your   │
  │ ✓ v0.9.0 · gossip    │  │ not installed yet    │  │ ✓ v1.0.0 · pigeon    │
  ╰──────────────────────╯  ╰──────────────────────╯  ╰──────────────────────╯
```

| Project | What it is | Command |
| --- | --- | --- |
| [gossip](https://github.com/dpatel7-dev/gossip) | end-to-end encrypted terminal chat | `gossip` |
| [Tree of Thought](https://github.com/dpatel7-dev/Tree-Of-Thought) | many AI models in one terminal garden | `tot` |
| [pigeon](https://github.com/dpatel7-dev/pigeon) | your own locked drive; files fly between devices | `pigeon` |
| [tidy](https://github.com/dpatel7-dev/tidy) | an AI that tidies a folder, carefully (plans first, only moves, undo) | `tidy` |
| [den](https://github.com/dpatel7-dev/Den) | a cozy, beginner-friendly code editor that opens in your browser | `den` |
| [scout](https://github.com/dpatel7-dev/scout) | ask anything; it searches the web and explains, with sources | `scout` |
| [roomy](https://github.com/dpatel7-dev/roomy) | makes room on your disk, safely (to the Trash first, undo) | `roomy` |
| [hey](https://github.com/dpatel7-dev/hey) | say what you want to do, get the terminal command, explained | `hey` |
| [morph](https://github.com/dpatel7-dev/morph) | convert any file to any other, on your own computer (needs Python 3) | `morph` |
| [shoo](https://github.com/dpatel7-dev/shoo) | blocks ads in your browser, YouTube included (Mac and Windows) | `shoo` |
| [magpie](https://github.com/dpatel7-dev/magpie) | remembers everything you copy; ⌃⌥V (Ctrl+Alt+V on Windows) pastes something from earlier | `magpie` |
| [medic](https://github.com/dpatel7-dev/medic) | a checkup for your Mac or PC: why it's slow, hot or low on battery, with safe fixes | `medic` |
| [flash](https://github.com/dpatel7-dev/flash) | study cards that come back just before you'd forget them; plans for your test date | `flash` |
| [hum](https://github.com/dpatel7-dev/hum) | your music in a little panel at the side of the screen; playlists, YouTube links | `hum` |
| [usual](https://github.com/dpatel7-dev/usual) | order the usual: your details, who it's for, what to say on the phone | `usual` |
| [locket](https://github.com/dpatel7-dev/locket) | a password manager that's easy to use, with Touch ID or Windows Hello and a check-up | `locket` |
| [dicelink](https://github.com/dpatel7-dev/dicelink) | your Dice PC at home, from anywhere: wakes it up, and a sharp picture with your keys and mouse | `dicelink` |
| [tinted](https://github.com/dpatel7-dev/tinted) | Windows apps on your Mac, with Wine (a bottle each, their own icons in Launchpad); on Windows, a shelf for the apps you use | `tinted` |
| [helios](https://github.com/dpatel7-dev/Helios) | Every Hyperion model in one place: talk to Phaethon-Nyx and it plans, decides and does the sums with Kepler, Hermes and Orion, or call one yourself. For a person or a company | `helios` |
| [Dice Workstation](https://github.com/dpatel7-dev/DiceOS/tree/main/workstation) | The DiceOS desktop as an app on your Mac or Windows PC: no admin password, and the computer's own rules stand | `dice` |
| [contrail](https://github.com/dpatel7-dev/contrail) | jet dogfights: host a game on your computer and friends on the same Wi-Fi join from their browsers | `contrail` |
| [nudge](https://github.com/dpatel7-dev/nudge) | no more AFK kicks in Roblox: presses a key every few minutes, keeps the computer awake without changing its settings, then sleeps or shuts down if you like | `nudge` |

## Install

**Mac or Linux** — paste into Terminal:

```sh
curl -fsSL https://djp7.pythonanywhere.com/pca/install.sh | sh
```

**Windows** — paste into PowerShell:

```powershell
irm https://djp7.pythonanywhere.com/pca/install.ps1 | iex
```

Then open a new terminal window and type `pca`. You don't need anything else first: if Node.js isn't on your computer, the installer fetches a private copy that only pca uses.

## Use it

| Key | Does |
| --- | --- |
| ← → (or 1, 2, 3, 4) | choose a project |
| Enter | open it — installs it first if it isn't on this computer yet |
| u | update the chosen project |
| U | check for updates now and get them all |
| w | what's new in the chosen project |
| l | light, dark, or follow your Mac, for pca and every app (also: `pca look light`, `pca look dark`, `pca look auto`) |
| x then x | uninstall the chosen project |
| q | quit |

When you leave a project you land back in the picker.

From the command line:

```sh
pca                      # the picker
pca tot                  # straight into Tree of Thought (installs it if needed)
pca pigeon send pic.png  # anything after the name goes to the project
pca tidy ~/Downloads     # tidy a folder
pca den ~/my-site         # write code in a folder, in your browser
pca list                 # what's installed, and which version
pca install all          # install every project
pca update               # update everything that's installed
pca remove gossip        # uninstall one project
pca uninstall            # remove pca itself (your projects stay)
pca delete-everything    # every app, everything they saved, every trace they left, and pca (or press X in pca)
pca uninstall --perm     # the same as delete-everything
pca uninstall --perm --0trace   # all of it at once, with no trace: no questions, nothing printed
```

## Delete everything

`pca delete-everything` (or **X** in pca) removes every app from here, everything they saved, and every
trace they left on the computer, then pca itself. It shows you the whole list first, with sizes, and only
goes ahead when you type `delete everything` and press Enter. (`pca delete-everything --list` just shows the list.)
`pca uninstall --perm` does the same.

`pca uninstall --perm --0trace` does all of it at once, with no trace: it doesn't show the list or ask,
prints nothing, clears the Terminal window (and what you can scroll back to), and closes the window's shell
without saving its history. It only says something if there's a thing it couldn't remove. It can't be
undone and nothing asks first, so if you use locket, copy out any passwords you need before you run it.
Both flags are needed: `--0trace` on its own does nothing.

1. Each installed app's own uninstall runs first, so it can undo what only it knows how to: shoo's
   YouTube-only certificate and its whole-Mac setting (macOS may ask for an administrator's password),
   the menu-bar helpers, background services and Mac app wrappers.
2. Then pca sweeps every place any of them writes to: their folders (`~/.hum`, `~/.locket`, … with
   everything saved in them, including locket's password vault), `~/.djp7`, `~/locket for Chrome`,
   `~/Pigeon`, the commands in `~/.local/bin`, background services (`~/Library/LaunchAgents/dev.dpatel7.*`),
   Mac app wrappers in `~/Applications`, magpie's Quick Action, macOS's settings and caches for them, the
   lines the installers added to your shell's start-up files, the commands in your Terminal history that
   mention them, their temporary files, and on Windows their PATH entries and pca's daily update task.
3. Last, pca deletes itself and closes the Terminal window's shell without saving, so those commands don't
   go back into the history.

Nothing else is touched: other things in `~/.local/bin` stay (and so does its PATH line while they need
it), and so does the rest of your history. Two things pca can't reach: the locket extension in Chrome
(remove it at `chrome://extensions`) and Chrome's own history of the websites.

## Updates happen by themselves

Every time pca starts, it asks the website which versions are newest and quietly
updates whatever is behind, the projects and pca itself, while you look around
(a card shows ↻ while it updates). `pca tot` and friends update that project
before opening it. It checks at most once an hour, and if you're offline it just
opens what you have.

```sh
pca update          # check and update everything right now
pca auto off        # stop updating by itself (U in the picker still works)
pca auto daily      # also update once a day, even when pca isn't open
```

## Where installs come from

pca installs each project from the website it was installed from (`~/.pca/hub` remembers it), so if you host the site yourself, everything follows. The site lives in its own repository: [project-site](https://github.com/dpatel7-dev/project-site).

To use a different site for one run: `PCA_SITE=https://example.com pca`.

## Develop

```sh
git clone https://github.com/dpatel7-dev/Project-CLI-Access
cd Project-CLI-Access
node bin/pca.js
npm test
```

No dependencies. Node.js 18 or newer.

## License

MIT
