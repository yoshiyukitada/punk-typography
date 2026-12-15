let portraits = [];
let particles = [];

const names = [
  "JOHNNY ROTTEN",
  "SID VICIOUS",
  "JOE STRUMMER",
  "PAUL SIMONON"
];

const files = [
  "images/johnny.jpg",
  "images/sid.jpg",
  "images/joe.jpg",
  "images/paul.jpg"
];

const W = 700;
const H = 900;
const CELL = 10;
const CYCLE = 10000;
const EXPLODE = 8000;

const punkText =
  "PUNK ANARCHY 1977 LONDON " +
  "SEX PISTOLS THE CLASH NO FUTURE ";

let current = 0;
let cycleStart = 0;

let audioCtx;
let soundOn = false;
let nextBeat = 0;
let beatCount = 0;

function preload() {
  for (const file of files) {
    portraits.push(loadImage(file));
  }
}

function setup() {
  const canvas = createCanvas(W, H);
  canvas.parent("canvas-container");

  pixelDensity(1);
  textFont("Arial");
  textStyle(BOLD);
  textAlign(CENTER, CENTER);

  for (const img of portraits) {
    img.resize(W, H);
    img.loadPixels();
  }

  createPortrait(0);
  cycleStart = millis();

  document.getElementById("soundButton")
    .addEventListener("click", toggleSound);
}

function draw() {
  background(242, 236, 218);

  let elapsed = millis() - cycleStart;

  if (elapsed >= CYCLE) {
    current = (current + 1) % 4;
    createPortrait(current);
    cycleStart = millis();
    elapsed = 0;

    if (soundOn) playCrash();
  }

  if (elapsed >= EXPLODE) {
    for (const p of particles) {
      p.explode();
    }
  }

  for (const p of particles) {
    p.display();
  }

  drawTitle();

  if (soundOn && audioCtx) {
    updateBeat();
  }
}

function createPortrait(index) {
  particles = [];

  randomSeed(index + 1977);

  const img = portraits[index];
  let count = 0;

  for (let y = 20; y < H - 80; y += CELL) {
    for (let x = 20; x < W - 20; x += CELL) {
      const c = img.get(x, y);
      const b = (red(c) + green(c) + blue(c)) / 3;

      if (b > 230) continue;

      const ch = punkText[count++ % punkText.length];

      let col;

      if (b < 65) {
        col = color(10);
      } else if (b < 130) {
        col = color(185, 15, 30);
      } else if (b < 190) {
        col = color(80, 70, 65);
      } else {
        col = color(210, 90, 60);
      }

      particles.push(
        new LetterParticle(x, y, ch, col)
      );
    }
  }
}

class LetterParticle {
  constructor(x, y, ch, col) {
    this.x = x;
    this.y = y;
    this.ch = ch;
    this.col = col;

    this.vx = random(-6, 6);
    this.vy = random(-6, 6);
    this.spin = random(-0.15, 0.15);
    this.angle = 0;
    this.size = random(12, 19);
  }

  explode() {
    this.x += this.vx;
    this.y += this.vy;
    this.angle += this.spin;
    this.vy += 0.08;
  }

  display() {
    push();
    translate(this.x, this.y);
    rotate(this.angle);
    fill(this.col);
    noStroke();
    textSize(this.size);
    text(this.ch, 0, 0);
    pop();
  }
}

function drawTitle() {
  noStroke();
  fill(5);
  rect(0, H - 75, W, 75);

  fill(255, 40, 50);
  textAlign(LEFT, CENTER);
  textSize(30);
  textStyle(BOLD);
  text(names[current], 20, H - 38);

  fill(255);
  textAlign(RIGHT, CENTER);
  textSize(15);
  text("1977-1982", W - 20, H - 38);

  textAlign(CENTER, CENTER);
}

// AUDIO

async function toggleSound() {
  if (!audioCtx) {
    audioCtx = new (
      window.AudioContext ||
      window.webkitAudioContext
    )();
  }

  await audioCtx.resume();

  soundOn = !soundOn;

  document.getElementById("soundButton")
    .textContent = soundOn
      ? "■ STOP SOUND"
      : "▶ START SOUND";

  if (soundOn) {
    nextBeat = audioCtx.currentTime;
    beatCount = 0;
    playCrash();
  }
}

function updateBeat() {
  const interval = 60 / 150 / 2;

  while (nextBeat < audioCtx.currentTime + 0.1) {
    if (beatCount % 2 === 0) {
      playKick(nextBeat);
    }

    if (beatCount % 4 === 2) {
      playSnare(nextBeat);
    }

    beatCount++;
    nextBeat += interval;
  }
}

function playKick(time) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "sine";

  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(
    45, time + 0.15
  );

  gain.gain.setValueAtTime(0.5, time);
  gain.gain.exponentialRampToValueAtTime(
    0.001, time + 0.2
  );

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(time);
  osc.stop(time + 0.2);
}

function playSnare(time) {
  const duration = 0.12;
  const buffer = audioCtx.createBuffer(
    1,
    audioCtx.sampleRate * duration,
    audioCtx.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const gain = audioCtx.createGain();

  gain.gain.setValueAtTime(0.25, time);
  gain.gain.exponentialRampToValueAtTime(
    0.001, time + duration
  );

  noise.connect(gain);
  gain.connect(audioCtx.destination);

  noise.start(time);
  noise.stop(time + duration);
}

function playCrash() {
  if (!audioCtx) return;

  const time = audioCtx.currentTime;
  const duration = 0.8;

  const buffer = audioCtx.createBuffer(
    1,
    audioCtx.sampleRate * duration,
    audioCtx.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1200;

  const gain = audioCtx.createGain();

  gain.gain.setValueAtTime(0.35, time);
  gain.gain.exponentialRampToValueAtTime(
    0.001, time + duration
  );

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  noise.start(time);
  noise.stop(time + duration);
}
