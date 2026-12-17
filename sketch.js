const correctAppleLocations = [
  [190, 118], [250, 105], [300, 127], [150, 158], [220, 163],
  [275, 175], [340, 165], [125, 205], [185, 218], [245, 220],
  [310, 215], [365, 205], [155, 270], [215, 275], [275, 272],
  [335, 265], [185, 325], [245, 322], [305, 320], [365, 305]
];
let correctAnswerCount = 0;
let treeCanvas;

function setup() {
  const container = document.getElementById('p5-canvas');
  treeCanvas = createCanvas(container.clientWidth, 420);
  treeCanvas.parent(container);
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  noLoop();

  window.addEventListener('h5p-answer', (event) => {
    const answer = event.detail;
    if (!answer) return;

    addAnswerToHistory(answer);
    if (answer.correct) {
      correctAnswerCount += 1;
      redraw();
    }
  });

  draw();
}

function draw() {
  background('#edf6e9');

  const scaleFactor = Math.min(width / 480, height / 420);
  push();
  translate((width - 480 * scaleFactor) / 2, (height - 420 * scaleFactor) / 2);
  scale(scaleFactor);

  noStroke();
  fill('#d7e8d0');
  ellipse(240, 382, 365, 35);

  stroke('#795333');
  strokeCap(ROUND);
  noFill();
  strokeWeight(22);
  line(240, 372, 240, 191);

  strokeWeight(13);
  line(240, 267, 176, 199);
  line(240, 243, 301, 173);
  line(240, 222, 226, 151);
  line(177, 201, 140, 180);
  line(301, 174, 346, 153);

  noStroke();
  fill('#526d45');
  textAlign(CENTER, CENTER);
  textSize(18);
  text('答對 ' + correctAnswerCount + ' 題', 240, 402);

  for (let i = 0; i < correctAnswerCount; i += 1) {
    const location = getAppleLocation(i);
    drawApple(location[0], location[1]);
  }

  pop();
}

function getAppleLocation(index) {
  if (index < correctAppleLocations.length) return correctAppleLocations[index];

  const extraIndex = index - correctAppleLocations.length;
  const columns = 7;
  const column = extraIndex % columns;
  const row = Math.floor(extraIndex / columns);
  return [145 + column * 32, 132 + row * 27];
}

function drawApple(x, y) {
  noStroke();
  fill('#2e8b3c');
  ellipse(x, y, 22, 21);
  fill('#45aa50');
  ellipse(x - 4, y - 4, 8, 6);

  stroke('#68472c');
  strokeWeight(3);
  line(x, y - 9, x + 1, y - 14);

  noStroke();
  fill('#4b9b45');
  ellipse(x + 5, y - 12, 9, 5);
}

function addAnswerToHistory(answer) {
  const list = document.getElementById('answer-list');
  const emptyMessage = document.getElementById('history-empty');
  if (!list || !emptyMessage) return;

  const item = document.createElement('li');
  item.className = answer.correct ? 'correct' : 'incorrect';

  const resultText = answer.correct ? '答對' : '答錯';
  const elapsedText = answer.elapsedMs === null
    ? '題目未提供作答時間'
    : '答題時間：' + formatElapsedTime(answer.elapsedMs);
  const answerTime = new Date(answer.answeredAt);
  const clockText = Number.isNaN(answerTime.getTime())
    ? ''
    : '｜作答於 ' + answerTime.toLocaleTimeString('zh-TW');

  item.textContent = '第 ' + answer.number + ' 題：' + resultText + '｜' + elapsedText + clockText;
  list.appendChild(item);
  emptyMessage.hidden = true;
}

function formatElapsedTime(milliseconds) {
  const totalSeconds = milliseconds / 1000;
  if (totalSeconds < 60) return totalSeconds.toFixed(1) + ' 秒';

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return minutes + ':' + seconds;
}

function windowResized() {
  const container = document.getElementById('p5-canvas');
  if (!container || !treeCanvas) return;
  resizeCanvas(container.clientWidth, 420);
  redraw();
}
