// Sunset Shoals GP — an original top-down kart racer.
// You + 7 AI rivals, 3 laps, item boxes (nitro / banana / star shield),
// drift boost, lap times, live standings and a photo-finish results screen.



const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const ui = {
  lap: $('lap'), pos: $('pos'), time: $('time'), best: $('best'), speed: $('speed'),
  item: $('item'), banner: $('banner'), standings: $('standings'), overlay: $('overlay'),
  title: $('ov-title'), sub: $('ov-sub'), results: $('ov-results'), startBtn: $('start-btn'),
};
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
}
window.addEventListener('resize', resize); resize();

const ROSTER = [
  { name: 'YOU', color: '#ff4757', dark: '#c0392b', light: '#ff8fa3', helmet: '#ffd60a', suit: '#26324d', number: 7 },
  { name: 'PIPPA', color: '#2ed573', dark: '#1e9e52', light: '#7bed9f', helmet: '#ffffff', suit: '#14532d', number: 3 },
  { name: 'MARCO', color: '#1e90ff', dark: '#1464b8', light: '#70a1ff', helmet: '#ff4757', suit: '#1e3a5f', number: 9 },
  { name: 'ZARA', color: '#a55eea', dark: '#7d3fc4', light: '#d1a5ff', helmet: '#ffd60a', suit: '#3b1d5e', number: 5 },
  { name: 'OTTO', color: '#ffa502', dark: '#cc8400', light: '#ffcf5c', helmet: '#26324d', suit: '#5e3a00', number: 2 },
  { name: 'NINA', color: '#ff6b81', dark: '#d94f68', light: '#ffb3c1', helmet: '#2ed573', suit: '#5e1d2e', number: 8 },
  { name: 'REX', color: '#12cbc4', dark: '#0a9a94', light: '#6ee7e2', helmet: '#ffffff', suit: '#0b4f4a', number: 4 },
  { name: 'LULU', color: '#eccc68', dark: '#c9a63e', light: '#f7e3a1', helmet: '#a55eea', suit: '#5e4a1d', number: 6 },
];
const ITEMS = [
  { id: 'nitro', icon: '🚀', label: 'NITRO' },
  { id: 'banana', icon: '🍌', label: 'BANANA' },
  { id: 'star', icon: '⭐', label: 'STAR SHIELD' },
];

let state = 'title'; // title | countdown | racing | finished
let karts = [], bananas = [], particles = [], cam = { x: 0, y: 0, zoom: 1 };
let raceTime = 0, countdown = 0, bannerTimer = 0, shake = 0, finishOrder = [];
let keys = {}, touch = {}, demo = new URLSearchParams(location.search).get('demo') || location.hash.replace('#', '');

