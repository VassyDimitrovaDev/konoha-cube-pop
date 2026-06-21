// ////////////////////////////////////////////////////////
// KONOHA CUBE POP - ULTIMATE CHARACTER & BOMB EDITION
// ////////////////////////////////////////////////////////

const boardRows = 8;
const boardCols = 8;
const cubeColors = ['orange', 'blue', 'pink', 'purple'];

const ninjaFaces = {
    orange: '🦊', // Naruto
    blue: '⚡',   // Sasuke
    pink: '🌸',   // Sakura
    purple: '🥷',  // Kakashi
    bomb: '💥'    // Shuriken Special Bomb
};

let gameBoardGrid = [];
let totalGameScore = 0;
let highestRecord = localStorage.getItem("popHighestRecord") || 0;

let timeLeft = 60;
let countdownTimer;

// DOM Layout Selections
const gridBoardLayout = document.getElementById('grid-board');
const gameScoreDisplay = document.getElementById('game-score');
const highScoreDisplay = document.getElementById('high-score');
const timeCounterDisplay = document.getElementById('time-counter');
const timerBar = document.getElementById('timer-bar');

const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');
const playAgainBtn = document.getElementById('play-again-btn');
const resetBoardBtn = document.getElementById('reset-board-btn');

highScoreDisplay.textContent = highestRecord;

// VIRTUAL AUDIO GENERATOR ENGINE (No external MP3 files needed!)
function playNinjaSoundEffect(type) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        if (type === 'blast') {
            // Explosive sound logic
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(180, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.3);
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.3);
        } else if (type === 'bomb') {
            // Mega shuriken bomb blast logic
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(350, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.6);
            gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.6);
        } else if (type === 'shuffle') {
            // Card flip shuffle sound
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
            oscillator.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.15);
            gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.15);
        }
    } catch (e) {
        console.log("Audio not supported yet.");
    }
}

// Starts the game loop tracking
function startNinjaMission() {
    totalGameScore = 0;
    timeLeft = 60;
    gameScoreDisplay.textContent = totalGameScore;
    timeCounterDisplay.textContent = timeLeft;
    
    timerBar.style.width = '100%';
    timerBar.classList.remove('critical');
    gameOverScreen.classList.add('hidden-view');
    
    setupNinjaPuzzleBoard();
    
    clearInterval(countdownTimer);
    countdownTimer = setInterval(updateMissionClock, 1000);
}

function updateMissionClock() {
    timeLeft--;
    timeCounterDisplay.textContent = timeLeft;
    
    // Smoothly calculate visual width bar percentage reduction
    let percentage = (timeLeft / 60) * 100;
    timerBar.style.width = `${percentage}%`;
    
    if (timeLeft <= 10) {
        timerBar.classList.add('critical'); // Inject red pulsing effect
    }
    
    if (timeLeft <= 0) {
        triggerMissionTimeout();
    }
}

function setupNinjaPuzzleBoard() {
    gameBoardGrid = [];
    for (let r = 0; r < boardRows; r++) {
        let rowData = [];
        for (let c = 0; c < boardCols; c++) {
            let randomColor = cubeColors[Math.floor(Math.random() * cubeColors.length)];
            rowData.push(randomColor);
        }
        gameBoardGrid.push(rowData);
    }
    drawVisualGridElements();
}

function drawVisualGridElements() {
    gridBoardLayout.innerHTML = '';
    for (let r = 0; r < boardRows; r++) {
        for (let c = 0; c < boardCols; c++) {
            const cubeDiv = document.createElement('div');
            cubeDiv.classList.add('cube');
            
            let currentColor = gameBoardGrid[r][c];
            cubeDiv.classList.add(`color-${currentColor}`);
            
            if (currentColor !== 'empty') {
                cubeDiv.textContent = ninjaFaces[currentColor];
            } else {
                cubeDiv.textContent = '';
            }
            
            cubeDiv.addEventListener('click', () => attemptCubeGroupBlast(r, c));
            gridBoardLayout.appendChild(cubeDiv);
        }
    }
}

