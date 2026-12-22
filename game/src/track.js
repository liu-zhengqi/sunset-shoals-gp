// Sunset Shoals circuit: a closed Catmull-Rom loop sampled into a centerline.
// Everything (road, racing line, lap progress, AI steering) reads these samples.
const TRACK_WIDTH = 168;
const TOTAL_LAPS = 3;

const CONTROL = [
  [0, -980], [520, -900], [880, -560], [760, -140], [1080, 180], [900, 620],
  [420, 560], [180, 900], [-260, 1020], [-720, 760], [-560, 320], [-980, 60],
  [-820, -420], [-420, -620],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

const SAMPLES = [];
{
  const per = 48, n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i], p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      SAMPLES.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0, curve: 0 });
    }
  }
  const m = SAMPLES.length;
  for (let i = 0; i < m; i++) {
    const a = SAMPLES[(i - 2 + m) % m], b = SAMPLES[(i + 2) % m], s = SAMPLES[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    s.tx = dx / len; s.ty = dy / len; s.nx = -s.ty; s.ny = s.tx;
    const ahead = SAMPLES[(i + 14) % m];
    s.curve = Math.abs(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(s.ty, s.tx));
    if (s.curve > Math.PI) s.curve = 2 * Math.PI - s.curve;
  }
}
const SAMPLE_COUNT = SAMPLES.length;
const START_INDEX = 0;

function sampleAt(i) { return SAMPLES[((i % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT]; }
function pointAt(indexFloat, lateral = 0) {
  const i = Math.floor(indexFloat), f = indexFloat - i;
  const a = sampleAt(i), b = sampleAt(i + 1);
  return {
    x: a.x + (b.x - a.x) * f + a.nx * lateral,
    y: a.y + (b.y - a.y) * f + a.ny * lateral,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny, curve: a.curve,
  };
}
// Nearest centerline sample near a hint index (karts move continuously).
function nearestIndex(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let o = -40; o <= 60; o++) {
    const i = (((hint + o) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
    const s = SAMPLES[i], d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}
// Signed smallest step from index a to b along the loop.
function indexDelta(a, b) {
  let d = b - a;
  if (d > SAMPLE_COUNT / 2) d -= SAMPLE_COUNT;
  if (d < -SAMPLE_COUNT / 2) d += SAMPLE_COUNT;
  return d;
}

// Item boxes sit in rows across the road at fixed points of the lap.
const ITEM_ROWS = [90, 220, 350, 470, 580].map((at) =>
  [-52, 0, 52].map((lat) => ({ at, lat, taken: 0 }))).flat();

// Deterministic scenery: palms, rocks and umbrellas off the racing surface.
const SCENERY = [];
{
  let seed = 1234567;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 260; i++) {
    const s = sampleAt(Math.floor(rand() * SAMPLE_COUNT));
    const side = rand() < 0.5 ? -1 : 1;
    const off = TRACK_WIDTH / 2 + 46 + rand() * 340;
    const kind = rand();
    SCENERY.push({
      x: s.x + s.nx * side * off + (rand() - 0.5) * 60,
      y: s.y + s.ny * side * off + (rand() - 0.5) * 60,
      kind: kind < 0.62 ? 'palm' : kind < 0.85 ? 'rock' : 'umbrella',
      size: 0.75 + rand() * 0.8, rot: rand() * Math.PI * 2, hue: rand(),
    });
  }
}
