(() => {
  'use strict';

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  // Line endpoint coordinates (in a 300x300 viewBox matching the 3x3 grid)
  // cell centers at 50, 150, 250
  const CENTER = [50, 150, 250];
  const cellPos = (i) => [CENTER[i % 3], CENTER[Math.floor(i / 3)]];

  const els = {
    board: document.getElementById('board'),
    cells: Array.from(document.querySelectorAll('.cell')),
    winLine: document.getElementById('winLine'),
    winLineEl: document.getElementById('winLineEl'),
    turnText: document.getElementById('turnText'),
    turnPulse: document.querySelector('.turn-pulse'),
    scoreX: document.getElementById('scoreX'),
    scoreO: document.getElementById('scoreO'),
    scoreDraw: document.getElementById('scoreDraw'),
    scoreCardX: document.getElementById('scoreCardX'),
    scoreCardO: document.getElementById('scoreCardO'),
    labelX: document.getElementById('labelX'),
    labelO: document.getElementById('labelO'),
    restartBtn: document.getElementById('restartBtn'),
    resetBtn: document.getElementById('resetBtn'),
    modeBtns: Array.from(document.querySelectorAll('.mode-btn')),
    difficultyWrap: document.getElementById('difficultyWrap'),
    difficultySelect: document.getElementById('difficulty'),
    resultOverlay: document.getElementById('resultOverlay'),
    resultSymbol: document.getElementById('resultSymbol'),
    resultTitle: document.getElementById('resultTitle'),
    resultSub: document.getElementById('resultSub'),
    playAgainBtn: document.getElementById('playAgainBtn'),
  };

  const state = {
    board: Array(9).fill(null),
    current: 'X',
    mode: 'pvp',           // 'pvp' | 'pvc'
    difficulty: 'hard',    // 'easy' | 'medium' | 'hard'
    active: true,
    scores: { X: 0, O: 0, draw: 0 },
    computerThinking: false,
  };

  /* ---------------- rendering ---------------- */

  function renderCell(i) {
    const cell = els.cells[i];
    const val = state.board[i];
    cell.innerHTML = '';
    cell.classList.remove('x-mark', 'o-mark', 'win-cell');
    if (val) {
      const span = document.createElement('span');
      span.className = 'mark';
      span.textContent = val;
      cell.appendChild(span);
      cell.classList.add(val === 'X' ? 'x-mark' : 'o-mark', 'filled');
      cell.classList.add('disabled');
    } else {
      cell.classList.remove('filled', 'disabled');
    }
  }

  function renderAll() {
    state.board.forEach((_, i) => renderCell(i));
    updateTurnUI();
  }

  function updateTurnUI() {
    const isComputerTurn = state.mode === 'pvc' && state.current === 'O' && state.active;
    els.turnText.textContent = state.active
      ? (isComputerTurn ? 'Computer is thinking…' : `${state.current}'s turn`)
      : '';
    els.turnPulse.style.background = state.current === 'X' ? 'var(--x-1)' : 'var(--o-1)';
    els.turnPulse.style.boxShadow = state.current === 'X'
      ? '0 0 12px var(--x-glow)' : '0 0 12px var(--o-glow)';

    els.scoreCardX.classList.toggle('active', state.current === 'X' && state.active);
    els.scoreCardO.classList.toggle('active', state.current === 'O' && state.active);
  }

  function updateScoreUI() {
    els.scoreX.textContent = state.scores.X;
    els.scoreO.textContent = state.scores.O;
    els.scoreDraw.textContent = state.scores.draw;
  }

  function updateModeLabels() {
    els.labelO.textContent = state.mode === 'pvc' ? 'Computer' : 'Player O';
    els.labelX.textContent = 'Player X';
  }

  /* ---------------- game logic ---------------- */

  function checkWinner(board) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[b] === board[c]) {
        return { winner: board[a], line };
      }
    }
    if (board.every(c => c !== null)) return { winner: 'draw', line: null };
    return null;
  }

  function drawWinLine(line) {
    const [a, , c] = line;
    const [x1, y1] = cellPos(a);
    const [x2, y2] = cellPos(c);
    els.winLineEl.setAttribute('x1', x1);
    els.winLineEl.setAttribute('y1', y1);
    els.winLineEl.setAttribute('x2', x2);
    els.winLineEl.setAttribute('y2', y2);
    els.winLine.classList.add('show');
  }

  function clearWinLine() {
    els.winLine.classList.remove('show');
    els.winLineEl.removeAttribute('x1');
  }

  function endRound(result) {
    state.active = false;

    if (result.winner === 'draw') {
      state.scores.draw++;
      showResult('draw');
    } else {
      state.scores[result.winner]++;
      result.line.forEach(i => els.cells[i].classList.add('win-cell'));
      drawWinLine(result.line);
      showResult(result.winner);
    }
    updateScoreUI();
    updateTurnUI();
  }

  function showResult(winner) {
    setTimeout(() => {
      if (winner === 'draw') {
        els.resultSymbol.textContent = '½';
        els.resultSymbol.style.color = 'var(--text-dim)';
        els.resultSymbol.style.textShadow = 'none';
        els.resultTitle.textContent = "It's a Draw";
        els.resultSub.textContent = 'The board is full — no clear victor this time.';
      } else {
        const isComputer = state.mode === 'pvc' && winner === 'O';
        els.resultSymbol.textContent = winner;
        els.resultSymbol.style.color = winner === 'X' ? 'var(--x-1)' : 'var(--o-1)';
        els.resultSymbol.style.textShadow = winner === 'X'
          ? '0 0 18px var(--x-glow)' : '0 0 18px var(--o-glow)';
        els.resultTitle.textContent = isComputer ? 'Computer Wins!' : `${winner} Wins!`;
        els.resultSub.textContent = 'Three in a row, clean sweep.';
      }
      els.resultOverlay.classList.add('show');
    }, 650);
  }

  function hideResult() {
    els.resultOverlay.classList.remove('show');
  }

  function makeMove(i) {
    if (!state.active || state.board[i] || state.computerThinking) return;

    state.board[i] = state.current;
    renderCell(i);

    const result = checkWinner(state.board);
    if (result) {
      endRound(result);
      return;
    }

    state.current = state.current === 'X' ? 'O' : 'X';
    updateTurnUI();

    if (state.mode === 'pvc' && state.current === 'O' && state.active) {
      state.computerThinking = true;
      setTimeout(computerMove, 480);
    }
  }

  /* ---------------- computer AI ---------------- */

  function availableMoves(board) {
    return board.reduce((acc, v, i) => { if (!v) acc.push(i); return acc; }, []);
  }

  function randomMove(board) {
    const moves = availableMoves(board);
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Picks a winning move or blocks an opponent's winning move if one exists.
  function findCriticalMove(board, symbol) {
    for (const line of WIN_LINES) {
      const vals = line.map(i => board[i]);
      const count = vals.filter(v => v === symbol).length;
      const emptyIdx = line.find(i => !board[i]);
      if (count === 2 && emptyIdx !== undefined) return emptyIdx;
    }
    return null;
  }

  function mediumMove(board) {
    // win if possible
    let m = findCriticalMove(board, 'O');
    if (m !== null) return m;
    // block opponent
    m = findCriticalMove(board, 'X');
    if (m !== null) return m;
    // center preference, else random
    if (!board[4]) return 4;
    return randomMove(board);
  }

  function minimax(board, depth, isMaximizing) {
    const result = checkWinner(board);
    if (result) {
      if (result.winner === 'O') return { score: 10 - depth };
      if (result.winner === 'X') return { score: depth - 10 };
      return { score: 0 };
    }

    const moves = availableMoves(board);
    let best = isMaximizing
      ? { score: -Infinity, move: moves[0] }
      : { score: Infinity, move: moves[0] };

    for (const move of moves) {
      board[move] = isMaximizing ? 'O' : 'X';
      const { score } = minimax(board, depth + 1, !isMaximizing);
      board[move] = null;

      if (isMaximizing && score > best.score) best = { score, move };
      if (!isMaximizing && score < best.score) best = { score, move };
    }
    return best;
  }

  function hardMove(board) {
    return minimax(board.slice(), 0, true).move;
  }

  function computerMove() {
    if (!state.active) { state.computerThinking = false; return; }
    const board = state.board;
    let move;
    switch (state.difficulty) {
      case 'easy':   move = Math.random() < 0.7 ? randomMove(board) : mediumMove(board); break;
      case 'medium': move = mediumMove(board); break;
      default:       move = hardMove(board); break;
    }
    state.computerThinking = false;
    if (move !== undefined && move !== null) makeMove(move);
  }

  /* ---------------- controls ---------------- */

  function newRound(fullReset = false) {
    state.board = Array(9).fill(null);
    state.current = 'X';
    state.active = true;
    state.computerThinking = false;
    clearWinLine();
    hideResult();
    renderAll();
    if (fullReset) {
      state.scores = { X: 0, O: 0, draw: 0 };
      updateScoreUI();
    }
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeBtns.forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    els.difficultyWrap.hidden = mode !== 'pvc';
    updateModeLabels();
    newRound(true);
  }

  /* ---------------- events ---------------- */

  els.cells.forEach(cell => {
    cell.addEventListener('click', () => {
      const i = Number(cell.dataset.index);
      if (state.mode === 'pvc' && state.current === 'O') return; // block manual clicks on computer's turn
      makeMove(i);
    });
  });

  els.modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  els.difficultySelect.addEventListener('change', (e) => {
    state.difficulty = e.target.value;
  });

  els.restartBtn.addEventListener('click', () => newRound(false));
  els.resetBtn.addEventListener('click', () => newRound(true));
  els.playAgainBtn.addEventListener('click', () => newRound(false));

  /* ---------------- init ---------------- */

  updateModeLabels();
  updateScoreUI();
  renderAll();
})();
