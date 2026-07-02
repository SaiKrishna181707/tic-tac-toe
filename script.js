/* ==========================================================================
   Tic Tac Toe — Terminal Edition
   --------------------------------------------------------------------------
   No frameworks, no build step — just DOM APIs and plain JS.

   The code below is intentionally broken into small, single-purpose
   functions (the way I'd explain it on a whiteboard):

     1. State           -> what does the app need to remember?
     2. Rendering        -> given the state, how do we draw it?
     3. Game rules        -> win checks, draw checks, turn switching
     4. CPU opponent      -> minimax, the classic "unbeatable" algorithm
     5. Event wiring       -> hook up clicks/taps to state changes

   If you're reading this to learn: start at `initGame()` at the bottom
   and follow the calls upward. Everything is state -> render, state -> render.
   ========================================================================== */

// ---------------------------------------------------------------------------
// 1. STATE
// ---------------------------------------------------------------------------

// The board is just a flat array of 9 cells, indexed like this:
//   0 | 1 | 2
//   ---------
//   3 | 4 | 5
//   ---------
//   6 | 7 | 8
// Each cell holds 'X', 'O', or null (empty).

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

const state = {
  board: Array(9).fill(null),
  currentPlayer: 'X',
  mode: 'pvp',              // 'pvp' -> two humans, 'pvc' -> human vs CPU
  humanSymbol: 'X',         // in pvc mode, human is always X, CPU is O
  gameOver: false,
  winningLine: null,        // e.g. [0, 1, 2] when someone wins
  scores: { X: 0, O: 0, draw: 0 },
  cpuThinking: false,
};

// ---------------------------------------------------------------------------
// DOM references (grabbed once, reused everywhere)
// ---------------------------------------------------------------------------

const boardEl = document.getElementById('board');
const statusTextEl = document.getElementById('statusText');
const statusDotEl = document.getElementById('statusDot');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');
const winLineSvg = document.getElementById('winLine');
const winLineEl = document.getElementById('winLineEl');
const resetRoundBtn = document.getElementById('resetRound');
const resetScoreBtn = document.getElementById('resetScore');
const modeButtons = document.querySelectorAll('.mode-btn');
const labelXEl = document.querySelector('[data-label-x]');
const labelOEl = document.querySelector('[data-label-o]');
const scoreXCard = document.querySelector('.score-x');
const scoreOCard = document.querySelector('.score-o');

// ---------------------------------------------------------------------------
// 2. RENDERING
// ---------------------------------------------------------------------------

// Build the 9 cell elements once. After this, we only ever update their
// contents/classes — we never rebuild the grid from scratch.
function buildBoardCells() {
  boardEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.dataset.index = String(i);
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', `Cell ${i + 1}, empty`);
    cell.addEventListener('click', () => handleCellClick(i));
    boardEl.appendChild(cell);
  }
}

// Repaint the board to match state.board — this is the single source of
// truth. Nothing in this file mutates the DOM directly outside of render().
function render() {
  const cells = boardEl.children;

  for (let i = 0; i < 9; i++) {
    const cell = cells[i];
    const value = state.board[i];

    cell.classList.remove('mark-x', 'mark-o', 'filled', 'win-cell', 'is-disabled');
    cell.innerHTML = '';

    if (value) {
      cell.classList.add('filled', value === 'X' ? 'mark-x' : 'mark-o');
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.textContent = value;
      cell.appendChild(mark);
      cell.setAttribute('aria-label', `Cell ${i + 1}, ${value}`);
    } else {
      cell.setAttribute('aria-label', `Cell ${i + 1}, empty`);
    }

    if (state.gameOver || value) {
      cell.classList.add('is-disabled');
    }

    if (state.winningLine && state.winningLine.includes(i)) {
      cell.classList.add('win-cell');
    }
  }

  renderStatus();
  renderScores();
  renderWinLine();
}

function renderStatus() {
  statusDotEl.style.background = state.currentPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';
  statusDotEl.style.boxShadow = state.currentPlayer === 'X'
    ? '0 0 8px var(--x-glow)'
    : '0 0 8px var(--o-glow)';

  if (state.gameOver) {
    if (state.winningLine) {
      const winner = state.board[state.winningLine[0]];
      const winnerLabel = getPlayerLabel(winner);
      statusTextEl.textContent = `${winnerLabel} wins!`;
      statusDotEl.style.background = 'var(--accent)';
      statusDotEl.style.boxShadow = '0 0 8px var(--accent-glow)';
    } else {
      statusTextEl.textContent = "It's a draw";
      statusDotEl.style.background = 'var(--draw-color)';
      statusDotEl.style.boxShadow = 'none';
    }
    return;
  }

  if (state.mode === 'pvc' && state.currentPlayer !== state.humanSymbol) {
    statusTextEl.textContent = 'CPU is thinking…';
  } else {
    statusTextEl.textContent = `${getPlayerLabel(state.currentPlayer)}'s turn`;
  }
}

function getPlayerLabel(symbol) {
  if (state.mode === 'pvc') {
    return symbol === state.humanSymbol ? 'You' : 'CPU';
  }
  return `Player ${symbol}`;
}