function makeKart(def, i) {
  const row = Math.floor(i / 2), col = i % 2;
  const at = -30 - row * 24, lat = col === 0 ? -42 : 42;
  const p = pointAt(at, lat);
  return {
    ...def, isPlayer: i === 0, x: p.x, y: p.y, angle: Math.atan2(p.ty, p.tx),
    vx: 0, vy: 0, speed: 0, steerVis: 0, index: ((at % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT,
    progress: at, lap: 1, lapStart: 0, bestLap: Infinity, lastLap: 0, finished: false, finishTime: 0,
    item: null, boost: 0, star: 0, spin: 0, spinAngle: 0, drift: 0, driftCharge: 0,
    skill: 0.86 + Math.random() * 0.16, lane: lat, laneTarget: lat, laneTimer: Math.random() * 3,
    aggression: 0.4 + Math.random() * 0.6, itemTimer: 0,
  };
}
function resetRace() {
  karts = ROSTER.map(makeKart);
  // Player starts at the back of the grid: overtaking is the game.
  const p = karts[0]; const back = pointAt(-30 - 3 * 24 - 6, -42);
  p.x = back.x; p.y = back.y; p.progress = -108; p.index = SAMPLE_COUNT - 108;
  bananas = []; particles = []; finishOrder = []; raceTime = 0;
  for (const b of ITEM_ROWS) b.taken = 0;
  cam.x = p.x; cam.y = p.y;
  updateHud(true);
}
const player = () => karts[0];
const fmt = (t) => !isFinite(t) ? '--:--.-' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`;
function banner(text, secs = 1.6) { ui.banner.textContent = text; ui.banner.classList.add('show'); bannerTimer = secs; }

// ---------- audio (tiny synth, starts on first user gesture) ----------
let audio = null, engineOsc = null, engineGain = null;
function initAudio() {
  if (audio) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audio.createOscillator(); engineOsc.type = 'sawtooth';
    engineGain = audio.createGain(); engineGain.gain.value = 0;
    const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engineOsc.connect(filter).connect(engineGain).connect(audio.destination); engineOsc.start();
  } catch { audio = null; }
}
function beep(freq, dur = 0.14, type = 'square', vol = 0.08) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}
const sfx = {
  count: () => beep(440, 0.16), go: () => beep(880, 0.4, 'square', 0.11),
  pickup: () => { beep(988, 0.1); setTimeout(() => beep(1319, 0.16), 80); },
  boost: () => beep(220, 0.35, 'sawtooth', 0.06), slip: () => beep(160, 0.3, 'triangle', 0.1),
  lap: () => { beep(784, 0.12); setTimeout(() => beep(1047, 0.2), 110); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.28), i * 150)),
};

// ---------- input ----------
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'item', ShiftLeft: 'drift', ShiftRight: 'drift' };
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Enter' && state !== 'racing' && state !== 'countdown') startRace();
  if (e.code === 'KeyR' && state === 'finished') startRace();
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
for (const btn of document.querySelectorAll('[data-touch]')) {
  const name = btn.dataset.touch;
  const on = (e) => { touch[name] = true; btn.classList.add('active'); e.preventDefault(); };
  const off = (e) => { touch[name] = false; btn.classList.remove('active'); e.preventDefault(); };
  btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off);
  btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
}
const input = (name) => !!(keys[name] || touch[name]);

function startRace() {
  initAudio(); if (audio?.state === 'suspended') audio.resume();
  resetRace(); state = 'countdown'; countdown = 3.999;
  ui.overlay.classList.add('hidden'); banner('GET READY…', 1);
}
ui.startBtn.addEventListener('click', startRace);

// ---------- race logic ----------
function useItem(kart) {
  if (!kart.item || kart.spin > 0) return;
  const item = kart.item; kart.item = null;
  if (item.id === 'nitro') { kart.boost = Math.max(kart.boost, 1.5); if (kart.isPlayer) { sfx.boost(); shake = Math.max(shake, 3); } }
  if (item.id === 'star') { kart.star = 5; kart.boost = Math.max(kart.boost, 2.2); if (kart.isPlayer) sfx.boost(); }
  if (item.id === 'banana') {
    bananas.push({ x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34, rot: kart.angle, age: 0, owner: kart });
  }
  if (kart.isPlayer) updateHud(true);
}
function spinOut(kart) {
  if (kart.star > 0 || kart.spin > 0) return;
  kart.spin = 1.15; kart.spinAngle = 0; kart.item = null;
  if (kart.isPlayer) { sfx.slip(); shake = 7; banner('🍌 SLIPPED!', 1.1); updateHud(true); }
}
function spawnParticles(x, y, color, n, speed, life = 0.5, size = 4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.5 + Math.random()), max: life, color, size: size * (0.6 + Math.random()) });
  }
}

function aiControl(kart, dt) {
  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) { kart.laneTimer = 1.6 + Math.random() * 2.6; kart.laneTarget = (Math.random() * 2 - 1) * 44; }
  kart.lane += (kart.laneTarget - kart.lane) * Math.min(1, dt * 1.4);
  const look = 20 + Math.abs(kart.speed) * 0.042;
  const target = pointAt(kart.progress + look, kart.lane);
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const curveAhead = pointAt(kart.progress + 34).curve;
  // Mild rubber-banding keeps the pack honest but beatable.
  const gap = player().progress - kart.progress;
  const rubber = 1 + Math.max(-0.045, Math.min(0.06, gap * 0.00012));
  const top = (kart.boost > 0 || kart.star > 0 ? 545 : 405) * kart.skill * rubber;
  const cornerSpeed = top * Math.max(0.46, 1 - curveAhead * 1.5);
  return {
    steer: Math.max(-1, Math.min(1, diff * 3.2)),
    throttle: Math.abs(diff) < 1.15 ? 1 : 0.25,
    brake: kart.speed > cornerSpeed + 26 ? 1 : 0,
    drift: Math.abs(diff) > 0.62 && kart.speed > 300,
    top,
  };
}

function stepKart(kart, ctrl, dt) {
  const near = nearestIndex(kart.x, kart.y, kart.index);
  kart.index = near.index;
  const offRoad = near.dist > TRACK_WIDTH / 2 - 6;
  kart.offRoad = offRoad;
  if (kart.spin > 0) {
    kart.spin -= dt; kart.spinAngle += dt * 11;
    kart.speed *= Math.max(0, 1 - dt * 2.6);
  } else {
    const topSpeed = (ctrl.top ?? 445) * (offRoad && kart.boost <= 0 ? 0.55 : 1);
    if (ctrl.throttle) kart.speed += (kart.boost > 0 ? 430 : 330) * dt * (1 - Math.max(0, kart.speed) / (topSpeed * 1.25));
    if (ctrl.brake) kart.speed -= (kart.speed > 12 ? 380 : 150) * dt;
    kart.speed -= kart.speed * (offRoad ? 0.9 : 0.2) * dt;
    kart.speed = Math.max(-95, Math.min(topSpeed, kart.speed));
    const grip = ctrl.drift && Math.abs(kart.speed) > 210 ? 1.55 : 1;
    const turn = ctrl.steer * 2.95 * grip * Math.min(1, Math.abs(kart.speed) / 150) * (kart.speed < 0 ? -1 : 1);
    kart.angle += turn * dt;
    kart.steerVis = ctrl.steer;
    // Drift charge -> mini turbo on release (player skill move, AI uses it too)
    if (ctrl.drift && Math.abs(ctrl.steer) > 0.45 && kart.speed > 240) {
      kart.driftCharge += dt;
      if (Math.random() < 0.75) spawnParticles(kart.x - Math.cos(kart.angle) * 18, kart.y - Math.sin(kart.angle) * 18,
        kart.driftCharge > 0.85 ? '#38b6ff' : '#ffd60a', 2, 60, 0.35, 3.4);
    } else {
      if (kart.driftCharge > 0.85) { kart.boost = Math.max(kart.boost, 0.85); if (kart.isPlayer) { sfx.boost(); banner('DRIFT BOOST!', 0.8); } }
      kart.driftCharge = 0;
    }
  }
  kart.boost = Math.max(0, kart.boost - dt);
  kart.star = Math.max(0, kart.star - dt);
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  // Velocity blends toward facing: drifting keeps some slide.
  const slide = ctrl.drift && kart.spin <= 0 ? 0.88 : 0.84;
  kart.vx = kart.vx * (1 - slide) + fx * kart.speed * slide;
  kart.vy = kart.vy * (1 - slide) + fy * kart.speed * slide;
  if (kart.spin > 0) { kart.vx *= 1 - dt * 2; kart.vy *= 1 - dt * 2; }
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  // Progress along the loop (unwrap index steps)
  const after = nearestIndex(kart.x, kart.y, kart.index);
  kart.progress += indexDelta(kart.index, after.index);
  kart.index = after.index;
  // Exhaust / boost flames / star sparkles
  if (kart.boost > 0 && Math.random() < 0.9)
    spawnParticles(kart.x - fx * 26, kart.y - fy * 26, Math.random() < 0.5 ? '#ff9f1a' : '#38b6ff', 2, 40, 0.3, 5);
  if (kart.star > 0 && Math.random() < 0.8)
    spawnParticles(kart.x, kart.y, ['#ffd60a', '#ff6b81', '#7ee8fa'][Math.floor(Math.random() * 3)], 2, 90, 0.5, 4);
  if (offRoad && Math.abs(kart.speed) > 120 && Math.random() < 0.6)
    spawnParticles(kart.x, kart.y, '#7ec850', 2, 70, 0.45, 3.6);
}

function collideKarts() {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 40) {
      const push = (40 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (a.speed - b.speed);
      a.speed -= rel * 0.16; b.speed += rel * 0.16;
      if (a.star > 0 && b.star <= 0) spinOut(b);
      if (b.star > 0 && a.star <= 0) spinOut(a);
      if ((a.isPlayer || b.isPlayer) && Math.abs(rel) > 90) shake = Math.max(shake, 3.5);
    }
  }
}

function checkPickupsAndHazards(dt) {
  for (const box of ITEM_ROWS) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    const p = pointAt(box.at, box.lat);
    for (const kart of karts) {
      if (kart.item || kart.spin > 0) continue;
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < 34) {
        // Trailing karts draw stronger items.
        const rank = standings().indexOf(kart);
        kart.item = rank >= 5 && Math.random() < 0.55 ? ITEMS[2] : ITEMS[Math.floor(Math.random() * 3)];
        box.taken = 6;
        spawnParticles(p.x, p.y, '#7ee8fa', 14, 130, 0.55, 4.5);
        if (kart.isPlayer) { sfx.pickup(); banner(`${kart.item.icon} ${kart.item.label} — SPACE!`, 1.2); updateHud(true); }
        break;
      }
    }
  }
  for (const banana of bananas) {
    banana.age += dt;
    for (const kart of karts) {
      if (banana.age < 0.6 && kart === banana.owner) continue;
      if (Math.hypot(kart.x - banana.x, kart.y - banana.y) < 27) {
        banana.age = 999; spinOut(kart);
        spawnParticles(banana.x, banana.y, '#ffd60a', 12, 110, 0.5, 4);
      }
    }
  }
  bananas = bananas.filter((b) => b.age < 40);
}

function standings() {
  return [...karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
}

function checkLaps() {
  for (const kart of karts) {
    const lapNow = Math.floor(kart.progress / SAMPLE_COUNT) + 1;
    if (lapNow > kart.lap && !kart.finished) {
      kart.lastLap = raceTime - kart.lapStart;
      kart.bestLap = Math.min(kart.bestLap, kart.lastLap);
      kart.lapStart = raceTime; kart.lap = lapNow;
      if (kart.lap > TOTAL_LAPS) {
        kart.finished = true; kart.finishTime = raceTime; finishOrder.push(kart);
        if (kart.isPlayer) finishRace();
        else if (state === 'racing') banner(`${kart.name} FINISHED ${finishOrder.length}${['st', 'nd', 'rd'][finishOrder.length - 1] || 'th'}`, 1.4);
      } else if (kart.isPlayer) {
        sfx.lap();
        banner(kart.lap === TOTAL_LAPS ? '🏁 FINAL LAP!' : `LAP ${kart.lap} / ${TOTAL_LAPS}`, 1.7);
      }
    }
  }
}

function finishRace() {
  state = 'finished';
  const order = standings();
  const place = order.indexOf(player()) + 1;
  const medal = ['🥇', '🥈', '🥉'][place - 1] || '🏁';
  ui.title.textContent = place === 1 ? '🏆 CHAMPION!' : `${medal} ${place}${['st', 'nd', 'rd'][place - 1] || 'th'} PLACE`;
  ui.sub.textContent = place === 1
    ? `You crossed the line first at Sunset Shoals in ${fmt(player().finishTime)}!`
    : `Race time ${fmt(player().finishTime)} · Best lap ${fmt(player().bestLap)}`;
  ui.results.innerHTML = order.map((k, i) =>
    `<div class="row${k.isPlayer ? ' me' : ''}"><span>${i + 1}. <i style="background:${k.color}"></i>${k.name}</span><b>${k.finished ? fmt(k.finishTime) : 'Lap ' + Math.min(k.lap, TOTAL_LAPS)}</b></div>`).join('');
  ui.startBtn.textContent = '↻ RACE AGAIN (R)';
  ui.overlay.classList.remove('hidden');
  if (place <= 3) { sfx.win(); for (let i = 0; i < 5; i++) spawnParticles(player().x + (Math.random() - 0.5) * 320, player().y + (Math.random() - 0.5) * 220, ['#ffd60a', '#ff6b81', '#38b6ff', '#2ed573'][i % 4], 40, 260, 1.1, 5); }
}

let hudTick = 0;
function updateHud(force = false) {
  if (!karts.length) return;
  const p = player(), order = standings(), place = order.indexOf(p) + 1;
  ui.lap.textContent = `LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`;
  ui.pos.textContent = `${place}${['st', 'nd', 'rd'][place - 1] || 'th'} / ${karts.length}`;
  ui.pos.className = 'pill big' + (place === 1 ? ' gold' : '');
  ui.time.textContent = fmt(raceTime);
  ui.best.textContent = 'BEST ' + fmt(p.bestLap);
  ui.speed.textContent = Math.round(Math.abs(p.speed) * 0.36) + ' km/h';
  ui.item.innerHTML = p.item ? `${p.item.icon} ${p.item.label}<small>SPACE</small>` : '— no item —';
  ui.item.className = 'pill item' + (p.item ? ' ready' : '');
  if (force || hudTick++ % 12 === 0) {
    ui.standings.innerHTML = order.map((k, i) =>
      `<div class="${k.isPlayer ? 'me' : ''}"><span>${i + 1}</span><i style="background:${k.color}"></i>${k.name}${k.finished ? ' 🏁' : ''}</div>`).join('');
  }
}

// ---------- main loop ----------
let last = performance.now(), countShown = 4;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.033, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) ui.banner.classList.remove('show'); }

  if (state === 'countdown') {
    countdown -= dt;
    const n = Math.ceil(countdown);
    if (n !== countShown && n >= 1) { countShown = n; banner(String(n), 0.9); sfx.count(); }
    if (countdown <= 0) { state = 'racing'; banner('GO! 🏁', 1.1); sfx.go(); countShown = 4; }
  }
  if (state === 'racing' || state === 'finished') {
    if (state === 'racing') raceTime += dt;
    for (const kart of karts) {
      let ctrl;
      if (kart.isPlayer && state === 'racing' && !demo.startsWith('shot')) {
        ctrl = {
          steer: (input('left') ? -1 : 0) + (input('right') ? 1 : 0),
          throttle: input('up') ? 1 : 0, brake: input('down') ? 1 : 0,
          drift: input('drift'), top: kart.boost > 0 || kart.star > 0 ? 575 : 452,
        };
        if (input('item')) { useItem(kart); keys.item = false; touch.item = false; }
      } else {
        ctrl = aiControl(kart, dt);
        kart.itemTimer -= dt;
        if (kart.item && kart.itemTimer <= 0) { useItem(kart); kart.itemTimer = 2 + Math.random() * 4; }
        if (!kart.item) kart.itemTimer = 1.2 + Math.random() * 2.5;
      }
      stepKart(kart, ctrl, dt);
    }
    collideKarts();
    checkPickupsAndHazards(dt);
    if (state === 'racing') checkLaps();
    updateHud();
  }
  for (const pt of particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 1 - dt * 2; pt.vy *= 1 - dt * 2; }
  particles = particles.filter((p) => p.life > 0);

  // Camera follows the player (or the pack on the title screen), zoom by speed.
  const focus = state === 'title' ? pointAt(30 + Math.sin(time * 0.08) * 60, 0) : player();
  const targetZoom = Math.max(0.62, Math.min(1.05, Math.min(W, H) / 760)) * (state === 'title' ? 0.8 : 1 - Math.min(0.16, Math.abs(player().speed) / 3600));
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3);
  const lead = state === 'title' ? 0 : 0.22;
  cam.x += (focus.x + (player()?.vx || 0) * lead - cam.x) * Math.min(1, dt * 5);
  cam.y += (focus.y + (player()?.vy || 0) * lead - cam.y) * Math.min(1, dt * 5);
  shake = Math.max(0, shake - dt * 22);

  // Engine sound follows player speed.
  if (audio && engineGain) {
    const on = state === 'racing';
    engineGain.gain.value += ((on ? 0.016 + Math.abs(player().speed) / 30000 : 0) - engineGain.gain.value) * 0.1;
    engineOsc.frequency.value = 55 + Math.abs(player().speed) * 0.42 + (player().boost > 0 ? 40 : 0);
  }

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1b7f9e'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 + (Math.random() - 0.5) * shake, H / 2 + (Math.random() - 0.5) * shake);
  ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  const view = { w: W / cam.zoom + 220, h: H / cam.zoom + 220 };
  drawWorld(ctx, cam, view, time);
  for (const box of ITEM_ROWS) {
    if (box.taken > 0) continue;
    const p = pointAt(box.at, box.lat);
    if (Math.abs(p.x - cam.x) < view.w / 2 && Math.abs(p.y - cam.y) < view.h / 2) drawItemBox(ctx, p.x, p.y, time, box.at + box.lat);
  }
  for (const b of bananas) drawBanana(ctx, b.x, b.y, b.rot);
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const kart of [...karts].sort((a, b) => a.y - b.y)) drawKart(ctx, kart, time);
  ctx.restore();

  // Sunset vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(255,140,60,0)'); vg.addColorStop(1, 'rgba(70,20,80,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (state !== 'title') drawMinimap(ctx, karts, W - 196, H - 168, 180, 152);
}

// Screenshot/demo staging: ?demo=shot-grid | shot-race | shot-items | shot-finish
// Real game states (autopilot drives), used for the entry screenshots.
function stageDemo() {
  if (!demo.startsWith('shot')) return;
  ui.overlay.classList.add('hidden');
  if (demo === 'shot-grid') {
    state = 'countdown'; countdown = 2.4; banner('3', 2);
    cam.x = player().x + 130; cam.y = player().y - 40; cam.zoom = 0.92;
  } else if (demo === 'shot-race' || demo === 'shot-items') {
    state = 'racing'; raceTime = 74.3;
    karts.forEach((k, i) => { k.progress += 316 - i * 13; const p = pointAt(k.progress, k.lane); k.x = p.x; k.y = p.y; k.angle = Math.atan2(p.ty, p.tx); k.speed = 400; k.lap = 2; k.lapStart = 38; k.bestLap = 36.4; });
    player().item = ITEMS[0]; player().boost = 1.2;
    bananas.push({ x: player().x + 120, y: player().y + 60, rot: 0.6, age: 2, owner: karts[1] });
    banner('LAP 2 / 3', 3); updateHud(true);
  } else if (demo === 'shot-finish') {
    state = 'racing'; raceTime = 118.6;
    karts.forEach((k, i) => { k.progress += SAMPLE_COUNT * 2 + 700 - i * 15; const p = pointAt(k.progress, k.lane); k.x = p.x; k.y = p.y; k.angle = Math.atan2(p.ty, p.tx); k.speed = 430; k.lap = 3; k.lapStart = 79; k.bestLap = 37.2; });
    player().skill = 1.06; player().progress += 95; const p = pointAt(player().progress, -20);
    player().x = p.x; player().y = p.y; player().boost = 1.4; player().star = 3;
    banner('🏁 FINAL LAP!', 3); updateHud(true);
  }
}
resetRace();
stageDemo();
requestAnimationFrame(frame);