function attemptCubeGroupBlast(startRow, startCol) {
    let targetedColor = gameBoardGrid[startRow][startCol];
    if (targetedColor === 'empty') return;

    // IF THE CLICKED BLOCK IS A SPECIAL SHURIKEN BOMB
    if (targetedColor === 'bomb') {
        playNinjaSoundEffect('bomb');
        executeCrossRowColumnBlast(startRow, startCol);
        return;
    }

    let cellsToBlast = [];
    let validationQueue = [[startRow, startCol]];
    let structuralMap = Array.from({ length: boardRows }, () => Array(boardCols).fill(false));

    structuralMap[startRow][startCol] = true;

    while (validationQueue.length > 0) {
        let [r, c] = validationQueue.shift();
        cellsToBlast.push([r, c]);

        let adjacentDirections = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let [dr, dc] of adjacentDirections) {
            let nextR = r + dr;
            let nextC = c + dc;

            if (nextR >= 0 && nextR < boardRows && nextC >= 0 && nextC < boardCols) {
                if (!structuralMap[nextR][nextC] && gameBoardGrid[nextR][nextC] === targetedColor) {
                    structuralMap[nextR][nextC] = true;
                    validationQueue.push([nextR, nextC]);
                }
            }
        }
    }

    if (cellsToBlast.length >= 2) {
        playNinjaSoundEffect('blast');
        
        cellsToBlast.forEach(([r, c]) => {
            gameBoardGrid[r][c] = 'empty';
        });

        // SPECIAL LOGIC: Spawn a Shuriken Bomb if 5 or more match blocks are popped
        if (cellsToBlast.length >= 5) {
            gameBoardGrid[startRow][startCol] = 'bomb';
        }

        totalGameScore += cellsToBlast.length * 10;
        gameScoreDisplay.textContent = totalGameScore;

        executeGravityCubesCollapse();
        drawVisualGridElements();
    }
}

// Special execution that clears whole horizontal row and vertical column
function executeCrossRowColumnBlast(rowIdx, colIdx) {
    for (let c = 0; c < boardCols; c++) gameBoardGrid[rowIdx][c] = 'empty';
    for (let r = 0; r < boardRows; r++) gameBoardGrid[r][colIdx] = 'empty';

    totalGameScore += 160; // Huge bonus point reward
    gameScoreDisplay.textContent = totalGameScore;

    executeGravityCubesCollapse();
    drawVisualGridElements();
}

function executeGravityCubesCollapse() {
    for (let c = 0; c < boardCols; c++) {
        let temporaryColumnArr = [];
        
        for (let r = boardRows - 1; r >= 0; r--) {
            if (gameBoardGrid[r][c] !== 'empty') {
                temporaryColumnArr.push(gameBoardGrid[r][c]);
            }
        }
        
        while (temporaryColumnArr.length < boardRows) {
            temporaryColumnArr.push('empty');
        }
        
        let inverseIndex = 0;
        for (let r = boardRows - 1; r >= 0; r--) {
            gameBoardGrid[r][c] = temporaryColumnArr[inverseIndex];
            inverseIndex++;
        }
    }
}

function triggerMissionTimeout() {
    clearInterval(countdownTimer);
    gameOverScreen.classList.remove('hidden-view');
    finalScoreDisplay.textContent = totalGameScore;
    
    if (totalGameScore > highestRecord) {
        highestRecord = totalGameScore;
        highScoreDisplay.textContent = highestRecord;
        localStorage.setItem("popHighestRecord", highestRecord);
    }
}

resetBoardBtn.addEventListener('click', () => {
    playNinjaSoundEffect('shuffle');
    setupNinjaPuzzleBoard();
});

playAgainBtn.addEventListener('click', startNinjaMission);

// Initialize application on boot load
startNinjaMission();
