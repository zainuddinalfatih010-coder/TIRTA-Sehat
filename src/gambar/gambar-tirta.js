// TIRTA pictures: a planet laid out from the user's own land sizes, and columns cut to their litres.
// Everything is drawn on a 2D canvas from ready-made pictures. No live 3D, no library, works offline.
const FRAME_W = 2200, FRAME_H = 1276;          // the size the pictures were made at
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const int16 = s => { const b = bytes(s); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Planet {
  // geo: planet.json, ring: ring.json, balls: six pictures, strip: the unrolled water ring
  constructor({ geo, ring, balls, strip, makeCanvas, size = 640 }) {
    this.geo = geo; this.ring = ring.c; this.strip = strip; this.make = makeCanvas;
    const [x0, y0, x1, y1] = geo.box; this.S = size; this.SH = Math.round(size * (y1 - y0) / (x1 - x0));
    this.tex = balls.map(im => { const c = makeCanvas(this.S, this.SH), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, this.S, this.SH); return x.getImageData(0, 0, this.S, this.SH).data; });
    this.grid = int16(geo.grid); this.pts = int16(geo.pts); this.w = geo.w.slice();
    this.base = makeCanvas(this.S, this.SH); this.glow = makeCanvas(this.S, this.SH);
    this.own = new Uint8Array(this.S * this.SH); this.centers = [];
  }
  // make every patch cover its true share of the ball; a surface with no area gets no patch
  balance(shares) {
    const n = this.pts.length / 3, s = this.geo.seeds, D = new Float32Array(n * 6), w = this.w, on = shares.map(v => v > 0);
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = this.pts[3 * i] / 2e4 - s[k][0], b = this.pts[3 * i + 1] / 2e4 - s[k][1], c = this.pts[3 * i + 2] / 2e4 - s[k][2]; D[6 * i + k] = a * a + b * b + c * c; }
    for (let r = 0; r < 900; r++) {
      const count = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < n; i++) { let best = 1e9, q = 0; for (let k = 0; k < 6; k++) if (on[k]) { const v = D[6 * i + k] - w[k]; if (v < best) { best = v; q = k; } } count[q]++; }
      let worst = 0; for (let k = 0; k < 6; k++) if (on[k]) { const e = shares[k] - count[k] / n; w[k] += .3 * e; worst = Math.max(worst, Math.abs(e)); }
      if (worst < .002) break;
    }
    this.on = on;
  }
  paint() {
    const { S, SH, grid, w, on } = this, N = this.geo.n, seeds = this.geo.seeds, x = this.base.getContext('2d'), img = x.createImageData(S, SH), out = img.data;
    const gap = []; for (let i = 0; i < 6; i++) { gap[i] = []; for (let j = 0; j < 6; j++) gap[i][j] = 2 * Math.hypot(...seeds[i].map((v, k) => v - seeds[j][k])) || 1; }
    const edge = new Float32Array(S * SH), sx = Array(6).fill(0), sy = Array(6).fill(0), sn = Array(6).fill(0);
    for (let j = 0; j < SH; j++) {
      const gy = j / (SH - 1) * (N - 1), j0 = Math.min(N - 2, gy | 0), fy = gy - j0;
      for (let i = 0; i < S; i++) {
        const gx = i / (S - 1) * (N - 1), i0 = Math.min(N - 2, gx | 0), fx = gx - i0, a = 3 * (j0 * N + i0), b = a + 3 * N;
        const at = k => ((grid[a + k] * (1 - fx) + grid[a + 3 + k] * fx) * (1 - fy) + (grid[b + k] * (1 - fx) + grid[b + 3 + k] * fx) * fy) / 2e4;
        const X = at(0), Y = at(1), Z = at(2), p = j * S + i;
        let m = 1e9, m2 = 1e9, q = 0, q2 = 0;
        for (let k = 0; k < 6; k++) { if (!on[k]) continue; const s = seeds[k], v = (X - s[0]) ** 2 + (Y - s[1]) ** 2 + (Z - s[2]) ** 2 - w[k]; if (v < m) { m2 = m; q2 = q; m = v; q = k; } else if (v < m2) { m2 = v; q2 = k; } }
        let e = m2 > 1e8 ? 1 : (m2 - m) / gap[q][q2];
        // grass, soil and pebbles have a ragged edge, taken from their own picture
        const rough = k => k === 2 ? .045 : k === 3 ? .02 : k === 4 ? .022 : 0;
        if (e < .06) { const l = k => (this.tex[k][4 * p + 1] / 255 - .4), sh = l(q) * rough(q) - l(q2) * rough(q2) - (rough(q2) - rough(q)) * .12; e += sh; if (e < 0) { const t = q; q = q2; q2 = t; e = -e; } }
        // at the rim a thin sliver would leave a notch, so the taller neighbour fills it
        if (e < .14 && m2 < 1e8 && this.tex[q][4 * p + 3] < 200 && this.tex[q2][4 * p + 3] > this.tex[q][4 * p + 3]) { q = q2; e = .2; }
        edge[p] = e; this.own[p] = q; const t = this.tex[q], o = 4 * p;
        out[o] = t[o]; out[o + 1] = t[o + 1]; out[o + 2] = t[o + 2]; out[o + 3] = t[o + 3];
        if (t[o + 3] > 200) { sx[q] += i; sy[q] += j; sn[q]++; }
      }
    }
    // a dark seam and a soft rounded shoulder where two surfaces meet
    const un = 640 / S;
    for (let j = 1; j < SH - 1; j++) for (let i = 1; i < S - 1; i++) {
      const p = j * S + i, e = edge[p]; if (e > .075) continue; const o = 4 * p; if (!out[o + 3]) continue;
      const ax = (edge[p + 1] - edge[p - 1]) / un, ay = (edge[p + S] - edge[p - S]) / un, len = Math.hypot(ax, ay) || 1, lit = (ax * .55 + ay * .83) / len, near = 1 - smooth(0, .07, e), soft = this.own[p] === 2 ? .35 : 1;
      const shade = 1 + lit * .42 * near * near * soft, seam = smooth(.002, .011, e) * .78 + .22;
      out[o] = Math.min(255, out[o] * shade * seam + 10 * (1 - seam)); out[o + 1] = Math.min(255, out[o + 1] * shade * seam + 34 * (1 - seam)); out[o + 2] = Math.min(255, out[o + 2] * shade * seam + 32 * (1 - seam));
    }
    x.putImageData(img, 0, 0); this.edge = edge;
    this.centers = sn.map((n, k) => n > 60 ? [sx[k] / n / S, sy[k] / n / SH] : null);
  }
  setLand(areas) { const sum = areas.reduce((a, b) => a + b, 0); this.balance(areas.map(a => a / sum)); this.paint(); }
  // which surface lies under a point of the picture (0..1), or -1
  hit(u, v) { const i = Math.round(u * (this.S - 1)), j = Math.round(v * (this.SH - 1)); if (i < 0 || j < 0 || i >= this.S || j >= this.SH) return -1; const p = j * this.S + i; return this.tex[this.own[p]][4 * p + 3] > 120 ? this.own[p] : -1; }
  select(k) {
    const x = this.glow.getContext('2d'), img = x.createImageData(this.S, this.SH), o = img.data;
    for (let p = 0; p < this.own.length; p++) if (this.own[p] === k) { const a = this.tex[k][4 * p + 3]; if (!a) continue; const e = this.edge[p], line = 1 - smooth(.002, .009, Math.abs(e - .013)); o[4 * p] = 255; o[4 * p + 1] = 240; o[4 * p + 2] = 220; o[4 * p + 3] = Math.max(26, line * 235) * a / 255; }
    x.putImageData(img, 0, 0);
  }
  // cx, cy: middle of the scene; width: how wide the 2200 frame is drawn. share: part of the rain that runs off. mm: rain depth
  draw(x, { cx, cy, width, share, mm, glow = 0, time = 0 }) {
    const s = width / FRAME_W, ox = cx - width / 2, oy = cy - FRAME_H * s / 2, [x0, y0, x1, y1] = this.geo.box;
    this.water(x, ox, oy, s, share, mm, time, true);
    x.drawImage(this.base, ox + x0 * s, oy + y0 * s, (x1 - x0) * s, (y1 - y0) * s);
    if (glow > 0) { x.globalAlpha = glow; x.drawImage(this.glow, ox + x0 * s, oy + y0 * s, (x1 - x0) * s, (y1 - y0) * s); x.globalAlpha = 1; }
    this.water(x, ox, oy, s, share, mm, time, false);
  }
  // ring length = share of the rain that runs off, ring thickness = rain depth, dots = the rest of the rain
  water(x, ox, oy, s, share, mm, time, back) {
    const C = this.ring, n = C.length, end = share * n, thick = Math.sqrt(mm / 50), at = a => { const i = ((a % n) + n) % n, i0 = i | 0, f = i - i0, p = C[i0], q = C[(i0 + 1) % n]; return p.map((v, k) => v * (1 - f) + q[k] * f); };
    const dots = 40; x.fillStyle = 'rgba(190,240,233,.85)';
    for (let i = Math.ceil(share * dots) + 1; i < dots; i++) { const p = at(i / dots * n); if ((p[6] > 110.5) !== back) continue; x.beginPath(); x.arc(ox + p[0] * s, oy + p[1] * s, 7 * s * (120 / p[6]) * Math.min(1, thick + .3), 0, 7); x.fill(); }
    if (mm <= 0 || share <= 0) return;
    const fine = .5, len = this.strip.width / n; x.save();
    const seg = 1600 * 2 / n;                       // rough length of one step, in frame units
    for (let a = 0, step; a < end; a += step) {
      step = Math.min(a, end - a) < 6 ? .12 : fine;
      const p = at(a); if ((p[6] > 110.5) !== back) continue;
      const half = (p[5] - p[4]) / 2, cap = half * thick * 1.7 / seg, r = Math.min(1, Math.min(a, end - a) / cap), tp = Math.sqrt(Math.max(0, 1 - (1 - r) ** 2));
      const k = thick * tp * (1 + .045 * Math.sin(a * .24 - time * 1.7)); if (k < .02) continue;
      const q = at(a + step), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = p[2] / 100, ny = p[3] / 100, mid = (p[4] + p[5]) / 2;
      x.save(); x.transform(dx / L * s, dy / L * s, nx * s, ny * s, ox + p[0] * s, oy + p[1] * s);
      const wide = L * 1.35 + 1.5; x.drawImage(this.strip, a * len % this.strip.width, 0, Math.min(len * step * 1.35 + .5, this.strip.width - a * len % this.strip.width), this.strip.height, -.4, mid * .15 - half * k + (mid - mid * .15) * k, wide, half * 2 * k); x.restore();
    }
    x.restore();
  }
}

