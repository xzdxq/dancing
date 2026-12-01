// 生成街舞基础示意 GIF：bounce / 重心转移 / isolation / 8拍
// 用法：node tools/make-gifs.js
const fs = require('fs');
const path = require('path');
const { GifWriter, GifReader } = require('omggif');

const OUT = path.join(__dirname, '..', 'gifs');
fs.mkdirSync(OUT, { recursive: true });

const PALETTE = [
  0x0f1117, 0x171c25, 0x2a3240, 0xe9edf4, 0x9aa5b8, 0xff7a45, 0x4cc9f0, 0xffd166,
  0x6b7686, 0xffffff, 0x12161d, 0x323b4a, 0x232a35, 0xff5d68, 0x7ee787, 0xb08cff,
];
const C = { bg: 0, border: 1, guide: 2, body: 3, shade: 4, orange: 5, cyan: 6, yellow: 7, muted: 8, white: 9, panel: 10 };

function disc(b, w, h, cx, cy, r, c) {
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
  const r2 = r * r;
  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= r2) b[y * w + x] = c;
    }
  }
}

function ring(b, w, h, cx, cy, r, t, c) {
  const x0 = Math.max(0, Math.floor(cx - r - t)), x1 = Math.min(w - 1, Math.ceil(cx + r + t));
  const y0 = Math.max(0, Math.floor(cy - r - t)), y1 = Math.min(h - 1, Math.ceil(cy + r + t));
  const inner = Math.max(0, r - t / 2), outer = r + t / 2;
  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 >= inner * inner && d2 <= outer * outer) b[y * w + x] = c;
    }
  }
}

function line(b, w, h, x0, y0, x1, y1, t, c) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const steps = Math.max(1, Math.ceil(len * 2));
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    disc(b, w, h, x0 + dx * k, y0 + dy * k, t / 2, c);
  }
}

function rect(b, w, h, x0, y0, x1, y1, c) {
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) b[y * w + x] = c;
  }
}

function rrect(b, w, h, x0, y0, x1, y1, r, c) {
  rect(b, w, h, x0 + r, y0, x1 - r, y1, c);
  rect(b, w, h, x0, y0 + r, x1, y1 - r, c);
  disc(b, w, h, x0 + r, y0 + r, r, c);
  disc(b, w, h, x1 - r, y0 + r, r, c);
  disc(b, w, h, x0 + r, y1 - r, r, c);
  disc(b, w, h, x1 - r, y1 - r, r, c);
}

function dottedV(b, w, h, x, y0, y1, step, dot, c) {
  for (let y = y0; y <= y1; y += step) disc(b, w, h, x, y, dot, c);
}

// 3x5 数字字模（用于 8 拍计数）
const FONT = {
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
};

function drawDigit(b, w, h, x, y, scale, digit, c) {
  const rows = FONT[digit];
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < 3; col++) {
      if (rows[r][col] === '1') {
        rect(b, w, h, x + col * scale, y + r * scale, x + col * scale + scale - 1, y + r * scale + scale - 1, c);
      }
    }
  }
}

function drawPanel(b, w, h) {
  rrect(b, w, h, 8, 8, w - 9, h - 9, 16, C.border);
  rrect(b, w, h, 10, 10, w - 11, h - 11, 14, C.panel);
}

