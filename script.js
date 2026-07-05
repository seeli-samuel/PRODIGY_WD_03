let board = Array(9).fill(null);
let currentPlayer = 'X';
let gameActive = true;
let isAIEnabled = false;
let difficulty = 1; // 0: Easy, 1: Medium, 2: Hard
let scores = { X: 0, O: 0, tie: 0 };
let seconds = 0, timerInterval;
let isGalaxyTheme = false;
let audioContext, bgMusic;
let isMuted = false;

const winningConditions = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function initAudio() {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
}

function playClick() {
    if (isMuted) return;
    initAudio();
    const osc = audioContext.createOscillator();
    osc.frequency.value = 900;
    const gain = audioContext.createGain();
    gain.gain.value = 0.3;
    osc.connect(gain).connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + 0.1);
}

function toggleMusic() {
    if (!bgMusic) {
        bgMusic = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3');
        bgMusic.loop = true;
        bgMusic.volume = 0.2;
    }
    bgMusic.paused ? bgMusic.play() : bgMusic.pause();
}

function toggleMute() {
    isMuted = !isMuted;
    const icon = document.querySelector('#mute-btn i');
    icon.classList.toggle('fa-volume-up', !isMuted);
    icon.classList.toggle('fa-volume-mute', isMuted);
}

function toggleTheme() {
    isGalaxyTheme = !isGalaxyTheme;
    document.body.classList.toggle('neon-theme', !isGalaxyTheme);
    document.body.classList.toggle('galaxy-theme', isGalaxyTheme);
    document.getElementById('stars').style.opacity = isGalaxyTheme ? '1' : '0';
    document.getElementById('theme-icon').classList.toggle('fa-moon', !isGalaxyTheme);
    document.getElementById('theme-icon').classList.toggle('fa-sun', isGalaxyTheme);
}

function createStars() {
    const stars = document.getElementById('stars');
    for (let i = 0; i < 150; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        star.style.width = star.style.height = Math.random() * 3 + 1 + 'px';
        star.style.animationDelay = '-' + Math.random() * 4 + 's';
        stars.appendChild(star);
    }
}

function startTimer() {
    seconds = 0;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        seconds++;
        const m = String(Math.floor(seconds/60)).padStart(2,'0');
        const s = String(seconds % 60).padStart(2,'0');
        document.getElementById('timer').textContent = `${m}:${s}`;
    }, 1000);
}

function startGame(ai) {
    isAIEnabled = ai;
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    document.getElementById('difficulty-row').classList.toggle('hidden', !ai);
    document.getElementById('mode-display').innerHTML = ai ? '🤖 AI' : '👥 PVP';
    resetGame();
}

function setDifficulty(lvl) {
    difficulty = lvl;
    highlightDifficultyButton();
    resetGame();
}

function highlightDifficultyButton() {
    const buttons = document.querySelectorAll('#difficulty-row button');
    buttons.forEach((btn, index) => {
        if (index === difficulty) {
            btn.classList.add('ring-4', 'ring-amber-400', 'scale-105');
        } else {
            btn.classList.remove('ring-4', 'ring-amber-400', 'scale-105');
        }
    });
}

function createBoard() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        cell.onclick = () => { playClick(); handleClick(i); };
        boardEl.appendChild(cell);
    }
}

function handleClick(index) {
    if (!gameActive || board[index] || (isAIEnabled && currentPlayer === 'O')) return;
    makeMove(index);
}

function makeMove(index) {
    board[index] = currentPlayer;
    const cell = document.querySelector(`.cell[data-index="${index}"]`);
    cell.textContent = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase());

    if (checkWin(currentPlayer)) {
        highlightWinningLine();
        launchConfetti();
        endGame(currentPlayer);
        return;
    }
    if (board.every(v => v)) { endGame('tie'); return; }

    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    document.getElementById('status').textContent = `${currentPlayer}'S TURN`;

    if (isAIEnabled && currentPlayer === 'O') setTimeout(aiMove, 500);
}

