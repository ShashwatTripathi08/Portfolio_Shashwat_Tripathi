/* ═══════════════════════════════════════════════════════════════
   PROCEDURAL ART — Obsidian / Bone / Ember
   Generates crisp architectural SVG artwork as data-URIs so every
   Canvas effect works before a single real image exists.

   Usage:
     generateArt('iste')                → data:image/svg+xml;…
     getCoverSrc(project)               → project.coverUrl || procedural
     getPortraitSrc(PORTRAIT_URL)       → portrait.coverUrl || procedural
     await loadImage(src)               → HTMLImageElement (canvas-ready)

   No <foreignObject>, no external refs → safe to draw on <canvas>
   without tainting it.
   ═══════════════════════════════════════════════════════════════ */

const C = {
  obsidian: '#0A0A0C',
  graphite: '#141417',
  lift: '#1C1C21',
  hairline: '#26262C',
  bone: '#F4F3EF',
  ash: '#8E8E98',
  ember: '#FF5A1F',
  rust: '#7A2E14',
};

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/* ───────────── tiny utilities ───────────── */
const r2 = (v) => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ───────────── SVG primitives ───────────── */
function text(x, y, str, o = {}) {
  const { size = 18, fill = C.ash, anchor = 'start', spacing = 3, op = 1, weight = 500 } = o;
  return `<text x="${r2(x)}" y="${r2(y)}" fill="${fill}" fill-opacity="${op}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}">${esc(str)}</text>`;
}

function line(x1, y1, x2, y2, stroke = C.bone, sw = 2, op = 1, dash = '') {
  return `<path d="M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}

function rect(x, y, w, h, o = {}) {
  const { fill = 'none', stroke = 'none', sw = 2, op = 1, fo = 1, rx = 0 } = o;
  return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${rx}" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}"/>`;
}