// One column: the tall picture is cut to the wanted height and the matching top is laid over the cut.
// mt, mc: {w,h,base} of the tall picture and of its top. height and capHeight in picture units
export function column(x, tall, cap, soft, mt, mc, { cx, floor, height, capHeight, scale }) {
  const lift = Math.max(0, height - capHeight), w = mt.w * scale;
  if (lift > 0) { const cut = Math.max(0, mt.base - lift - capHeight * .84); x.drawImage(tall, 0, cut, mt.w, mt.h - cut, cx - w / 2, floor - (mt.base - cut) * scale, w, (mt.h - cut) * scale); }
  const ch = lift > 0 ? mc.base + 4 : mc.h;
  x.drawImage(lift > 4 ? soft : cap, 0, 0, mc.w, ch, cx - mc.w * scale / 2, floor - (lift + mc.base) * scale, mc.w * scale, ch * scale);
  return (lift + mc.base) * scale;
}
// the top fades out downwards, so its colour runs into the column below it
export function fadeCap(cap, mc, capHeight, makeCanvas) {
  const c = makeCanvas(mc.w, mc.h), x = c.getContext('2d'); x.drawImage(cap, 0, 0, mc.w, mc.h); x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, mc.base - capHeight * .8, 0, mc.base - capHeight * .1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, mc.w, mc.h); return c;
}