function aiMove() {
    let move = difficulty === 2 ? getBestMove() : (Math.random() > 0.6 ? getBestMove() : getRandomMove());
    makeMove(move);
}

function getRandomMove() {
    let empty = board.map((v,i) => v ? null : i).filter(v => v !== null);
    return empty[Math.floor(Math.random() * empty.length)];
}

function getBestMove() {
    let best = -Infinity, move;
    for (let i = 0; i < 9; i++) {
        if (!board[i]) {
            board[i] = 'O';
            let score = minimax(board, 0, false);
            board[i] = null;
            if (score > best) { best = score; move = i; }
        }
    }
    return move;
}

function minimax(b, depth, max) {
    const win = checkWinnerForMinimax(b);
    if (win === 'O') return 10 - depth;
    if (win === 'X') return depth - 10;
    if (b.every(v => v)) return 0;
    if (max) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) if (!b[i]) {
            b[i] = 'O'; best = Math.max(best, minimax(b, depth+1, false)); b[i] = null;
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) if (!b[i]) {
            b[i] = 'X'; best = Math.min(best, minimax(b, depth+1, true)); b[i] = null;
        }
        return best;
    }
}

function checkWinnerForMinimax(b) {
    for (let c of winningConditions) if (b[c[0]] && b[c[0]] === b[c[1]] && b[c[0]] === b[c[2]]) return b[c[0]];
    return null;
}

function checkWin(p) {
    return winningConditions.some(c => c.every(i => board[i] === p));
}

function highlightWinningLine() {
    winningConditions.forEach(c => {
        if (board[c[0]] && board[c[0]] === board[c[1]] && board[c[0]] === board[c[2]]) {
            c.forEach(i => document.querySelector(`.cell[data-index="${i}"]`).classList.add('winning-cell'));
        }
    });
}

function launchConfetti() {
    confetti({particleCount: 200, spread: 90, origin: { y: 0.6 }});
}

function endGame(result) {
    gameActive = false;
    clearInterval(timerInterval);
    if (result === 'tie') scores.tie++;
    else scores[result]++;
    
    updateScoresDisplay();
    localStorage.setItem('tttScores', JSON.stringify(scores));

    const modal = document.getElementById('game-over-modal');
    document.getElementById('modal-icon').innerHTML = result === 'tie' ? '🤝' : (result === 'X' ? '🏆' : '🌟');
    document.getElementById('modal-title').innerHTML = result === 'tie' ? 'DRAW!' : `${result} WINS!`;
    modal.classList.remove('hidden');
}

function updateScoresDisplay() {
    document.getElementById('score-x').textContent = scores.X;
    document.getElementById('score-o').textContent = scores.O;
    document.getElementById('score-tie').textContent = scores.tie;
}

function resetScores() {
    if (confirm("Reset all scores?")) {
        scores = { X: 0, O: 0, tie: 0 };
        localStorage.setItem('tttScores', JSON.stringify(scores));
        updateScoresDisplay();
    }
}

function newGameFromModal() {
    document.getElementById('game-over-modal').classList.add('hidden');
    resetGame();
}

function backToMenuFromModal() {
    document.getElementById('game-over-modal').classList.add('hidden');
    backToMenu();
}

function resetGame() {
    board = Array(9).fill(null);
    currentPlayer = 'X';
    gameActive = true;
    createBoard();
    document.getElementById('status').textContent = "X'S TURN";
    startTimer();
    highlightDifficultyButton(); // Highlight current difficulty
}

function backToMenu() {
    location.reload();
}

window.onload = () => {
    createStars();
    createBoard();
    const saved = localStorage.getItem('tttScores');
    if (saved) {
        scores = JSON.parse(saved);
        updateScoresDisplay();
    }
    // Initial highlight for difficulty
    setTimeout(highlightDifficultyButton, 300);
};