function circ(cx, cy, r, o = {}) {
  const { fill = 'none', stroke = 'none', sw = 2, op = 1, fo = 1, dash = '' } = o;
  return `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}

function arrow(x1, y1, x2, y2, o = {}) {
  const { color = C.bone, sw = 3, head = 16, op = 1, dash = '' } = o;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(a) * head * 0.7;
  const ey = y2 - Math.sin(a) * head * 0.7;
  const p1 = [x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42)];
  const p2 = [x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42)];
  return (
    line(x1, y1, ex, ey, color, sw, op, dash) +
    `<polygon points="${r2(x2)},${r2(y2)} ${r2(p1[0])},${r2(p1[1])} ${r2(p2[0])},${r2(p2[1])}" fill="${color}" fill-opacity="${op}"/>`
  );
}

/* A filled circle as a path (lets us batch thousands of dots into one node) */
function dotPath(x, y, r) {
  return `M${r2(x - r)} ${r2(y)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(2 * r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2 * r)} 0`;
}

function makeBuckets(n) {
  return Array.from({ length: n }, () => []);
}

function flushBuckets(buckets, color, minOp, maxOp) {
  const last = Math.max(1, buckets.length - 1);
  return buckets
    .map((b, i) =>
      b.length
        ? `<path d="${b.join('')}" fill="${color}" fill-opacity="${r2(minOp + ((maxOp - minOp) * i) / last)}"/>`
        : ''
    )
    .join('');
}

/* Crop marks + mono caption, shared across every cover */
function chrome(w, h, caption, index) {
  const m = 44;
  const L = 26;
  const marks = [
    `M${m} ${m + L}V${m}H${m + L}`,
    `M${w - m - L} ${m}H${w - m}V${m + L}`,
    `M${m} ${h - m - L}V${h - m}H${m + L}`,
    `M${w - m - L} ${h - m}H${w - m}V${h - m - L}`,
  ]
    .map((d) => `<path d="${d}" fill="none" stroke="${C.bone}" stroke-opacity=".55" stroke-width="2"/>`)
    .join('');
  return (
    marks +
    rect(w - m - 10, m + 14, 10, 10, { fill: C.ember }) +
    text(m + L + 18, h - m + 6, caption, { size: 17, fill: C.ash, spacing: 3 }) +
    text(w - m - L - 18, h - m + 6, index, { size: 17, fill: C.bone, anchor: 'end', spacing: 3 })
  );
}

/* ═══════════════════════════ COVER BUILDERS ═══════════════════════════ */

/* 001 — ISTE: seven monoliths (7 domains), one lit in Ember */
function artIste(w, h) {
  const cols = 7;
  const gap = 26;
  const padX = 150;
  const baseY = h - 190;
  const cw = (w - padX * 2 - gap * (cols - 1)) / cols;
  const heights = [330, 520, 430, 650, 370, 560, 290];
  let o = '';

  const rcx = w * 0.76;
  const rcy = 300;
  o += circ(rcx, rcy, 210, { stroke: C.bone, op: 0.22, sw: 2 });
  o += circ(rcx, rcy, 150, { stroke: C.bone, op: 0.18, sw: 2, dash: '4 10' });
  o += `<path d="M${r2(rcx - 210)} ${rcy}A210 210 0 0 1 ${r2(rcx)} ${rcy - 210}" fill="none" stroke="${C.ember}" stroke-width="4"/>`;

  for (let i = 0; i < cols; i++) {
    const x = padX + i * (cw + gap);
    const bh = heights[i];
    const y = baseY - bh;
    const active = i === 3;
    o += rect(x, y, cw, bh, {
      fill: active ? C.ember : C.graphite,
      stroke: active ? C.ember : C.bone,
      op: active ? 1 : 0.5,
      sw: 2,
    });
    for (let yy = y + 36; yy < baseY - 24; yy += 34) {
      o += line(x + 18, yy, x + cw - 18, yy, active ? C.obsidian : C.bone, 2, active ? 0.35 : 0.14);
    }
    o += text(x + cw / 2, y - 18, `0${i + 1}`, {
      size: 18,
      anchor: 'middle',
      fill: active ? C.ember : C.ash,
    });
  }

  o += line(padX - 40, baseY, w - padX + 40, baseY, C.bone, 2, 0.8);
  for (let x = padX - 40; x < w - padX + 40; x += 24) {
    o += line(x, baseY, x - 14, baseY + 20, C.bone, 1.5, 0.28);
  }
  return o;
}

/* 002 — Heisenbug: sharp signal on the left, uncertainty on the right */
function artHeisenbug(w, h, rand) {
  const cols = 46;
  const rows = 27;
  const mx = 120;
  const my = 140;
  const sx = (w - mx * 2) / (cols - 1);
  const sy = (h - my * 2) / (rows - 1);
  const buckets = makeBuckets(6);
  const trace = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = c / (cols - 1);
      const wave = 0.5 + 0.5 * Math.sin(c * 0.36 + r * 0.15);
      const jx = (rand() - 0.5) * sx * 2.8 * t * t;
      const jy = (rand() - 0.5) * sy * 2.8 * t * t;
      const x = mx + c * sx + jx;
      const y = my + r * sy + jy;
      const centerRow = rows / 2 - 0.5 + Math.sin(c * 0.27) * 6;
      if (Math.abs(r - centerRow) < 0.9) {
        trace.push(dotPath(x, y, 5.4));
        continue;
      }
      const rad = 1.5 + wave * 3.8 * (1 - 0.35 * t);
      buckets[Math.min(5, Math.floor(wave * 6))].push(dotPath(x, y, rad));
    }
  }
  return (
    flushBuckets(buckets, C.bone, 0.16, 0.78) +
    `<path d="${trace.join('')}" fill="${C.ember}"/>`
  );
}

/* 003 — Watertank: framed tank, hydrostatic triangle, wind loads, safety gauge */
function artWatertank(w, h) {
  const cx = w * 0.44;
  const ground = h - 170;
  const tankW = 380;
  const tankTop = 190;
  const tankH = 270;
  const ry = 36;
  const L = cx - tankW / 2;
  const R = cx + tankW / 2;
  const tankBot = tankTop + tankH;
  const waterTop = tankTop + 90;
  const D = tankBot - waterTop;
  let o = '';

  /* ground + hatch */
  o += line(L - 430, ground, R + 560, ground, C.bone, 2, 0.8);
  for (let x = L - 410; x < R + 540; x += 26) o += line(x, ground, x - 14, ground + 20, C.bone, 1.5, 0.25);

  /* frame: 4 columns (outer solid, inner faint) */
  const colXs = [0, 1, 2, 3].map((i) => L + 30 + i * ((tankW - 60) / 3));
  const frameTop = tankBot + ry - 4;
  colXs.forEach((x, i) => {
    const outer = i === 0 || i === 3;
    o += line(x, frameTop, x, ground, C.bone, outer ? 3 : 2, outer ? 0.95 : 0.3);
  });
  const y1 = frameTop + (ground - frameTop) * 0.38;
  const y2 = frameTop + (ground - frameTop) * 0.72;
  const xa = colXs[0];
  const xb = colXs[3];
  [y1, y2].forEach((yy) => (o += line(xa, yy, xb, yy, C.bone, 2.5, 0.7)));
  const levels = [frameTop, y1, y2, ground];
  for (let b = 0; b < 3; b++) {
    o += line(xa, levels[b], xb, levels[b + 1], C.bone, 1.5, 0.32);
    o += line(xb, levels[b], xa, levels[b + 1], C.bone, 1.5, 0.32);
  }

  /* water (clipped to body shape by construction) */
  o += `<path d="M${r2(L)} ${waterTop}L${r2(R)} ${waterTop}L${r2(R)} ${tankBot}A${tankW / 2} ${ry} 0 0 1 ${r2(L)} ${tankBot}Z" fill="${C.ember}" fill-opacity=".88"/>`;
  o += `<ellipse cx="${r2(cx)}" cy="${waterTop}" rx="${tankW / 2}" ry="${ry}" fill="${C.ember}" fill-opacity=".45" stroke="${C.ember}" stroke-width="2"/>`;

  /* tank shell */
  o += line(L, tankTop, L, tankBot, C.bone, 3, 1);
  o += line(R, tankTop, R, tankBot, C.bone, 3, 1);
  o += `<path d="M${r2(L)} ${tankBot}A${tankW / 2} ${ry} 0 0 0 ${r2(R)} ${tankBot}" fill="none" stroke="${C.bone}" stroke-width="3"/>`;
  o += `<ellipse cx="${r2(cx)}" cy="${tankTop}" rx="${tankW / 2}" ry="${ry}" fill="${C.obsidian}" fill-opacity=".5" stroke="${C.bone}" stroke-width="3"/>`;

  /* hydrostatic pressure triangle on the right wall */
  const pw = 190;
  o += `<polygon points="${r2(R)},${waterTop} ${r2(R)},${tankBot} ${r2(R + pw)},${tankBot}" fill="${C.ember}" fill-opacity=".16" stroke="${C.ember}" stroke-width="2.5"/>`;
  for (let k = 1; k <= 5; k++) {
    const yy = waterTop + (D * k) / 6;
    const len = (pw * (yy - waterTop)) / D;
    o += arrow(R + 6, yy, R + len, yy, { color: C.ember, sw: 2.5, head: 13 });
  }
  const fy = waterTop + (D * 2) / 3;
  o += circ(R, fy, 9, { fill: C.obsidian, stroke: C.bone, sw: 3 });
  o += text(R + pw + 16, tankBot + 6, 'p = ρgh', { size: 20, fill: C.bone, spacing: 2 });
  o += text(R + 24, fy - 16, 'F', { size: 20, fill: C.bone });

  /* wind load */
  for (let k = 0; k < 4; k++) {
    const yy = tankTop + 20 + k * 70;
    o += arrow(L - 400, yy, L - 34, yy, { color: C.bone, sw: 3, head: 15, op: 0.9, dash: '14 10' });
  }
  o += text(L - 400, tankTop - 16, 'WIND LOAD', { size: 18, fill: C.ash });

  /* height dimension */
  const dx = L - 70;
  o += line(dx, tankTop, dx, ground, C.bone, 1.5, 0.6);
  o += line(dx - 10, tankTop, dx + 10, tankTop, C.bone, 2, 0.8);
  o += line(dx - 10, ground, dx + 10, ground, C.bone, 2, 0.8);
  o += text(dx - 18, (tankTop + ground) / 2, 'H', { size: 22, fill: C.ash, anchor: 'end' });

  /* stability gauge */
  const gx = w - 300;
  const gy = 250;
  const gh = 460;
  o += rect(gx, gy, 70, gh, { stroke: C.bone, op: 0.6, sw: 2 });
  o += rect(gx, gy + gh * 0.38, 70, gh * 0.62, { fill: C.ember, fo: 0.9 });
  for (let i = 0; i <= 10; i++) o += line(gx + 70, gy + (gh * i) / 10, gx + 90, gy + (gh * i) / 10, C.bone, 1.5, 0.5);
  o += text(gx + 100, gy + gh * 0.38 + 6, 'FS > 1.5', { size: 20, fill: C.ember, spacing: 2 });
  o += text(gx, gy - 20, 'STABILITY', { size: 17, fill: C.ash });
  return o;
}

/* 004 — AC-STEM: sheet → merge tags → certificate stack → mail */
function artAcstem(w, h, rand) {
  let o = '';
  const sx = 130;
  const sy = 220;
  const cws = [120, 150, 130];
  const rh = 52;
  const rows = 9;
  const sw = cws.reduce((a, b) => a + b, 0);

  o += rect(sx, sy, sw, rh * rows, { fill: C.graphite, stroke: C.bone, op: 0.5 });
  o += rect(sx, sy, sw, rh, { fill: C.ember });
  for (let r = 1; r < rows; r++) o += line(sx, sy + r * rh, sx + sw, sy + r * rh, C.bone, 1.5, 0.16);
  let cx0 = sx;
  cws.forEach((cw, ci) => {
    if (ci > 0) o += line(cx0, sy, cx0, sy + rh * rows, C.bone, 1.5, 0.16);
    for (let r = 0; r < rows; r++) {
      const bw = (cw - 28) * (0.4 + rand() * 0.55);
      o += rect(cx0 + 14, sy + r * rh + rh / 2 - 4, bw, 8, {
        fill: r === 0 ? C.obsidian : C.bone,
        fo: r === 0 ? 0.65 : 0.26,
        rx: 2,
      });
    }
    cx0 += cw;
  });
  o += rect(sx - 6, sy + rh * 4 - 3, sw + 12, rh + 6, { stroke: C.ember, sw: 3 });
  o += text(sx, sy - 22, 'REGISTRATIONS.SHEET', { size: 17 });

  /* merge-tag chips */
  const chips = ['{{NAME}}', '{{EVENT}}', '{{DATE}}'];
  chips.forEach((c, i) => {
    const cy = 360 + i * 90;
    o += rect(600, cy, 150, 44, { fill: C.obsidian, stroke: C.ember, sw: 2, rx: 22 });
    o += text(675, cy + 28, c, { size: 17, fill: C.ember, anchor: 'middle', spacing: 1 });
    o += line(sx + sw + 6, sy + rh * 4.5, 600, cy + 22, C.bone, 1.5, 0.35);
    o += line(750, cy + 22, 800, 400, C.bone, 1.5, 0.35);
  });

  /* certificate stack */
  for (let i = 3; i >= 0; i--) {
    const x = 800 + i * 24;
    const y = 230 - i * 24;
    const front = i === 0;
    o += rect(x, y, 520, 360, {
      fill: front ? C.lift : C.graphite,
      stroke: C.bone,
      op: front ? 0.9 : 0.25 + (3 - i) * 0.05,
      sw: front ? 2.5 : 2,
    });
    if (front) {
      o += rect(x + 18, y + 18, 484, 324, { stroke: C.ember, op: 0.6, sw: 1.5 });
      o += rect(x + 60, y + 66, 240, 14, { fill: C.bone, fo: 0.85 });
      o += rect(x + 60, y + 96, 150, 8, { fill: C.bone, fo: 0.3 });
      o += text(x + 60, y + 190, '{{NAME}}', { size: 38, fill: C.ember, spacing: 1, weight: 700 });
      o += line(x + 60, y + 214, x + 360, y + 214, C.bone, 1.5, 0.5);
      o += rect(x + 60, y + 246, 300, 8, { fill: C.bone, fo: 0.22 });
      o += rect(x + 60, y + 266, 220, 8, { fill: C.bone, fo: 0.22 });
      o += circ(x + 440, y + 280, 38, { fill: C.ember });
      o += circ(x + 440, y + 280, 26, { stroke: C.obsidian, sw: 2, op: 0.7 });
    }
  }

  /* envelope + dispatch arrow */
  const ex = 1180;
  const ey = 700;
  o += rect(ex, ey, 220, 140, { fill: C.graphite, stroke: C.bone, op: 0.85 });
  o += `<path d="M${ex} ${ey}L${ex + 110} ${ey + 78}L${ex + 220} ${ey}" fill="none" stroke="${C.bone}" stroke-opacity=".85" stroke-width="2"/>`;
  o += circ(ex + 206, ey + 6, 10, { fill: C.ember });
  const fx = 800 + 260;
  const fy2 = 230 + 360;
  o += `<path d="M${fx} ${fy2}C${fx} 780 1010 770 1166 770" fill="none" stroke="${C.ember}" stroke-width="3"/>`;
  o += `<polygon points="1176,770 1160,762 1160,778" fill="${C.ember}"/>`;
  o += text(130, 800, 'SHEET → SLIDES → PDF → MAIL', { size: 17, fill: C.ash });
  return o;
}

/* L01 — Voice: waveform inside a mic ring */
function artVoice(w, h, rand) {
  const cx = w / 2;
  const cy = h / 2;
  let o = '';
  o += circ(cx, cy, 330, { stroke: C.bone, op: 0.14, sw: 2, dash: '3 12' });
  o += circ(cx, cy, 270, { fill: C.obsidian, stroke: C.bone, op: 0.28, sw: 2 });
  o += `<path d="M${cx - 270} ${cy}A270 270 0 0 1 ${cx} ${cy - 270}" fill="none" stroke="${C.ember}" stroke-width="4"/>`;
  const N = 64;
  const span = w * 0.62;
  const sp = span / N;
  const x0 = cx - span / 2;
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * 2 - 1;
    const env = Math.exp(-t * t * 2.2);
    const bh = 36 + env * (170 + rand() * 270);
    const hot = Math.abs(t) < 0.1;
    o += rect(x0 + i * sp, cy - bh / 2, 8, bh, {
      fill: hot ? C.ember : C.bone,
      fo: hot ? 1 : 0.3 + 0.7 * env,
      rx: 4,
    });
  }
  return o;
}

/* L02 — Nothing OS: dot-matrix widget board */
function artNothing(w, h) {
  let o = '';
  const widget = (x, y, ww, hh) =>
    rect(x, y, ww, hh, { fill: C.graphite, stroke: C.hairline, sw: 2, rx: 44 });

  /* generic grid renderer: litFn(c,r) → 0 off | 1 bone | 2 ember */
  const grid = (x0, y0, cols, rows, gap, litFn, rLit = 3.6, rOff = 1.4) => {
    const off = [];
    const on = [];
    const hot = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = x0 + c * gap;
        const y = y0 + r * gap;
        const s = litFn(c, r);
        if (s === 2) hot.push(dotPath(x, y, rLit + 0.4));
        else if (s === 1) on.push(dotPath(x, y, rLit));
        else off.push(dotPath(x, y, rOff));
      }
    }
    return (
      `<path d="${off.join('')}" fill="${C.bone}" fill-opacity=".17"/>` +
      `<path d="${on.join('')}" fill="${C.bone}" fill-opacity=".92"/>` +
      `<path d="${hot.join('')}" fill="${C.ember}"/>`
    );
  };

  /* W1 — dot clock */
  o += widget(140, 150, 340, 340);
  o += grid(170, 180, 15, 15, 20, (c, r) => {
    const dx = c - 7;
    const dy = r - 7;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (dx === 0 && dy <= 0 && dy >= -4) return 2;
    if (dx === dy && dx > 0 && dx <= 4) return 2;
    if (Math.abs(d - 6.4) < 0.6) return 1;
    return 0;
  });

  /* W2 — bars */
  const heights = [4, 7, 5, 9, 12, 8, 6, 10, 13, 9, 7, 11, 8, 5, 12];
  o += widget(520, 150, 340, 340);
  o += grid(550, 180, 15, 15, 20, (c, r) => {
    const lit = 14 - r < heights[c];
    if (!lit) return 0;
    return c === 8 ? 2 : 1;
  });

  /* W3 — wave */
  o += widget(900, 150, 560, 340);
  o += grid(920, 180, 27, 15, 20, (c, r) => {
    const wr = Math.round(7 + Math.sin(c * 0.5) * 5);
    if (r === wr) return 2;
    if (Math.abs(r - wr) === 1) return 1;
    return 0;
  });

  /* W4 — text-like rows */
  const lens = [28, 22, 31, 14, 26, 0, 19, 30, 11, 24, 17];
  o += widget(140, 530, 720, 320);
  o += grid(160, 590, 35, 11, 20, (c, r) => {
    if (c >= lens[r]) return 0;
    return r === 3 ? 2 : 1;
  }, 3, 1.2);

  /* W5 — ember disc */
  o += widget(900, 530, 560, 320);
  o += grid(924, 556, 33, 17, 16, (c, r) => {
    const dx = c - 16;
    const dy = r - 8;
    return Math.sqrt(dx * dx + dy * dy) < 6.6 ? 2 : 0;
  }, 4.2, 1.3);

  return o;
}

/* L03 — Dither: 1-bit Bayer-dithered sphere */
function artDither(w, h) {
  const s = 16;
  const cols = Math.floor(w / s);
  const rows = Math.floor(h / s);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const cx = cols * 0.5;
  const cy = rows * 0.5;
  const R = rows * 0.34;
  const Lx = -0.5;
  const Ly = -0.6;
  const Lz = 0.62;
  const d = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = (c - cx) / R;
      const dy = (r - cy) / R;
      const d2 = dx * dx + dy * dy;
      let lum;
      if (d2 < 1) {
        const z = Math.sqrt(1 - d2);
        const l = Math.max(0, dx * Lx + dy * Ly + z * Lz);
        lum = 0.1 + 0.9 * Math.pow(l, 0.9);
      } else {
        const dist = Math.sqrt(d2);
        lum = 0.16 * Math.max(0, 1 - (dist - 1) / 1.8) + 0.05 * (1 - r / rows);
      }
      const th = (bayer[(r % 4) * 4 + (c % 4)] + 0.5) / 16;
      if (lum > th) d.push(`M${c * s} ${r * s}h${s}v${s}h${-s}z`);
    }
  }
  return (
    `<path d="${d.join('')}" fill="${C.bone}"/>` +
    circ(cx * s, cy * s, R * s + 22, { stroke: C.ember, sw: 3, op: 0.95 }) +
    `<ellipse cx="${r2(cx * s)}" cy="${r2(cy * s)}" rx="${r2(R * s * 1.75)}" ry="${r2(R * s * 0.42)}" fill="none" stroke="${C.ember}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 12"/>`
  );
}

/* L04 — Liquid: sine-displaced slices with an ember bleed */
function artLiquid(w, h) {
  const N = 44;
  const sh = h / N;
  let o = '';
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const dx = Math.sin(i * 0.26) * 150 + Math.sin(i * 0.09 + 1) * 210;
    const band = Math.exp(-Math.pow((t - 0.5) / 0.2, 2));
    const x = 260 + dx;
    const ww = 1080 - band * 220;
    const y = i * sh;
    if (band > 0.25) o += rect(x + 12, y, ww, sh - 4, { fill: C.ember, fo: 0.55 * band });
    if (band > 0.3) {
      o += rect(x, y, ww, sh - 4, { fill: C.bone, fo: 0.55 + 0.45 * band });
    } else {
      o += rect(x, y, ww, sh - 4, {
        fill: i % 7 === 0 ? C.ember : C.graphite,
        fo: i % 7 === 0 ? 0.9 : 1,
        stroke: C.hairline,
        sw: 1.5,
      });
    }
  }
  return o;
}

/* L05 — Halftone: angled dot lattice, bone → ember core */
function artHalftone(w, h) {
  const sp = 26;
  const ang = Math.PI / 6;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const c1 = { x: w * 0.62, y: h * 0.46, R: 470 };
  const c2 = { x: w * 0.25, y: h * 0.7, R: 260 };
  const buckets = makeBuckets(6);
  const hot = [];
  for (let j = -42; j <= 42; j++) {
    for (let i = -42; i <= 42; i++) {
      const px = i * sp;
      const py = j * sp;
      const x = w / 2 + px * ca - py * sa;
      const y = h / 2 + px * sa + py * ca;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const f1 = clamp(1 - Math.hypot(x - c1.x, y - c1.y) / c1.R, 0, 1);
      const f2 = clamp(1 - Math.hypot(x - c2.x, y - c2.y) / c2.R, 0, 1);
      const v = Math.pow(Math.max(f1, f2), 0.9);
      const r = sp * 0.55 * Math.sqrt(v);
      if (r < 0.9) continue;
      if (v > 0.82) hot.push(dotPath(x, y, r));
      else buckets[Math.min(5, Math.floor(v * 6))].push(dotPath(x, y, r));
    }
  }
  return (
    flushBuckets(buckets, C.bone, 0.3, 0.95) +
    `<path d="${hot.join('')}" fill="${C.ember}"/>` +
    circ(c1.x, c1.y, 520, { stroke: C.ember, sw: 2, op: 0.55, dash: '6 14' })
  );
}

/* L06 — Titanium: brushed metal ID card with a specular sweep */
function artTitanium(w, h, rand) {
  const cw = 600;
  const ch = 820;
  const x = (w - cw) / 2;
  const y = (h - ch) / 2 + 10;
  let o = `<defs>
    <linearGradient id="ti" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.lift}"/><stop offset=".45" stop-color="#2A2A31"/>
      <stop offset=".55" stop-color="#3A3A42"/><stop offset="1" stop-color="${C.graphite}"/>
    </linearGradient>
    <linearGradient id="sp" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(25 .5 .5)">
      <stop offset=".3" stop-color="${C.bone}" stop-opacity="0"/>
      <stop offset=".5" stop-color="${C.bone}" stop-opacity=".24"/>
      <stop offset=".7" stop-color="${C.bone}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="card"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="36"/></clipPath>
  </defs>`;
  o += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="36" fill="url(#ti)" stroke="${C.bone}" stroke-opacity=".35" stroke-width="2"/>`;

  let brushed = '';
  for (let i = 0; i < 170; i++) {
    const yy = y + rand() * ch;
    const x1 = x + rand() * cw * 0.5;
    const x2 = x1 + 120 + rand() * cw * 0.7;
    brushed += line(x1, yy, x2, yy, C.bone, 1, 0.02 + rand() * 0.06);
  }
  o += `<g clip-path="url(#card)">${brushed}<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="url(#sp)"/></g>`;

  o += rect(x + cw / 2 - 60, y + 34, 120, 16, { fill: C.obsidian, stroke: C.hairline, rx: 8 });

  const mx = x + 130;
  const my = y + 210;
  o += circ(mx, my, 58, { stroke: C.ember, sw: 4 });
  const sy0 = my - 14;
  o += `<path d="M${mx + 22} ${sy0 - 22}H${mx - 8}a18 18 0 0 0 0 36h16a18 18 0 0 1 0 36H${mx - 22}" fill="none" stroke="${C.bone}" stroke-width="5" stroke-linecap="round"/>`;

  o += text(x + 60, y + 400, 'SHASHWAT TRIPATHI', { size: 30, fill: C.bone, weight: 700, spacing: 2 });
  o += text(x + 60, y + 440, 'CSE · AI & ML', { size: 20, fill: C.ash });
  o += text(x + 60, y + 520, 'ID // ST-2026-AIML', { size: 20, fill: C.ember });
  o += text(x + 60, y + 556, 'STATUS: BUILDING', { size: 20, fill: C.ash });
  let bars = '';
  for (let i = 0; i < 46; i++) {
    bars += rect(x + 60 + i * 10.5, y + ch - 130, 4 + (i % 3 === 0 ? 3 : 0), 56, {
      fill: C.bone,
      fo: 0.55 + (i % 2) * 0.2,
    });
  }
  o += bars;
  return o;
}