function renderScores() {
  scoreXEl.textContent = state.scores.X;
  scoreOEl.textContent = state.scores.O;
  scoreDrawEl.textContent = state.scores.draw;

  scoreXCard.classList.toggle('is-active', state.currentPlayer === 'X' && !state.gameOver);
  scoreOCard.classList.toggle('is-active', state.currentPlayer === 'O' && !state.gameOver);

  labelXEl.textContent = state.mode === 'pvc' && state.humanSymbol === 'X' ? 'You (X)' : 'Player X';
  labelOEl.textContent = state.mode === 'pvc' && state.humanSymbol !== 'X' ? 'You (O)' : (state.mode === 'pvc' ? 'CPU (O)' : 'Player O');
}

// Draw the diagonal/row/column strike-through line over the winning cells.
function renderWinLine() {
  if (!state.winningLine) {
    winLineSvg.classList.remove('is-drawn');
    winLineEl.setAttribute('x1', 0);
    winLineEl.setAttribute('y1', 0);
    winLineEl.setAttribute('x2', 0);
    winLineEl.setAttribute('y2', 0);
    return;
  }

  // Coordinates are on a 300x300 viewBox, one cell = 100x100, so the
  // center of cell `i` is easy to compute from its row/col.
  const centerOf = (i) => {
    const row = Math.floor(i / 3);
    const col = i % 3;
    return { x: col * 100 + 50, y: row * 100 + 50 };
  };

  const [a, , c] = state.winningLine;
  const start = centerOf(a);
  const end = centerOf(c);

  winLineEl.setAttribute('x1', start.x);
  winLineEl.setAttribute('y1', start.y);
  winLineEl.setAttribute('x2', end.x);
  winLineEl.setAttribute('y2', end.y);

  // Force reflow so the draw-in animation replays every time
  winLineSvg.classList.remove('is-drawn');
  void winLineSvg.offsetWidth;
  winLineSvg.classList.add('is-drawn');
}

// ---------------------------------------------------------------------------
// 3. GAME RULES
// ---------------------------------------------------------------------------

function checkWinner(board) {
  for (const pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: pattern };
    }
  }
  return null;
}

function isBoardFull(board) {
  return board.every((cell) => cell !== null);
}

function handleCellClick(index) {
  if (state.gameOver || state.board[index] || state.cpuThinking) return;

  // In PvC mode, block clicks when it's not the human's turn
  if (state.mode === 'pvc' && state.currentPlayer !== state.humanSymbol) return;

  playMove(index);
}

function playMove(index) {
  state.board[index] = state.currentPlayer;

  const result = checkWinner(state.board);
  if (result) {
    state.gameOver = true;
    state.winningLine = result.line;
    state.scores[result.winner]++;
  } else if (isBoardFull(state.board)) {
    state.gameOver = true;
    state.scores.draw++;
  } else {
    state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
  }

  render();

  // If it's now the CPU's turn, let it move after a short "thinking" delay
  if (!state.gameOver && state.mode === 'pvc' && state.currentPlayer !== state.humanSymbol) {
    state.cpuThinking = true;
    setTimeout(() => {
      const cpuIndex = getBestMove(state.board, state.currentPlayer);
      state.cpuThinking = false;
      playMove(cpuIndex);
    }, 450); // small delay so it doesn't feel instant/robotic
  }
}

// ---------------------------------------------------------------------------
// 4. CPU OPPONENT — Minimax
// ---------------------------------------------------------------------------
// The idea: the CPU simulates every possible way the rest of the game could
// play out, assuming both sides always make their best move. It scores each
// outcome from its own perspective (+10 for a win, -10 for a loss, 0 for a
// draw), then works backwards to pick the move that leads to the best
// guaranteed outcome. This is why the CPU never loses — at worst, it draws.

function getBestMove(board, cpuSymbol) {
  const humanSymbol = cpuSymbol === 'X' ? 'O' : 'X';
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i]) continue; // skip occupied cells

    board[i] = cpuSymbol;
    const score = minimax(board, 0, false, cpuSymbol, humanSymbol);
    board[i] = null; // undo the simulated move

    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }

  return bestMove;
}

function minimax(board, depth, isMaximizing, cpuSymbol, humanSymbol) {
  const result = checkWinner(board);
  if (result) {
    // Prefer faster wins and slower losses by factoring in depth
    if (result.winner === cpuSymbol) return 10 - depth;
    return depth - 10;
  }
  if (isBoardFull(board)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = cpuSymbol;
      best = Math.max(best, minimax(board, depth + 1, false, cpuSymbol, humanSymbol));
      board[i] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = humanSymbol;
      best = Math.min(best, minimax(board, depth + 1, true, cpuSymbol, humanSymbol));
      board[i] = null;
    }
    return best;
  }
}

// ---------------------------------------------------------------------------
// 5. EVENT WIRING
// ---------------------------------------------------------------------------

function newRound() {
  state.board = Array(9).fill(null);
  state.currentPlayer = 'X';
  state.gameOver = false;
  state.winningLine = null;
  state.cpuThinking = false;
  render();
}

function resetScores() {
  state.scores = { X: 0, O: 0, draw: 0 };
  render();
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;

  modeButtons.forEach((btn) => {
    const isActive = btn.dataset.mode === mode;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  newRound();
}

resetRoundBtn.addEventListener('click', newRound);
resetScoreBtn.addEventListener('click', resetScores);
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

// ---------------------------------------------------------------------------
// INIT
// ---------------------------------------------------------------------------

function initGame() {
  buildBoardCells();
  render();
}

initGame();