function drawDancer(b, w, h, P) {
  const { hipX, hipY, shX, shY, headX, headY, footL, footR, kneeL, kneeR, handL, handR } = P;
  // 腿（远侧稍暗，制造层次）
  line(b, w, h, hipX, hipY, kneeL[0], kneeL[1], 7, C.shade);
  line(b, w, h, kneeL[0], kneeL[1], footL[0], footL[1], 7, C.body);
  line(b, w, h, hipX, hipY, kneeR[0], kneeR[1], 7, C.shade);
  line(b, w, h, kneeR[0], kneeR[1], footR[0], footR[1], 7, C.body);
  disc(b, w, h, footL[0], footL[1], 4, C.body);
  disc(b, w, h, footR[0], footR[1], 4, C.body);
  // 躯干 + 肩线
  line(b, w, h, hipX, hipY, shX, shY, 9, C.body);
  line(b, w, h, shX - 15, shY, shX + 15, shY, 5, C.body);
  // 手臂
  line(b, w, h, shX - 14, shY + 3, handL[0], handL[1], 6, C.shade);
  line(b, w, h, shX + 14, shY + 3, handR[0], handR[1], 6, C.body);
  // 脖子 + 头
  line(b, w, h, headX, headY + 13, shX, shY, 5, C.body);
  ring(b, w, h, headX, headY, 15, 5, C.body);
}

function writeGif(name, w, h, frames, delayCs) {
  const buf = Buffer.alloc(16 * 1024 * 1024);
  const gf = new GifWriter(buf, w, h, { palette: PALETTE, loop: 0 });
  for (const fr of frames) gf.addFrame(0, 0, w, h, fr, { delay: delayCs });
  const end = gf.end();
  const data = buf.subarray(0, end);
  const reader = new GifReader(data);
  if (reader.numFrames() !== frames.length) throw new Error(`${name}: frame count mismatch`);
  fs.writeFileSync(path.join(OUT, name), data);
  console.log(`${name}: ${w}x${h}, ${frames.length} frames, ${(data.length / 1024).toFixed(1)} KB`);
}

// ---------- 1. Bounce 律动（1 拍 = 12 帧 @20fps ≈ 100 BPM） ----------
function makeBounce() {
  const w = 240, h = 260, N = 12, delay = 5;
  const frames = [];
  for (let f = 0; f < N; f++) {
    const b = new Uint8Array(w * h);
    drawPanel(b, w, h);
    line(b, w, h, 30, 240, 210, 240, 2, C.guide);
    for (let x = 44; x <= 196; x += 24) disc(b, w, h, x, 240, 1.5, C.guide);

    const p = f / N;
    const drop = 16 * (0.5 + 0.5 * Math.cos(2 * Math.PI * p)); // 帧0在最低点，帧6在最高点
    const hipY = 158 + drop, shY = 104 + drop, headY = 76 + drop;
    const kneeLY = (hipY + 238) / 2, kneeRY = kneeLY;
    const out = 11 + drop * 0.45;
    drawDancer(b, w, h, {
      hipX: 120, hipY, shX: 120, shY, headX: 120, headY: 76 + drop,
      footL: [102, 238], footR: [138, 238],
      kneeL: [111 - out, kneeLY], kneeR: [129 + out, kneeRY],
      handL: [94, 148 + drop * 0.45], handR: [146, 148 + drop * 0.45],
    });

    // 拍点提示：落地瞬间地面脉冲 + 膝盖高亮
    if (f < 3) ring(b, w, h, 120, 242, 26 - f * 5, 3, C.orange);
    if (f < 2) {
      disc(b, w, h, 111 - out, kneeLY, 4, C.orange);
      disc(b, w, h, 129 + out, kneeRY, 4, C.orange);
    }
    frames.push(b);
  }
  writeGif('bounce.gif', w, h, frames, delay);
}

