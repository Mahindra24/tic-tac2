/* =========================================================
   Tic Tac Toe — Game Logic
   ========================================================= */

;(function () {
  'use strict';

  // ——— DOM References ———
  const cells          = document.querySelectorAll('.cell');
  const board          = document.getElementById('board');
  const turnIndicator  = document.getElementById('turn-indicator');
  const turnMarker     = document.getElementById('turn-marker');
  const scoreX         = document.getElementById('score-x');
  const scoreDraw      = document.getElementById('score-draw');
  const scoreO         = document.getElementById('score-o');
  const scoreCardX     = document.getElementById('score-card-x');
  const scoreCardO     = document.getElementById('score-card-o');
  const btnRestart     = document.getElementById('btn-restart');
  const btnResetScores = document.getElementById('btn-reset-scores');
  const modalOverlay   = document.getElementById('modal-overlay');
  const modalTitle     = document.getElementById('modal-title');
  const modalMessage   = document.getElementById('modal-message');
  const modalIcon      = document.getElementById('modal-icon');
  const btnPlayAgain   = document.getElementById('btn-play-again');

  // ——— Win Patterns ———
  const WIN_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],  // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8],  // cols
    [0, 4, 8], [2, 4, 6]              // diags
  ];

  // ——— State ———
  let boardState   = Array(9).fill('');
  let currentPlayer = 'X';
  let gameActive    = true;
  let scores        = { X: 0, O: 0, draw: 0 };

  // ——— Sound helper (optional, no external deps) ———
  function playTone(freq, duration, type = 'sine') {
    try {
      const ctx  = new (window.AudioContext || window.webkitAudioContext)();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type      = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) { /* silently ignore */ }
  }

  // ——— Confetti ———
  function launchConfetti(color) {
    const canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const total = 120;
    const particles = [];
    const colors = color === 'X'
      ? ['#ff6b6b', '#ff8787', '#ffa8a8', '#ff5252', '#ffcccb']
      : ['#4ecdc4', '#72efdd', '#a8e6cf', '#38b2ac', '#b2f5ea'];

    for (let i = 0; i < total; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        r: Math.random() * 6 + 3,
        d: Math.random() * total,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngle: 0,
        tiltAngleInc: Math.random() * 0.08 + 0.04,
        opacity: 1,
      });
    }

    let frame = 0;
    const maxFrames = 180;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, (p.tilt * Math.PI) / 180, 0, Math.PI * 2);
        ctx.fill();
      });
      update();
    }

    function update() {
      frame++;
      particles.forEach((p) => {
        p.y += (Math.cos(p.d) + 2 + p.r / 3) * 1.2;
        p.x += Math.sin(p.d) * 0.8;
        p.tiltAngle += p.tiltAngleInc;
        p.tilt = Math.sin(p.tiltAngle) * 12;
        if (frame > maxFrames - 40) {
          p.opacity = Math.max(0, p.opacity - 0.025);
        }
      });

      if (frame < maxFrames) {
        requestAnimationFrame(draw);
      } else {
        canvas.remove();
      }
    }

    draw();
  }

  // ——— Update UI ———
  function updateTurn() {
    turnMarker.textContent = currentPlayer;
    turnIndicator.dataset.turn = currentPlayer;

    // Highlight active score card
    scoreCardX.classList.toggle('active', currentPlayer === 'X');
    scoreCardO.classList.toggle('active', currentPlayer === 'O');
  }

  function updateScores() {
    scoreX.textContent    = scores.X;
    scoreDraw.textContent = scores.draw;
    scoreO.textContent    = scores.O;
  }

  // ——— Show Modal ———
  function showModal(winner) {
    if (winner === 'draw') {
      modalIcon.textContent  = '🤝';
      modalTitle.textContent = "It's a Draw!";
      modalTitle.className   = 'modal-title draw';
      modalMessage.textContent = 'No winner this round. Try again!';
    } else {
      modalIcon.textContent  = winner === 'X' ? '🎉' : '🏆';
      modalTitle.textContent = `${winner} Wins!`;
      modalTitle.className   = `modal-title ${winner.toLowerCase()}-wins`;
      modalMessage.textContent = `Player ${winner} takes this round!`;
      launchConfetti(winner);
    }
    setTimeout(() => modalOverlay.classList.add('active'), 400);
  }

  function hideModal() {
    modalOverlay.classList.remove('active');
  }

  // ——— Core Game Logic ———
  function checkWin() {
    for (const combo of WIN_COMBOS) {
      const [a, b, c] = combo;
      if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
        return { winner: boardState[a], combo };
      }
    }
    if (boardState.every((c) => c !== '')) return { winner: 'draw', combo: null };
    return null;
  }

  function handleCellClick(e) {
    const cell  = e.currentTarget;
    const index = parseInt(cell.dataset.index);

    if (!gameActive || boardState[index] !== '') return;

    // Place mark
    boardState[index] = currentPlayer;
    cell.textContent  = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase(), 'taken');

    // Sound
    playTone(currentPlayer === 'X' ? 520 : 440, 0.12, 'triangle');

    // Check result
    const result = checkWin();
    if (result) {
      gameActive = false;

      if (result.winner === 'draw') {
        scores.draw++;
        playTone(330, 0.3, 'sawtooth');
      } else {
        scores[result.winner]++;
        // Highlight winning cells
        result.combo.forEach((i) => cells[i].classList.add('winner'));
        playTone(660, 0.15);
        setTimeout(() => playTone(880, 0.2), 150);
      }
      updateScores();
      showModal(result.winner);
      return;
    }

    // Switch turns
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateTurn();
  }

  function restartGame() {
    boardState    = Array(9).fill('');
    currentPlayer = 'X';
    gameActive    = true;

    cells.forEach((cell) => {
      cell.textContent = '';
      cell.className   = 'cell';
    });

    updateTurn();
    hideModal();
  }

  function resetScores() {
    scores = { X: 0, O: 0, draw: 0 };
    updateScores();
    restartGame();
  }

  // ——— Event Listeners ———
  cells.forEach((cell) => cell.addEventListener('click', handleCellClick));
  btnRestart.addEventListener('click', restartGame);
  btnResetScores.addEventListener('click', resetScores);
  btnPlayAgain.addEventListener('click', restartGame);

  // Close modal on overlay click
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) restartGame();
  });

  // Keyboard: Escape to restart
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modalOverlay.classList.contains('active')) {
        restartGame();
      }
    }
  });

  // ——— Init ———
  updateTurn();
  updateScores();
})();