/* PORTRAIT — abstract high-contrast studio portrait (4:5) */
function artPortrait(w, h) {
  const cx = w / 2;
  let o = `<defs>
    <radialGradient id="glow" cx="50%" cy="38%" r="55%">
      <stop offset="0" stop-color="${C.rust}" stop-opacity=".55"/><stop offset="1" stop-color="${C.obsidian}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="skin" cx="36%" cy="30%" r="80%">
      <stop offset="0" stop-color="${C.bone}"/><stop offset=".45" stop-color="#9A9AA2"/><stop offset="1" stop-color="#17171B"/>
    </radialGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#34343B"/><stop offset=".55" stop-color="#16161A"/><stop offset="1" stop-color="${C.obsidian}"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.ember}"/><stop offset="1" stop-color="${C.ember}" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
  o += `<rect width="${w}" height="${h}" fill="url(#glow)"/>`;
  o += circ(cx, 640, 440, { stroke: C.bone, op: 0.14, sw: 2 });
  o += `<path d="M${cx - 440} 640A440 440 0 0 1 ${cx} 200" fill="none" stroke="${C.ember}" stroke-width="4"/>`;

  /* shoulders + neck */
  o += `<path d="M110 ${h}C140 1130 380 1030 ${cx} 1030C820 1030 1060 1130 1090 ${h}Z" fill="url(#cloth)" stroke="${C.bone}" stroke-opacity=".18" stroke-width="2"/>`;
  o += `<path d="M520 880L520 1040C560 1090 640 1090 680 1040L680 880Z" fill="#202026"/>`;
  o += `<path d="M470 1040L${cx} 1180L730 1040" fill="none" stroke="${C.bone}" stroke-opacity=".25" stroke-width="3"/>`;
  o += circ(cx, 1300, 14, { fill: C.ember });

  /* head */
  o += `<ellipse cx="${cx}" cy="640" rx="190" ry="250" fill="url(#skin)"/>`;
  o += `<ellipse cx="${cx + 40}" cy="760" rx="150" ry="120" fill="${C.obsidian}" fill-opacity=".35"/>`;
  o += `<ellipse cx="535" cy="650" rx="60" ry="130" fill="${C.bone}" fill-opacity=".16"/>`;
  o += `<path d="M410 610C400 400 500 372 610 372C740 372 800 450 790 610C770 530 700 488 600 488C500 488 435 535 410 610Z" fill="#0D0D10" stroke="${C.bone}" stroke-opacity=".2" stroke-width="2"/>`;

  /* ember rim light */
  o += `<path d="M792 600C806 730 760 850 672 905" fill="none" stroke="url(#rim)" stroke-width="7" stroke-linecap="round"/>`;
  return o;
}

/* ═══════════════════════════ REGISTRY ═══════════════════════════ */
const SPECS = {
  iste: { draw: artIste, grid: true, w: 1600, h: 1000, caption: 'TCET-ISTE // CHAPTER PLATFORM', index: '001' },
  heisenbug: { draw: artHeisenbug, grid: false, w: 1600, h: 1000, caption: 'HEISENBUG AI // UNCERTAINTY → CLEAN CODE', index: '002' },
  watertank: { draw: artWatertank, grid: true, w: 1600, h: 1000, caption: 'OVERHEAD TANK // STATICS & LOADS', index: '003' },
  acstem: { draw: artAcstem, grid: true, w: 1600, h: 1000, caption: 'AC-STEM 9.0 // CERTIFICATE PIPELINE', index: '004' },
  voice: { draw: artVoice, grid: true, w: 1600, h: 1000, caption: 'LAB // VOICE-FIRST PROTOTYPE', index: 'L01' },
  nothing: { draw: artNothing, grid: false, w: 1600, h: 1000, caption: 'LAB // DOT-MATRIX WIDGETS', index: 'L02' },
  dither: { draw: artDither, grid: false, w: 1600, h: 1000, caption: 'LAB // 1-BIT DITHER ENGINE', index: 'L03' },
  liquid: { draw: artLiquid, grid: false, w: 1600, h: 1000, caption: 'LAB // LIQUID DISPLACEMENT', index: 'L04' },
  halftone: { draw: artHalftone, grid: false, w: 1600, h: 1000, caption: 'LAB // DUOTONE HALFTONE', index: 'L05' },
  titanium: { draw: artTitanium, grid: true, w: 1600, h: 1000, caption: 'LAB // TITANIUM SPECULAR ID', index: 'L06' },
  portrait: { draw: artPortrait, grid: false, w: 1200, h: 1500, caption: 'ST-2026 // STUDIO PORTRAIT', index: 'PORTRAIT' },
};

export const ART_VARIANTS = Object.keys(SPECS);

export function getArtAspect(variant) {
  const s = SPECS[variant] || SPECS.iste;
  return s.w / s.h;
}

const cache = new Map();

/**
 * Returns a data-URI SVG for a variant.
 * options.scale multiplies the intrinsic pixel size (viewBox keeps it crisp).
 */
export function generateArt(variant = 'iste', options = {}) {
  const spec = SPECS[variant] || SPECS.iste;
  const key = `${variant in SPECS ? variant : 'iste'}|${options.scale || 1}`;
  if (cache.has(key)) return cache.get(key);

  const { w, h } = spec;
  const scale = options.scale || 1;
  const rand = mulberry32(hashString(variant));

  let body = `<rect width="${w}" height="${h}" fill="${C.obsidian}"/>`;
  if (spec.grid) {
    const step = 80;
    body += `<defs><pattern id="g" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step} 0H0V${step}" fill="none" stroke="${C.hairline}" stroke-width="1"/></pattern></defs>`;
    body += `<rect width="${w}" height="${h}" fill="url(#g)" opacity=".55"/>`;
  }
  body += spec.draw(w, h, rand);
  body += chrome(w, h, spec.caption, spec.index);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  cache.set(key, uri);
  return uri;
}

/** project / lab experiment → real coverUrl if set, otherwise procedural art */
export function getCoverSrc(entry, options) {
  if (entry && entry.coverUrl) return entry.coverUrl;
  return generateArt((entry && entry.artVariant) || 'iste', options);
}

/** portrait → real URL if provided, otherwise procedural portrait */
export function getPortraitSrc(url, options) {
  return url || generateArt('portrait', options);
}

/** Canvas-ready image loader (sets crossOrigin for remote URLs only) */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    if (!/^data:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${String(src).slice(0, 64)}`));
    img.src = src;
  });
}