// ---------- 2. 重心转移（左右摆动，2 秒一循环） ----------
function makeWeightShift() {
  const w = 240, h = 260, N = 40, delay = 5;
  const frames = [];
  for (let f = 0; f < N; f++) {
    const b = new Uint8Array(w * h);
    drawPanel(b, w, h);
    line(b, w, h, 30, 240, 210, 240, 2, C.guide);

    const p = f / N;
    const s = Math.sin(2 * Math.PI * p);
    const dip = 4 * Math.abs(s);
    const hipX = 120 + 16 * s, hipY = 158 + dip;
    const shX = 120 + 6 * s, shY = 104 + dip;
    const headX = 120 + 3 * s, headY = 76 + dip;
    const out = 11;
    drawDancer(b, w, h, {
      hipX, hipY, shX, shY, headX, headY,
      footL: [102, 238], footR: [138, 238],
      kneeL: [(hipX + 102) / 2 - out, (hipY + 238) / 2],
      kneeR: [(hipX + 138) / 2 + out, (hipY + 238) / 2],
      handL: [94 + 6 * s, 148 + dip], handR: [146 + 6 * s, 148 + dip],
    });

    // 重心投影：橙色虚线从胯垂到地面
    dottedV(b, w, h, hipX, hipY + 16, 236, 6, 1.5, C.orange);
    disc(b, w, h, hipX, 241, 5, C.orange);
    // 支撑脚高亮
    if (s > 0.25) disc(b, w, h, 138, 238, 6, C.orange);
    else if (s < -0.25) disc(b, w, h, 102, 238, 6, C.orange);

    frames.push(b);
  }
  writeGif('weight-shift.gif', w, h, frames, delay);
}

// ---------- 3. Isolation（只有头在动） ----------
function makeIsolation() {
  const w = 240, h = 260, N = 40, delay = 5;
  const frames = [];
  for (let f = 0; f < N; f++) {
    const b = new Uint8Array(w * h);
    drawPanel(b, w, h);
    line(b, w, h, 30, 240, 210, 240, 2, C.guide);

    // 头的移动范围导轨 + 残影
    dottedV(b, w, h, 108, 44, 118, 7, 1.5, C.muted);
    dottedV(b, w, h, 132, 44, 118, 7, 1.5, C.muted);
    ring(b, w, h, 108, 76, 15, 2, C.muted);
    ring(b, w, h, 132, 76, 15, 2, C.muted);

    const p = f / N;
    const headX = 120 + 12 * Math.sin(2 * Math.PI * p);
    drawDancer(b, w, h, {
      hipX: 120, hipY: 158, shX: 120, shY: 104,
      headX, headY: 76,
      footL: [102, 238], footR: [138, 238],
      kneeL: [111 - 11, (158 + 238) / 2], kneeR: [129 + 11, (158 + 238) / 2],
      handL: [94, 148], handR: [146, 148],
    });

    // 头点高亮（表示"动的只有这里"）
    disc(b, w, h, headX, 76, 3, C.orange);
    frames.push(b);
  }
  writeGif('isolation.gif', w, h, frames, delay);
}

// ---------- 4. 8 拍数拍（100 BPM，重拍 1/5 高亮） ----------
function makeCount8() {
  const w = 720, h = 200, N = 48, delay = 10; // 10fps × 48 = 4.8s = 8 拍 × 0.6s
  const frames = [];
  const framesPerBeat = 6;
  for (let f = 0; f < N; f++) {
    const b = new Uint8Array(w * h);
    drawPanel(b, w, h);
    const beat = Math.floor(f / framesPerBeat); // 0..7
    for (let i = 0; i < 8; i++) {
      const cx = 72 + i * 82, cy = 84;
      const isDown = i % 4 === 0;
      const accent = isDown ? C.orange : C.cyan;
      if (i === beat) {
        disc(b, w, h, cx, cy, 23, accent);
        ring(b, w, h, cx, cy, 29, 2, accent);
      } else {
        ring(b, w, h, cx, cy, 20, 2, C.muted);
      }
      const numColor = i === beat ? C.white : (isDown ? C.orange : C.body);
      drawDigit(b, w, h, cx - 7, 122, 5, i + 1, numColor);
    }
    // 底部节拍刻度
    for (let x = 60; x <= 660; x += 20) disc(b, w, h, x, 172, 1.5, C.guide);
    frames.push(b);
  }
  writeGif('count8.gif', w, h, frames, delay);
}

makeBounce();
makeWeightShift();
makeIsolation();
makeCount8();
