const scoreElement = document.getElementById('score');
const linesElement = document.getElementById('lines');
const startButton = document.getElementById('start-button');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

let board;
let player;
let nextPiece;
let mainCanvas;
let nextCanvas;

let score = 0;
let lines = 0;
let gameOver = false;

let dropCounter = 0;
let dropInterval = 1000;

const COLORS = [
    null,
    [255, 13, 114], // T (Magenta)
    [13, 194, 255], // O (Cyan)
    [13, 255, 114], // L (Green)
    [245, 56, 255], // J (Purple)
    [255, 142, 13], // I (Orange)
    [255, 225, 56], // S (Yellow)
    [56, 119, 255], // Z (Blue)
];

const PIECES = [
    [[0, 0, 0], [1, 1, 1], [0, 1, 0]], // T
    [[2, 2], [2, 2]], // O
    [[0, 3, 0], [0, 3, 0], [0, 3, 3]], // L
    [[0, 4, 0], [0, 4, 0], [4, 4, 0]], // J
    [[0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0]], // I
    [[0, 6, 6], [6, 6, 0], [0, 0, 0]], // S
    [[7, 7, 0], [0, 7, 7], [0, 0, 0]]  // Z
];

// p5.js setup function - runs once at the start
function setup() {
    mainCanvas = createCanvas(COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);
    mainCanvas.parent('canvas-container');

    nextCanvas = createGraphics(4 * BLOCK_SIZE, 4 * BLOCK_SIZE);
    nextCanvas.parent('next-canvas-container');

    startButton.addEventListener('click', startGame);
    noLoop(); // Don't start the game loop until the button is pressed
    updateUI();
}

function startGame() {
    board = createBoard();
    score = 0;
    lines = 0;
    gameOver = false;
    dropInterval = 1000;
    
    nextPiece = randomPiece();
    player = newPlayer();

    updateUI();
    loop(); // Start the p5.js draw loop
    startButton.blur();
}

// p5.js draw function - runs continuously
function draw() {
    if (gameOver) {
        showGameOver();
        noLoop();
        return;
    }

    background(0);
    drawBoard();
    drawPlayer();
    drawNextPiece();

    // Game timing
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }
}

function drawBlock(x, y, colorIndex, context = window) {
    const c = COLORS[colorIndex];
    const size = BLOCK_SIZE;
    context.fill(c[0], c[1], c[2]);
    context.stroke(0); // Black border
    context.strokeWeight(2);
    context.rect(x * size, y * size, size, size, 4); // Rectangle with rounded corners

    // 3D effect
    context.fill(255, 255, 255, 80); // White highlight
    context.noStroke();
    context.rect(x * size + 2, y * size + 2, size - 4, 4);

    context.fill(0, 0, 0, 80); // Black shadow
    context.rect(x * size + 2, y * size + size - 6, size - 4, 4);
}

function drawBoard() {
    board.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                drawBlock(x, y, value);
            }
        });
    });
}

function drawPlayer() {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                drawBlock(player.pos.x + x, player.pos.y + y, value);
            }
        });
    });
}

function drawNextPiece() {
    nextCanvas.background(0);
    const matrix = nextPiece;
    const size = matrix.length;
    const offsetX = (4 - size) / 2;
    const offsetY = (4 - size) / 2;
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                drawBlock(x + offsetX, y + offsetY, value, nextCanvas);
            }
        });
    });
}

function keyPressed() {
    if (gameOver) return;

    if (keyCode === LEFT_ARROW) {
        playerMove(-1);
    } else if (keyCode === RIGHT_ARROW) {
        playerMove(1);
    } else if (keyCode === DOWN_ARROW) {
        playerDrop();
    } else if (keyCode === UP_ARROW || keyCode === 65) { // 65 is keyCode for 'a'
        playerRotate();
    } else if (keyCode === 32) { // Spacebar
        hardDrop();
    }
}

function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
    return PIECES[Math.floor(Math.random() * PIECES.length)];
}

function newPlayer() {
    const newP = {
        pos: { x: 0, y: 0 },
        matrix: nextPiece,
    };
    nextPiece = randomPiece();
    newP.pos.x = Math.floor(COLS / 2) - Math.floor(newP.matrix[0].length / 2);
    if (collide(newP)) {
        gameOver = true;
    }
    return newP;
}

function collide(p) {
    for (let y = 0; y < p.matrix.length; y++) {
        for (let x = 0; x < p.matrix[y].length; x++) {
            if (p.matrix[y][x] !== 0 &&
                (board[y + p.pos.y] && board[y + p.pos.y][x + p.pos.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function merge() {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function playerDrop() {
    player.pos.y++;
    if (collide(player)) {
        player.pos.y--;
        merge();
        player = newPlayer();
        sweep();
    }
    dropCounter = 0;
}

function hardDrop() {
    while (!collide(player)) {
        player.pos.y++;
    }
    player.pos.y--;
    merge();
    player = newPlayer();
    sweep();
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(player)) {
        player.pos.x -= dir;
    }
}

function rotate(matrix) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    matrix.forEach(row => row.reverse());
}

function playerRotate() {
    const originalPos = player.pos.x;
    let offset = 1;
    rotate(player.matrix);
    while (collide(player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix); // Rotate back
            player.pos.x = originalPos;
            return;
        }
    }
}

function sweep() {
    let clearedLines = 0;
    outer: for (let y = board.length - 1; y > 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        y++;
        clearedLines++;
    }
    if (clearedLines > 0) {
        lines += clearedLines;
        score += [0, 40, 100, 300, 1200][clearedLines] || 0;
        dropInterval = Math.max(200, 1000 - lines * 10);
        updateUI();
    }
}

function updateUI() {
    scoreElement.innerText = score;
    linesElement.innerText = lines;
}

function showGameOver() {
    fill(0, 0, 0, 150); // Semi-transparent overlay
    rect(0, 0, width, height);
    fill(255);
    textSize(32);
    textAlign(CENTER, CENTER);
    text('Game Over', width / 2, height / 2);
}