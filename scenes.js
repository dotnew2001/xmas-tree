/* 背景場景：都用 art.js 的手繪筆刷畫，畫面 1080 × 1920，地平線大約在 y = 1450
   © 2026 @dot_new. All rights reserved. 未經同意請勿複製、轉載或改作。 */
(function (A) {
  'use strict';
  const K = A.kit;
  const { W, H, TAU, paint, brush, line, dot, quad, ellipse, circle, rect, roundRect, orient, move, texture, clipTo, starPts, sparklePts, rng } = K;

  // ---------- 小工具 ----------
  // 畫面比 9:16 寬時，背景會往左右延伸（K.margins() 是延伸出來的兩塊）；中間原本的樣子不變
  function sky(ctx, color, seed) { K.fillWide(ctx, color, seed, 0.05); }
  const wave = (base, amp, freq, ph) => x => base + Math.sin(x / freq + ph) * amp + Math.sin(x / (freq * 0.37) + ph * 2) * amp * 0.25;
  function band(ctx, top, color, seed, o) {
    const opts = Object.assign({ tex: { alpha: 0.07, angle: 0.1, n: 10 }, wob: 4 }, o || {});
    const poly = (x0, x1) => { const p = [[x0, H + 40]]; for (let x = x0; x <= x1; x += 24) p.push([x, top(x)]); p.push([x1, H + 40]); return orient(p); };
    // 中間和延伸出來的兩邊一起填色，筆觸的位置照中間那塊產生、裁切用整片，接縫看不出來
    const shapes = [poly(-40, W + 40)].concat(K.margins().map(([a, b]) => poly(a - 40, b + 40)));
    const rs = paint(ctx, shapes, color, seed, Object.assign({}, opts, { tex: false }));
    if (opts.tex !== false) texture(ctx, [rs[0]], seed + 31, Object.assign({}, opts.tex, { clip: rs }));
    return rs;
  }
  function twinkles(ctx, seed, n, y0, y1, color) {
    const put = (r, cnt, x0, w, sd) => {
      for (let i = 0; i < cnt; i++) {
        const x = x0 + 20 + r() * (w - 40), y = y0 + r() * (y1 - y0);
        if (i % 3 === 0) paint(ctx, move(sparklePts(9 + r() * 10, 2.5), x, y), color, sd + i, { tex: false, wob: 0.4, bristle: 0.5 });
        else dot(ctx, x, y, 2.5 + r() * 3, color, sd + i);
      }
    };
    put(rng(seed), n, 0, W, seed + 10);
    K.margins().forEach(([a, b, k]) => put(rng(seed + 900 * k), Math.round((n * (b - a)) / W), a, b - a, seed + 1000 * k));
  }
  // 延伸出來的兩邊也種幾棵小樹，看起來是同一片風景
  function marginPines(ctx, seed, y, h, color, snow) {
    K.margins().forEach(([a, b, k]) => {
      const r = rng(seed + 77 * k);
      for (let x = a + 40 + r() * 60; x < b - 20; x += 120 + r() * 110) pine(ctx, x, y + r() * 24, h * (0.75 + r() * 0.4), color, seed + 300 * k + Math.round(x), snow);
    });
  }
  function moon(ctx, x, y, r, color, skyColor, seed) {
    dot(ctx, x, y, r, color, seed);
    dot(ctx, x + r * 0.46, y - r * 0.2, r * 0.84, skyColor, seed + 1);
  }
  function pine(ctx, x, y, h, color, seed, snow) {
    const w = h * 0.42;
    const tiers = [[0.62, 0.5, 0.26], [0.3, 0.76, 0.44], [0.02, 1, 0]];
    const pts = [[x, y - h]];
    tiers.forEach(([yy, ww, inner]) => { pts.push([x + w * ww, y - h * yy]); if (inner) pts.push([x + w * inner, y - h * yy]); });
    for (let i = tiers.length - 1; i >= 0; i--) { const [yy, ww, inner] = tiers[i]; if (inner) pts.push([x - w * inner, y - h * yy]); pts.push([x - w * ww, y - h * yy]); }
    paint(ctx, rect(x - h * 0.05, y - h * 0.06, h * 0.1, h * 0.1), '#6e4a2e', seed + 1, { tex: false });
    paint(ctx, orient(pts), color, seed, { tex: false });
    if (snow) {
      tiers.forEach(([yy, ww], i) => {
        dot(ctx, x + w * ww * 0.72, y - h * yy - h * 0.03, h * 0.05, '#fbf7ee', seed + 5 + i);
        dot(ctx, x - w * ww * 0.72, y - h * yy - h * 0.03, h * 0.05, '#fbf7ee', seed + 8 + i);
      });
      dot(ctx, x, y - h + h * 0.04, h * 0.045, '#fbf7ee', seed + 12);
    }
  }
  function house(ctx, x, y, w, h, o, seed) {
    const rh = h * 0.7, half = w / 2 + 14;
    if (o.chimney) {
      paint(ctx, rect(x + w * 0.18, y - h - rh * 0.8, w * 0.14, rh * 0.6), o.chimney, seed + 1, { tex: false });
      if (o.smoke) [0, 1, 2].forEach(i => { ctx.save(); ctx.globalAlpha *= 0.8 - i * 0.2; dot(ctx, x + w * 0.25 + i * 16, y - h - rh * 0.9 - i * 34, 12 + i * 5, '#fffaf0', seed + 2 + i); ctx.restore(); });
    }
    paint(ctx, rect(x - w / 2, y - h, w, h + 6), o.wall, seed + 5, { tex: false });
    paint(ctx, orient([[x, y - h - rh], [x + half, y - h + 8], [x - half, y - h + 8]]), o.roof, seed + 6, { tex: false });
    if (o.snow) {
      const cap = [[x, y - h - rh - 6], [x + half * 0.62, y - h - rh * 0.38]];
      for (let k = 6; k >= -6; k--) cap.push([x + (k / 6) * half * 0.6, y - h - rh * 0.36 - (6 - Math.abs(k)) * rh * 0.05 + (k % 2 ? 8 : 0)]);
      cap.push([x - half * 0.62, y - h - rh * 0.38]);
      paint(ctx, cap, '#fbf7ee', seed + 7, { tex: false });
    }
    const win = o.light || '#ffd95a';
    const n = w > 120 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const wx = n === 1 ? x - w * 0.2 : x - w * 0.3 + i * w * 0.6;
      paint(ctx, rect(wx - w * 0.09, y - h * 0.68, w * 0.18, h * 0.26), win, seed + 10 + i, { tex: false, wob: 0.8 });
    }
    paint(ctx, rect(x + (n === 1 ? w * 0.1 : -w * 0.08), y - h * 0.48, w * 0.16, h * 0.48), o.door || '#7a4a2e', seed + 14, { tex: false, wob: 0.8 });
  }
  // ---------- 場景 ----------
  const S = A.SCENES;

  // ---------- 圖片背景（插畫檔）：畫在中間 1080 × 1920；畫面比較寬時，兩邊接上同色的天空、雪線和地面 ----------
  const IMGS = {};
  function sceneImage(file) {
    let im = IMGS[file];
    if (!im) {
      im = IMGS[file] = new Image();
      im.onload = () => { im.ready = true; window.dispatchEvent(new CustomEvent('xmas-image', { detail: file })); };
      im.onerror = () => { im.failed = true; };
      im.src = file;
    }
    return im;
  }
  // 下載圖片前先等背景圖載好
  A.sceneReady = bg => {
    const sc = S[bg];
    if (!sc || !sc.image) return Promise.resolve();
    const im = sceneImage(sc.image);
    if (im.ready || im.failed) return Promise.resolve();
    return new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
  };
  // 把插畫從中間的空白處切成左右兩半，切口淡出，之後兩半可以各自往畫面兩邊靠
  function makeHalves(im, split, f) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const half = (x0, x1, fadeRight) => {
      const c = document.createElement('canvas');
      c.width = x1 - x0; c.height = ih;
      const g = c.getContext('2d');
      g.drawImage(im, -x0, 0);
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createLinearGradient(0, 0, c.width, 0);
      if (fadeRight) { gr.addColorStop(0, '#000'); gr.addColorStop(1 - (2 * f) / c.width, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
      else { gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop((2 * f) / c.width, '#000'); gr.addColorStop(1, '#000'); }
      g.fillStyle = gr;
      g.fillRect(0, 0, c.width, c.height);
      return c;
    };
    return [half(0, split + f, true), half(split - f, iw, false)];
  }
  // 插畫背景（RWD）：下載的 9:16 圖片就是原本的插畫；畫面比較寬時，左右兩邊的房子、樹、小動物
  // 各自靠到畫面兩側，中間空出來給聖誕樹，空出來的地方補上同色的天空、星星、雪線和地面
  // o.split：插畫中間空白處的切線（圖片像素）；o.ridge：那裡雪線的上緣、下緣（場景座標）
  function imageScene(o) {
    A.GROUNDS[o.key] = { image: true, front: '#fbf3e4', back: o.ground, drift: o.ground, ink: o.ink, sub: o.sub };
    const sc = {
      name: o.name, ground: o.key, image: o.file,
      palette: { ink: '#fff3d6', dots: '#fff6e3', tree: ['#3f9a55', '#5fb36a', '#2b7a46'], color: o.sky },
      draw(ctx, seed) {
        const im = sceneImage(o.file), [L, R] = K.extOf();
        if (!im.ready) {
          ctx.fillStyle = o.sky;
          ctx.fillRect(L, 0, R - L, H);
          ctx.fillStyle = o.ground;
          ctx.fillRect(L, o.ridge[1], R - L, H);
          return;
        }
        if (L >= 0 && R <= W) { ctx.drawImage(im, 0, 0, W, H); return; }
        const iw = im.naturalWidth || im.width, sx = W / iw, f = 60;
        if (!sc.halves) sc.halves = makeHalves(im, o.split, f);
        const [lh, rh] = sc.halves;
        // 中間：天空、雪線、地面
        const xs = [];
        for (let x = L - 30; x <= R + 30; x += 20) xs.push(x);
        const wave = (x, amp, ph) => amp * Math.sin(x / 150 + ph);
        ctx.fillStyle = o.sky;
        ctx.fillRect(L - 2, 0, R - L + 4, H);
        paint(ctx, orient([[L - 30, H + 20]].concat(xs.map(x => [x, o.ridge[1] + wave(x, 6, 1)]), [[R + 30, H + 20]])), o.ground, seed + 5, { tex: false, wob: 2 });
        paint(ctx, orient(xs.map(x => [x, o.ridge[0] + wave(x, 8, 0)]).concat(xs.slice().reverse().map(x => [x, o.ridge[1] + wave(x, 6, 1) + 4]))), o.cream, seed + 7, { tex: false, wob: 1.5 });
        // 中間多出來的天空也有星星
        const g0 = L + lh.width * sx, g1 = R - rh.width * sx;
        if (g1 - g0 > 60) {
          const r = rng(seed + 31), n = Math.round((g1 - g0) / 220);
          for (let i = 0; i < n; i++) {
            const x = g0 + 30 + r() * (g1 - g0 - 60), y = 120 + r() * 700, R2 = 26 + r() * 34;
            paint(ctx, move(starPts(R2, R2 * 0.24, 8, r()), x, y), i % 3 === 1 ? '#f6ab9c' : '#fbf1dc', seed + 40 + i, { tex: false, wob: 1 });
          }
          for (let i = 0; i < n * 3; i++) dot(ctx, g0 + 20 + r() * (g1 - g0 - 40), 80 + r() * 1000, 4 + r() * 4, '#fbf6ea', seed + 60 + i);
        }
        // 左右兩半：貼著畫面的兩邊
        ctx.drawImage(lh, L, 0, lh.width * sx, H);
        ctx.drawImage(rh, R - rh.width * sx, 0, rh.width * sx, H);
      }
    };
    return sc;
  }
  S.citystars = imageScene({ key: 'img-city', file: 'bg-taipei.jpg', name: '星空城市', sky: '#151418', ground: '#496382', cream: '#fceedd', split: 470, ridge: [1366, 1387], ink: '#fff3e0', sub: '#d6e2f2' });
  S.dogtown = imageScene({ key: 'img-dogtown', file: 'bg-dogtown-grass.jpg', name: '狗狗小鎮', sky: '#153453', ground: '#9ccd77', cream: '#fbeee0', split: 452, ridge: [1384, 1405], ink: '#2e4a26', sub: '#4b6838' });
  S.catland = imageScene({ key: 'img-cats', file: 'bg-cats.jpg', name: '貓咪樂園', sky: '#935d45', ground: '#deae86', cream: '#fdf0d9', split: 436, ridge: [1379, 1407], ink: '#5a3424', sub: '#7a5040' });

  S.village = {
    name: '月光雪地', ground: 'snow',
    palette: { ink: '#fff3d6', dots: '#fff6e3', tree: ['#3f9a55', '#5fb36a', '#2b7a46'], color: '#284a82' },
    draw(ctx, seed) {
      sky(ctx, '#284a82', seed);
      twinkles(ctx, seed + 3, 30, 60, 1000, '#fff3c4');
      moon(ctx, 860, 340, 74, '#fff1c8', '#284a82', seed + 5);
      band(ctx, wave(1190, 30, 160, 1), '#5b7cb8', seed + 7);
      const r = rng(seed + 8);
      [[60, 1230, 150, 1], [770, 1225, 130, 0], [1050, 1215, 160, 1], [330, 1250, 110, 0]].forEach(([x, y, h, s], i) => pine(ctx, x, y + 30, h, i % 2 ? '#2f6a4a' : '#3a7a52', seed + 20 + i * 15, true));
      marginPines(ctx, seed + 30, 1250, 140, '#356f4e', true);
      band(ctx, wave(1300, 22, 130, 2), '#dce6f4', seed + 9);
      house(ctx, 120, 1318, 170, 120, { wall: '#f6d58a', roof: '#d9473b', snow: true, chimney: '#a8382e', smoke: true }, seed + 40);
      house(ctx, 290, 1300, 110, 90, { wall: '#9fc3e8', roof: '#3a5a9a', snow: true }, seed + 60);
      house(ctx, 945, 1305, 180, 128, { wall: '#f3a88a', roof: '#7a4a2e', snow: true, chimney: '#6e3b1f', smoke: true }, seed + 80);
      house(ctx, 790, 1322, 104, 84, { wall: '#fbf1dc', roof: '#3f8a4a', snow: true }, seed + 100);
      void r;
    }
  };

  // 雪人廣場排在月光雪地後面
  S.snowtown = imageScene({ key: 'img-snowtown', file: 'bg-snowtown.jpg', name: '雪人廣場', sky: '#143048', ground: '#96c6ee', cream: '#f7edda', split: 453, ridge: [1355, 1384], ink: '#203a5c', sub: '#3f5f86' });

  S.mountain = {
    name: '雪山小屋', ground: 'snow',
    palette: { ink: '#fff3d6', dots: '#ffffff', tree: ['#3f9a55', '#5fb36a', '#2b7a46'], color: '#2f7bd0' },
    draw(ctx, seed) {
      sky(ctx, '#2f7bd0', seed);
      paint(ctx, move(starPts(70, 18, 8), 300, 430), '#fffaf0', seed + 3, { tex: false, wob: 1 });
      [[140, 760, 220], [760, 680, 280], [500, 880, 200]].forEach(([x, y, w], i) => brush(ctx, quad([x - w, y], [x, y - 12], [x + w, y + 6]), 18, '#e8f3ff', seed + 4 + i, { alpha: 0.75, taper: u => Math.sin(Math.PI * u) }));
      const peaks = [[-60, 1200], [90, 960], [240, 1120], [420, 900], [600, 1100], [780, 930], [960, 1080], [1140, 980]];
      const p = [[-60, 1500]].concat(peaks).concat([[1140, 1500]]);
      const mtn = paint(ctx, orient(p), '#f3f8fd', seed + 7, { tex: false });
      ctx.save(); clipTo(ctx, mtn);
      for (let i = 1; i < peaks.length - 1; i++) {
        const [x, y] = peaks[i];
        for (let k = 0; k < 4; k++) brush(ctx, [[x + 4 + k * 22, y + 30 + k * 20], [x + 70 + k * 40, y + 200 + k * 30]], 12, '#b9cfec', seed + 10 + i * 5 + k, { alpha: 0.8, taper: u => 1 - u * 0.7 });
      }
      ctx.restore();
      K.margins().forEach(([a, b, k]) => {
        // 接著中間的山往外延伸：高低交錯
        const r2 = rng(seed + 60 * k), pk = [];
        if (k === 1) {
          for (let x = -60, j = 0; x > a - 200; j++) { x -= 150 + r2() * 60; pk.unshift([x, j % 2 ? 1150 + r2() * 40 : 930 + r2() * 70]); }
          pk.unshift([pk[0][0] - 120, 1500]);
          pk.push([-60, 1200], [60, 1500]);
        } else {
          pk.push([1020, 1500], [1140, 980]);
          for (let x = 1140, j = 0; x < b + 200; j++) { x += 150 + r2() * 60; pk.push([x, j % 2 ? 930 + r2() * 70 : 1150 + r2() * 40]); }
          pk.push([pk[pk.length - 1][0] + 120, 1500]);
        }
        const m = paint(ctx, orient(pk), '#f3f8fd', seed + 70 * k, { tex: false });
        ctx.save(); clipTo(ctx, m);
        pk.forEach(([x, y], i) => { if (y < 1100) for (let q = 0; q < 4; q++) brush(ctx, [[x + 4 + q * 22, y + 30 + q * 20], [x + 70 + q * 40, y + 200 + q * 30]], 12, '#b9cfec', seed + 80 * k + i * 5 + q, { alpha: 0.8, taper: u => 1 - u * 0.7 }); });
        ctx.restore();
      });
      band(ctx, x => 1290 - (x / W) * 120, '#e6eef9', seed + 40);
      house(ctx, 880, 1240, 170, 120, { wall: '#5d6f86', roof: '#e2533b', snow: true, chimney: '#4a4a5a', smoke: true }, seed + 50);
      house(ctx, 1020, 1222, 120, 100, { wall: '#8fa3b8', roof: '#e2533b', snow: true }, seed + 70);
      [[160, 1290], [230, 1300]].forEach(([x, y], i) => pine(ctx, x, y, 130 - i * 20, '#2f6a4a', seed + 90 + i * 15, true));
      const r = rng(seed + 95);
      for (let i = 0; i < 7; i++) dot(ctx, 760 + r() * 60, 1150 + r() * 60, 16, '#e4553b', seed + 96 + i);
    }
  };

})(window.XmasArt);
