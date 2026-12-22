// All drawing: sunset island, road, karts, items, particles, minimap.


function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function roadPath(ctx, width) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 2) {
    const s = sampleAt(i);
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
}

function drawWorld(ctx, cam, view, time) {
  // Sea
  const sea = ctx.createLinearGradient(cam.x - view.w, cam.y - view.h, cam.x + view.w, cam.y + view.h);
  sea.addColorStop(0, '#1b7f9e'); sea.addColorStop(0.55, '#25a7b8'); sea.addColorStop(1, '#57c4b4');
  ctx.fillStyle = sea;
  ctx.fillRect(cam.x - view.w / 2 - 40, cam.y - view.h / 2 - 40, view.w + 80, view.h + 80);
  // Animated sparkle on the water
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 90; i++) {
    const x = cam.x - view.w / 2 + ((i * 173 + Math.sin(time * 0.7 + i) * 14) % view.w + view.w) % view.w;
    const y = cam.y - view.h / 2 + ((i * 269) % view.h + view.h) % view.h;
    ctx.fillRect(x, y, 14 + (i % 4) * 7, 2.4);
  }
  // Island sand, then grass, as fat strokes under the road
  roadPath(ctx, TRACK_WIDTH + 430); ctx.strokeStyle = '#f2d492'; ctx.stroke();
  roadPath(ctx, TRACK_WIDTH + 300); ctx.strokeStyle = '#5dbb63'; ctx.stroke();
  roadPath(ctx, TRACK_WIDTH + 268); ctx.strokeStyle = '#6fce6a'; ctx.stroke();
  // Grass mow stripes
  ctx.save(); ctx.globalAlpha = 0.10; ctx.strokeStyle = '#ffffff';
  for (let i = 0; i < SAMPLE_COUNT; i += 24) {
    const s = sampleAt(i);
    ctx.beginPath(); ctx.lineWidth = 16;
    ctx.moveTo(s.x - s.nx * (TRACK_WIDTH / 2 + 130), s.y - s.ny * (TRACK_WIDTH / 2 + 130));
    ctx.lineTo(s.x + s.nx * (TRACK_WIDTH / 2 + 130), s.y + s.ny * (TRACK_WIDTH / 2 + 130));
    ctx.stroke();
  }
  ctx.restore();
  // Kerbs: alternating red / white blocks on both edges
  for (let i = 0; i < SAMPLE_COUNT; i += 4) {
    const s = sampleAt(i), t = sampleAt(i + 4);
    ctx.strokeStyle = (i / 4) % 2 ? '#e8452c' : '#fdfdfd'; ctx.lineWidth = 15; ctx.lineCap = 'butt';
    for (const side of [-1, 1]) {
      const o = side * (TRACK_WIDTH / 2 + 4);
      ctx.beginPath();
      ctx.moveTo(s.x + s.nx * o, s.y + s.ny * o);
      ctx.lineTo(t.x + t.nx * o, t.y + t.ny * o);
      ctx.stroke();
    }
  }
  // Asphalt with a warm sunset tint, centre dashes, edge lines
  roadPath(ctx, TRACK_WIDTH); ctx.strokeStyle = '#4a4a58'; ctx.stroke();
  roadPath(ctx, TRACK_WIDTH - 14); ctx.strokeStyle = '#565664'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([26, 30]);
  roadPath(ctx, 0.1); ctx.stroke(); ctx.setLineDash([]);
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3.5;
    for (let i = 0; i <= SAMPLE_COUNT; i += 2) {
      const s = sampleAt(i), o = side * (TRACK_WIDTH / 2 - 9);
      const x = s.x + s.nx * o, y = s.y + s.ny * o;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  }
  drawStartLine(ctx);
  drawScenery(ctx, cam, view);
}

function drawStartLine(ctx) {
  const s = sampleAt(0), cells = 10, cell = TRACK_WIDTH / cells;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.ty, s.tx));
  for (let r = 0; r < 2; r++) for (let c = 0; c < cells; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#191922' : '#ffffff';
    ctx.fillRect(-cell / 1.4 + r * (cell / 1.4), -TRACK_WIDTH / 2 + c * cell, cell / 1.4, cell);
  }
  // Start gantry
  ctx.fillStyle = '#26324d';
  ctx.fillRect(-8, -TRACK_WIDTH / 2 - 34, 16, 30); ctx.fillRect(-8, TRACK_WIDTH / 2 + 4, 16, 30);
  ctx.fillStyle = '#ffb703'; roundRect(ctx, -17, -TRACK_WIDTH / 2 - 30, 34, TRACK_WIDTH + 60, 8); ctx.fill();
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillStyle = '#26324d';
  ctx.font = '900 25px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SUNSET SHOALS GP', 0, 1); ctx.restore();
  ctx.restore();
}

