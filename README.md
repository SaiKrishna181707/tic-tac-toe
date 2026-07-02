# Tic Tac Toe (Terminal Edition)

A clean, dark-themed Tic Tac Toe you can play in the browser. Built it with plain HTML/CSS/JS — no frameworks, no build step, no npm install. Just open the file and play.

![theme](https://img.shields.io/badge/theme-dark-111111) ![deps](https://img.shields.io/badge/dependencies-zero-brightgreen) ![status](https://img.shields.io/badge/status-done-blue)

## Why I built this

Wanted a small project that's actually finished and polished instead of another half-done repo. Tic Tac Toe is simple enough to build in an evening but has just enough edge cases (draws, win detection, an unbeatable CPU) to make it worth doing properly. Also wanted an excuse to write a clean minimax implementation from scratch.

## Live demo

Just open `index.html` in any browser — that's it. If you want a proper local server (for the fonts to load correctly over `https`, etc.), see [Running it locally](#running-it-locally) below.

## Features

- **Two game modes** — Player vs Player on the same screen, or Player vs CPU
- **Unbeatable CPU** — the computer opponent uses minimax, so it will never lose. Best you can do is draw.
- **Score tracking** — keeps a running tally of X wins, O wins, and draws for the session
- **Animated winning line** — draws a strike-through across the winning row/column/diagonal instead of just highlighting cells
- **Fully responsive** — works fine on a phone screen, not just desktop
- **Keyboard accessible** — you can tab through the board and it has visible focus states
- **Zero dependencies** — no React, no build tools, nothing to `npm install`. Just fonts loaded from Google Fonts.

## Project structure

```
tic-tac-toe/
├── index.html      # markup / structure
├── style.css        # all styling (dark theme, animations, responsive rules)
├── script.js         # game logic (state, rendering, minimax CPU)
└── README.md          # you're reading it
```

Kept it to three files on purpose. Didn't want to over-engineer a Tic Tac Toe game with a bundler and a component tree.

## How the CPU works

The opponent in "Player vs CPU" mode uses **minimax**, the standard algorithm for solving small perfect-information games. The short version:

1. For every empty cell, simulate placing the CPU's mark there.
2. From that new board, recursively simulate every possible response from the human, then every possible response from the CPU again, and so on until the game ends (win, loss, or draw).
3. Score the end states: +10 for a CPU win, -10 for a human win, 0 for a draw (adjusted slightly by depth so the CPU prefers faster wins and slower losses).
4. Walk back up the tree — the CPU always picks the move that leads to the best guaranteed outcome, assuming you play optimally too.

Because Tic Tac Toe is a small enough game tree, this runs instantly with no pruning needed. There's a full implementation and comments in `script.js` if you want to read through it.

## Running it locally

You genuinely don't need a server for this — double-clicking `index.html` works fine. If you'd rather serve it properly:

```bash
# clone it
git clone https://github.com/<your-username>/tic-tac-toe.git
cd tic-tac-toe

# then either just open it...
open index.html          # macOS
start index.html          # Windows

# ...or serve it with a quick local server
python3 -m http.server 5500
# then visit http://localhost:5500
```

No `package.json`, no install step. That's the whole setup.

## Testing it yourself

Things I'd check before trusting this is bug-free:

- Play a full PvP game to a win on each of the 8 win patterns (3 rows, 3 columns, 2 diagonals)
- Play a full PvP game to a draw
- Switch to PvC mode and try to beat the CPU — it should never lose
- Switch modes mid-game and confirm the board resets cleanly
- Resize the browser down to a phone width and confirm nothing overflows or breaks
- Tab through the board using only the keyboard

## Possible improvements

Things I thought about adding but left out to keep this focused:

- Difficulty levels for the CPU (currently it's always playing optimally)
- Persisting scores across page reloads with `localStorage`
- A sound toggle for move/win sounds
- Online multiplayer (probably overkill for Tic Tac Toe, but tempting)

## License

MIT — do whatever you want with it.
