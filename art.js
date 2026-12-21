/* 聖誕樹手繪風繪圖引擎：所有圖案都用程式畫出粗糙邊緣、平塗色塊與筆刷紋理
   場景座標固定 1080 × 1920（直式 9:16），螢幕顯示與下載共用同一套畫法
   © 2026 @dot_new. All rights reserved. 未經同意請勿複製、轉載或改作。 */
(function (global) {
  'use strict';
  const W = 1080, H = 1920, CX = 540, TAU = Math.PI * 2;

  // ---------- 亂數（固定種子，讓同一棵樹每次畫出來都一樣） ----------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  // ---------- 幾何 ----------
  function orient(p) {
    let a = 0;
    for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
    return a < 0 ? p.slice().reverse() : p;
  }
  function ellipse(cx, cy, rx, ry, rot, fn) {
    const n = Math.max(20, Math.round((rx + ry) * 0.4));
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), out = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU, k = fn ? fn(t) : 1;
      const x = Math.cos(t) * rx * k, y = Math.sin(t) * ry * k;
      out.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    return orient(out);
  }
  const circle = (cx, cy, r) => ellipse(cx, cy, r, r);
  function rect(x, y, w, h) { return orient([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
  function roundRect(x, y, w, h, r) {
    const out = [], corners = [[x + w - r, y + r, -0.25], [x + w - r, y + h - r, 0], [x + r, y + h - r, 0.25], [x + r, y + r, 0.5]];
    corners.forEach(([cx, cy, a0]) => { for (let i = 0; i <= 6; i++) { const a = (a0 + i / 24) * TAU; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } });
    return orient(out);
  }
  function quad(p0, p1, p2, n) {
    n = n || 16;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
    }
    return out;
  }
  function move(p, dx, dy) { return p.map(q => [q[0] + dx, q[1] + dy]); }
  function scaleAt(p, cx, cy, k) { return p.map(q => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]); }
  function bbox(p) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    p.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function inPoly(x, y, p) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (((p[i][1] > y) !== (p[j][1] > y)) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
  }
  function scan(polys, y) {
    let lo = Infinity, hi = -Infinity;
    polys.forEach(p => {
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[i], b = p[j];
        if ((a[1] > y) !== (b[1] > y)) {
          const x = a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
          lo = Math.min(lo, x); hi = Math.max(hi, x);
        }
      }
    });
    return lo < hi ? [lo, hi] : null;
  }
  function resample(p, step) {
    const out = [];
    let carry = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!seg) continue;
      let d = carry;
      while (d < seg) { const t = d / seg; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); d += step; }
      carry = d - seg;
    }
    return out.length > 2 ? out : p;
  }
  // 讓邊緣有手繪的起伏和乾筆刷的毛邊
  function roughen(p, seed, wob, bristle, step) {
    const r = rng(seed), q = resample(p, step || 5), n = q.length, waves = [];
    [2, 3, 5, 8, 13].forEach(k => waves.push([k, r() * TAU, (0.4 + r() * 0.6) / Math.sqrt(k)]));
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = q[(i - 1 + n) % n], b = q[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const len = Math.hypot(nx, ny) || 1;
      nx /= len; ny /= len;
      let d = 0;
      for (const [k, ph, amp] of waves) d += Math.sin(TAU * k * (i / n) + ph) * amp;
      d = d * wob + (r() - 0.5) * 2 * bristle;
      out[i] = [q[i][0] + nx * d, q[i][1] + ny * d];
    }
    return out;
  }

  // ---------- 上色 ----------
  function addPoly(ctx, p) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); }
  function rough(p, seed, o) {
    o = o || {};
    const b = bbox(p), size = Math.max(b.w, b.h);
    return roughen(p, seed, o.wob != null ? o.wob : Math.min(9, 1.2 + size * 0.012), o.bristle != null ? o.bristle : 1.5, o.step || 4.5);
  }
  // 填一組形狀（同色、聯集），可加筆刷紋理；回傳粗糙後的形狀，方便之後裁切
  function paint(ctx, shapes, color, seed, o) {
    o = o || {};
    if (!Array.isArray(shapes[0][0])) shapes = [shapes];
    const rs = shapes.map((s, i) => rough(s, seed + i * 7919, o));
    ctx.fillStyle = color;
    ctx.beginPath();
    rs.forEach(r => addPoly(ctx, r));
    ctx.fill('nonzero');
    if (o.tex !== false) texture(ctx, rs, seed + 31, o.tex || {});
    return rs;
  }
  function clipTo(ctx, rs) { ctx.beginPath(); rs.forEach(r => addPoly(ctx, r)); ctx.clip('nonzero'); }
  // 筆刷：沿線蓋很多小圓點，一次填色，邊緣自然毛糙
  function dabs(ctx, line, width, r, taper) {
    if (!line || !line.length) return;
    const step = Math.max(1.2, width * 0.26);
    let total = 0;
    for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    let walked = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 0; d < seg; d += step) {
        const t = d / seg, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        const f = taper ? taper((walked + d) / (total || 1)) : 1;
        const rad = (width / 2) * f * (0.88 + r() * 0.24);
        if (rad <= 0.2) continue;
        const jx = (r() - 0.5) * width * 0.1, jy = (r() - 0.5) * width * 0.1;
        ctx.moveTo(x + jx + rad, y + jy);
        ctx.arc(x + jx, y + jy, rad, 0, TAU);
      }
      walked += seg;
    }
    const e = line[line.length - 1], rad = (width / 2) * (taper ? taper(1) : 1);
    if (rad > 0.2) { ctx.moveTo(e[0] + rad, e[1]); ctx.arc(e[0], e[1], rad, 0, TAU); }
  }
  function brush(ctx, line, width, color, seed, o) {
    o = o || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    dabs(ctx, line, width, rng(seed), o.taper);
    ctx.fill('nonzero');
    ctx.restore();
  }
  function texture(ctx, rs, seed, o) {
    const r = rng(seed), b = bbox([].concat.apply([], rs));
    const size = Math.max(b.w, b.h);
    if (size < 30) return;
    const n = o.n != null ? o.n : Math.round(4 + size / 60);
    const ang = o.angle != null ? o.angle : -1.25;
    ctx.save();
    clipTo(ctx, o.clip || rs);
    ctx.globalAlpha = (o.alpha != null ? o.alpha : 0.14) * (o.color ? 1 : 0.6);
    ctx.fillStyle = o.color || 'rgba(0,0,0,1)';
    if (!o.color) ctx.globalCompositeOperation = 'multiply';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = b.x + r() * b.w, y = b.y + r() * b.h, a = ang + (r() - 0.5) * 0.5, L = size * (0.25 + r() * 0.6);
      const p0 = [x - Math.cos(a) * L / 2, y - Math.sin(a) * L / 2], p2 = [x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2];
      const bend = (r() - 0.5) * L * 0.25, p1 = [x - Math.sin(a) * bend, y + Math.cos(a) * bend];
      dabs(ctx, quad(p0, p1, p2, 12), Math.max(4, size * (0.02 + r() * 0.03)), r);
    }
    ctx.fill('nonzero');
    ctx.restore();
  }
  function dot(ctx, x, y, r, color, seed) { paint(ctx, ellipse(x, y, r, r), color, seed, { tex: false, wob: r * 0.08, bristle: Math.min(1.1, r * 0.12), step: 2.5 }); }
  function line(ctx, pts, width, color, seed, o) { brush(ctx, pts, width, color, seed, o); }

  // ---------- 調色盤 ----------
  const C = {
    ink: '#1f1a17', snow: '#fbf7ee', snowShade: '#dde5ef', cream: '#fff6e2',
    red: '#e2473b', redDark: '#b9352c', pink: '#f38fc4', pinkLight: '#f8bdd8', yellow: '#f6c945', yellowLight: '#ffe58a',
    blue: '#3e7fd4', blueLight: '#9fcaf0', green: '#3f9a55', greenDark: '#2b6e42', mint: '#9fd8b5', lime: '#c6dd6e',
    brown: '#9c5b34', brownDark: '#6e3b1f', caramel: '#c0652e', orange: '#f39a3a', purple: '#8a6cc8', white: '#fffaf0'
  };
  // Y2K、可愛風的粉彩色（新的糖果和吊飾用）
  const Y = { pink: '#ff9fcf', bubble: '#ff7eb6', lilac: '#c7a6f2', baby: '#9fd3f7', mint: '#97e0c2', butter: '#ffe07a', peach: '#ffb98f', gold: '#f2c14e', goldDark: '#c9952f' };
  const BGS = {
    green: { name: '聖誕綠', color: '#2f7a3e', ink: '#fff3d6', dots: '#fff6e3', tree: ['#a7d36a', '#7fc06a', '#d2e47a'] },
    red: { name: '番茄紅', color: '#d4483c', ink: '#fff3d6', dots: '#fff6e3', tree: ['#c7e07a', '#9dd06a', '#e8f0a0'] },
    blue: { name: '夜空藍', color: '#2e72c4', ink: '#fff3d6', dots: '#fff6e3', tree: ['#47a85e', '#6cc07a', '#2f8a4e'] },
    pink: { name: '草莓粉', color: '#f07fbe', ink: '#fffaf0', dots: '#fffaf0', tree: ['#3f9a55', '#5fb36a', '#2b7a46'] },
    purple: { name: '葡萄紫', color: '#7f64bd', ink: '#fff3d6', dots: '#fff6e3', tree: ['#4fae68', '#7cc47f', '#33885a'] },
    sky: { name: '天空藍', color: '#9ccbf1', ink: '#c93a30', dots: '#ffffff', tree: ['#3f9a55', '#5fb36a', '#2b7a46'] },
    night: { name: '深夜黑', color: '#262321', ink: '#fff3d6', dots: '#fff6e3', tree: ['#3f9a55', '#5fb36a', '#2f7d4a'] },
    cream: { name: '奶油白', color: '#f6eedc', ink: '#c93a30', dots: '#c9d9ea', tree: ['#3f9a55', '#5fb36a', '#2b7a46'] }
  };

  // ---------- 顏色：任何背景色都配得出好看的字色、雪點、樹的綠 ----------
  function hexRgb(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h || ''));
    const n = m ? parseInt(m[1], 16) : 0x2f7a3e;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2)).join(''); }
  function rgbHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function luminance(r, g, b) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function solidPalette(hex) {
    const [r, g, b] = hexRgb(hex), [h, s, l] = rgbHsl(r, g, b), lum = luminance(r, g, b), light = lum > 0.42;
    let tree;
    if (s > 0.18 && h >= 70 && h <= 175) tree = l < 0.5 ? ['#a7d36a', '#7fc06a', '#d2e47a'] : ['#2b7a46', '#3f9a55', '#1f6a3c'];
    else if (s > 0.35 && (h < 25 || h > 330)) tree = ['#c7e07a', '#9dd06a', '#e8f0a0'];
    else if (lum < 0.05) tree = ['#47a85e', '#5fb36a', '#2f8a4e'];
    else tree = ['#3f9a55', '#5fb36a', '#2b7a46'];
    return { color: rgbHex(r, g, b), ink: light ? '#c93a30' : '#fff3d6', dots: lum > 0.72 ? '#c9d9ea' : light ? '#ffffff' : '#fff6e3', tree: tree, ground: 'snow' };
  }
  const SCENES = {};   // 背景場景，由 scenes.js 加進來
  const GROUNDS = {
    snow: { back: '#e4ebf4', front: '#fbf7ee', drift: '#e3eaf3', ink: '#4a3426', sub: '#7a6455' }
  };
  function paletteOf(tree, o) {
    if (tree.bg === 'photo') return solidPalette((o && o.photoAvg) || tree.color);
    const sc = SCENES[tree.bg];
    return sc ? sc.palette : solidPalette(tree.color);
  }

  // ---------- 臉（點點眼睛＋圓鼻子） ----------
  function face(ctx, x, y, s, style, seed, nose) {
    if (style === 'none') return;
    const eyeY = y, gap = 34 * s;
    if (style === 'sleepy') {
      [-1, 1].forEach((d, i) => line(ctx, quad([x + d * gap - 12 * s, eyeY - 2 * s], [x + d * gap, eyeY + 10 * s], [x + d * gap + 12 * s, eyeY - 2 * s], 8), 6 * s, C.ink, seed + i));
    } else {
      dot(ctx, x - gap, eyeY, 9 * s, C.ink, seed + 1);
      dot(ctx, x + gap, eyeY, 9 * s, C.ink, seed + 2);
    }
    dot(ctx, x, eyeY + 26 * s, 18 * s, nose || C.red, seed + 5);
    line(ctx, quad([x - 16 * s, eyeY + 54 * s], [x, eyeY + 68 * s], [x + 16 * s, eyeY + 54 * s], 8), 6 * s, C.ink, seed + 6);
  }

  // ---------- 基底 ----------
  function pineShape(cx, top, bottom, half, tiers) {
    const right = [[cx, top]];
    for (let i = 0; i < tiers; i++) {
      const y = top + (bottom - top) * (i + 1) / tiers, w = half * (0.5 + 0.5 * (i + 1) / tiers);
      right.push([cx + w, y + 6]);
      if (i < tiers - 1) right.push([cx + w * 0.52, y - 10]);
    }
    const pts = right.slice();
    const yb = bottom + 6, wl = right[right.length - 1][0] - cx;
    for (let x = wl - 40; x > -wl + 40; x -= 70) pts.push([cx + x, yb + 12 * Math.sin(x / 26)]);
    for (let i = right.length - 1; i >= 1; i--) pts.push([2 * cx - right[i][0], right[i][1]]);
    return orient(pts);
  }
  function trunk(ctx, x, y0, w, seed, color) { paint(ctx, rect(x - w / 2, y0, w, 1545 - y0), color || '#8a4a28', seed, { tex: { alpha: 0.18, angle: 1.57 } }); }

  const SNOW_S = 0.8;   // 雪人的大小
  const BASES = {
    pine: {
      name: '松樹',
      shapes: () => [pineShape(CX, 470, 1400, 410, 4)],
      top: [CX, 470], faces: [[CX, 1010, 1.1]],
      garland: [[600, 612], [790, 820], [1060, 1090], [1270, 1300]], lights: [[660, 672], [905, 925], [1150, 1170], [1370, 1380]],
      draw(ctx, bg, seed) {
        trunk(ctx, CX, 1360, 110, seed + 1);
        paint(ctx, this.shapes(), bg.tree[0], seed + 2, { tex: { alpha: 0.16, angle: -0.9, n: 14 } });
      }
    },
    round: {
      name: '圓圓樹',
      shapes: () => [circle(CX, 615, 150), circle(CX, 870, 205), circle(CX, 1175, 255)],
      top: [CX, 462], faces: [[CX, 1105, 1.1]],
      garland: [[560, 572], [760, 785], [1020, 1045], [1280, 1300]], lights: [[640, 655], [900, 920], [1150, 1170], [1350, 1360]],
      draw(ctx, bg, seed) {
        trunk(ctx, CX, 1380, 100, seed + 1);
        paint(ctx, this.shapes(), bg.tree[1], seed + 2, { tex: { alpha: 0.2, angle: -1.1, n: 18 } });
      }
    },
    icecream: {
      name: '甜筒',
      shapes: () => [ellipse(CX, 1012, 242, 226, 0, t => 1 + (Math.sin(t) > 0.2 ? 0.05 * Math.abs(Math.sin(t * 5)) : 0)), circle(CX, 795, 190), circle(CX, 612, 150), orient([[CX - 178, 1115], [CX + 178, 1115], [CX + 14, 1505], [CX - 14, 1505]])],
      top: [CX, 462], faces: [[CX, 785, 0.92]],
      garland: [[548, 558], [868, 880], [1095, 1110]], lights: [[640, 652], [985, 1000]],
      draw(ctx, bg, seed) {
        const s = this.shapes();
        const cone = paint(ctx, s[3], '#e5ae63', seed + 1, { tex: false });
        ctx.save(); clipTo(ctx, cone);
        for (let i = -6; i <= 6; i++) {
          line(ctx, [[CX + i * 62 - 260, 1080], [CX + i * 62 + 160, 1520]], 11, '#b9803d', seed + 10 + i);
          line(ctx, [[CX + i * 62 + 260, 1080], [CX + i * 62 - 160, 1520]], 11, '#b9803d', seed + 40 + i);
        }
        ctx.restore();
        paint(ctx, s[0], '#e5483e', seed + 2, { tex: { alpha: 0.14, color: '#ff8a7a', angle: -0.4 } });
        paint(ctx, s[1], '#fbefd3', seed + 3, { tex: { alpha: 0.12, angle: -0.4 } });
        paint(ctx, s[2], '#9edbbd', seed + 4, { tex: { alpha: 0.14, angle: -0.4 } });
        const r = rng(seed + 9), cols = [C.red, C.yellow, C.blue, C.white];
        for (let i = 0; i < 14; i++) {
          const a = r() * TAU, d = r() * 112, x = CX + Math.cos(a) * d, y = 598 + Math.sin(a) * d * 0.8, an = r() * TAU;
          line(ctx, [[x - Math.cos(an) * 9, y - Math.sin(an) * 9], [x + Math.cos(an) * 9, y + Math.sin(an) * 9]], 8, cols[i % 4], seed + 60 + i);
        }
      }
    },
    canele: {
      name: '可麗露塔',
      items: () => [[CX, 720, 210], [CX - 112, 975, 220], [CX + 112, 975, 220], [CX - 228, 1230, 225], [CX, 1230, 225], [CX + 228, 1230, 225]],
      shapes() { return this.items().map(([x, y, w]) => caneleShape(x, y, w, w * 1.22)); },
      top: [CX, 712], faces: [[CX, 850, 0.62]],
      garland: [[790, 800], [1040, 1050], [1300, 1310]], lights: [[890, 900], [1160, 1170], [1420, 1425]],
      draw(ctx, bg, seed) { this.items().forEach(([x, y, w], i) => drawCanele(ctx, x, y, w, seed + i * 50)); }
    },
    cookie: {
      name: '奶油餅乾塔',
      layers: () => [0, 1, 2, 3, 4, 5, 6].map(i => [CX, 1445 - i * 125, 350 - i * 44, i]),
      shapes() { return this.layers().map(([x, y, rx, i]) => cookieShape(x, y, rx, i)); },
      top: [CX, 660], faces: [[CX, 1058, 0.75]],
      garland: [[700, 700], [940, 940], [1190, 1190], [1440, 1440]], lights: [[815, 815], [1315, 1315]],
      draw(ctx, bg, seed) {
        this.layers().forEach(([x, y, rx, i]) => {
          paint(ctx, cookieShape(x, y + 30, rx, i), '#d38e3c', seed + i * 30, { tex: false });
          const top = paint(ctx, cookieShape(x, y, rx, i), '#f4c46a', seed + i * 30 + 1, { tex: { alpha: 0.12, angle: 0.2 } });
          ctx.save(); clipTo(ctx, top);
          paint(ctx, cookieShape(x, y + 6, rx * 0.55, i), '#f9d888', seed + i * 30 + 2, { tex: false });
          ctx.restore();
          const r = rng(seed + i * 30 + 3);
          for (let k = 0; k < 3 + i; k++) dot(ctx, x + (r() - 0.5) * rx * 1.2, y + (r() - 0.5) * rx * 0.3, 4 + r() * 3, '#fffaf0', seed + i * 30 + 10 + k);
        });
      }
    },
    croissant: {
      name: '可頌塔',
      // 由上到下：[高度, 個數, 可頌寬度, 間距]，外形是一個三角形
      rows: () => [[580, 1, 150, 0], [668, 2, 140, 100], [756, 2, 168, 140], [844, 3, 150, 115], [932, 3, 172, 140], [1020, 4, 160, 122], [1108, 4, 176, 138], [1196, 5, 164, 128], [1284, 5, 180, 140]],
      items() { const out = []; this.rows().forEach(([y, n, w, sp]) => { for (let i = 0; i < n; i++) out.push([CX + (i - (n - 1) / 2) * sp, y, w]); }); return out; },
      core: () => orient([[CX, 604], [CX + 318, 1300], [CX - 318, 1300]]),
      shapes() { return [this.core()].concat(...this.items().map(([x, y, w]) => croissantShapes(x, y, w))); },
      top: [CX, 536], faces: [[CX, 1104, 0.7]],
      garland: [[690, 700], [905, 918], [1130, 1145]], lights: [[780, 790], [1010, 1020], [1260, 1270]],
      draw(ctx, bg, seed) {
        trunk(ctx, CX, 1320, 104, seed + 7);
        paint(ctx, this.core(), '#9d4f1f', seed + 5, { tex: { alpha: 0.18, angle: 1.2 }, wob: 4 });
        this.items().forEach(([x, y, w], i) => drawCroissant(ctx, x, y, w, seed + i * 40));
      }
    },
    pudding: {
      name: '布丁塔',
      items: () => [[CX, 1205, 500, 625, 295], [CX, 962, 380, 470, 248], [CX, 760, 270, 340, 205]],
      shapes() { return this.items().map(([x, t, tw, bw, h]) => puddingShape(x, t, tw, bw, h)); },
      top: [CX, 740], faces: [[CX, 1370, 1]],
      garland: [[800, 810], [1010, 1020], [1260, 1272]], lights: [[880, 890], [1130, 1140], [1400, 1410]],
      draw(ctx, bg, seed) {
        this.items().forEach(([x, t, tw, bw, h], i) => {
          const body = paint(ctx, puddingShape(x, t, tw, bw, h), '#f5c150', seed + i * 40, { tex: { alpha: 0.13, angle: 1.4 } });
          ctx.save(); clipTo(ctx, body);
          brush(ctx, [[x - tw * 0.3, t + h * 0.3], [x - bw * 0.33, t + h * 0.92]], tw * 0.09, '#fde08e', seed + i * 40 + 1, { alpha: 0.9 });
          const cap = [];
          for (let k = 0; k <= 24; k++) { const u = k / 24, xx = x - tw / 2 - 10 + u * (tw + 20); cap.push([xx, t + h * 0.2 + (k % 6 === 3 ? 26 : 0) + 8 * Math.sin(u * 19)]); }
          cap.push([x + tw / 2 + 30, t - 40], [x - tw / 2 - 30, t - 40]);
          paint(ctx, cap, '#9a4b1c', seed + i * 40 + 2, { tex: { alpha: 0.16, color: '#c9682a', angle: 0 } });
          ctx.restore();
        });
      }
    },
    snowman: {
      name: '雪人',
      // 原本的大小畫好，再以腳底為中心縮成 SNOW_S 倍
      raw: () => [circle(CX, 1238, 268), circle(CX, 900, 200), circle(CX, 645, 152)],
      shapes() { return this.raw().map(p => scaleAt(p, CX, 1506, SNOW_S)); },
      top: [CX, 697], topScale: SNOW_S, faces: [[CX, 789, SNOW_S]],
      garland: [[1045, 1061], [1253, 1269]], lights: [[1149, 1161], [1357, 1369]],
      draw(ctx, bg, seed, tree) {
        ctx.save();
        ctx.translate(CX, 1506); ctx.scale(SNOW_S, SNOW_S); ctx.translate(-CX, -1506);
        line(ctx, [[CX - 170, 880], [CX - 330, 760], [CX - 380, 700]], 16, '#7a4a2a', seed + 1);
        line(ctx, [[CX - 300, 738], [CX - 320, 680]], 12, '#7a4a2a', seed + 2);
        line(ctx, [[CX + 170, 880], [CX + 330, 770], [CX + 390, 720]], 16, '#7a4a2a', seed + 3);
        line(ctx, [[CX + 320, 765], [CX + 350, 705]], 12, '#7a4a2a', seed + 4);
        this.raw().forEach((s, i) => {
          const b = paint(ctx, s, '#fffdf7', seed + 10 + i, { tex: false });
          ctx.save(); clipTo(ctx, b);
          const bb = bbox(s), r = bb.w / 2, cx = bb.x + r, cy = bb.y + r;
          ctx.globalAlpha = 0.9;
          paint(ctx, circle(cx - r * 0.22, cy - r * 0.2, r * 1.02), '#dfe7f1', seed + 20 + i, { tex: false });
          ctx.globalAlpha = 1;
          paint(ctx, circle(cx - r * 0.3, cy - r * 0.28, r * 0.98), '#fffdf7', seed + 30 + i, { tex: false });
          ctx.restore();
        });
        [880, 975, 1150, 1265].forEach((y, i) => dot(ctx, CX, y, 15, '#2b2623', seed + 40 + i));
        const scarf = paint(ctx, roundRect(CX - 165, 768, 330, 62, 28), C.red, seed + 50, { tex: false });
        paint(ctx, roundRect(CX + 60, 800, 70, 190, 26), C.red, seed + 51, { tex: false });
        ctx.save(); clipTo(ctx, scarf);
        for (let x = -150; x < 170; x += 60) line(ctx, [[CX + x, 760], [CX + x + 20, 840]], 16, '#fff3e0', seed + 60 + x);
        ctx.restore();
        [930, 965].forEach((y, i) => line(ctx, [[CX + 64, y], [CX + 126, y]], 12, '#fff3e0', seed + 70 + i));
        ctx.restore();
      }
    },
    toast: {
      name: '吐司塔',
      items: () => [[CX, 1080, 560, 430], [CX, 785, 450, 340], [CX, 560, 340, 260]],
      shapes() { return [].concat.apply([], this.items().map(([x, t, w, h]) => toastShapes(x, t, w, h, 0))); },
      top: [CX, 552], faces: [[CX, 1300, 1]],
      garland: [[625, 635], [870, 880], [1190, 1200]], lights: [[730, 738], [1010, 1020], [1380, 1390]],
      draw(ctx, bg, seed) {
        this.items().forEach(([x, t, w, h], i) => {
          paint(ctx, toastShapes(x, t, w, h, 0), '#c88742', seed + i * 30, { tex: { alpha: 0.16, angle: 0.4 } });
          const crumb = paint(ctx, toastShapes(x, t, w, h, Math.max(18, w * 0.05)), '#fbe7b8', seed + i * 30 + 1, { tex: { alpha: 0.08, angle: 0.4 } });
          ctx.save(); clipTo(ctx, crumb);
          const r = rng(seed + i * 30 + 2);
          for (let k = 0; k < 16; k++) dot(ctx, x + (r() - 0.5) * w * 0.8, t + h * 0.2 + r() * h * 0.75, 3 + r() * 4, '#ecc985', seed + i * 30 + 3 + k);
          ctx.restore();
        });
      }
    }
  };

  function caneleShape(x, top, w, h) {
    const p = [], tw = w * 0.36;
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; p.push([x + Math.cos(a) * tw, top + h * 0.07 + Math.sin(a) * h * 0.07]); }
    p.push([x + w * 0.47, top + h * 0.55]);
    const lobes = 6;
    for (let i = 0; i < lobes; i++) {
      const x0 = x + w / 2 - (i * w) / lobes;
      for (let k = 1; k <= 6; k++) { const a = (k / 6) * Math.PI; p.push([x0 - (w / lobes / 2) * (1 - Math.cos(a)), top + h + Math.sin(a) * h * 0.05 - h * 0.03]); }
    }
    p.push([x - w * 0.47, top + h * 0.55]);
    return orient(p);
  }
  function drawCanele(ctx, x, top, w, seed) {
    const h = w * 1.22;
    const body = paint(ctx, caneleShape(x, top, w, h), '#bd632c', seed, { tex: { alpha: 0.14, angle: 1.57 } });
    ctx.save(); clipTo(ctx, body);
    for (let i = 1; i < 6; i++) {
      const u = i / 6 - 0.5, xb = x + u * w, xt = x + u * w * 0.62;
      line(ctx, quad([xt, top + h * 0.08], [x + u * w * 1.02, top + h * 0.55], [xb, top + h * 1.02]), 10, '#8a3b1a', seed + i, { alpha: 0.85 });
    }
    brush(ctx, [[x - w * 0.3, top + h * 0.2], [x - w * 0.36, top + h * 0.8]], w * 0.07, '#d98a4c', seed + 9, { alpha: 0.7 });
    ctx.restore();
    paint(ctx, ellipse(x, top + h * 0.075, w * 0.32, h * 0.055), '#7a3414', seed + 20, { tex: false });
    const r = rng(seed + 30);
    for (let i = 0; i < 6; i++) dot(ctx, x + (r() - 0.5) * w * 0.6, top + h * (0.08 + r() * 0.25), 3.5 + r() * 2.5, '#fff5e2', seed + 31 + i);
  }
  function cookieShape(x, y, rx, i) { return ellipse(x, y, rx, rx * 0.3, 0, t => 1 + 0.075 * Math.cos(12 * t + i * 0.7)); }
  function croissantShapes(x, y, w) {
    const h = w * 0.55;
    return [ellipse(x, y, w * 0.19, h * 0.5), ellipse(x - w * 0.26, y + h * 0.1, w * 0.15, h * 0.4, 0.4), ellipse(x + w * 0.26, y + h * 0.1, w * 0.15, h * 0.4, -0.4),
      ellipse(x - w * 0.42, y + h * 0.25, w * 0.1, h * 0.26, 0.75), ellipse(x + w * 0.42, y + h * 0.25, w * 0.1, h * 0.26, -0.75)];
  }
  function drawCroissant(ctx, x, y, w, seed) {
    const h = w * 0.55;
    const body = paint(ctx, croissantShapes(x, y, w), '#c46a2c', seed, { tex: { alpha: 0.12, angle: 1.4 } });
    ctx.save(); clipTo(ctx, body);
    [-1, 1].forEach((d, i) => {
      line(ctx, quad([x + d * w * 0.12, y - h * 0.45], [x + d * w * 0.2, y], [x + d * w * 0.14, y + h * 0.5]), w * 0.04, '#f2aa4f', seed + 3 + i);
      line(ctx, quad([x + d * w * 0.33, y - h * 0.22], [x + d * w * 0.4, y + h * 0.1], [x + d * w * 0.31, y + h * 0.45]), w * 0.035, '#f2aa4f', seed + 6 + i);
    });
    brush(ctx, [[x - w * 0.06, y - h * 0.3], [x + w * 0.05, y - h * 0.32]], w * 0.05, '#e08a3c', seed + 9, { alpha: 0.8 });
    ctx.restore();
  }
  function puddingShape(x, t, tw, bw, h) {
    return orient([[x - tw / 2, t + 12], [x - tw / 2 + 16, t], [x + tw / 2 - 16, t], [x + tw / 2, t + 12], [x + bw / 2 - 6, t + h - 12], [x + bw / 2 - 26, t + h], [x - bw / 2 + 26, t + h], [x - bw / 2 + 6, t + h - 12]]);
  }
  function toastShapes(x, t, w, h, inset) {
    const r = w * 0.27 - inset;
    return [roundRect(x - w / 2 + inset, t + h * 0.3, w - inset * 2, h * 0.7 - inset, Math.max(6, 22 - inset * 0.3)), circle(x - w * 0.22, t + r + inset, r), circle(x + w * 0.22, t + r + inset, r), ellipse(x, t + h * 0.2 + inset * 0.5, w * 0.3 - inset, h * 0.16)];
  }

  // ---------- 彩帶與燈串 ----------
  const GARLANDS = {
    none: { name: '不要' },
    red: { name: '紅緞帶', colors: ['#e2473b'], hi: '#f47b6e' },
    candy: { name: '拐杖糖', colors: ['#e2473b', '#fffaf0'], hi: null },
    gold: { name: '金色', colors: ['#f6c945'], hi: '#fff1a6' },
    pink: { name: '粉紅', colors: ['#f38fc4'], hi: '#ffd0e6' },
    blue: { name: '藍色', colors: ['#3e7fd4'], hi: '#8fbdf0' }
  };
  const LIGHTS = {
    none: { name: '不要' },
    warm: { name: '暖黃', colors: ['#ffc51f', '#ffd640'] },
    multi: { name: '彩色', colors: ['#ff6b5a', '#ffd65a', '#5aa8ff', '#7ee08a', '#ff8fd0'] },
    cool: { name: '藍白', colors: ['#ffffff', '#9fd3ff'] }
  };
  function swoop(polys, ys, inset, sag) {
    const a = scan(polys, ys[0]), b = scan(polys, ys[1]);
    if (!a || !b) return null;
    const x1 = a[0] + (a[1] - a[0]) * inset, x2 = b[1] - (b[1] - b[0]) * inset;
    if (x2 - x1 < 60) return null;
    return quad([x1, ys[0]], [(x1 + x2) / 2, (ys[0] + ys[1]) / 2 + (x2 - x1) * sag], [x2, ys[1]], 30);
  }
  const RIBBON = 17;   // 彩帶寬度（整條一樣粗）
  function tracePath(ctx, l) { ctx.beginPath(); l.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); }
  function drawGarland(ctx, tree, seed) {
    const g = GARLANDS[tree.garland], base = BASES[tree.base];
    if (!g || !g.colors || !base) return;
    const polys = base.shapes(), w = RIBBON;
    ctx.save();
    ctx.lineJoin = 'round';
    base.garland.forEach((ys, i) => {
      const l = swoop(polys, ys, 0.02, 0.13);
      if (!l) return;
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      ctx.lineWidth = w;
      ctx.strokeStyle = g.colors.length > 1 ? g.colors[1] : g.colors[0];
      tracePath(ctx, l);
      ctx.stroke();
      if (g.colors.length > 1) {
        // 拐杖糖：白底上一段一段的紅
        ctx.lineCap = 'butt';
        ctx.setLineDash([w * 1.3, w * 1.3]);
        ctx.lineDashOffset = (seed + i * 11) % (w * 2.6);
        ctx.strokeStyle = g.colors[0];
        tracePath(ctx, l);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (g.hi) {
        // 亮面：細細一條在彩帶裡面，不會讓彩帶變粗
        ctx.save();
        ctx.translate(0, -w * 0.2);
        ctx.globalAlpha *= 0.8;
        ctx.lineCap = 'round';
        ctx.lineWidth = w * 0.3;
        ctx.strokeStyle = g.hi;
        tracePath(ctx, l);
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.restore();
  }
  function lightBulbs(tree) {
    const L = LIGHTS[tree.lights], base = BASES[tree.base];
    if (!L || !L.colors || !base) return [];
    const polys = base.shapes(), out = [];
    base.lights.forEach((ys, i) => {
      const l = swoop(polys, ys, 0.04, 0.09);
      if (!l) return;
      let acc = 0, k = 0;
      for (let j = 1; j < l.length; j++) {
        const seg = Math.hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]);
        acc += seg;
        if (acc >= 54) { acc = 0; out.push({ x: l[j][0], y: l[j][1] + 14, c: L.colors[(k + i) % L.colors.length], wire: false, ph: (k * 1.7 + i) % TAU }); k++; }
      }
      out.push({ line: l });
    });
    return out;
  }
  function rgba(hex, a) { const c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mixHex(hex, to, t) { const a = hexRgb(hex), b = hexRgb(to); return rgbHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); }
  // 燈泡外面的光暈（x, y 是燈泡中心）
  function bulbGlow(ctx, x, y, color, s, alpha) {
    const r = 50 * (s || 1), a = alpha == null ? 1 : alpha, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, 0.9 * a));
    g.addColorStop(0.28, rgba(color, 0.5 * a));
    g.addColorStop(0.6, rgba(color, 0.16 * a));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  // 燈泡本體：亮的有白色反光；暗的顏色沉一點（畫面上亮暗交替就是閃燈）
  function bulbBody(ctx, x, y, color, seed, lit) {
    paint(ctx, ellipse(x, y + 6, 11, 15), lit ? color : mixHex(color, '#2c3446', 0.3), seed, { tex: false, wob: 0.6, bristle: 0.7, step: 3 });
    if (lit) dot(ctx, x - 3.5, y + 1, 3.8, '#fffdf3', seed + 1);
  }
  function drawLights(ctx, tree, seed, glow) {
    const bulbs = lightBulbs(tree);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(40,58,44,0.36)';
    bulbs.forEach(b => { if (b.line) { tracePath(ctx, b.line); ctx.stroke(); } });
    ctx.restore();
    if (glow === true) bulbs.forEach(b => { if (!b.line) bulbGlow(ctx, b.x, b.y + 6, b.c, 1, 0.75); });
    bulbs.forEach((b, i) => {
      if (b.line) return;
      paint(ctx, rect(b.x - 6, b.y - 16, 12, 10), '#4a5a4e', seed + 400 + i, { tex: false, wob: 0.5, bristle: 0.6 });
      bulbBody(ctx, b.x, b.y, b.c, seed + 600 + i, glow !== 'live');
    });
  }

  // ---------- 貼紙（中心在 0,0，大約半徑 50） ----------
  function starPts(R, r, n, rot) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n + (rot || 0), rr = i % 2 ? r : R; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    return orient(p);
  }
  function sparklePts(R, r) {
    const p = [];
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 2, b = a + Math.PI / 2;
      p.push.apply(p, quad([Math.cos(a) * R, Math.sin(a) * R], [Math.cos(a + Math.PI / 4) * r, Math.sin(a + Math.PI / 4) * r], [Math.cos(b) * R, Math.sin(b) * R], 8).slice(0, 8));
    }
    return orient(p);
  }
  function heartPts(s) {
    const p = [];
    for (let i = 0; i < 40; i++) { const t = (i / 40) * TAU; p.push([16 * Math.pow(Math.sin(t), 3) * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]); }
    return orient(p);
  }
  function star(color, hi) {
    return function (ctx, seed) {
      paint(ctx, starPts(52, 24, 5), color, seed, { tex: false, wob: 1.2 });
      if (hi) brush(ctx, [[-14, -8], [-4, -22]], 7, hi, seed + 1, { alpha: 0.8 });
    };
  }
  const STICKERS = {
    'star-yellow': { name: '黃星星', cat: 'star', draw: star(C.yellow, '#fff1a6') },
    'star-red': { name: '紅星星', cat: 'star', draw: star(C.red, '#f78a7e') },
    'star-blue': { name: '藍星星', cat: 'star', draw: star(C.blue, '#a6cdf5') },
    'star-pink': { name: '粉星星', cat: 'star', draw: star(C.pink, '#ffd3e8') },
    'star-white': { name: '白星星', cat: 'star', draw: star('#fffaf0', null) },
    'comet': { name: '流星', cat: 'star', r: 60, draw(ctx, seed) {
      brush(ctx, quad([20, -14], [70, -60], [125, -70]), 30, '#fff3c4', seed, { taper: u => 1 - u * 0.75 });
      brush(ctx, quad([24, -10], [72, -54], [124, -64]), 10, '#f6a6c8', seed + 1, { taper: u => 1 - u * 0.6 });
      paint(ctx, move(starPts(36, 17, 5, 0.3), 0, 0), C.yellow, seed + 2, { tex: false, wob: 1 });
    } },
    'sparkle': { name: '閃亮', cat: 'sparkle', draw(ctx, seed) { paint(ctx, sparklePts(56, 10), C.yellow, seed, { tex: false, wob: 1 }); } },
    'sparkle-white': { name: '白閃亮', cat: 'sparkle', draw(ctx, seed) { paint(ctx, sparklePts(50, 9), '#fffaf0', seed, { tex: false, wob: 1 }); } },
    'burst': { name: '八角星', cat: 'sparkle', draw(ctx, seed) { paint(ctx, starPts(50, 24, 8), '#ffd84d', seed, { tex: false, wob: 1 }); } },
    'twinkle': { name: '小亮點', cat: 'sparkle', r: 36, draw(ctx, seed) {
      line(ctx, [[0, -34], [0, 34]], 9, '#fffaf0', seed); line(ctx, [[-34, 0], [34, 0]], 9, '#fffaf0', seed + 1);
      [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([x, y], i) => dot(ctx, x, y, 4.5, '#fffaf0', seed + 2 + i));
    } },
    'candy-cane': { name: '拐杖糖', cat: 'candy', draw(ctx, seed) {
      const l = [[8, 54], [8, -18]].concat(quad([8, -18], [8, -58], [-22, -54], 8).slice(1), quad([-22, -54], [-46, -50], [-42, -22], 6).slice(1));
      const r = rng(seed); let cnt = 0;
      const red = [], white = [];
      for (let i = 1; i < l.length; i++) { const seg = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); const parts = Math.max(1, Math.round(seg / 9)); for (let k = 0; k < parts; k++) { const a = [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / parts, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / parts], b = [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * (k + 1) / parts, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (k + 1) / parts]; (Math.floor(cnt / 2) % 2 ? red : white).push([a, b]); cnt++; } }
      [[white, '#fffaf0'], [red, C.red]].forEach(([segs, col]) => { ctx.fillStyle = col; ctx.beginPath(); segs.forEach(s => dabs(ctx, s, 22, r)); ctx.fill('nonzero'); });
    } },
    'candy': { name: '糖果', cat: 'candy', draw(ctx, seed) {
      paint(ctx, orient([[-30, 0], [-58, -22], [-54, 0], [-58, 22]]), '#f8b7d6', seed, { tex: false });
      paint(ctx, orient([[30, 0], [58, -22], [54, 0], [58, 22]]), '#f8b7d6', seed + 1, { tex: false });
      const b = paint(ctx, ellipse(0, 0, 34, 26), C.pink, seed + 2, { tex: false });
      ctx.save(); clipTo(ctx, b);
      [-20, 0, 20].forEach((x, i) => line(ctx, [[x - 10, -30], [x + 12, 30]], 8, '#fffaf0', seed + 3 + i));
      ctx.restore();
    } },
    'lollipop': { name: '棒棒糖', cat: 'candy', draw(ctx, seed) {
      line(ctx, [[0, 20], [0, 62]], 9, '#fffaf0', seed);
      paint(ctx, circle(0, -8, 36), '#fffaf0', seed + 1, { tex: false });
      const sp = []; for (let i = 0; i <= 60; i++) { const a = i * 0.32, rr = 2 + i * 0.52; sp.push([Math.cos(a) * rr, -8 + Math.sin(a) * rr]); }
      line(ctx, sp, 9, C.red, seed + 2);
    } },
    'mint': { name: '薄荷糖', cat: 'candy', draw(ctx, seed) {
      paint(ctx, circle(0, 0, 38), '#fffaf0', seed, { tex: false });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; paint(ctx, orient([[0, 0], [Math.cos(a) * 36, Math.sin(a) * 36], [Math.cos(a + 0.5) * 36, Math.sin(a + 0.5) * 36]]), C.red, seed + 1 + i, { tex: false, wob: 0.6 }); }
      dot(ctx, 0, 0, 7, '#fffaf0', seed + 9);
    } },
    'heart-pop': { name: '愛心棒棒糖', cat: 'candy', draw(ctx, seed) {
      line(ctx, [[0, 14], [0, 62]], 9, '#fffaf0', seed);
      paint(ctx, move(heartPts(3), 0, -16), Y.bubble, seed + 1, { tex: false });
      paint(ctx, move(heartPts(2), 0, -19), Y.pink, seed + 2, { tex: false });
      brush(ctx, quad([-30, -40], [-37, -27], [-30, -14], 6), 7, 'rgba(255,255,255,0.85)', seed + 3);
      bowAt(ctx, 0, 30, 0.34, seed + 4, 1, [Y.baby, '#6fb7ea']);
    } },
    'gummy': { name: '小熊軟糖', cat: 'candy', draw(ctx, seed) {
      const col = '#ff7a9c', hi = '#ffd0dc', ink = '#8a2440';
      paint(ctx, [circle(-19, -42, 11), circle(19, -42, 11)], col, seed, { tex: false });
      paint(ctx, [circle(0, -22, 25), ellipse(0, 18, 30, 33), circle(-28, 4, 11), circle(28, 4, 11), ellipse(-17, 46, 13, 11), ellipse(17, 46, 13, 11)], col, seed + 1, { tex: false });
      brush(ctx, quad([-13, -38], [-20, -29], [-17, -18], 4), 5, hi, seed + 2, { alpha: 0.9 });
      brush(ctx, quad([-17, 4], [-21, 18], [-15, 32], 4), 5, hi, seed + 3, { alpha: 0.75 });
      dot(ctx, -8, -24, 3.4, ink, seed + 4); dot(ctx, 8, -24, 3.4, ink, seed + 5);
      line(ctx, quad([-5, -15], [0, -11], [5, -15], 5), 2.6, ink, seed + 6);
    } },
    'marshmallow': { name: '棉花糖', cat: 'candy', draw(ctx, seed) {
      ctx.save(); ctx.rotate(-0.35);
      const m = paint(ctx, roundRect(-48, -24, 96, 48, 23), '#fffaf0', seed, { tex: false });
      ctx.save(); clipTo(ctx, m);
      for (let x = -78; x <= 70; x += 26) paint(ctx, orient([[x, 30], [x + 11, 30], [x + 36, -30], [x + 25, -30]]), Y.pink, seed + 100 + x, { tex: false, wob: 0.4 });
      ctx.restore();
      brush(ctx, [[-30, -14], [12, -16]], 5, 'rgba(255,255,255,0.9)', seed + 1);
      ctx.restore();
    } },
    'rainbow': { name: '彩虹軟糖', cat: 'candy', r: 56, draw(ctx, seed) {
      ['#ff7e9b', '#ffb36b', '#ffe07a', '#97e0c2', '#9fd3f7', '#c7a6f2'].forEach((c, i) => {
        const R = 50 - i * 7, arc = [];
        for (let k = 0; k <= 18; k++) { const a = Math.PI + (k / 18) * Math.PI; arc.push([Math.cos(a) * R, 14 + Math.sin(a) * R]); }
        line(ctx, arc, 8, c, seed + i);
      });
      const r = rng(seed + 9);
      for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + r() * 0.9), d = 16 + r() * 32; dot(ctx, Math.cos(a) * d, 14 + Math.sin(a) * d, 1.8, 'rgba(255,255,255,0.9)', seed + 20 + i); }
      paint(ctx, [circle(-46, 18, 12), circle(-33, 22, 10), circle(-56, 25, 9)], '#fffaf0', seed + 40, { tex: false });
      paint(ctx, [circle(46, 18, 12), circle(33, 22, 10), circle(56, 25, 9)], '#fffaf0', seed + 41, { tex: false });
    } },
    'candy-ring': { name: '糖果手環', cat: 'candy', draw(ctx, seed) {
      line(ctx, ellipse(0, 0, 36, 36).concat([[36, 0]]), 2.5, '#e9d9c3', seed);
      const cols = [Y.pink, Y.mint, Y.lilac, Y.butter, Y.baby, Y.peach];
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; paint(ctx, circle(Math.cos(a) * 36, Math.sin(a) * 36, 9.5), cols[i % cols.length], seed + 1 + i, { tex: false, wob: 0.3 }); }
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; dot(ctx, Math.cos(a) * 36 - 3, Math.sin(a) * 36 - 3, 2.6, 'rgba(255,255,255,0.85)', seed + 30 + i); }
    } },
    'coin': { name: '巧克力金幣', cat: 'candy', draw(ctx, seed) {
      paint(ctx, circle(4, 5, 40), Y.goldDark, seed, { tex: false });
      paint(ctx, circle(0, 0, 40), Y.gold, seed + 1, { tex: false });
      line(ctx, ellipse(0, 0, 31, 31).concat([[31, 0]]), 3.5, Y.goldDark, seed + 2);
      paint(ctx, starPts(17, 8, 5), '#ffe9a3', seed + 3, { tex: false, wob: 0.4 });
      brush(ctx, quad([-27, -12], [-23, -26], [-11, -32], 6), 5, 'rgba(255,255,255,0.8)', seed + 4);
    } },
    'macaron': { name: '馬卡龍', cat: 'dessert', draw(ctx, seed) {
      paint(ctx, ellipse(0, 16, 46, 17), '#f6a6c8', seed, { tex: false });
      paint(ctx, roundRect(-40, -6, 80, 18, 8), '#fff4dc', seed + 1, { tex: false });
      paint(ctx, ellipse(0, -16, 46, 18), '#f6a6c8', seed + 2, { tex: false });
      brush(ctx, [[-22, -22], [8, -26]], 6, '#ffd3e6', seed + 3, { alpha: 0.9 });
    } },
    'donut': { name: '甜甜圈', cat: 'dessert', draw(ctx, seed) {
      const hole = rough(circle(0, -1, 14), seed + 3, { wob: 0.8, bristle: 0.8 });
      [[circle(0, 0, 44), '#d9a05b', seed], [ellipse(0, -2, 38, 37, 0, t => 1 + 0.06 * Math.sin(t * 7)), C.pink, seed + 1]].forEach(([shape, col, sd]) => {
        ctx.fillStyle = col; ctx.beginPath(); addPoly(ctx, rough(shape, sd)); addPoly(ctx, hole.slice().reverse()); ctx.fill('evenodd');
      });
      const cols = [C.yellow, '#fffaf0', C.blue, C.red], r = rng(seed + 4);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + r(), d = 22 + r() * 8, x = Math.cos(a) * d, y = Math.sin(a) * d - 2, an = r() * TAU; line(ctx, [[x - Math.cos(an) * 5, y - Math.sin(an) * 5], [x + Math.cos(an) * 5, y + Math.sin(an) * 5]], 5, cols[i % 4], seed + 10 + i); }
    } },
    'gingerbread': { name: '薑餅人', cat: 'dessert', draw(ctx, seed) {
      const col = '#c47a3e';
      line(ctx, [[-38, -6], [38, -6]], 22, col, seed);
      line(ctx, [[-4, 18], [-22, 52]], 22, col, seed + 1);
      line(ctx, [[4, 18], [22, 52]], 22, col, seed + 2);
      paint(ctx, [ellipse(0, 6, 24, 28), circle(0, -32, 22)], col, seed + 3, { tex: false });
      dot(ctx, -8, -35, 4, C.ink, seed + 4); dot(ctx, 8, -35, 4, C.ink, seed + 5);
      line(ctx, quad([-8, -24], [0, -19], [8, -24], 6), 3.5, '#fffaf0', seed + 6);
      [0, 14].forEach((y, i) => dot(ctx, 0, y, 4.5, C.red, seed + 7 + i));
      [[-40, -14, -40, 2], [40, -14, 40, 2], [-28, 44, -14, 52], [28, 44, 14, 52]].forEach(([a, b, c, d], i) => line(ctx, [[a, b], [c, d]], 3.5, '#fffaf0', seed + 9 + i));
    } },
    'strawberry': { name: '草莓', cat: 'dessert', draw(ctx, seed) {
      paint(ctx, orient([[-40, -22], [40, -22], [30, 14], [0, 50], [-30, 14]]), C.red, seed, { tex: false, wob: 3 });
      const r = rng(seed + 1);
      for (let i = 0; i < 9; i++) dot(ctx, (r() - 0.5) * 50, -10 + r() * 42 - Math.abs(r() - 0.5) * 10, 2.6, '#ffe58a', seed + 2 + i);
      paint(ctx, move(starPts(26, 10, 5, 0.6), 0, -26), '#4caf50', seed + 20, { tex: false, wob: 0.8 });
    } },
    'cherry': { name: '櫻桃', cat: 'dessert', draw(ctx, seed) {
      line(ctx, quad([-18, 14], [-14, -30], [8, -52]), 5, '#5a8f3a', seed);
      line(ctx, quad([20, 18], [16, -24], [8, -52]), 5, '#5a8f3a', seed + 1);
      paint(ctx, circle(-20, 26, 21), C.red, seed + 2, { tex: false }); paint(ctx, circle(22, 30, 21), '#d63a30', seed + 3, { tex: false });
      dot(ctx, -27, 18, 4.5, '#ff9c92', seed + 4); dot(ctx, 15, 22, 4.5, '#ff9c92', seed + 5);
    } },
    'cupcake': { name: '杯子蛋糕', cat: 'dessert', draw(ctx, seed) {
      const cup = paint(ctx, orient([[-36, 4], [36, 4], [26, 52], [-26, 52]]), '#7fb6e8', seed, { tex: false });
      ctx.save(); clipTo(ctx, cup); for (let x = -30; x <= 30; x += 12) line(ctx, [[x, 4], [x * 0.75, 54]], 3.5, '#5a94cf', seed + 1 + x); ctx.restore();
      paint(ctx, [ellipse(0, -2, 42, 16), ellipse(0, -18, 32, 14), ellipse(0, -32, 20, 11)], '#fbefd3', seed + 2, { tex: false });
      dot(ctx, 0, -46, 9, C.red, seed + 3);
    } },
    'canele': { name: '可麗露', cat: 'dessert', draw(ctx, seed) {
      const body = paint(ctx, orient([[-33, -24], [33, -24], [41, 44], [-41, 44]]), '#a2511f', seed, { tex: false, wob: 1 });
      ctx.save(); clipTo(ctx, body);
      [-30, -18, -6, 6, 18, 30].forEach((x, i) => line(ctx, [[x, -24], [x * 1.2, 46]], 5, '#7c3814', seed + 1 + i));
      [-24, -12, 0, 12, 24].forEach((x, i) => line(ctx, [[x, -20], [x * 1.2, 42]], 3, '#c8763a', seed + 10 + i, { alpha: 0.8 }));
      ctx.restore();
      paint(ctx, ellipse(0, -26, 35, 12), '#5e2a10', seed + 20, { tex: false });
      paint(ctx, ellipse(0, -28, 21, 7), '#8a4018', seed + 21, { tex: false });
      brush(ctx, [[-25, -12], [-31, 30]], 5, 'rgba(255,220,170,0.5)', seed + 22);
    } },
    'madeleine': { name: '瑪德蓮', cat: 'dessert', draw(ctx, seed) {
      const pts = [[0, 40]];
      for (let i = 0; i <= 30; i++) { const a = Math.PI * (1.12 + (0.76 * i) / 30), R = 66 + 5 * Math.abs(Math.sin((i / 30) * Math.PI * 7)); pts.push([Math.cos(a) * R, 40 + Math.sin(a) * R]); }
      const shell = paint(ctx, orient(pts), '#f0bb63', seed, { tex: false, wob: 0.8 });
      ctx.save(); clipTo(ctx, shell);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.17 + (0.66 * i) / 6); line(ctx, [[0, 36], [Math.cos(a) * 66, 40 + Math.sin(a) * 66]], 4, '#cf8f3b', seed + 1 + i); }
      paint(ctx, ellipse(0, 30, 30, 14), '#f7d48d', seed + 10, { tex: false, wob: 0.6 });
      ctx.restore();
      brush(ctx, quad([-38, 4], [-24, -18], [-4, -26], 6), 5, 'rgba(255,245,220,0.7)', seed + 11);
    } },
    'palmier': { name: '蝴蝶脆餅', cat: 'dessert', draw(ctx, seed) {
      paint(ctx, [circle(-24, -8, 30), circle(24, -8, 30), orient([[-48, 4], [48, 4], [0, 46]])], '#e9b25c', seed, { tex: false, wob: 1.2 });
      [-1, 1].forEach((d, j) => {
        const sp = [];
        for (let i = 0; i <= 40; i++) { const a = i * 0.26, rr = 3 + i * 0.6; sp.push([d * 24 + d * Math.cos(a) * rr, -8 + Math.sin(a) * rr]); }
        line(ctx, sp, 4.5, '#b8732a', seed + 1 + j);
      });
      const r = rng(seed + 5);
      for (let i = 0; i < 12; i++) dot(ctx, (r() - 0.5) * 80, -28 + r() * 52, 1.9, '#fff6e2', seed + 10 + i);
    } },
    'cake': { name: '蛋糕', cat: 'dessert', draw(ctx, seed) {
      paint(ctx, orient([[34, -6], [52, -20], [52, 26], [34, 42]]), '#f2cf8e', seed, { tex: false, wob: 0.8 });
      const face = paint(ctx, rect(-46, -6, 80, 48), '#ffe2a6', seed + 1, { tex: false, wob: 0.8 });
      ctx.save(); clipTo(ctx, face);
      paint(ctx, rect(-50, 12, 90, 9), '#fffaf0', seed + 2, { tex: false, wob: 0.6 });
      [-34, -16, 2, 20].forEach((x, i) => paint(ctx, ellipse(x, 16, 7, 5), C.red, seed + 3 + i, { tex: false, wob: 0.4 }));
      ctx.restore();
      paint(ctx, orient([[-46, -6], [34, -6], [52, -20], [-28, -20]]), '#fffaf0', seed + 10, { tex: false, wob: 0.8 });
      paint(ctx, [circle(10, -26, 11), circle(-2, -24, 8), circle(22, -23, 8)], '#fffaf0', seed + 11, { tex: false });
      paint(ctx, orient([[1, -40], [19, -40], [10, -22]]), C.red, seed + 12, { tex: false, wob: 0.6 });
      paint(ctx, ellipse(10, -42, 9, 4), '#4caf50', seed + 13, { tex: false, wob: 0.4 });
      [[5, -34], [14, -32], [9, -28]].forEach(([x, y], i) => dot(ctx, x, y, 1.6, '#ffe58a', seed + 14 + i));
    } },
    'ball-red': { name: '紅彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, C.red, '#f6c945'); } },
    'ball-blue': { name: '藍彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, C.blue, '#fffaf0'); } },
    'ball-pink': { name: '粉紅彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, Y.pink, '#fffaf0', 'hearts'); } },
    'ball-gold': { name: '金色彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, Y.gold, '#fff6d6', 'stars'); } },
    'ball-lilac': { name: '薰衣草彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, Y.lilac, '#fffaf0', 'dots'); } },
    'ball-mint': { name: '薄荷彩球', cat: 'ornament', draw(ctx, seed) { bauble(ctx, seed, Y.mint, '#fffaf0', 'stripes'); } },
    'bell': { name: '鈴鐺', cat: 'ornament', draw(ctx, seed) {
      const p = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; p.push([Math.cos(a) * 26, -14 + Math.sin(a) * 28]); }
      p.push([34, 26], [40, 34], [-40, 34], [-34, 26]);
      paint(ctx, orient(p), C.yellow, seed, { tex: false });
      dot(ctx, 0, 38, 9, '#c9952f', seed + 1);
      brush(ctx, [[-14, -26], [-20, 10]], 6, '#fff1a6', seed + 2, { alpha: 0.9 });
      bowAt(ctx, 0, -46, 0.55, seed + 3);
    } },
    'bow': { name: '蝴蝶結', cat: 'ornament', draw(ctx, seed) { bowAt(ctx, 0, 0, 1, seed); } },
    'stocking': { name: '聖誕襪', cat: 'ornament', draw(ctx, seed) {
      line(ctx, quad([-14, -56], [-7, -70], [0, -56], 6), 4, '#8a7a5a', seed);
      const sock = paint(ctx, orient([[-26, -40], [14, -40], [14, 10], [36, 18], [48, 32], [40, 50], [-2, 52], [-22, 42], [-26, 22]]), C.red, seed + 1, { tex: false, wob: 1 });
      ctx.save(); clipTo(ctx, sock);
      paint(ctx, ellipse(42, 40, 16, 16), '#fffaf0', seed + 2, { tex: false });
      paint(ctx, ellipse(-18, 46, 14, 12), '#fffaf0', seed + 3, { tex: false });
      [[-8, -10], [2, 12], [-14, 20]].forEach(([x, y], i) => paint(ctx, move(starPts(7, 3.2, 5), x, y), Y.butter, seed + 4 + i, { tex: false, wob: 0.3 }));
      ctx.restore();
      paint(ctx, roundRect(-33, -54, 54, 19, 7), '#fffaf0', seed + 10, { tex: false, wob: 0.8 });
    } },
    'snowflake': { name: '雪花', cat: 'ornament', draw(ctx, seed) {
      const col = '#9fd3f7';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3, cx = Math.cos(a), cy = Math.sin(a);
        line(ctx, [[0, 0], [cx * 50, cy * 50]], 8, col, seed + i);
        [[24, 13], [38, 10]].forEach(([d, l], k) => [-1, 1].forEach((sg, m) => {
          const b = a + sg * 0.85;
          line(ctx, [[cx * d, cy * d], [cx * d + Math.cos(b) * l, cy * d + Math.sin(b) * l]], 6, col, seed + 10 + i * 4 + k * 2 + m);
        }));
      }
      dot(ctx, 0, 0, 9, '#cfeafc', seed + 40);
    } },
    'gift': { name: '小禮物', cat: 'ornament', draw(ctx, seed) {
      paint(ctx, rect(-36, -12, 72, 54), C.red, seed, { tex: false, wob: 0.8 });
      paint(ctx, rect(-42, -26, 84, 18), '#ee5a4c', seed + 1, { tex: false, wob: 0.8 });
      paint(ctx, rect(-8, -26, 16, 68), Y.butter, seed + 2, { tex: false, wob: 0.5 });
      paint(ctx, rect(-36, 8, 72, 11), Y.butter, seed + 3, { tex: false, wob: 0.5 });
      const loop = (cx, cy, rot, sd) => { const e = ellipse(cx, cy, 17, 10, rot); line(ctx, e.concat([e[0]]), 7, '#f5b82e', sd); };
      loop(-15, -36, 0.45, seed + 4);
      loop(15, -36, -0.45, seed + 5);
      dot(ctx, 0, -30, 7, '#f5b82e', seed + 6);
    } },
    'heart': { name: '藍色愛心', cat: 'ornament', draw(ctx, seed) {
      line(ctx, quad([-5, -26], [0, -40], [5, -26], 6), 4, '#d9b24a', seed);
      paint(ctx, move(heartPts(2.9), 0, 0), '#8cc4f2', seed + 1, { tex: false });
      brush(ctx, quad([-30, -22], [-36, -8], [-28, 4], 6), 6, 'rgba(255,255,255,0.85)', seed + 2);
    } },
    'butterfly': { name: '蝴蝶', cat: 'ornament', draw(ctx, seed) {
      paint(ctx, [ellipse(-26, -14, 26, 20, -0.5), ellipse(26, -14, 26, 20, 0.5)], Y.pink, seed, { tex: false });
      paint(ctx, [ellipse(-20, 22, 18, 15, 0.5), ellipse(20, 22, 18, 15, -0.5)], Y.lilac, seed + 1, { tex: false });
      [[-30, -16, 6], [30, -16, 6], [-20, 24, 4.5], [20, 24, 4.5]].forEach(([x, y, r], i) => dot(ctx, x, y, r, '#fffaf0', seed + 2 + i));
      brush(ctx, quad([-40, -22], [-34, -30], [-22, -30], 4), 4, 'rgba(255,255,255,0.8)', seed + 7);
      line(ctx, [[0, -26], [0, 34]], 8, '#6b4f8f', seed + 8);
      dot(ctx, 0, -30, 7, '#6b4f8f', seed + 9);
      line(ctx, quad([-2, -34], [-6, -48], [-16, -54], 5), 3, '#6b4f8f', seed + 10);
      line(ctx, quad([2, -34], [6, -48], [16, -54], 5), 3, '#6b4f8f', seed + 11);
      dot(ctx, -16, -54, 3.5, '#6b4f8f', seed + 12); dot(ctx, 16, -54, 3.5, '#6b4f8f', seed + 13);
    } },
    'smiley': { name: '笑臉', cat: 'ornament', draw(ctx, seed) {
      paint(ctx, circle(0, 0, 44), '#ffd93b', seed, { tex: false });
      paint(ctx, [ellipse(-15, -12, 6, 11), ellipse(15, -12, 6, 11)], '#2b1d14', seed + 1, { tex: false, wob: 0.3 });
      line(ctx, quad([-24, 10], [0, 34], [24, 10], 10), 6, '#2b1d14', seed + 2);
      ctx.save(); ctx.globalAlpha *= 0.6; dot(ctx, -29, 10, 7, '#ff8fb8', seed + 3); dot(ctx, 29, 10, 7, '#ff8fb8', seed + 4); ctx.restore();
      brush(ctx, quad([-29, -20], [-27, -32], [-15, -36], 6), 5, 'rgba(255,255,255,0.75)', seed + 5);
    } },
    'daisy': { name: '雛菊', cat: 'ornament', draw(ctx, seed) {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; paint(ctx, ellipse(Math.cos(a) * 28, Math.sin(a) * 28, 19, 10, a), '#fffaf0', seed + i, { tex: false, wob: 0.5 }); }
      paint(ctx, circle(0, 0, 17), '#ffcf3f', seed + 20, { tex: false });
      [[-6, -5], [5, -7], [7, 5], [-4, 7], [0, 0]].forEach(([x, y], i) => dot(ctx, x, y, 2.2, '#e39a1f', seed + 21 + i));
    } },
    // 客製化彩球：使用者自己拍的照片（special：不在一般貼紙列，也不會被隨機裝飾抽到）
    'photo-ball': { name: '客製化彩球', cat: 'ornament', r: 84, special: true, draw(ctx, seed, it) { drawPhotoBall(ctx, ballPhoto(it && it.p), seed); } }
  };
  // 彩球的花樣：wave 波浪（原本的紅、藍彩球）、hearts 小愛心、stars 小星星、dots 圓點、stripes 斜條紋
  function bauble(ctx, seed, col, band, kind) {
    line(ctx, quad([-6, -54], [0, -68], [6, -54], 6), 4, '#8a7a5a', seed);
    paint(ctx, rect(-11, -50, 22, 12), '#d9b24a', seed + 1, { tex: false, wob: 0.4, bristle: 0.5 });
    const b = paint(ctx, circle(0, 0, 40), col, seed + 2, { tex: false });
    ctx.save(); clipTo(ctx, b);
    if (kind === 'hearts') [[-14, -14, 0.78], [17, -6, 0.7], [-2, 22, 0.8], [-31, 14, 0.55], [29, 26, 0.5]].forEach(([x, y, k], i) => paint(ctx, move(heartPts(k), x, y), band, seed + 10 + i, { tex: false, wob: 0.3 }));
    else if (kind === 'stars') [[-16, -12, 9], [15, -20, 7], [20, 10, 9], [-10, 22, 7], [-29, 6, 5], [4, 33, 5], [32, -6, 4]].forEach(([x, y, r], i) => paint(ctx, move(starPts(r, r * 0.45, 5), x, y), band, seed + 10 + i, { tex: false, wob: 0.3 }));
    else if (kind === 'dots') [[-18, -16], [10, -22], [25, 4], [-4, 6], [-25, 17], [12, 26], [-6, 33], [31, -16]].forEach(([x, y], i) => dot(ctx, x, y, 5.5, band, seed + 10 + i));
    else if (kind === 'stripes') for (let x = -66; x <= 66; x += 22) line(ctx, [[x - 22, 46], [x + 22, -46]], 8, band, seed + 100 + x);
    else line(ctx, [[-44, 4], [-22, -6], [0, 4], [22, -6], [44, 4]], 8, band, seed + 3);
    ctx.restore();
    brush(ctx, quad([-24, -16], [-22, -28], [-10, -32], 6), 7, 'rgba(255,255,255,0.75)', seed + 4);
  }
  function bowAt(ctx, x, y, s, seed, spread, cols) {
    const sp = spread || 0, c0 = cols ? cols[0] : C.red, c1 = cols ? cols[1] : '#c9362c';
    paint(ctx, ellipse(x - 26 * s, y, 26 * s, 17 * s, -0.35), c0, seed, { tex: false });
    paint(ctx, ellipse(x + 26 * s, y, 26 * s, 17 * s, 0.35), c0, seed + 1, { tex: false });
    line(ctx, [[x - 6 * s, y + 6 * s], [x - (18 + sp) * s, y + 40 * s]], 11 * s, c1, seed + 2);
    line(ctx, [[x + 6 * s, y + 6 * s], [x + (20 + sp) * s, y + 38 * s]], 11 * s, c1, seed + 3);
    dot(ctx, x, y, 11 * s, c1, seed + 4);
  }

  // ---------- 客製化彩球：照片只留在這支手機（記憶體和 localStorage），不會上傳 ----------
  const BALL_R = 72, BALL_ID = /^[a-z0-9]{1,24}$/i;
  const ballPhotos = {};
  function setBallPhoto(id, src) { if (src) ballPhotos[id] = src; else delete ballPhotos[id]; }
  function ballPhoto(id) { return (id && ballPhotos[id]) || null; }
  // 相機小圖示（縮圖、還沒有照片的彩球）
  function cameraIcon(ctx, s, seed) {
    ctx.save(); ctx.scale(s, s);
    paint(ctx, roundRect(-16, -36, 30, 16, 5), C.cream, seed, { tex: false, wob: 0.6 });
    paint(ctx, roundRect(-40, -26, 80, 56, 13), C.cream, seed + 1, { tex: false, wob: 0.8 });
    dot(ctx, 0, 3, 20, '#3a2e26', seed + 2);
    dot(ctx, 0, 3, 12, '#6d93bf', seed + 3);
    dot(ctx, -4, -1, 4, '#fffdf5', seed + 4);
    dot(ctx, 27, -15, 5, C.red, seed + 5);
    ctx.restore();
  }
  function drawPhotoBall(ctx, src, seed) {
    const R = BALL_R, ball = circle(0, 0, R);
    line(ctx, ellipse(0, -R - 38, 11, 11).concat([[11, -R - 38]]), 5, '#b98a2e', seed + 1);
    paint(ctx, circle(0, 0, R + 7), '#e9b949', seed + 2, { tex: false, wob: 1 });
    if (src) {
      ctx.save();
      ctx.beginPath(); addPoly(ctx, ball); ctx.clip();
      ctx.drawImage(src, -R, -R, 2 * R, 2 * R);
      ctx.restore();
    } else {
      paint(ctx, ball, C.red, seed + 3, { wob: 0.8, tex: { alpha: 0.2, color: '#f47b6e', angle: -0.8, n: 5 } });
      cameraIcon(ctx, 0.92, seed + 4);
    }
    // 球面：左上亮、右下暗
    ctx.save();
    ctx.beginPath(); addPoly(ctx, ball); ctx.clip();
    const g = ctx.createRadialGradient(-R * 0.38, -R * 0.42, R * 0.05, 0, 0, R * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.76, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(40,20,10,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(-R, -R, 2 * R, 2 * R);
    ctx.restore();
    const arc = [];
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.08 + k * 0.032); arc.push([Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74]); }
    line(ctx, arc, 8, '#fffdf5', seed + 5, { alpha: 0.72, taper: u => 0.35 + 0.65 * Math.sin(Math.PI * u) });
    dot(ctx, -R * 0.16, -R * 0.69, 4.5, '#fffdf5', seed + 6);
    // 金色蓋子
    paint(ctx, roundRect(-22, -R - 27, 44, 29, 7), '#e9b949', seed + 7, { tex: false, wob: 0.8 });
    [-11, 0, 11].forEach((x, i) => line(ctx, [[x, -R - 22], [x, -R - 3]], 3.5, '#c4902c', seed + 8 + i));
  }

  // ---------- 信件包裹：打開禮物後出現，點一下才看到信 ----------
  // 畫在 600 × 640 的方框裡：牛皮紙包裹、紅麻繩蝴蝶結、松枝、Merry Christmas 小卡、郵票
  function sprig(ctx, pts, s, seed) {
    const stem = quad(pts[0], pts[1], pts[2], 18);
    for (let i = 1; i < stem.length; i++) {
      const [x, y] = stem[i], [px, py] = stem[i - 1], a = Math.atan2(y - py, x - px), u = i / (stem.length - 1), L = 34 * s * (1 - 0.5 * u);
      [-1, 1].forEach((d, j) => {
        const b = a - d * 0.85;
        line(ctx, [[x, y], [x + Math.cos(b) * L, y + Math.sin(b) * L]], 7 * s, (i + j) % 2 ? '#1f6a48' : '#2f8a5c', seed + i * 3 + j, { taper: q => 1 - 0.7 * q });
      });
    }
    line(ctx, stem, 5 * s, '#24603f', seed + 90);
  }
  function stampAt(ctx, x, y, paperColor, seed) {
    const w = 104, h = 90, l = x - w / 2, t = y - h / 2;
    paint(ctx, rect(l, t, w, h), '#fbf7ee', seed, { tex: false, wob: 0.8 });
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    for (let k = 0; k <= 9; k++) { const px = l + (k * w) / 9; ctx.moveTo(px + 4.5, t); ctx.arc(px, t, 4.5, 0, TAU); ctx.moveTo(px + 4.5, t + h); ctx.arc(px, t + h, 4.5, 0, TAU); }
    for (let k = 1; k < 8; k++) { const py = t + (k * h) / 8; ctx.moveTo(l + 4.5, py); ctx.arc(l, py, 4.5, 0, TAU); ctx.moveTo(l + w + 4.5, py); ctx.arc(l + w, py, 4.5, 0, TAU); }
    ctx.fill();
    const il = l + 12, it = t + 11, iw = w - 24, ih = h - 36;
    paint(ctx, rect(il, it, iw, ih), '#24506b', seed + 1, { tex: false, wob: 0.6 });
    paint(ctx, rect(il, it + ih - 13, iw, 13), '#f3efe6', seed + 2, { tex: false, wob: 0.6 });
    paint(ctx, pineShape(x, it + 6, it + ih - 10, 20, 3), '#2f8a5c', seed + 3, { tex: false, wob: 0.6 });
    [[il + 9, it + 10], [il + 16, it + 27], [il + iw - 11, it + 11], [il + iw - 18, it + 29], [il + iw - 7, it + 22]].forEach(([px, py], k) => dot(ctx, px, py, 2.2, '#fbf7ee', seed + 4 + k));
    ctx.fillStyle = '#b53a2e';
    ctx.font = '700 17px Gaegu, "Comic Sans MS", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('25 · 12', x, t + h - 12);
  }
  function drawParcel(ctx, seed) {
    const RED = '#cf3a2e', PAPER = '#c99761';
    ctx.save(); ctx.globalAlpha *= 0.26;
    paint(ctx, orient([[96, 92], [512, 80], [544, 600], [90, 614]]), '#06110c', seed, { tex: false, wob: 5 });
    ctx.restore();
    const paper = paint(ctx, orient([[84, 76], [500, 62], [528, 572], [74, 592]]), PAPER, seed + 1, { wob: 4, tex: { alpha: 0.2, color: '#ddb27f', angle: 1.15, n: 10 } });
    texture(ctx, paper, seed + 2, { alpha: 0.07, angle: -0.5, n: 6 });
    ctx.save(); clipTo(ctx, paper); ctx.globalAlpha *= 0.32;
    paint(ctx, orient([[478, 40], [560, 40], [580, 620], [500, 620]]), '#94653a', seed + 3, { tex: false, wob: 3 });
    paint(ctx, orient([[40, 560], [580, 536], [580, 640], [40, 640]]), '#94653a', seed + 4, { tex: false, wob: 3 });
    ctx.restore();
    [[[118, 120], [176, 100]], [[436, 534], [492, 488]], [[104, 470], [128, 540]], [[470, 120], [500, 190]]].forEach(([a, b], i) => line(ctx, [a, b], 3, '#e4c194', seed + 10 + i, { alpha: 0.7 }));
    stampAt(ctx, 160, 154, PAPER, seed + 20);
    // 小卡塞在繩子下面
    ctx.save();
    ctx.translate(408, 420);
    ctx.rotate(-0.36);
    ctx.save(); ctx.globalAlpha *= 0.22; paint(ctx, rect(-104, -58, 216, 132), '#3b2414', seed + 30, { tex: false, wob: 2 }); ctx.restore();
    paint(ctx, rect(-110, -66, 216, 132), '#f6f0e3', seed + 31, { wob: 1.5, tex: { alpha: 0.1, angle: 0.3, n: 4 } });
    ctx.fillStyle = RED;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 48px Gaegu, "Comic Sans MS", cursive';
    ctx.fillText('Merry', -30, -20);
    ctx.fillText('Christmas', 2, 28);
    ctx.restore();
    // 松枝在蝴蝶結後面
    sprig(ctx, [[318, 292], [378, 232], [456, 182]], 1, seed + 40);
    sprig(ctx, [[282, 310], [240, 348], [204, 398]], 0.72, seed + 50);
    // 紅麻繩
    line(ctx, quad([294, 62], [306, 330], [298, 588], 24), 11, RED, seed + 60);
    line(ctx, quad([78, 302], [300, 290], [526, 284], 24), 11, RED, seed + 61);
    // 蝴蝶結（繩子繞成的圈）
    const loop = (cx, cy, rot, sd) => { const e = ellipse(cx, cy, 58, 32, rot); line(ctx, e.concat([e[0]]), 10, RED, sd); };
    loop(250, 262, 0.5, seed + 62);
    loop(348, 262, -0.5, seed + 63);
    line(ctx, quad([294, 298], [252, 338], [236, 408], 12), 10, RED, seed + 64);
    line(ctx, quad([304, 298], [350, 330], [380, 398], 12), 10, RED, seed + 65);
    dot(ctx, 299, 291, 16, RED, seed + 66);
    dot(ctx, 294, 286, 5, '#e8675a', seed + 67);
  }

  // ---------- 牛牛的神秘禮物：紅底白點的禮物盒 ----------
  // 盒身和蓋子分開畫（都在 600 × 640 的方框裡），打開時蓋子連蝴蝶結、問號小卡一起飛走
  const MYS = { box: '#d9443a', lid: '#e2503f', gold: '#f3c24f', goldDark: '#d29a2e', dots: '#fff3e2' };
  function mysDots(ctx, shape, rows, y0, seed) {
    ctx.save(); clipTo(ctx, shape);
    let k = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 7; c++) dot(ctx, 116 + c * 64 + (r % 2) * 32, y0 + r * 56, 11, MYS.dots, seed + k++);
    ctx.restore();
  }
  function drawMysteryBox(ctx, seed) {
    ctx.save(); ctx.globalAlpha *= 0.24;
    paint(ctx, ellipse(300, 598, 228, 28), '#06110c', seed, { tex: false, wob: 3 });
    ctx.restore();
    const body = paint(ctx, rect(132, 300, 336, 290), MYS.box, seed + 1, { wob: 2.5, tex: { alpha: 0.12, color: '#f0786c', angle: 1.3, n: 8 } });
    mysDots(ctx, body, 5, 346, seed + 10);
    // 蓋子下面的影子
    ctx.save(); clipTo(ctx, body); ctx.globalAlpha *= 0.3;
    paint(ctx, rect(120, 292, 360, 34), '#3a0d08', seed + 50, { tex: false, wob: 1.5 });
    ctx.restore();
    ctx.save(); clipTo(ctx, body);
    line(ctx, [[300, 280], [300, 620]], 50, MYS.gold, seed + 60);
    line(ctx, [[287, 330], [287, 572]], 6, '#ffe39a', seed + 61, { alpha: 0.75 });
    ctx.restore();
    // 旁邊的小閃光
    [[74, 206, 32], [528, 142, 24], [540, 446, 30], [62, 478, 22]].forEach(([x, y, r], i) => paint(ctx, move(sparklePts(r, r * 0.2), x, y), C.yellowLight, seed + 70 + i, { tex: false, wob: 0.6 }));
  }
  function drawMysteryLid(ctx, seed) {
    const lid = paint(ctx, rect(108, 238, 384, 80), MYS.lid, seed + 1, { wob: 2.5, tex: { alpha: 0.12, color: '#f58a7f', angle: 1.3, n: 6 } });
    mysDots(ctx, lid, 2, 262, seed + 10);
    ctx.save(); clipTo(ctx, lid); line(ctx, [[300, 210], [300, 340]], 50, MYS.gold, seed + 20); ctx.restore();
    // 蝴蝶結
    paint(ctx, [ellipse(234, 194, 76, 46, 0.42), ellipse(366, 194, 76, 46, -0.42)], MYS.gold, seed + 30, { tex: { alpha: 0.14, color: '#fff0b8', angle: 0.4, n: 5 }, wob: 1.5 });
    paint(ctx, [ellipse(248, 200, 34, 17, 0.42), ellipse(352, 200, 34, 17, -0.42)], MYS.goldDark, seed + 31, { tex: false, wob: 0.8 });
    line(ctx, [[290, 232], [250, 304]], 26, MYS.gold, seed + 32, { taper: u => 1 - 0.25 * u });
    line(ctx, [[310, 232], [354, 302]], 26, MYS.gold, seed + 33, { taper: u => 1 - 0.25 * u });
    dot(ctx, 300, 224, 30, MYS.gold, seed + 34);
    dot(ctx, 291, 215, 8, '#ffe8a8', seed + 35);
    // 問號小卡（綁在蝴蝶結上）
    line(ctx, quad([314, 238], [376, 266], [404, 346]), 4, '#8a5a2b', seed + 40);
    ctx.save();
    ctx.translate(410, 410);
    ctx.rotate(-0.16);
    ctx.save(); ctx.globalAlpha *= 0.22; paint(ctx, orient([[-50, -36], [-26, -60], [32, -60], [58, -34], [58, 70], [-50, 70]]), '#3b1610', seed + 41, { tex: false, wob: 1 }); ctx.restore();
    paint(ctx, orient([[-56, -40], [-30, -64], [30, -64], [56, -40], [56, 64], [-56, 64]]), '#fff6e2', seed + 42, { wob: 1.2, tex: { alpha: 0.1, angle: 0.3, n: 4 } });
    dot(ctx, 0, -42, 9, '#d6b48a', seed + 43);
    dot(ctx, 0, -42, 4.5, '#8a5a2b', seed + 44);
    ctx.fillStyle = C.red;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 104px Gaegu, "Comic Sans MS", cursive';
    ctx.fillText('?', 2, 22);
    ctx.restore();
  }

  // ---------- 樹頂 ----------
  // 裝飾貼紙放大當樹頂：k 是貼紙、s 是放大倍數、bottom 是貼紙最下緣（讓它剛好坐在樹尖上）
  function stickerTopper(k, s, bottom, box) {
    const dy = -bottom * s + 16;
    return {
      name: STICKERS[k].name,
      icon: [s * (box[0] + box[2]) / 2, dy + s * (box[1] + box[3]) / 2, 80 / (s * Math.max(box[2] - box[0], box[3] - box[1]))],
      draw(ctx, x, y) { ctx.save(); ctx.translate(x, y + dy); ctx.scale(s, s); STICKERS[k].draw(ctx, hash(k)); ctx.restore(); }
    };
  }
  const TOPPERS = {
    none: { name: '不要' },
    star: { name: '黃星星', icon: [0, -70, 0.46], draw(ctx, x, y, seed) { paint(ctx, move(starPts(92, 42, 5), x, y - 70), C.yellow, seed, { tex: { alpha: 0.12, color: '#fff', angle: -0.5 }, wob: 2 }); brush(ctx, [[x - 26, y - 82], [x - 8, y - 112]], 12, '#fff1a6', seed + 1, { alpha: 0.85 }); } },
    'white-star': stickerTopper('star-white', 1.9, 42, [-46, -53, 48, 42]),
    burst: stickerTopper('burst', 1.9, 49, [-50, -50, 50, 49]),
    cherry: { name: '大櫻桃', icon: [16, -84, 0.4], draw(ctx, x, y, seed) { y += 12; line(ctx, quad([x, y - 70], [x + 8, y - 132], [x + 62, y - 172]), 12, '#d4473b', seed); paint(ctx, circle(x, y - 42, 50), '#dd3a30', seed + 1, { tex: false }); dot(ctx, x - 18, y - 60, 10, '#ff9c92', seed + 2); } },
    cherries: stickerTopper('cherry', 1.8, 51, [-40, -55, 43, 51]),
    hat: { name: '聖誕帽', icon: [32, -62, 0.31], draw(ctx, x, y, seed) {
      y += 16;
      paint(ctx, orient([[x - 92, y - 6], [x + 88, y - 6], [x + 40, y - 120], [x + 130, y - 150], [x - 20, y - 165]]), C.red, seed, { tex: { alpha: 0.12, angle: 0.6 } });
      paint(ctx, roundRect(x - 110, y - 32, 220, 56, 28), '#fffaf0', seed + 1, { tex: false });
      dot(ctx, x + 140, y - 146, 34, '#fffaf0', seed + 2);
    } },
    // 跟裝飾裡的蝴蝶結一樣，大一倍；中間的結坐在樹尖上
    bow: { name: '大蝴蝶結', icon: [0, 30, 0.19], draw(ctx, x, y, seed) { bowAt(ctx, x, y - 26, 4.2, seed, 8); } },
    mint: stickerTopper('mint', 2.0, 39, [-40, -38, 39, 39]),
    gingerbread: stickerTopper('gingerbread', 1.6, 62, [-50, -57, 48, 62]),
    cupcake: stickerTopper('cupcake', 1.7, 54, [-41, -57, 41, 54]),
    bell: stickerTopper('bell', 1.8, 47, [-38, -57, 39, 47])
  };


  // ---------- 小動物（坐姿，腳底在 0,0） ----------
  // 狗狗是作者自己畫的（dog.png）：ax、ay 是圖上腳底的位置，h 是頭頂到腳底的像素；畫出來 DOG_H 單位高
  const DOG = { src: 'dog.png', ax: 161.7, ay: 449.4, h: 431.4 }, DOG_H = 330;
  const dogImg = typeof Image === 'undefined' ? null : new Image();
  const dogLoaded = new Promise(res => { if (!dogImg) return res(); dogImg.onload = dogImg.onerror = () => res(); });
  if (dogImg) {
    let base = '';
    try { base = (global.document && global.document.currentScript && global.document.currentScript.src) || global.location.href; } catch (e) { }
    try { dogImg.src = new URL(DOG.src, base).href; } catch (e) { dogImg.src = DOG.src; }
  }
  const ANIMALS = {
    bear: { name: '小熊', draw(ctx, seed) {
      const col = '#9c5b34', light = '#e7bf92';
      paint(ctx, [circle(-62, -262, 30), circle(62, -262, 30)], col, seed, { tex: false });
      dot(ctx, -62, -262, 14, light, seed + 1); dot(ctx, 62, -262, 14, light, seed + 2);
      paint(ctx, [ellipse(0, -88, 98, 92), circle(0, -205, 82), ellipse(-54, -14, 38, 24), ellipse(54, -14, 38, 24)], col, seed + 3, { tex: { alpha: 0.15, angle: 1.3 } });
      paint(ctx, ellipse(0, -80, 56, 52), light, seed + 4, { tex: false });
      paint(ctx, ellipse(0, -180, 38, 28), light, seed + 5, { tex: false });
      dot(ctx, -30, -214, 8, C.ink, seed + 6); dot(ctx, 30, -214, 8, C.ink, seed + 7);
      dot(ctx, 0, -190, 13, '#3b2416', seed + 8);
      ctx.save(); ctx.globalAlpha *= 0.7; dot(ctx, -55, -184, 13, C.pink, seed + 9); dot(ctx, 55, -184, 13, C.pink, seed + 10); ctx.restore();
    } },
    dog: { name: '狗狗', draw(ctx) {
      if (!dogImg || !dogImg.complete || !dogImg.naturalWidth) return;
      const k = DOG_H / DOG.h;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(dogImg, -DOG.ax * k, -DOG.ay * k, dogImg.naturalWidth * k, dogImg.naturalHeight * k);
      ctx.restore();
    } },
    cat: { name: '小貓', draw(ctx, seed) {
      const col = '#f2a24a', dark = '#d07c2a';
      line(ctx, quad([80, -40], [150, -60], [128, -150]), 22, col, seed);
      paint(ctx, [orient([[-76, -230], [-60, -318], [-18, -262]]), orient([[76, -230], [60, -318], [18, -262]])], col, seed + 1, { tex: false });
      paint(ctx, [orient([[-62, -244], [-56, -296], [-32, -262]]), orient([[62, -244], [56, -296], [32, -262]])], '#f7b9c9', seed + 2, { tex: false });
      const body = paint(ctx, [ellipse(0, -84, 90, 86), ellipse(0, -205, 86, 74), ellipse(-48, -12, 32, 20), ellipse(48, -12, 32, 20)], col, seed + 3, { tex: false });
      ctx.save(); clipTo(ctx, body);
      [[-20, -270, -14, -236], [0, -274, 0, -238], [20, -270, 14, -236], [-90, -90, -50, -84], [90, -90, 50, -84], [-88, -60, -54, -56], [88, -60, 54, -56]].forEach(([a, b, c, d], i) => line(ctx, [[a, b], [c, d]], 10, dark, seed + 10 + i));
      ctx.restore();
      paint(ctx, ellipse(0, -76, 48, 46), '#fff3e0', seed + 4, { tex: false });
      dot(ctx, -30, -206, 8, C.ink, seed + 5); dot(ctx, 30, -206, 8, C.ink, seed + 6);
      paint(ctx, orient([[-10, -188], [10, -188], [0, -176]]), '#e86a7a', seed + 7, { tex: false, wob: 0.4 });
      [[-36, -180, -86, -186], [-36, -172, -84, -166], [36, -180, 86, -186], [36, -172, 84, -166]].forEach(([a, b, c, d], i) => line(ctx, [[a, b], [c, d]], 3, '#7a4a2a', seed + 20 + i));
      ctx.save(); ctx.globalAlpha *= 0.6; dot(ctx, -52, -180, 12, C.pink, seed + 8); dot(ctx, 52, -180, 12, C.pink, seed + 9); ctx.restore();
    } },
    penguin: { name: '企鵝', draw(ctx, seed) {
      paint(ctx, [ellipse(-40, -8, 34, 16), ellipse(40, -8, 34, 16)], C.orange, seed, { tex: false });
      paint(ctx, [ellipse(0, -140, 104, 140), ellipse(-96, -120, 24, 64, 0.35), ellipse(96, -120, 24, 64, -0.35)], '#2b3552', seed + 1, { tex: { alpha: 0.15, color: '#5a6a90' } });
      paint(ctx, [ellipse(0, -100, 74, 92), ellipse(-30, -200, 36, 34), ellipse(30, -200, 36, 34)], '#fffaf2', seed + 2, { tex: false });
      dot(ctx, -28, -206, 8, C.ink, seed + 3); dot(ctx, 28, -206, 8, C.ink, seed + 4);
      paint(ctx, orient([[-16, -186], [16, -186], [0, -164]]), C.orange, seed + 5, { tex: false, wob: 0.5 });
      paint(ctx, roundRect(-78, -156, 156, 26, 13), C.red, seed + 6, { tex: false });
      paint(ctx, roundRect(30, -148, 30, 62, 12), C.red, seed + 7, { tex: false });
      ctx.save(); ctx.globalAlpha *= 0.7; dot(ctx, -54, -178, 12, C.pink, seed + 8); dot(ctx, 54, -178, 12, C.pink, seed + 9); ctx.restore();
    } },
    deer: { name: '麋鹿', draw(ctx, seed) {
      const col = '#b5743f', ant = '#7a4a2a';
      [-1, 1].forEach((d, i) => {
        line(ctx, [[d * 40, -262], [d * 62, -330], [d * 50, -372]], 13, ant, seed + i);
        line(ctx, [[d * 58, -318], [d * 100, -344]], 11, ant, seed + 2 + i);
        line(ctx, [[d * 56, -350], [d * 80, -386]], 10, ant, seed + 4 + i);
      });
      paint(ctx, [ellipse(-86, -232, 30, 14, 0.4), ellipse(86, -232, 30, 14, -0.4)], col, seed + 6, { tex: false });
      paint(ctx, [ellipse(0, -86, 92, 88), circle(0, -205, 76), ellipse(-50, -12, 34, 20), ellipse(50, -12, 34, 20)], col, seed + 7, { tex: { alpha: 0.14, angle: 1.3 } });
      paint(ctx, ellipse(0, -78, 50, 48), '#ecc79c', seed + 8, { tex: false });
      paint(ctx, ellipse(0, -176, 42, 30), '#ecc79c', seed + 9, { tex: false });
      dot(ctx, -28, -214, 8, C.ink, seed + 10); dot(ctx, 28, -214, 8, C.ink, seed + 11);
      dot(ctx, 0, -186, 17, '#e2392f', seed + 12);
      dot(ctx, -6, -192, 5, '#ff9c92', seed + 13);
    } }
  };
  const GIFT_COLORS = [['#e2473b', '#f6c945'], ['#3e7fd4', '#f38fc4'], ['#f6c945', '#e2473b'], ['#4caf62', '#fffaf0'], ['#f38fc4', '#fffaf0'], ['#8a6cc8', '#ffe58a']];
  function gift(ctx, x, y, s, ci, seed) {
    const [box, rib] = GIFT_COLORS[ci % GIFT_COLORS.length];
    const w = 120 * s, h = 92 * s;
    paint(ctx, rect(x - w / 2, y - h, w, h), box, seed, { tex: { alpha: 0.12, angle: 1.4 } });
    paint(ctx, rect(x - w / 2 - 8 * s, y - h - 26 * s, w + 16 * s, 30 * s), box, seed + 1, { tex: false });
    ctx.save(); ctx.globalAlpha *= 0.18; paint(ctx, rect(x - w / 2, y - h + 4 * s, w, 10 * s), '#000', seed + 2, { tex: false }); ctx.restore();
    line(ctx, [[x, y - h - 26 * s], [x, y - 2]], 18 * s, rib, seed + 3);
    line(ctx, [[x - w / 2 - 8 * s, y - h - 11 * s], [x + w / 2 + 8 * s, y - h - 11 * s]], 14 * s, rib, seed + 4);
    paint(ctx, [ellipse(x - 22 * s, y - h - 40 * s, 22 * s, 15 * s, -0.5), ellipse(x + 22 * s, y - h - 40 * s, 22 * s, 15 * s, 0.5)], rib, seed + 5, { tex: false });
    dot(ctx, x, y - h - 30 * s, 9 * s, rib, seed + 6);
  }
  // 打開後的禮物盒：盒身、露出來的小紙條
  function giftBase(ctx, x, y, s, ci, seed) {
    const [box, rib] = GIFT_COLORS[ci % GIFT_COLORS.length];
    const w = 120 * s, h = 92 * s;
    ctx.save(); ctx.translate(x + 10 * s, y - h - 8 * s); ctx.rotate(0.28);
    paint(ctx, rect(-11 * s, -58 * s, 22 * s, 70 * s), '#fffaf0', seed + 9, { tex: false, wob: 0.8 });
    line(ctx, [[-12 * s, -30 * s], [12 * s, -30 * s]], 6 * s, C.red, seed + 10);
    ctx.restore();
    paint(ctx, rect(x - w / 2, y - h, w, h), box, seed, { tex: { alpha: 0.12, angle: 1.4 } });
    ctx.save(); ctx.globalAlpha *= 0.4; paint(ctx, rect(x - w / 2 + 6 * s, y - h, w - 12 * s, 14 * s), '#000', seed + 7, { tex: false }); ctx.restore();
    line(ctx, [[x, y - h + 12 * s], [x, y - 2]], 18 * s, rib, seed + 3);
  }
  // 禮物蓋子：y 是蓋子底部
  function giftLid(ctx, x, y, s, ci, seed) {
    const [box, rib] = GIFT_COLORS[ci % GIFT_COLORS.length];
    const w = 120 * s;
    paint(ctx, rect(x - w / 2 - 8 * s, y - 26 * s, w + 16 * s, 30 * s), box, seed + 1, { tex: false });
    line(ctx, [[x, y - 26 * s], [x, y + 2 * s]], 18 * s, rib, seed + 8);
    line(ctx, [[x - w / 2 - 8 * s, y - 11 * s], [x + w / 2 + 8 * s, y - 11 * s]], 14 * s, rib, seed + 4);
    paint(ctx, [ellipse(x - 22 * s, y - 40 * s, 22 * s, 15 * s, -0.5), ellipse(x + 22 * s, y - 40 * s, 22 * s, 15 * s, 0.5)], rib, seed + 5, { tex: false });
    dot(ctx, x, y - 30 * s, 9 * s, rib, seed + 6);
  }
  function hearts(ctx, x, y, s, alpha, seed) {
    ctx.save(); ctx.globalAlpha *= alpha;
    paint(ctx, move(heartPts(2.4 * s), x, y), C.red, seed, { tex: false, wob: 0.6 });
    ctx.restore();
  }

  // ---------- 動物挑選規則 ----------
  // 誰會來：大多是狗狗；背景選貓咪樂園時是小貓。每隻有幾句自己的來意（後面會接「，還帶了一份禮物給你！」）
  const STORIES = {
    dog: ['狗狗一路搖著尾巴跑來，說也想跟你一起過聖誕節', '狗狗聞了聞你的樹，開心得轉了三圈', '狗狗跑了好遠好遠，就是想第一個來看你的樹',
      '白白的狗狗踩著雪跑來，差點跟雪地分不出來', '狗狗看到你的樹亮晶晶的，尾巴搖個不停', '狗狗說聖誕節最想見的就是你，一大早就出門了',
      '狗狗在樹下偷偷等了好久，就想看你開心的樣子', '狗狗把蓬蓬的尾巴梳得漂漂亮亮，特地來找你'],
    cat: ['小貓在屋頂上散步，被你的樹吸引，輕輕跳了下來', '小貓說這是牠今年看過最可愛的一棵樹', '小貓追著一顆滾來滾去的彩球，一路追到了你的樹下'],
    bear: ['小熊冬眠到一半醒來，聞到聖誕節的味道就跑來了', '小熊在森林裡散步，看到你的樹亮晶晶，就循著光找過來了', '小熊說牠找了一整年，終於找到最想一起過聖誕節的樹'],
    deer: ['小鹿看到你的樹在雪地裡閃閃發亮，忍不住停下腳步', '小鹿在雪地裡跑了好遠，就為了來看你的聖誕樹', '小鹿說你的樹好亮，牠在很遠的山上就看到了'],
    penguin: ['企鵝從南極搭了好久的船，就為了來看你的聖誕樹', '企鵝一搖一擺地走來，說這裡比南極還溫暖', '企鵝滑著冰一路溜過來，差點撞到你的樹']
  };
  const CAT_LAND = '貓咪樂園的小貓派代表來看你的樹';
  // 特別的故事：樹符合這些樣子時，有機會換成這些（不是每次都會發生）
  function specialStories(tree) {
    const out = [], has = k => tree.items.some(it => it.k === k);
    if (tree.base === 'snowman') out.push(['penguin', '企鵝看到雪人，以為遇到了老朋友']);
    if (tree.topper === 'bell' || has('bell')) out.push(['deer', '小鹿聽到叮叮噹噹的鈴鐺聲，開心地循著聲音找過來']);
    if (has('coin') || has('gummy')) out.push(['bear', '小熊聞到甜甜的香味，忍不住跑過來了']);
    if (!tree.items.length && tree.garland === 'none' && tree.lights === 'none' && tree.topper === 'none') out.push(['dog', '狗狗說：簡簡單單的樹，也好美']);
    return out;
  }
  const SPECIAL_CHANCE = 0.45;
  function pickAnimals(tree, rand) {
    tree = clean(tree);
    const r = rand || Math.random, story = k => STORIES[k][Math.floor(r() * STORIES[k].length)];
    let kind = 'dog', reason;
    if (tree.bg === 'catland') {
      kind = 'cat';
      reason = r() < SPECIAL_CHANCE ? CAT_LAND : story('cat');
    } else {
      const special = specialStories(tree);
      if (special.length && r() < SPECIAL_CHANCE) { const sp = special[Math.floor(r() * special.length)]; kind = sp[0]; reason = sp[1]; }
      else reason = story('dog');
    }
    return { animals: [kind], reason: reason, title: ANIMALS[kind].name + '來送禮了！', total: tree.items.length };
  }


  // ---------- 設定整理 ----------
  function clean(t) {
    t = t && typeof t === 'object' ? t : {};
    const pick = (v, obj, d) => (Object.prototype.hasOwnProperty.call(obj, v) ? v : d);
    return {
      base: pick(t.base, BASES, 'pine'), bg: SCENES[t.bg] || t.bg === 'photo' ? t.bg : !t.bg || t.bg === 'solid' || BGS[t.bg] ? 'solid' : 'village',
      color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color.toLowerCase() : BGS[t.bg] ? BGS[t.bg].color : '#2f7a3e',
      garland: pick(t.garland, GARLANDS, 'none'), lights: pick(t.lights, LIGHTS, 'none'),
      topper: pick(t.topper, TOPPERS, 'none'), face: ['none', 'smile', 'sleepy'].indexOf(t.face) >= 0 ? t.face : 'none', snow: t.snow !== false, merry: t.merry !== false, label: t.label !== false,
      fx: Math.round(num(t.fx, -600, 600, 0)), fy: Math.round(num(t.fy, -600, 600, 0)), note: Math.round(num(t.note, -1, 99, -1)),
      items: (Array.isArray(t.items) ? t.items : []).filter(it => it && STICKERS[it.k] && (it.k !== 'photo-ball' || (typeof it.p === 'string' && BALL_ID.test(it.p)))).slice(0, 60).map(it => {
        const o = { k: it.k, x: num(it.x, 0, W, CX), y: num(it.y, 0, H, 960), s: num(it.s, 0.4, 2.5, 1), r: num(it.r, -180, 180, 0) };
        if (it.k === 'photo-ball') o.p = it.p;
        return o;
      })
    };
  }
  function num(v, a, b, d) { const n = Number(v); return isFinite(n) ? Math.min(b, Math.max(a, n)) : d; }

  // ---------- 場景 ----------
  // 畫面比 9:16 寬的時候，背景往左右延伸：kit.L、kit.R 是左右邊界（場景座標，平常是 0 和 W）
  function extOf() { return [kit.L == null ? 0 : kit.L, kit.R == null ? W : kit.R]; }
  // 延伸出來的左右兩塊（中間原本的樣子不變，兩邊另外補）
  function margins() {
    const [L, R] = extOf(), out = [];
    if (L < 0) out.push([L, 0, 1]);
    if (R > W) out.push([W, R, 2]);
    return out;
  }
  function snowDots(ctx, seed, color) {
    const dots = (r, n, x0, w, sd) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + 20 + r() * (w - 40), y = 40 + r() * 1400, rr = 5 + r() * 7 + (r() < 0.12 ? 5 : 0);
        paint(ctx, ellipse(x, y, rr, rr * (0.8 + r() * 0.3), r() * 3), color, sd + i, { tex: false, wob: rr * 0.12, bristle: 0.8, step: 2.5 });
      }
    };
    dots(rng(seed + 3), 64, 0, W, seed + 10);
    margins().forEach(([a, b, k]) => dots(rng(seed + 300 * k), Math.round((64 * (b - a)) / W), a, b - a, seed + 400 * k));
  }
  // 整片背景色＋筆觸（中間和兩邊分開畫，中間不會因為畫面寬度而改變）
  function fillWide(ctx, color, seed, alpha) {
    const [L, R] = extOf(), all = [rect(L, 0, R - L, H)];
    ctx.fillStyle = color;
    ctx.fillRect(L, 0, R - L, H);
    texture(ctx, [rect(0, 0, W, H)], seed + 1, { alpha: alpha, angle: -0.35, n: 14, clip: all });
    texture(ctx, [rect(0, 0, W, H)], seed + 2, { alpha: 0.035, angle: 0.4, n: 10, color: '#ffffff', clip: all });
    margins().forEach(([a, b, k]) => {
      const n = Math.max(2, Math.round((14 * (b - a)) / W));
      texture(ctx, [rect(a, 0, b - a, H)], seed + 50 * k, { alpha: alpha, angle: -0.35, n: n, clip: all });
      texture(ctx, [rect(a, 0, b - a, H)], seed + 60 * k, { alpha: 0.035, angle: 0.4, n: Math.max(1, Math.round(n * 0.7)), color: '#ffffff', clip: all });
    });
  }
  // 除了純色，背景（場景插畫、照片）都蓋一層淡淡的深藍，調暗一點點，讓聖誕樹比較突出。a 是深淺（0～1）
  const BACK_DIM = { rgb: '16,20,44', a: 0.14 };
  function drawBackdrop(ctx, tree, seed, o) {
    const pal = paletteOf(tree, o), sc = SCENES[tree.bg];
    let dim = false;
    if (tree.bg === 'photo' && o && o.photo) {
      // 照片：裁成剛好蓋滿畫面（下載的 9:16 圖就是中間那一塊）
      const src = o.photo, [L, R] = extOf(), iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height;
      const tw = R - L, sc2 = Math.max(tw / iw, H / ih), sw = tw / sc2, sh = H / sc2;
      ctx.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, L, 0, tw, H);
      dim = true;
    } else if (sc) {
      sc.draw(ctx, seed, kit);
      dim = true;
    } else {
      const c = hexRgb(pal.color), lum = luminance(c[0], c[1], c[2]);
      fillWide(ctx, pal.color, seed, lum > 0.7 ? 0.02 : 0.055);
    }
    // 選背景的小圖（o.dim === false）保留原本的亮度；雪花點畫在上面，不會跟著變暗
    if (dim && BACK_DIM.a > 0 && !(o && o.dim === false)) {
      const [L, R] = extOf();
      ctx.save();
      ctx.fillStyle = 'rgba(' + BACK_DIM.rgb + ',' + BACK_DIM.a + ')';
      ctx.fillRect(L - 4, -4, R - L + 8, H + 8);
      ctx.restore();
    }
    if (tree.snow) snowDots(ctx, seed, pal.dots);
  }
  function groundShape(dy, x0, x1) {
    x0 = x0 == null ? -40 : x0;
    x1 = x1 == null ? W + 40 : x1;
    const p = [[x0, H + 40]];
    for (let x = x0; x <= x1; x += 30) p.push([x, 1478 + dy - 34 * Math.sin((Math.PI * Math.max(0, Math.min(W, x))) / W) + 9 * Math.sin(x / 61 + dy)]);
    p.push([x1, H + 40]);
    return orient(p);
  }
  function groundOf(tree) { const sc = SCENES[tree.bg]; return sc && sc.ground ? sc.ground : 'snow'; }
  function drawGround(ctx, seed, kind) {
    const g = GROUNDS[kind] || GROUNDS.snow, r = rng(seed + 2);
    if (g.image) return;
    // 先畫所有後面那層，再畫前面那層，接縫才不會露出一條線
    paint(ctx, groundShape(-26), g.back, seed, { tex: false, wob: 3 });
    margins().forEach(([a, b, k]) => paint(ctx, groundShape(-26, a - 40, b + 40), g.back, seed + 20 * k, { tex: false, wob: 3 }));
    paint(ctx, groundShape(0), g.front, seed + 1, { tex: false, wob: 3 });
    margins().forEach(([a, b, k]) => paint(ctx, groundShape(0, a - 40, b + 40), g.front, seed + 20 * k + 1, { tex: false, wob: 3 }));
    for (let i = 0; i < 9; i++) {
      const x = 60 + r() * 960, y = 1600 + r() * 280, w = 50 + r() * 90;
      brush(ctx, quad([x - w, y], [x, y - 10 - r() * 8], [x + w, y]), 9, g.drift, seed + 3 + i, { taper: u => Math.sin(Math.PI * u) });
    }
  }
  function drawBase(ctx, tree, seed, o) {
    // 基底直接站在地上（不再墊一圈橢圓的白雪）
    const base = BASES[tree.base], pal = paletteOf(tree, o);
    base.draw(ctx, pal, seed + hash(tree.base) % 1000, tree);
  }
  function drawDecorations(ctx, tree, seed, glow) {
    const base = BASES[tree.base];
    drawGarland(ctx, tree, seed + 100);
    drawLights(ctx, tree, seed + 200, glow);
    const tp = TOPPERS[tree.topper];
    if (tp && tp.draw) {
      // 樹頂跟著基底的大小（雪人比較小，樹頂也小一點）
      const ts = base.topScale || 1;
      ctx.save(); ctx.translate(base.top[0], base.top[1]); ctx.scale(ts, ts);
      tp.draw(ctx, 0, 0, seed + 400);
      ctx.restore();
    }
  }
  // 雪人的臉：煤炭眼睛、紅蘿蔔鼻子（x, y 是兩眼中間）
  function snowFace(ctx, x, y, style, seed, s) {
    if (s && s !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); snowFace(ctx, 0, 0, style, seed, 1); ctx.restore(); return; }
    if (style === 'sleepy') {
      [-1, 1].forEach((d, i) => line(ctx, quad([x + d * 48 - 16, y], [x + d * 48, y + 14], [x + d * 48 + 16, y], 8), 8, '#2b2623', seed + 80 + i));
    } else {
      dot(ctx, x - 48, y, 13, '#2b2623', seed + 82);
      dot(ctx, x + 48, y, 13, '#2b2623', seed + 83);
    }
    paint(ctx, orient([[x - 8, y + 30], [x + 92, y + 58], [x - 8, y + 78]]), C.orange, seed + 84, { tex: false });
    if (style !== 'none') {
      [[-50, 98], [-26, 112], [0, 117], [26, 112], [50, 98]].forEach(([dx, dy], i) => dot(ctx, x + dx, y + dy, 7, '#2b2623', seed + 90 + i));
    }
  }
  // 臉的位置（已加上使用者調整的位移）
  function faceAnchors(treeIn) {
    const t = clean(treeIn), base = BASES[t.base];
    if (t.base === 'snowman') return base.faces.map(f => [f[0] + t.fx, f[1] + t.fy, f[2]]);
    if (t.face === 'none') return [];
    return base.faces.map(f => [f[0] + t.fx, f[1] + t.fy, f[2]]);
  }
  function drawFaces(ctx, treeIn, seed) {
    const t = clean(treeIn);
    faceAnchors(t).forEach((f, i) => {
      if (t.base === 'snowman') snowFace(ctx, f[0], f[1], t.face, seed + 300, f[2]);
      else face(ctx, f[0], f[1], f[2], t.face, seed + 300 + i * 20);
    });
  }
  // 點得到臉的範圍
  function faceHits(treeIn) {
    const t = clean(treeIn);
    return faceAnchors(t).map(f => (t.base === 'snowman' ? { x: f[0] + 10 * f[2], y: f[1] + 50 * f[2], r: 125 * f[2] } : { x: f[0], y: f[1] + 30 * f[2], r: 100 * f[2] }));
  }
  // 臉可以移動的範圍：不超出基底的外框
  function faceRange(treeIn) {
    const t = clean(treeIn), base = BASES[t.base], bb = bbox([].concat.apply([], base.shapes())), m = 70;
    const anchors = t.base === 'snowman' ? base.faces.map(f => [f[0], f[1] + 30 * f[2]]) : base.faces;
    let x0 = -Infinity, x1 = Infinity, y0 = -Infinity, y1 = Infinity;
    anchors.forEach(a => {
      x0 = Math.max(x0, bb.x + m - a[0]); x1 = Math.min(x1, bb.x + bb.w - m - a[0]);
      y0 = Math.max(y0, bb.y + m - a[1]); y1 = Math.min(y1, bb.y + bb.h - m - a[1]);
    });
    return { x0: Math.ceil(Math.min(0, x0)), x1: Math.floor(Math.max(0, x1)), y0: Math.ceil(Math.min(0, y0)), y1: Math.floor(Math.max(0, y1)) };
  }
  function drawSticker(ctx, it, seed) {
    const s = STICKERS[it.k];
    if (!s) return;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate((it.r || 0) * Math.PI / 180);
    ctx.scale(it.s || 1, it.s || 1);
    s.draw(ctx, seed != null ? seed : hash(it.k), it);
    ctx.restore();
  }
  function drawAnimal(ctx, kind, x, y, s, seed, flip) {
    const a = ANIMALS[kind];
    if (!a) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.save(); ctx.globalAlpha *= 0.16; paint(ctx, ellipse(0, 0, 110 * s, 18 * s), '#3a4a6a', seed + 999, { tex: false }); ctx.restore();
    ctx.scale(flip ? -s : s, s);
    a.draw(ctx, seed);
    ctx.restore();
  }
  // 留言禮物堆的位置
  const GIFT_SLOTS = [[452, 1560, 0.7], [628, 1566, 0.66], [540, 1590, 0.62], [362, 1592, 0.6], [718, 1596, 0.6], [290, 1556, 0.55], [790, 1552, 0.55], [470, 1620, 0.5], [610, 1624, 0.5], [540, 1532, 0.5]];
  // 狗狗的尾巴比較長：站的位置往中間一點，手機畫面左右被裁掉時尾巴也看得到
  const ANIMAL_SPOTS = [{ x: 772, y: 1600, gx: 602, gy: 1590, gift: 0.95 }, { x: 212, y: 1606, gx: 386, gy: 1592, gift: 0.9 }];
  function textLine(ctx, str, x, y, size, font, color, seed, o) {
    o = o || {};
    ctx.save();
    ctx.font = font.replace('{s}', size);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    const chars = Array.from(str), r = rng(seed);
    const widths = chars.map(c => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + (o.track || 0) * (chars.length - 1);
    let cx = x - total / 2;
    const at = chars.map((c, i) => { const p = [cx + widths[i] / 2, y + (r() - 0.5) * size * (o.jitter || 0.06), (r() - 0.5) * (o.tilt || 0.1)]; cx += widths[i] + (o.track || 0); return p; });
    // 先描一圈深色的邊（字壓在亮的圖案上也看得清楚），再填字
    const pass = draw => chars.forEach((c, i) => { ctx.save(); ctx.translate(at[i][0], at[i][1]); ctx.rotate(at[i][2]); draw(c, -widths[i] / 2); ctx.restore(); });
    if (o.stroke) {
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 12; ctx.strokeStyle = o.stroke;
      pass((c, dx) => ctx.strokeText(c, dx, 0));
      ctx.restore();
    }
    pass((c, dx) => ctx.fillText(c, dx, 0));
    ctx.restore();
    return total;
  }
  function fitText(ctx, str, maxW, size, font) {
    ctx.save(); ctx.font = font.replace('{s}', size);
    let s = size;
    while (s > 20 && ctx.measureText(str).width > maxW) { s -= 2; ctx.font = font.replace('{s}', s); }
    ctx.restore();
    return s;
  }
  const FONT_LATIN = '700 {s}px Gaegu, "Comic Sans MS", cursive';
  const FONT_ZH = '{s}px Huninn, "jf open 粉圓 2.1", "PingFang TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif';
  function drawTexts(ctx, tree, caption, seed, o) {
    const pal = paletteOf(tree, o), g = GROUNDS[groundOf(tree)] || GROUNDS.snow;
    if ((o && o.noTitle) || tree.merry === false) {
      // 歡迎畫面、或使用者關掉了上方的 Merry Christmas：不寫標題
    } else if (tree.bg === 'photo' || (SCENES[tree.bg] && SCENES[tree.bg].image)) {
      const img = tree.bg !== 'photo';
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18;
      textLine(ctx, 'Merry Christmas', CX, 232, 112, FONT_LATIN, '#fff6e2', seed + 1, { tilt: 0.16, jitter: 0.1, track: 2, stroke: img ? pal.color : null, strokeW: 16 });
      ctx.restore();
    } else {
      textLine(ctx, 'Merry Christmas', CX, 232, 112, FONT_LATIN, pal.ink, seed + 1, { tilt: 0.16, jitter: 0.1, track: 2 });
    }
    // 下方的「ＸＸＸ的聖誕樹」：使用者可以關掉（tree.label === false）
    const titled = !!(caption && caption.title) && tree.label !== false;
    if (titled) {
      const s = fitText(ctx, caption.title, 900, 66, FONT_ZH);
      textLine(ctx, caption.title, CX, 1748, s, FONT_ZH, g.ink, seed + 2, { tilt: 0.05, jitter: 0.04, track: 3 });
    }
    if (caption && caption.sub) {
      // 只剩「想說的話」時，字大一點、往上移到中間
      const s = fitText(ctx, caption.sub, 900, titled ? 42 : 52, FONT_ZH);
      textLine(ctx, caption.sub, CX, titled ? 1830 : 1776, s, FONT_ZH, g.sub, seed + 3, { tilt: 0.04, jitter: 0.04, track: 1 });
    }
  }
  // 不會變動的部分：背景、地面、基底、彩帶燈串、樹頂、文字
  function drawStatic(ctx, tree, o) {
    o = o || {};
    const seed = o.seed || 777;
    kit.L = o.ext ? o.ext[0] : 0;
    kit.R = o.ext ? o.ext[1] : W;
    try {
      drawBackdrop(ctx, tree, seed, o);
      drawGround(ctx, seed + 50, groundOf(tree));
    } finally {
      kit.L = 0;
      kit.R = W;
    }
    drawBase(ctx, tree, seed + 60, o);
    drawDecorations(ctx, tree, seed, o.glow);
    drawTexts(ctx, tree, o.caption, seed + 900, o);
  }
  // 紙張顆粒
  const grainCache = {};
  function grain(size) {
    if (grainCache[size]) return grainCache[size];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), img = g.createImageData(size, size), r = rng(12345);
    for (let i = 0; i < size * size; i++) { const v = 128 + (r() - 0.5) * 120; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    return (grainCache[size] = c);
  }
  function drawGrain(ctx, w, h, strength) {
    const pat = ctx.createPattern(grain(256), 'repeat');
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = strength == null ? 0.16 : strength;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  // 整張圖：下載與預覽共用
  function drawScene(ctx, treeIn, o) {
    o = Object.assign({ glow: true }, o || {});
    const tree = clean(treeIn), seed = o.seed || 777;
    drawStatic(ctx, tree, o);
    drawFaces(ctx, tree, seed);
    tree.items.forEach(it => drawSticker(ctx, it, hash(it.k)));
    drawExtras(ctx, tree, o);
    if (o.grain !== false) drawGrain(ctx, W, H, o.grainStrength);
  }
  function drawExtras(ctx, tree, o) {
    const n = Math.min(o.gifts || 0, GIFT_SLOTS.length);
    for (let i = 0; i < n; i++) { const [x, y, s] = GIFT_SLOTS[i]; gift(ctx, x, y, s, i + 2, 5000 + i * 13); }
    (o.animals || []).forEach((k, i) => {
      const sp = ANIMAL_SPOTS[i];
      gift(ctx, sp.gx, sp.gy, sp.gift, i, 7000 + i * 17);
      drawAnimal(ctx, k, sp.x, sp.y, 0.92, 8000 + i * 31, false);
    });
  }

  const kit = { W, H, CX, TAU, C, rng, paint, brush, line, dot, quad, ellipse, circle, rect, roundRect, orient, move, texture, clipTo, starPts, sparklePts, scaleAt, L: 0, R: W, extOf, margins, fillWide };
  global.XmasArt = {
    W, H, CX, BASES, BGS, GARLANDS, LIGHTS, TOPPERS, STICKERS, ANIMALS, ANIMAL_SPOTS, GIFT_SLOTS, STORIES, SCENES, GROUNDS, kit,
    solidPalette, paletteOf, hexRgb, rgbHex, rgbHsl, drawStatic, drawBackdrop, BACK_DIM, groundOf,
    FACES: { none: '不要', smile: '微笑', sleepy: '想睡' },
    rng, hash, clean, inPoly, bbox, scan, pickAnimals,
    drawScene, drawGround, drawBase, drawDecorations, drawSticker, drawAnimal, drawTexts, drawGrain, drawExtras,
    gift, giftBase, giftLid, hearts, lightBulbs, bulbGlow, bulbBody, dot, paint, ellipse, circle, face, snowFace,
    drawFaces, faceAnchors, faceHits, faceRange,
    BALL_R, setBallPhoto, ballPhoto, drawPhotoBall, drawParcel, drawMysteryBox, drawMysteryLid, specialStories,
    ready() { return dogLoaded; },
    area(tree) { const b = BASES[clean(tree).base]; return b.shapes(); },
    stickerRadius(k) { const s = STICKERS[k]; return (s && s.r) || 54; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