function drawScenery(ctx, cam, view) {
  for (const o of SCENERY) {
    if (Math.abs(o.x - cam.x) > view.w / 2 + 90 || Math.abs(o.y - cam.y) > view.h / 2 + 90) continue;
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(o.size, o.size);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(7, 9, 20, 9, 0, 0, 7); ctx.fill();
    if (o.kind === 'palm') {
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(4, -4, 9, -12); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.strokeStyle = i % 2 ? '#2e9e4f' : '#37b558'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(9, -12);
        ctx.quadraticCurveTo(9 + Math.cos(a) * 20, -12 + Math.sin(a) * 20 - 5, 9 + Math.cos(a) * 34, -12 + Math.sin(a) * 34 + 7);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.arc(9, -12, 5, 0, 7); ctx.fill();
    } else if (o.kind === 'rock') {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath(); ctx.moveTo(-18, 10); ctx.lineTo(-8, -13); ctx.lineTo(9, -17); ctx.lineTo(19, 6); ctx.lineTo(10, 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c3ccd4';
      ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(9, -17); ctx.lineTo(6, 2); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
    } else {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#ff5d73' : '#ffffff';
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.arc(0, 0, 27, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#26324d'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}

function drawItemBox(ctx, x, y, time, seed) {
  const bob = Math.sin(time * 3.2 + seed) * 3;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(time * 1.6 + seed) * 0.16);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 20 - bob, 17, 6, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(-17, -17, 17, 17);
  g.addColorStop(0, '#7ee8fa'); g.addColorStop(0.5, '#38b6ff'); g.addColorStop(1, '#7b61ff');
  ctx.fillStyle = g; roundRect(ctx, -17, -17, 34, 34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5; roundRect(ctx, -17, -17, 34, 34, 8); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 1.5);
  ctx.restore();
}

function drawBanana(ctx, x, y, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(2, 6, 13, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const a of [-0.7, 0, 0.7]) {
    ctx.beginPath(); ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(Math.sin(a) * 14, 2, Math.sin(a) * 17, 12); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-2.5, -11, 5, 7);
  ctx.restore();
}

// A chunky top-down kart: body, nose, seat, driver helmet, four wheels, spoiler.
function drawKart(ctx, kart, time) {
  ctx.save(); ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle);
  if (kart.spin > 0) ctx.rotate(kart.spinAngle);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(3, 6, 27, 17, 0, 0, 7); ctx.fill();
  // Wheels
  ctx.fillStyle = '#1c1c24';
  for (const [wx, wy] of [[15, -16], [15, 16], [-15, -17], [-15, 17]]) {
    roundRect(ctx, wx - 8, wy - 5.5, 16, 11, 4); ctx.fill();
    ctx.fillStyle = '#cfd6de'; ctx.beginPath(); ctx.arc(wx, wy, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#1c1c24';
  }
  // Body
  const g = ctx.createLinearGradient(-24, 0, 26, 0);
  g.addColorStop(0, kart.dark); g.addColorStop(0.55, kart.color); g.addColorStop(1, kart.light);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(27, 0); ctx.quadraticCurveTo(24, -13, 8, -14); ctx.lineTo(-16, -15);
  ctx.quadraticCurveTo(-25, -14, -25, 0); ctx.quadraticCurveTo(-25, 14, -16, 15);
  ctx.lineTo(8, 14); ctx.quadraticCurveTo(24, 13, 27, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Racing stripe + nose number
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-24, -4.5, 49, 9);
  ctx.fillStyle = kart.dark; ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(kart.number), 16, 0.5);
  // Spoiler
  ctx.fillStyle = kart.dark; roundRect(ctx, -29, -19, 8, 38, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-29, -19, 8, 5); ctx.fillRect(-29, 14, 8, 5);
  // Seat + driver
  ctx.fillStyle = '#26324d'; roundRect(ctx, -15, -10, 20, 20, 6); ctx.fill();
  ctx.fillStyle = kart.suit; roundRect(ctx, -11, -8, 13, 16, 6); ctx.fill();
  ctx.fillStyle = kart.helmet; ctx.beginPath(); ctx.arc(-3, 0, 8.6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-11, -2.6, 16, 5.2);
  ctx.fillStyle = '#16202e'; roundRect(ctx, 2.5, -6, 5, 12, 2.5); ctx.fill();
  // Steering wheel
  ctx.strokeStyle = '#16202e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(9, 0, 5.5, 0, 7); ctx.stroke();
  ctx.restore();
  // Name plate for rivals, player marker
  ctx.save(); ctx.translate(kart.x, kart.y);
  if (kart.isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = '#26324d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -34 + bob); ctx.lineTo(-9, -47 + bob); ctx.lineTo(9, -47 + bob); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(kart.name).width + 14;
    ctx.fillStyle = 'rgba(20,28,45,0.62)'; roundRect(ctx, -w / 2, -46, w, 19, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(kart.name, 0, -36);
  }
  ctx.restore();
}

function drawMinimap(ctx, karts, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,28,48,0.66)'; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const s of SAMPLES) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y); }
  const sc = Math.min((w - 26) / (maxX - minX), (h - 26) / (maxY - minY));
  const px = (wx) => x + w / 2 + (wx - (minX + maxX) / 2) * sc;
  const py = (wy) => y + h / 2 + (wy - (minY + maxY) / 2) * sc;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 4) { const s = sampleAt(i); i === 0 ? ctx.moveTo(px(s.x), py(s.y)) : ctx.lineTo(px(s.x), py(s.y)); }
  ctx.closePath(); ctx.strokeStyle = '#f4f7fb'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#5a6b85'; ctx.lineWidth = 2.4; ctx.stroke();
  const st = pointAt(0);
  ctx.fillStyle = '#ffd60a'; ctx.fillRect(px(st.x) - 4, py(st.y) - 4, 8, 8);
  for (const k of karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = k.isPlayer ? 2.6 : 1.4;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), k.isPlayer ? 6 : 4.6, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
