const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const speedEl = document.getElementById("speed");
const gameOverEl = document.getElementById("gameOver");
const finalScoreEl = document.getElementById("finalScore");
const restartButtons = [
  document.getElementById("restart"),
  document.getElementById("restartOverlay")
];

const tileCount = 20;
const tileSize = canvas.width / tileCount;
const startingTickMs = 165;
const fastestTickMs = 72;

let snake;
let food;
let direction;
let nextDirection;
let score;
let moveInterval;
let animationId;
let lastMoveTime;
let previousSnake;
let isGameOver;

function resetGame() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  moveInterval = startingTickMs;
  previousSnake = snake.map(segment => ({ ...segment }));
  isGameOver = false;
  scoreEl.textContent = score;
  speedEl.textContent = "1x";
  gameOverEl.classList.add("hidden");
  placeFood();

  cancelAnimationFrame(animationId);
  lastMoveTime = performance.now();
  animationId = requestAnimationFrame(gameFrame);
}

function gameFrame(timestamp) {
  if (timestamp - lastMoveTime >= moveInterval) {
    updateGame();
    lastMoveTime = timestamp;
  }

  const progress = Math.min((timestamp - lastMoveTime) / moveInterval, 1);
  draw(progress, timestamp);

  if (!isGameOver) {
    animationId = requestAnimationFrame(gameFrame);
  }
}

function updateGame() {
  direction = nextDirection;
  previousSnake = snake.map(segment => ({ ...segment }));

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  const willEat = head.x === food.x && head.y === food.y;

  if (hasCollided(head, willEat)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += 10;
    scoreEl.textContent = score;
    updateSpeed();
    placeFood();
  } else {
    snake.pop();
  }
}

function updateSpeed() {
  const speedLevel = Math.floor(score / 30);
  moveInterval = Math.max(fastestTickMs, startingTickMs - speedLevel * 11);
  speedEl.textContent = `${(startingTickMs / moveInterval).toFixed(1)}x`;
}

function hasCollided(head, willEat) {
  const hitWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const body = willEat ? snake : snake.slice(0, -1);
  const hitSelf = body.some(segment => segment.x === head.x && segment.y === head.y);
  return hitWall || hitSelf;
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount)
    };
  } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

function draw(progress = 1, timestamp = performance.now()) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawFood(timestamp);
  drawSnake(progress);
}

function drawBoard() {
  ctx.fillStyle = "#ecf8e8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#dfe9d9";
  ctx.lineWidth = 1;

  for (let i = 1; i < tileCount; i++) {
    const position = i * tileSize;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawSnake(progress) {
  snake.forEach((segment, index) => {
    const from = previousSnake[index] || segment;
    const x = from.x + (segment.x - from.x) * progress;
    const y = from.y + (segment.y - from.y) * progress;
    const inset = index === 0 ? 3 : 4;
    ctx.fillStyle = index === 0 ? "#0f8b8d" : "#20bf6b";
    roundRect(
      x * tileSize + inset,
      y * tileSize + inset,
      tileSize - inset * 2,
      tileSize - inset * 2,
      7
    );
    ctx.fill();
  });
}

function drawFood(timestamp) {
  const centerX = food.x * tileSize + tileSize / 2;
  const centerY = food.y * tileSize + tileSize / 2;
  const pulse = 1 + Math.sin(timestamp / 140) * 0.08;

  ctx.fillStyle = "#ff3d71";
  ctx.beginPath();
  ctx.arc(centerX, centerY, tileSize * 0.34 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
  ctx.beginPath();
  ctx.arc(centerX - tileSize * 0.1, centerY - tileSize * 0.12, tileSize * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function setDirection(newDirection) {
  const isReverse =
    newDirection.x + direction.x === 0 &&
    newDirection.y + direction.y === 0;

  if (!isReverse) {
    nextDirection = newDirection;
  }
}

function endGame() {
  isGameOver = true;
  cancelAnimationFrame(animationId);
  finalScoreEl.textContent = `Score: ${score}`;
  gameOverEl.classList.remove("hidden");
}

document.addEventListener("keydown", event => {
  const directions = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }
  };

  if (directions[event.key]) {
    event.preventDefault();
    setDirection(directions[event.key]);
  }

  if (event.key === "Enter" && isGameOver) {
    resetGame();
  }
});

document.querySelectorAll("[data-direction]").forEach(button => {
  button.addEventListener("click", () => {
    const directions = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };

    setDirection(directions[button.dataset.direction]);
  });
});

restartButtons.forEach(button => {
  button.addEventListener("click", resetGame);
});

resetGame();
