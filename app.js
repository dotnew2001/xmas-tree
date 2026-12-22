/* Little Moory Xmas｜手機版畫面與操作（純前端：沒有後端、沒有資料庫，照片也只留在手機裡）
   © 2026 @dot_new. All rights reserved. 未經同意請勿複製、轉載或改作。 */
(function () {
  'use strict';
  const A = window.XmasArt;
  const SEED = 777;
  const MAX_ITEMS = 60;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const IN_APP = /Line\/|FBAN|FBAV|Instagram|Threads|MicroMessenger/i.test(navigator.userAgent);

  // ===== 小動物禮物裡的小紙條（想換句子就改這裡） =====
  const NOTES = [
    '今年辛苦了！你比自己以為的還要努力。',
    '那些沒人看見的堅持，我都看見了。',
    '謝謝你今年沒有放棄，明年一定也會有好事發生。',
    '累了就休息一下吧，你已經做得很好了。',
    '願你的冬天有熱可可、暖被窩，還有想見的人。',
    '今年的每一步都算數，包括走得很慢的那幾步。',
    '你很棒，不用等到完美才值得被稱讚。',
    '把今年的辛苦收進禮物盒，明年換成好運氣。',
    '願你被溫柔對待，也記得溫柔對自己。',
    '有些日子很難熬，但你還是撐過來了，真的很了不起。',
    '送你一個大大的擁抱，給努力了一整年的你。',
    '願新的一年，你想做的事都有人陪你一起做。',
    '你的笑容，是今年最好看的裝飾。',
    '不管今年過得怎麼樣，你都值得一個好好的聖誕節。',
    '慢慢來也沒關係，你一直都在往前走。',
    '謝謝你把每一天好好過完，這件事本身就很棒。',
    '願你明年少一點煩惱，多一點睡飽的早晨。',
    '你帶給身邊的人很多溫暖，今天換你被好好照顧。',
    '今年學到的每一件事，都會變成明年的力氣。',
    '願你的願望清單，一項一項慢慢實現。',
    '辛苦的時候記得：你不是一個人。',
    '你被深深愛著，一直都是。',
    '把煩惱掛在樹上當裝飾，看起來其實也挺可愛的。',
    '願好消息像雪花一樣，輕輕落在你身上。',
    '你已經很努力了，今晚就好好放個假吧。',
    '謝謝你一直是你。',
    '明年的你，會很感謝今年沒有放棄的自己。',
    '願每個平凡的日子，都藏著一點小驚喜。',
    '天氣再冷，也願你心裡一直有一盞亮著的燈。',
    '今年的你辛苦了，明年也請多多指教！'
  ];
  // 造訪統計（GoatCounter）：只記「發生了幾次」，不記任何內容或個人資料；沒載入統計時什麼都不做
  function track(path, title) {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title, event: true }); } catch (e) { /* 統計失敗不影響網站 */ }
  }
  const NOTE_END = '上帝祝福你，聖誕快樂！';   // 每封信最後都會加上這一句
  const noteText = (base, i) => NOTES[(((base >= 0 ? base : 0) + i * 11) % NOTES.length + NOTES.length) % NOTES.length];

  // 第一次打開時的樹，和歡迎畫面上的樹
  // 一進畫面的樹：松樹、純色背景（聖誕綠），樹上什麼都還沒掛
  const DEFAULT_TREE = { base: 'pine', bg: 'solid', color: '#2f7a3e', garland: 'none', lights: 'none', topper: 'none', face: 'none', snow: true, merry: true, label: true, items: [] };

  // 首頁封面：紅底插畫 cover.jpg；標題四個字和背景星星都在 cover-parts.png。以下是它們在插畫（887×1774）上的位置
  // words：[x, y, 寬, 高, 在 cover-parts.png 上的 x, y, 寬, 高]；stars：[x, y, 寬, 高, 在 cover-parts.png 上的 x, y, 1＝大星星]
  const COVER = {
    size: [887, 1774], sheet: [1673, 328], art: [0, 1275],
    words: [[128.6, 81.4, 428.2, 149.8, 0, 0, 549, 192], [569.6, 81.4, 189.5, 149.8, 553, 0, 243, 192], [99.4, 222.5, 350.2, 149.8, 800, 0, 449, 192], [462.7, 222.5, 324.5, 149.8, 1253, 0, 416, 192]],
    stars: [[714, 493, 115, 128, 0, 196, 1], [39, 30, 104, 113, 119, 196, 1], [75, 539, 97, 115, 227, 196, 1], [732, 770, 89, 100, 328, 196, 1], [570, 26, 28, 27, 421, 196, 0], [805, 72, 28, 27, 453, 196, 0], [234, 51, 27, 27, 485, 196, 0], [36, 220, 27, 27, 516, 196, 0], [46, 744, 26, 27, 547, 196, 0], [605, 540, 26, 26, 577, 196, 0], [255, 608, 26, 26, 607, 196, 0], [772, 925, 26, 26, 637, 196, 0], [216, 497, 27, 25, 667, 196, 0], [701, 688, 26, 25, 698, 196, 0], [164, 760, 25, 25, 728, 196, 0]],
    // 兩隻狗狗站在樹的兩邊（插畫上的位置）；開場時從左右兩邊跑進來
    dogs: [{ src: 'animal-dog.png', side: 'l', x: 17.8, y: 870, w: 316.5, h: 393.9 }, { src: 'animal-poodle.png', side: 'r', x: 620.6, y: 870, w: 243.8, h: 393.3 }]
  };


  // ---------- 小工具 ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 不能存就算了 */ } }
  };
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(k => {
      const v = attrs[k];
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    (kids || []).forEach(c => { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pickOne = list => list[Math.floor(Math.random() * list.length)];
  const easeOut = u => 1 - Math.pow(1 - u, 3);
  const easeBack = u => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  function loadFonts(text) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.race([
      Promise.all([document.fonts.load('700 112px Gaegu', 'Merry Christmas'), document.fonts.load('66px Huninn', (text || '') + '我的聖誕樹')]),
      sleep(3000)
    ]).catch(() => {});
  }
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* 不支援震動 */ } }
  // HSV ↔ 色碼（給自由選色用）
  function hsvHex(h, s, v) {
    const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return A.rgbHex(f(5) * 255, f(3) * 255, f(1) * 255);
  }
  function hexHsv(hex) {
    const [r, g, b] = A.hexRgb(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
  }
  // 滿版：畫布蓋滿整個區域。比 9:16 寬時，背景往左右延伸（樹和字都完整）；比 9:16 窄時，左右各裁掉一點背景
  function fitCanvas(area, canvas) {
    const r = area.getBoundingClientRect();
    if (!r.width || !r.height) return;
    let w = r.width, left = 0;
    if (w / r.height < 9 / 16) { w = (r.height * 9) / 16; left = (r.width - w) / 2; }
    canvas.style.width = w + 'px';
    canvas.style.height = r.height + 'px';
    canvas.style.left = left + 'px';
    canvas.style.top = '0px';
  }

  // ---------- 畫布：顯示、拖曳、動畫 ----------
  class Stage {
    constructor(canvas, opts) {
      opts = opts || {};
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.ox = 0;
      this.editable = !!opts.editable;
      this.noTitle = !!opts.noTitle;
      this.lock = false;
      this.tree = A.clean({});
      this.caption = { title: '', sub: '' };
      this.photo = null;
      this.extras = { animals: [], gifts: 0 };
      this.sel = -1;
      this.selFace = false;
      this.drag = null;
      this.anim = null;
      this.giftReady = false;
      this.giftOpen = [];
      this.opening = null;
      this.giftT0 = 0;
      this.born = new WeakMap();
      this.popping = false;
      this.layer = document.createElement('canvas');
      this.sprites = new Map();
      this.k = 0;
      this.dirty = true;
      this.needs = true;
      this.visible = true;
      this.last = 0;
      this.prev = 0;
      this.bulbs = [];
      this.loop = this.loop.bind(this);
      if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
      else window.addEventListener('resize', () => this.resize());
      if (window.IntersectionObserver) new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) this.request(); }).observe(canvas);
      this.bind();
      this.resize();
      requestAnimationFrame(this.loop);
    }
    setTree(t) { this.tree = A.clean(t); this.sel = -1; this.selFace = false; this.refresh(true); }
    setCaption(c) { this.caption = c; this.refresh(true); }
    refresh(full) { if (full) this.dirty = true; this.request(); }
    request() { this.needs = true; }
    resize() {
      const r = this.cv.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (!h || (w === this.cv.width && h === this.cv.height && this.k)) return;
      this.cv.width = w; this.cv.height = h;
      this.layer.width = w; this.layer.height = h;
      this.k = h / A.H;
      this.ox = Math.max(0, (w / this.k - A.W) / 2);   // 左右延伸出來的寬度（場景座標）
      this.sprites.clear();
      this.refresh(true);
    }
    photoOpts() { return { photo: this.photo && this.photo.canvas, photoAvg: this.photo && this.photo.avg }; }
    renderLayer() {
      const c = this.layer.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.layer.width, this.layer.height);
      c.setTransform(this.k, 0, 0, this.k, this.ox * this.k, 0);
      A.drawStatic(c, this.tree, Object.assign({ caption: this.caption, glow: 'live', noTitle: this.noTitle, ext: [-this.ox, A.W + this.ox] }, this.photoOpts()));
      this.bulbs = A.lightBulbs(this.tree).filter(b => !b.line);
      this.dirty = false;
    }
    box(key, w, h, ox, oy, fn) {
      let sp = this.sprites.get(key);
      if (sp) return sp;
      const k = this.k, c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * k));
      c.height = Math.max(1, Math.ceil(h * k));
      const x = c.getContext('2d');
      x.setTransform(k, 0, 0, k, ox * k, oy * k);
      fn(x);
      sp = { c: c, ox: ox * k, oy: oy * k };
      this.sprites.set(key, sp);
      return sp;
    }
    blit(sp, x, y, rot, alpha, scale) {
      const ctx = this.ctx, k = this.k;
      ctx.save();
      if (alpha != null) ctx.globalAlpha = alpha;
      ctx.translate((x + this.ox) * k, y * k);
      if (rot) ctx.rotate(rot);
      if (scale != null && scale !== 1) ctx.scale(scale, scale);
      ctx.drawImage(sp.c, -sp.ox, -sp.oy);
      ctx.restore();
    }
    stickerSprite(it) {
      const q = Math.round((it.s || 1) * 20) / 20;
      return this.box('s|' + it.k + '|' + (it.p || '') + '|' + q, 330 * q, 330 * q, 165 * q, 165 * q, x => { x.scale(q, q); A.STICKERS[it.k].draw(x, A.hash(it.k), it); });
    }
    dropSprites(prefix) { Array.from(this.sprites.keys()).forEach(k => { if (k.indexOf(prefix) === 0) this.sprites.delete(k); }); }
    faceSprite(f, i) {
      const t = this.tree, snow = t.base === 'snowman', seed = SEED + 300 + (snow ? 0 : i * 20);
      return this.box('f|' + snow + '|' + t.face + '|' + f[2] + '|' + seed, 320, 290, 160, 110, x => {
        if (snow) A.snowFace(x, 0, 0, t.face, seed, f[2]); else A.face(x, 0, 0, f[2], t.face, seed);
      });
    }
    giftSprite(ci, s, seed) { return this.box('g|' + ci + '|' + s + '|' + seed, 230, 230, 115, 210, x => A.gift(x, 0, 0, s, ci, seed)); }
    giftBaseSprite(ci, s, seed) { return this.box('gb|' + ci + '|' + s + '|' + seed, 230, 260, 115, 235, x => A.giftBase(x, 0, 0, s, ci, seed)); }
    giftLidSprite(ci, s, seed) { return this.box('gl|' + ci + '|' + s + '|' + seed, 240, 170, 120, 115, x => A.giftLid(x, 0, 0, s, ci, seed)); }
    animalSprite(kind, i) { return this.box('a|' + kind + '|' + i + '|' + (A.animalReady(kind) ? 1 : 0), 420, 470, 210, 440, x => A.drawAnimal(x, kind, 0, 0, 0.92, 8000 + i * 31, false)); }
    glowSprite(color) { return this.box('h|' + color, 104, 104, 52, 52, x => A.bulbGlow(x, 0, 0, color, 1, 1)); }
    bulbSprite(color, i) { return this.box('b|' + color + '|' + (i % 5), 40, 52, 20, 22, x => A.bulbBody(x, 0, 0, color, SEED + 800 + (i % 5), true)); }
    waiting() { return this.giftReady && this.extras.animals.some((a, i) => this.giftOpen[i] !== 'open'); }
    loop(now) {
      requestAnimationFrame(this.loop);
      if (!this.k || !this.visible || document.hidden) { this.prev = now; return; }
      const fast = this.anim || this.opening || this.popping;
      const every = REDUCE ? 0 : this.waiting() ? 33 : this.bulbs.length ? 50 : 0;
      if (!this.needs && !fast && !(every && now - this.last >= every)) return;
      this.last = now;
      this.needs = false;
      this.draw(now);
    }
    draw(now) {
      if (this.dirty) this.renderLayer();
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.layer, 0, 0);
      // 燈串一閃一閃：相鄰的燈輪流亮，亮的時候外面有光暈（一輪約 5.7 秒，慢慢亮、慢慢暗）
      this.bulbs.forEach((b, i) => {
        const on = REDUCE ? 1 : clamp(0.5 + 1.3 * Math.sin(now / 900 + (i % 2) * Math.PI + b.ph * 0.35), 0, 1);
        this.blit(this.glowSprite(b.c), b.x, b.y + 6, 0, 0.12 + 0.8 * on);
        if (on > 0.02) this.blit(this.bulbSprite(b.c, i), b.x, b.y, 0, on);
      });
      A.faceAnchors(this.tree).forEach((f, i) => this.blit(this.faceSprite(f, i), f[0], f[1]));
      let popping = false;
      this.tree.items.forEach(it => {
        const t0 = this.born.get(it);
        let sc = 1;
        if (t0 != null) {
          const u = (now - t0) / 340;
          if (u >= 1) this.born.delete(it); else { sc = Math.max(0.04, easeBack(Math.max(0, u))); popping = true; }
        }
        this.blit(this.stickerSprite(it), it.x, it.y, (it.r || 0) * Math.PI / 180, null, sc);
      });
      this.popping = popping;
      this.drawGifts();
      if (this.anim) this.drawArrival(now);
      else this.extras.animals.forEach((kind, i) => {
        const sp = A.ANIMAL_SPOTS[i];
        this.drawAnimalGift(i, sp, now);
        this.blit(this.animalSprite(kind, i), sp.x, sp.y);
      });
      if (this.editable && !this.lock) {
        if (this.sel >= 0 && this.tree.items[this.sel]) {
          const it = this.tree.items[this.sel];
          this.ring(it.x, it.y, A.stickerRadius(it.k) * it.s + 14);
        } else if (this.selFace) {
          A.faceHits(this.tree).forEach(h => this.ring(h.x, h.y, h.r));
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      A.drawGrain(ctx, this.cv.width, this.cv.height);
    }
    ring(x, y, r) {
      const ctx = this.ctx, k = this.k;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.lineWidth = Math.max(2, 5 * k);
      ctx.setLineDash([12 * k, 10 * k]);
      ctx.strokeStyle = '#fff6e2';
      ctx.beginPath(); ctx.arc((x + this.ox) * k, y * k, r * k, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,30,20,0.55)';
      ctx.lineDashOffset = 11 * k;
      ctx.beginPath(); ctx.arc((x + this.ox) * k, y * k, r * k, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    drawGifts() {
      const n = Math.min(this.extras.gifts, A.GIFT_SLOTS.length);
      for (let i = 0; i < n; i++) {
        const [x, y, s] = A.GIFT_SLOTS[i];
        this.blit(this.giftSprite(i + 2, s, 5000 + i * 13), x, y);
      }
    }
    // 小動物帶來的禮物：等著被打開時會跳，點了會打開
    drawAnimalGift(i, sp, now) {
      const seed = 7000 + i * 17, s = sp.gift, h = 92 * s;
      if (this.giftOpen[i] === 'open') {
        this.blit(this.giftBaseSprite(i, s, seed), sp.gx, sp.gy);
        this.blit(this.giftLidSprite(i, s, seed), sp.gx - 96 * s, sp.gy - 6, -1.15);
        return;
      }
      if (this.opening && this.opening.i === i) {
        const u = Math.min(1, (now - this.opening.t0) / 750), e = easeOut(u);
        this.blit(this.giftBaseSprite(i, s, seed), sp.gx, sp.gy);
        const lx = sp.gx - 96 * s * e, ly = sp.gy - h + (h - 6) * u * u - Math.sin(u * Math.PI) * 170;
        this.blit(this.giftLidSprite(i, s, seed), lx, ly, -1.15 * e);
        const ctx = this.ctx;
        ctx.save();
        ctx.setTransform(this.k, 0, 0, this.k, this.ox * this.k, 0);
        ctx.globalAlpha = 1 - u;
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * Math.PI * 2 - Math.PI / 2, d = 30 + 170 * e;
          A.dot(ctx, sp.gx + Math.cos(a) * d, sp.gy - h - 30 + Math.sin(a) * d * 0.8, 9 - (j % 3) * 2, j % 2 ? '#ffe58a' : '#fffaf0', 600 + j);
        }
        ctx.restore();
        if (u >= 1) {
          this.giftOpen[i] = 'open';
          const cb = this.opening.done;
          this.opening = null;
          if (cb) setTimeout(cb, 80);
        }
        return;
      }
      let dy = 0, rot = 0;
      if (this.giftReady && !REDUCE) {
        const u = ((now - this.giftT0 + i * 420) % 1300) / 1300;
        if (u < 0.42) { const v = u / 0.42; dy = -Math.sin(v * Math.PI) * 36; rot = Math.sin(v * Math.PI * 2) * 0.07; }
      }
      this.blit(this.giftSprite(i, s, seed), sp.gx, sp.gy + dy, rot);
    }
    readyGifts() { this.giftReady = true; this.giftT0 = performance.now(); this.request(); }
    resetGifts() { this.giftReady = false; this.giftOpen = []; this.opening = null; this.request(); }
    openGift(i, done) {
      if (!this.giftReady || this.opening || i < 0 || i >= this.extras.animals.length) return false;
      if (this.giftOpen[i] === 'open' || REDUCE) {
        this.giftOpen[i] = 'open';
        this.request();
        if (done) setTimeout(done, 60);
        return true;
      }
      this.opening = { i: i, t0: performance.now(), done: done };
      this.request();
      return true;
    }
    giftAt(p) {
      if (!this.giftReady || this.anim) return -1;
      for (let i = 0; i < this.extras.animals.length; i++) {
        const sp = A.ANIMAL_SPOTS[i];
        if (Math.abs(p[0] - sp.gx) < 100 && p[1] > sp.gy - 200 && p[1] < sp.gy + 40) return i;
      }
      return -1;
    }
    arrive(animals, done) {
      this.extras.animals = animals.slice();
      this.resetGifts();
      if (REDUCE) { this.request(); if (done) setTimeout(done, 200); return; }
      this.anim = { t0: performance.now(), animals: animals.slice(), done: done };
      this.request();
    }
    drawArrival(now) {
      const t = now - this.anim.t0, WALK = 1900, DROP = 520, HEART = 1000;
      let finished = true;
      const ctx = this.ctx, k = this.k;
      this.anim.animals.forEach((kind, i) => {
        const sp = A.ANIMAL_SPOTS[i], dir = i === 0 ? -1 : 1, start = i === 0 ? A.W + this.ox + 230 : -this.ox - 230;
        const tt = t - i * 600;
        if (tt < 0) { finished = false; return; }
        const giftSp = this.giftSprite(i, sp.gift, 7000 + i * 17), animal = this.animalSprite(kind, i);
        if (tt < WALK) {
          finished = false;
          const u = easeOut(tt / WALK), x = start + (sp.x - start) * u, ph = (tt / WALK) * Math.PI * 8;
          const y = sp.y - Math.abs(Math.sin(ph)) * 22 * (1 - u * 0.6);
          this.blit(animal, x, y, Math.sin(ph) * 0.07);
          this.blit(giftSp, x + dir * 112, y - 118, Math.sin(ph + 1) * 0.05);
          return;
        }
        const u = Math.min(1, (tt - WALK) / DROP);
        const fx = sp.x + dir * 112, fy = sp.y - 118;
        const gx = fx + (sp.gx - fx) * easeOut(u), gy = fy + (sp.gy - fy) * u * u - Math.sin(u * Math.PI) * 70;
        if (u < 1) finished = false;
        this.blit(giftSp, gx, gy, (1 - u) * 0.2 * dir);
        const sq = u < 1 ? 0 : Math.max(0, 1 - (tt - WALK - DROP) / 260);
        this.blit(animal, sp.x, sp.y + sq * 6, 0);
        for (let j = 0; j < 3; j++) {
          const hh = (tt - WALK - DROP * 0.6 - j * 170) / HEART;
          if (hh < 0) { finished = false; continue; }
          if (hh >= 1) continue;
          finished = false;
          ctx.save();
          ctx.setTransform(k, 0, 0, k, this.ox * k, 0);
          A.hearts(ctx, sp.x + (j - 1) * 46, sp.y - ((A.ANIMALS[kind] && A.ANIMALS[kind].h) || 360) * 0.92 - 30 - hh * 140, 1 + j * 0.15, Math.sin(hh * Math.PI), 9000 + j);
          ctx.restore();
        }
      });
      if (finished) {
        const cb = this.anim.done;
        this.anim = null;
        if (cb) setTimeout(cb, 120);
      }
    }
    // ----- 點選與拖曳 -----
    toScene(cx, cy) { const r = this.cv.getBoundingClientRect(), u = A.H / r.height; return [(cx - r.left) * u - this.ox, (cy - r.top) * u]; }
    hit(p) {
      const items = this.tree.items;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (Math.hypot(p[0] - it.x, p[1] - it.y) <= A.stickerRadius(it.k) * it.s + 18) return i;
      }
      return -1;
    }
    faceAt(p) { return A.faceHits(this.tree).some(h => Math.hypot(p[0] - h.x, p[1] - h.y) <= h.r); }
    canEdit() { return this.editable && !this.lock; }
    grabbable(p) { return this.giftAt(p) >= 0 || (this.canEdit() && (this.hit(p) >= 0 || this.faceAt(p))); }
    bind() {
      const cv = this.cv;
      cv.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        if (this.grabbable(this.toScene(t.clientX, t.clientY))) e.preventDefault();
      }, { passive: false });
      cv.addEventListener('pointerdown', e => {
        const p = this.toScene(e.clientX, e.clientY), gi = this.giftAt(p);
        if (gi >= 0) { if (this.onGiftTap) this.onGiftTap(gi); return; }
        if (!this.canEdit()) { if (this.onIdleTap) this.onIdleTap(); return; }
        const i = this.hit(p);
        this.selFace = false;
        if (i >= 0) {
          this.sel = i;
          const it = this.tree.items[i];
          this.drag = { id: e.pointerId, dx: it.x - p[0], dy: it.y - p[1], moved: false };
        } else if (this.faceAt(p)) {
          this.sel = -1;
          this.selFace = true;
          this.drag = { id: e.pointerId, face: true, dx: this.tree.fx - p[0], dy: this.tree.fy - p[1], moved: false };
        } else {
          this.sel = -1;
        }
        if (this.drag) {
          try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 有些瀏覽器不支援 */ }
          if (this.onDragStart) this.onDragStart();
        }
        if (this.onSelect) this.onSelect();
        this.request();
      });
      cv.addEventListener('pointermove', e => {
        const p = this.toScene(e.clientX, e.clientY);
        if (!this.drag) {
          if (e.pointerType === 'mouse') cv.style.cursor = this.grabbable(p) ? 'pointer' : '';
          return;
        }
        if (e.pointerId !== this.drag.id) return;
        if (this.drag.face) {
          const rg = A.faceRange(this.tree);
          this.tree.fx = Math.round(clamp(p[0] + this.drag.dx, rg.x0, rg.x1));
          this.tree.fy = Math.round(clamp(p[1] + this.drag.dy, rg.y0, rg.y1));
        } else {
          const it = this.tree.items[this.sel];
          if (!it) return;
          it.x = Math.round(clamp(p[0] + this.drag.dx, 0, A.W));
          it.y = Math.round(clamp(p[1] + this.drag.dy, 0, A.H));
        }
        this.drag.moved = true;
        this.request();
      });
      const end = e => {
        if (!this.drag || e.pointerId !== this.drag.id) return;
        const moved = this.drag.moved;
        this.drag = null;
        if (this.onDragEnd) this.onDragEnd(moved);
      };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
      cv.addEventListener('keydown', e => {
        if (!this.canEdit() || (this.sel < 0 && !this.selFace) || !this.onKey) return;
        if (this.onKey(e)) e.preventDefault();
      });
    }
  }

  // ---------- 照片背景（只在這支手機裡處理，不會上傳） ----------
  // 照片縮到長邊最多 max 像素
  function limitCanvas(img, max) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sc = Math.min(1, max / Math.max(iw, ih));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(iw * sc));
    c.height = Math.max(1, Math.round(ih * sc));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function averageColor(c) {
    const t = document.createElement('canvas');
    t.width = 8; t.height = 14;
    const x = t.getContext('2d');
    x.drawImage(c, 0, 0, 8, 14);
    const d = x.getImageData(0, 0, 8, 14).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    return A.rgbHex(r / n, g / n, b / n);
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  // ---------- 存圖片 ----------
  async function openDownload(o, extra) {
    extra = extra || {};
    const m = $('#dlModal'), img = $('#dlImg'), status = $('#dlStatus');
    $('#dlTitle').textContent = extra.title || '你的聖誕樹圖片';
    $('#dlText').textContent = extra.text || '';
    $('#dlText').hidden = !extra.text;
    $('#dlNextBox').hidden = !extra.next;
    if (extra.next) {
      $('#dlNextLabel').textContent = extra.next.label;
      $('#dlNext').onclick = () => { closeModal(m); extra.next.run(); };
    }
    m._onClose = null;
    openModal(m);
    img.hidden = true;
    status.textContent = '正在畫你的聖誕樹…';
    $('#dlSave').disabled = true;
    $('#dlShare').hidden = true;
    $('#dlHint').textContent = '';
    await Promise.all([loadFonts((o.caption.title || '') + (o.caption.sub || '')), A.sceneReady ? A.sceneReady(A.clean(o.tree).bg) : null, Balls.ready]);
    await sleep(30);
    const c = document.createElement('canvas');
    c.width = A.W; c.height = A.H;
    A.drawScene(c.getContext('2d'), o.tree, { caption: o.caption, animals: o.animals || [], gifts: 0, photo: o.photo && o.photo.canvas, photoAvg: o.photo && o.photo.avg });
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    if (!blob) { status.textContent = '這個瀏覽器畫不出圖片，換一個瀏覽器試試看'; return; }
    if (m.dataset.url) URL.revokeObjectURL(m.dataset.url);
    const url = URL.createObjectURL(blob);
    m.dataset.url = url;
    img.src = url;
    img.hidden = false;
    status.textContent = '直式圖片 1080 × 1920';
    const fname = 'my-christmas-tree.png';
    const save = $('#dlSave');
    save.disabled = false;
    save.onclick = () => { track('save-image', '儲存圖片'); const a = el('a', { href: url, download: fname }); document.body.appendChild(a); a.click(); a.remove(); };
    let file = null, canShare = false;
    try { file = new File([blob], fname, { type: 'image/png' }); canShare = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { canShare = false; }
    if (canShare) {
      const sh = $('#dlShare');
      sh.hidden = false;
      sh.onclick = async () => { track('share-image', '分享圖片'); try { await navigator.share({ files: [file], title: o.caption.title }); } catch (e) { /* 使用者取消分享 */ } };
    }
    $('#dlHint').textContent = IN_APP
      ? '在 LINE、IG、FB 裡打開時常常不能直接下載：請長按上面的圖片儲存，或改用 Safari、Chrome 打開這個網頁。'
      : canShare
        ? 'iPhone 可以按「分享圖片」，再選「儲存影像」存進照片。也可以長按上面的圖片儲存。'
        : '如果沒有開始下載，可以長按（電腦按右鍵）上面的圖片另存。';
  }

  // ---------- 彈出視窗 ----------
  let lastFocus = null;
  function openModal(m) {
    lastFocus = document.activeElement;
    $('#toast').hidden = true;
    m.hidden = false;
    const f = $('[data-autofocus]', m) || $('button', m);
    if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }, 30);
  }
  function closeModal(m) {
    if (m.hidden) return;
    m.hidden = true;
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* 略過 */ } }
    const cb = m._onClose;
    m._onClose = null;
    if (cb) cb();
  }
  function bindModals() {
    $('#noteModal .paper').addEventListener('click', e => { if (noteTyping && !e.target.closest('button')) noteTyping.finish(); });
    $('#noteModal .paper').addEventListener('keydown', e => { if (noteTyping && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); noteTyping.finish(); } });
    $$('.modal').forEach(m => {
      m.addEventListener('click', e => {
        if (e.target.closest('[data-close]')) { closeModal(m); return; }
        if (e.target !== m) return;
        if (m.hasAttribute('data-sticky')) { if (m._nudge) m._nudge(); } else closeModal(m);
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const open = $$('.modal').filter(m => !m.hidden).pop();
      if (open && open.hasAttribute('data-sticky')) { if (open._open) open._open(); }
      else if (open) closeModal(open);
    });
  }
  // 動物通知卡左邊的小動物
  function gpAnimal(kind) {
    const cv = $('#gpAnimal'), x = cv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, cv.width, cv.height);
    if (!kind) return;
    const s = Math.min(0.25, (cv.height - 16) / ((A.ANIMALS[kind] && A.ANIMALS[kind].h) || 360));
    x.setTransform(s, 0, 0, s, cv.width / 2, cv.height - 8);
    A.drawAnimal(x, kind, 0, 0, 1, 8000, false);
  }
  // 信的內容一個字一個字打出來；點一下信紙可以直接看完。版面先用看不見的整封信撐好，打字時不會跳動
  let noteTyping = null;
  function typeLetter(text, endText) {
    const m = $('#noteModal'), paper = $('.paper', m), body = $('#noteText'), end = $('#noteEnd'), ghost = $('#noteGhost');
    if (noteTyping) noteTyping.stop();
    ghost.textContent = '';
    ghost.append(text, el('br'), endText);
    $('#noteAll').textContent = text + endText;
    const done = () => {
      body.textContent = text;
      end.textContent = endText;
      paper.classList.remove('typing');
      noteTyping = null;
    };
    if (REDUCE) { done(); return; }
    paper.classList.add('typing');
    body.textContent = '';
    end.textContent = '';
    const chars = Array.from(text), tail = Array.from(endText), caret = el('span', { class: 'caret' });
    const wait = ch => (/[，、；]/.test(ch) ? 260 : /[。！？!?…]/.test(ch) ? 420 : 85);
    let i = 0, j = 0, timer = 0;
    const step = () => {
      if (i < chars.length) { body.textContent = chars.slice(0, ++i).join(''); body.appendChild(caret); timer = setTimeout(step, wait(chars[i - 1])); return; }
      if (j < tail.length) { end.textContent = tail.slice(0, ++j).join(''); end.appendChild(caret); timer = setTimeout(step, wait(tail[j - 1])); return; }
      finish();
    };
    const finish = () => {
      clearTimeout(timer);
      done();
      const ok = $('#noteOk');
      if (!m.hidden) setTimeout(() => { try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); } }, 50);
    };
    noteTyping = { finish: finish, stop: () => { clearTimeout(timer); noteTyping = null; } };
    timer = setTimeout(step, 480);   // 等信紙飛進來再開始打字
  }
  function showNote(o, onClose) {
    const m = $('#noteModal');
    $('#noteHead').textContent = o.head;
    $('#noteSign').textContent = '—— ' + o.sign;
    const cv = $('#noteAnimal'), x = cv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, cv.width, cv.height);
    const s = Math.min(0.5, (cv.height - 24) / ((A.ANIMALS[o.kind] && A.ANIMALS[o.kind].h) || 360));
    x.setTransform(s, 0, 0, s, cv.width / 2, cv.height - 10);
    A.drawAnimal(x, o.kind, 0, 0, 1, 8000, false);
    m._onClose = () => { if (noteTyping) noteTyping.stop(); if (onClose) onClose(); };
    openModal(m);
    typeLetter(o.text, NOTE_END);
  }

  // ---------- 打開禮物後：先收到一個信件包裹，點包裹才看到信 ----------
  function showParcel(onOpen) {
    const m = $('#parcelModal'), btn = $('#parcelBtn'), cv = $('#parcelCanvas');
    const draw = () => { const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); A.drawParcel(x, 77); };
    if (!cv.dataset.drawn) {
      draw();
      const ready = !document.fonts || !document.fonts.check || document.fonts.check('700 48px Gaegu');
      if (ready) cv.dataset.drawn = '1';
      else loadFonts('').then(() => { draw(); cv.dataset.drawn = '1'; });
    }
    btn.classList.remove('opening');
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      buzz();
      btn.classList.add('opening');
      setTimeout(() => { m._onClose = null; closeModal(m); onOpen(); }, REDUCE ? 0 : 430);
    };
    btn.onclick = open;
    m._open = open;
    m._nudge = () => { if (!opened && btn.animate && !REDUCE) btn.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 560 }); };
    m._onClose = () => { if (!opened) { opened = true; onOpen(); } };
    openModal(m);
  }

  // ---------- 牛牛送的神秘禮物：看完信按「收下了」之後，牛牛抱著禮物出現，點一下打開是一張照片 ----------
  const MYSTERY_PHOTO = 'gift.jpg', MYSTERY_NIU = 'niuniu-gift.png';
  let mysteryPre = null, mysteryRun = 0, mysteryTimers = [];
  function preloadMystery() {
    if (mysteryPre || typeof Image === 'undefined') return;
    mysteryPre = [MYSTERY_NIU, MYSTERY_PHOTO].map(src => { const im = new Image(); im.src = src; return im; });
  }
  function showMystery(onDone) {
    const run = ++mysteryRun;
    mysteryTimers.forEach(clearTimeout);
    mysteryTimers = [];
    const m = $('#mysteryModal'), btn = $('#mysteryBtn'), photo = $('#mysteryPhoto'), img = $('#mysteryImg'), hint = $('#mysteryHint'), ok = $('#mysteryOk');
    preloadMystery();
    if (!$('#mysteryNiu').getAttribute('src')) $('#mysteryNiu').src = MYSTERY_NIU;
    if (!img.getAttribute('src')) img.src = MYSTERY_PHOTO;
    m.classList.remove('opened');
    btn.classList.remove('opening');
    btn.hidden = false;
    photo.hidden = true;
    hint.hidden = false;
    ok.hidden = true;
    let opened = false;
    const later = (fn, ms) => mysteryTimers.push(setTimeout(fn, REDUCE ? 0 : ms));
    const open = () => {
      if (opened) return;
      opened = true;
      buzz();
      btn.classList.add('opening');
      // 照片載好才讓它跳出來（最多等 2.5 秒）
      const loaded = img.complete ? Promise.resolve() : new Promise(res => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); setTimeout(res, 2500); });
      Promise.all([loaded, new Promise(res => later(res, 300))]).then(() => {
        if (m.hidden || run !== mysteryRun) return;
        photo.hidden = false;
        m.classList.add('opened');
        later(() => { btn.hidden = true; }, 500);
        later(() => {
          hint.hidden = true;
          ok.hidden = false;
          try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); }
        }, 650);
      });
    };
    btn.onclick = open;
    m._open = () => { if (!opened) open(); else if (!ok.hidden) closeModal(m); };
    m._nudge = () => { if (!opened && btn.animate && !REDUCE) btn.animate([{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 560, easing: 'ease-out' }); };
    m._onClose = () => { mysteryTimers.forEach(clearTimeout); mysteryTimers = []; if (onDone) onDone(); };
    openModal(m);
  }

  // ---------- 客製化彩球：照片只留在這支手機（記憶體和 localStorage），不會上傳 ----------
  const BALL_MAX = 8, BALL_OUT = 360;
  const Balls = {
    data: {},          // 照片代號 → JPEG（這次打開網頁做過的都留著，按復原時還找得到）
    saved: '',
    ready: Promise.resolve(),
    newId() { return 'b' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); },
    add(canvas) {
      const id = this.newId();
      this.data[id] = canvas.toDataURL('image/jpeg', 0.85);
      A.setBallPhoto(id, canvas);
      return id;
    },
    load() {
      const map = store.get('xmas.balls', null) || {};
      const ids = Object.keys(map).filter(id => /^[a-z0-9]{1,24}$/i.test(id) && typeof map[id] === 'string' && map[id].indexOf('data:image/') === 0);
      this.saved = ids.slice().sort().join(',');
      this.ready = Promise.all(ids.map(id => loadImage(map[id]).then(img => { this.data[id] = map[id]; A.setBallPhoto(id, img); }).catch(() => {})));
      return this.ready;
    },
    count(tree) { return tree.items.filter(it => it.k === 'photo-ball').length; },
    // 只存現在樹上用到的照片；存不下就回傳 false
    persist(tree) {
      const ids = Array.from(new Set(tree.items.filter(it => it.k === 'photo-ball' && this.data[it.p]).map(it => it.p))).sort(), sig = ids.join(',');
      if (sig === this.saved) return true;
      const map = {};
      ids.forEach(id => { map[id] = this.data[id]; });
      const ok = ids.length ? store.set('xmas.balls', map) : (store.del('xmas.balls'), true);
      if (ok) this.saved = sig;
      return ok;
    }
  };
  function roundRectPath(x, l, t, w, h, r) {
    x.beginPath();
    x.moveTo(l + r, t); x.lineTo(l + w - r, t); x.quadraticCurveTo(l + w, t, l + w, t + r); x.lineTo(l + w, t + h - r);
    x.quadraticCurveTo(l + w, t + h, l + w - r, t + h); x.lineTo(l + r, t + h); x.quadraticCurveTo(l, t + h, l, t + h - r);
    x.lineTo(l, t + r); x.quadraticCurveTo(l, t, l + r, t); x.closePath();
  }
  // 拍照視窗：相機畫面上有一個彩球形狀的圓框；拍好（或從相簿選）後可以拖曳、縮放，圓圈裡就是彩球的照片
  const BallCam = {
    stream: null, token: null, facing: 'environment', mirror: false, mode: 'live', from: 'live',
    img: null, iw: 0, ih: 0, s: 1, cx: 0, cy: 0, smin: 1, S: 300, C: [150, 159], R: 117, dpr: 1,
    ptrs: new Map(), pinch: null, bound: false,
    open() {
      const m = $('#camModal');
      if (!this.bound) this.bind();
      this.img = null;
      m._onClose = () => { this.stop(); this.img = null; };
      openModal(m);
      requestAnimationFrame(() => { this.measure(); this.live(); });
    },
    measure() {
      const S = $('#camView').getBoundingClientRect().width || 300, d = Math.min(2, window.devicePixelRatio || 1);
      this.S = S; this.C = [S / 2, S * 0.53]; this.R = S * 0.39; this.dpr = d;
      [$('#camFrame'), $('#camShot')].forEach(c => { c.width = Math.round(S * d); c.height = Math.round(S * d); });
      this.frame();
    },
    // 取景框：圓圈外面暗下來，圓圈畫成彩球的樣子（金邊、蓋子、掛環）
    frame() {
      const x = $('#camFrame').getContext('2d'), d = this.dpr, S = this.S, cx = this.C[0], cy = this.C[1], R = this.R;
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, S, S);
      x.fillStyle = 'rgba(16,24,18,.62)';
      x.fillRect(0, 0, S, S);
      x.globalCompositeOperation = 'destination-out';
      x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'source-over';
      x.lineWidth = 6; x.strokeStyle = '#e9b949';
      x.beginPath(); x.arc(cx, cy, R + 3, 0, Math.PI * 2); x.stroke();
      x.setLineDash([6, 7]); x.lineWidth = 2; x.strokeStyle = 'rgba(255,250,240,.85)';
      x.beginPath(); x.arc(cx, cy, R - 6, 0, Math.PI * 2); x.stroke();
      x.setLineDash([]);
      const w = S * 0.15, h = S * 0.075, top = cy - R - h + 2;
      x.fillStyle = '#e9b949'; roundRectPath(x, cx - w / 2, top, w, h, 5); x.fill();
      x.strokeStyle = '#c4902c'; x.lineWidth = 2;
      [-0.25, 0, 0.25].forEach(f => { x.beginPath(); x.moveTo(cx + f * w, top + 4); x.lineTo(cx + f * w, top + h - 3); x.stroke(); });
      x.strokeStyle = '#e9b949'; x.lineWidth = 3.5;
      x.beginPath(); x.arc(cx, top - 7, 6.5, 0, Math.PI * 2); x.stroke();
    },
    ui(mode) {
      this.mode = mode;
      $('#camVideo').hidden = mode !== 'live';
      $('#camShot').hidden = mode !== 'adjust';
      $('#camLive').hidden = mode !== 'live';
      $('#camAlt').hidden = mode !== 'alt';
      $('#camAdjust').hidden = mode !== 'adjust';
      $('#camZoomRow').hidden = mode !== 'adjust';
      $('#camRetake').textContent = this.from === 'live' ? '重拍' : '換一張';
      $('#camHint').textContent = mode === 'adjust' ? '拖曳移動、兩指或拉桿縮放，圓圈裡的畫面會變成彩球'
        : mode === 'alt' ? '拍好或選好照片後，可以再移動、縮放，讓圓圈框住想要的地方'
          : '把想放進彩球的東西對準圓圈，按下快門';
      this.msg('');
    },
    msg(t) { const m = $('#camMsg'); m.textContent = t; m.hidden = !t; },
    stopStream() {
      if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
      const v = $('#camVideo');
      if (v.srcObject) v.srcObject = null;
    },
    stop() { this.token = null; this.stopStream(); },
    async live() {
      this.stopStream();
      this.ui('live');
      $('#camShutter').disabled = true;
      const md = navigator.mediaDevices;
      if (!md || !md.getUserMedia) { this.alt('這個瀏覽器不能直接打開相機'); return; }
      this.msg('正在打開相機…');
      const token = this.token = {};
      try {
        const st = await md.getUserMedia({ audio: false, video: { facingMode: { ideal: this.facing }, width: { ideal: 1280 }, height: { ideal: 1280 } } });
        if (token !== this.token || $('#camModal').hidden || this.mode !== 'live') { st.getTracks().forEach(t => t.stop()); return; }
        this.stream = st;
        const v = $('#camVideo'), tr = st.getVideoTracks()[0], set = tr && tr.getSettings ? tr.getSettings() : {};
        const fm = set.facingMode || (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? this.facing : 'user');
        this.mirror = fm === 'user';
        v.classList.toggle('mirror', this.mirror);
        v.srcObject = st;
        try { await v.play(); } catch (e) { /* 有些瀏覽器會自己開始播 */ }
        if (token !== this.token) return;
        this.msg('');
        $('#camShutter').disabled = false;
        if (md.enumerateDevices) md.enumerateDevices().then(ds => { $('#camFlip').hidden = ds.filter(d => d.kind === 'videoinput').length < 2; }).catch(() => {});
      } catch (e) {
        if (token !== this.token) return;
        this.alt(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? '沒有拿到使用相機的許可' : '相機打不開');
      }
    },
    alt(reason) {
      this.stop();
      this.ui('alt');
      this.msg(reason + '，可以用下面的按鈕拍照或選照片。');
    },
    flip() { this.facing = this.facing === 'user' ? 'environment' : 'user'; this.live(); },
    shoot() {
      const v = $('#camVideo'), vw = v.videoWidth, vh = v.videoHeight;
      if (!vw || !vh) { toast('相機還沒準備好，等一下再按'); return; }
      const m = Math.min(vw, vh), side = Math.min(m, 1080), c = document.createElement('canvas');
      c.width = c.height = side;
      const x = c.getContext('2d');
      if (this.mirror) { x.translate(side, 0); x.scale(-1, 1); }
      x.drawImage(v, (vw - m) / 2, (vh - m) / 2, m, m, 0, 0, side, side);
      buzz();
      this.stop();
      this.adjust(c, 'live');
    },
    async file(f) {
      if (!f) return;
      if (f.type && !/^image\//.test(f.type)) { toast('請選一張照片'); return; }
      const url = URL.createObjectURL(f);
      try {
        const img = await loadImage(url);
        if ($('#camModal').hidden) return;
        this.stop();
        this.adjust(limitCanvas(img, 1600), 'file');
      } catch (e) {
        toast('這張照片讀不出來，換一張試試看');
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    // 拍好的照片：一開始跟取景時看到的一樣；相簿的照片先蓋滿整個方框
    adjust(src, from) {
      this.img = src;
      this.iw = src.width;
      this.ih = src.height;
      this.from = from;
      const S = this.S, Cx = this.C[0], Cy = this.C[1];
      this.smin = (2 * this.R) / Math.min(this.iw, this.ih);
      if (from === 'live') { this.s = S / this.iw; this.cx = Cx / this.s; this.cy = Cy / this.s; }
      else { this.s = Math.max(S / this.iw, S / this.ih); this.cx = this.iw / 2 + (Cx - S / 2) / this.s; this.cy = this.ih / 2 + (Cy - S / 2) / this.s; }
      this.ui('adjust');
      this.fit();
    },
    fit() {
      this.s = clamp(this.s, this.smin, this.smin * 5);
      const r = this.R / this.s;
      this.cx = clamp(this.cx, r, this.iw - r);
      this.cy = clamp(this.cy, r, this.ih - r);
      $('#camZoom').value = Math.round((Math.log(this.s / this.smin) / Math.log(5)) * 100);
      const c = $('#camShot'), x = c.getContext('2d'), d = this.dpr;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = '#1d2a21';
      x.fillRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = 'high';
      x.setTransform(d * this.s, 0, 0, d * this.s, d * (this.C[0] - this.cx * this.s), d * (this.C[1] - this.cy * this.s));
      x.drawImage(this.img, 0, 0);
    },
    use() {
      if (!this.img) return;
      const out = document.createElement('canvas'), r = this.R / this.s;
      out.width = out.height = BALL_OUT;
      const x = out.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(this.img, this.cx - r, this.cy - r, 2 * r, 2 * r, 0, 0, BALL_OUT, BALL_OUT);
      if (Editor.addPhotoBall(out)) closeModal($('#camModal'));
    },
    bind() {
      this.bound = true;
      $('#camShutter').addEventListener('click', () => this.shoot());
      $('#camFlip').addEventListener('click', () => this.flip());
      $('#camAlbum').addEventListener('click', () => $('#ballAlbumInput').click());
      $('#camAlbum2').addEventListener('click', () => $('#ballAlbumInput').click());
      $('#camNative').addEventListener('click', () => $('#ballCamInput').click());
      ['#ballAlbumInput', '#ballCamInput'].forEach(id => $(id).addEventListener('change', e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; this.file(f); }));
      $('#camRetake').addEventListener('click', () => { this.img = null; this.live(); });
      $('#camUse').addEventListener('click', () => this.use());
      $('#camZoom').addEventListener('input', e => { if (!this.img) return; this.s = this.smin * Math.pow(5, e.target.value / 100); this.fit(); });
      const shot = $('#camShot');
      shot.addEventListener('pointerdown', e => {
        if (!this.img) return;
        try { shot.setPointerCapture(e.pointerId); } catch (err) { /* 不支援就算了 */ }
        this.ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        this.pinch = null;
      });
      shot.addEventListener('pointermove', e => {
        if (!this.img || !this.ptrs.has(e.pointerId)) return;
        const prev = this.ptrs.get(e.pointerId);
        this.ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (this.ptrs.size >= 2) {
          const ps = Array.from(this.ptrs.values()), dist = Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]);
          if (!this.pinch) this.pinch = { d: dist || 1, s: this.s };
          else this.s = (this.pinch.s * dist) / this.pinch.d;
        } else {
          this.cx -= (e.clientX - prev[0]) / this.s;
          this.cy -= (e.clientY - prev[1]) / this.s;
        }
        this.fit();
      });
      const up = e => { this.ptrs.delete(e.pointerId); this.pinch = null; };
      shot.addEventListener('pointerup', up);
      shot.addEventListener('pointercancel', up);
      shot.addEventListener('wheel', e => { if (!this.img) return; e.preventDefault(); this.s *= Math.exp(-e.deltaY * 0.0015); this.fit(); }, { passive: false });
      document.addEventListener('visibilitychange', () => {
        if ($('#camModal').hidden) return;
        if (document.hidden) this.stop();
        else if (this.mode === 'live') this.live();
      });
      window.addEventListener('resize', () => {
        if ($('#camModal').hidden) return;
        const r = this.R / this.s;
        this.measure();
        if (this.img) { this.smin = (2 * this.R) / Math.min(this.iw, this.ih); this.s = this.R / r; this.fit(); }
      });
    }
  };

  // ---------- 做樹 ----------
  const Editor = {
    stage: null,
    hist: [],
    tab: 'base',
    thumbsFor: '',
    pick: { h: 130, s: 0.6, v: 0.48 },
    init() {
      const s = this.stage = new Stage($('#stage'), { editable: true });
      s.onSelect = () => this.syncSel();
      s.onDragStart = () => this.snap();
      s.onDragEnd = moved => { if (moved) this.saveDraft(); else this.unsnap(); };
      s.onKey = e => this.key(e);
      s.onGiftTap = i => this.openGift(i);
      const area = $('#stageArea');
      const fit = () => fitCanvas(area, $('#stage'));
      if (window.ResizeObserver) new ResizeObserver(fit).observe(area);
      window.addEventListener('resize', fit);
      const draft = store.get('xmas.draft', null);
      s.setTree(draft && draft.tree ? draft.tree : DEFAULT_TREE);
      s.tree.snow = true;   // 「下雪」選項拿掉了：小雪點一直都在
      if (draft) { $('#fName').value = draft.name || ''; $('#fSub').value = draft.sub || ''; }
      this.buildPanels();
      this.bind();
      this.loadPicker();
      this.updateCaption();
      this.syncAll();
      Balls.load().then(() => { s.dropSprites('s|photo-ball|'); s.request(); });
      if (store.get('xmas.photo', null)) this.restorePhoto();
      else if (s.tree.bg === 'photo') { s.tree.bg = 'solid'; s.refresh(true); }
    },
    show(noHint) {
      fitCanvas($('#stageArea'), $('#stage'));
      this.stage.resize();
      this.stage.refresh(true);
      if (this.tab === 'base') this.renderThumbs();
      if (!noHint) this.hint();
    },
    // 第一次進來的小提示
    hint() {
      if (!store.get('xmas.seenHint', false)) { store.set('xmas.seenHint', true); setTimeout(() => toast('點下面的選項裝飾，樹上的東西都能拖曳'), 600); }
    },
    get tree() { return this.stage.tree; },
    snap() { this.hist.push(JSON.stringify(this.tree)); if (this.hist.length > 60) this.hist.shift(); $('#undoBtn').disabled = false; },
    unsnap() { this.hist.pop(); $('#undoBtn').disabled = !this.hist.length; },
    locked() {
      if (!this.stage.lock) return false;
      toast(this.busy ? '小動物正在路上，等一下喔' : '想再改的話，先按「繼續裝飾」');
      return true;
    },
    undo() {
      if (this.locked()) return;
      const s = this.hist.pop();
      if (!s) return;
      this.stage.setTree(JSON.parse(s));
      $('#undoBtn').disabled = !this.hist.length;
      this.changed();
    },
    set(key, val) {
      if (this.tree[key] === val || this.locked()) return;
      this.snap();
      this.tree[key] = val;
      if (key === 'base') { this.tree.fx = 0; this.tree.fy = 0; this.stage.selFace = false; }
      if (key === 'face' && val === 'none' && this.tree.base !== 'snowman') this.stage.selFace = false;
      this.stage.refresh(true);
      buzz();
      this.changed();
    },
    changed() { this.syncAll(); this.saveDraft(); },
    saveDraft() {
      clearTimeout(this.draftTimer);
      this.draftTimer = setTimeout(() => {
        store.set('xmas.draft', { tree: this.tree, name: $('#fName').value, sub: $('#fSub').value });
        if (!Balls.persist(this.tree) && !this.ballWarned) { this.ballWarned = true; toast('手機的儲存空間不夠，彩球照片這次沒存起來'); }
      }, 300);
    },
    caption() {
      const name = $('#fName').value.trim();
      return { title: (name || '我') + '的聖誕樹', sub: $('#fSub').value.trim() };
    },
    updateCaption() {
      const c = this.caption();
      this.stage.setCaption(c);
      loadFonts(c.title + c.sub).then(() => this.stage.refresh(true));
    },
    // 新貼紙放在樹上的空位：不疊到別的貼紙，也不蓋住表情
    spot(exclude) {
      const polys = A.area(this.tree), all = [].concat.apply([], polys), b = A.bbox(all), faces = A.faceHits(this.tree);
      let best = null;
      for (let i = 0; i < 90; i++) {
        const p = [b.x + Math.random() * b.w, b.y + Math.random() * b.h];
        if (!polys.some(poly => A.inPoly(p[0], p[1], poly))) continue;
        if (!faces.every(h => Math.hypot(h.x - p[0], h.y - p[1]) > h.r + 30)) continue;
        best = best || p;
        if (exclude.every(it => Math.hypot(it.x - p[0], it.y - p[1]) > 92)) return p;
      }
      return best || [A.CX, 1000];
    },
    add(k) {
      if (this.locked()) return;
      if (this.tree.items.length >= MAX_ITEMS) { toast('吊飾最多放 ' + MAX_ITEMS + ' 個喔'); return; }
      this.snap();
      const p = this.spot(this.tree.items);
      const it = { k: k, x: Math.round(p[0]), y: Math.round(p[1]), s: 1, r: Math.round((Math.random() - 0.5) * 30) };
      this.tree.items.push(it);
      this.stage.born.set(it, performance.now());
      this.stage.sel = this.tree.items.length - 1;
      this.stage.selFace = false;
      this.stage.request();
      buzz();
      this.changed();
    },
    // 客製化彩球：先確定還放得下，再打開拍照視窗
    openBallCam() {
      if (this.locked()) return;
      if (this.tree.items.length >= MAX_ITEMS) { toast('吊飾最多放 ' + MAX_ITEMS + ' 個喔'); return; }
      if (Balls.count(this.tree) >= BALL_MAX) { toast('客製化彩球最多 ' + BALL_MAX + ' 顆喔'); return; }
      BallCam.open();
    },
    addPhotoBall(canvas) {
      if (this.locked()) return false;
      if (this.tree.items.length >= MAX_ITEMS) { toast('吊飾最多放 ' + MAX_ITEMS + ' 個喔'); return false; }
      if (Balls.count(this.tree) >= BALL_MAX) { toast('客製化彩球最多 ' + BALL_MAX + ' 顆喔'); return false; }
      const id = Balls.add(canvas);
      this.snap();
      const p = this.spot(this.tree.items);
      const it = { k: 'photo-ball', p: id, x: Math.round(p[0]), y: Math.round(p[1]), s: 1.2, r: 0 };   // 大一點，照片比較看得清楚
      this.tree.items.push(it);
      this.stage.born.set(it, performance.now());
      this.stage.sel = this.tree.items.length - 1;
      this.stage.selFace = false;
      this.stage.request();
      buzz();
      this.changed();
      toast('彩球掛上去了！可以拖曳、放大或轉一下');
      return true;
    },
    surprise() {
      if (this.locked()) return;
      this.snap();
      const t = this.tree;
      t.garland = pickOne(['candy', 'red', 'gold', 'pink', 'blue']);
      t.lights = pickOne(['warm', 'multi', 'cool', 'multi']);
      t.topper = pickOne(['star', 'star', 'white-star', 'burst', 'cherry', 'cherries', 'hat', 'bow', 'mint', 'gingerbread', 'cupcake', 'bell']);
      t.face = pickOne(['none', 'smile', 'smile', 'sleepy']);
      t.items = t.items.filter(it => it.k === 'photo-ball');   // 自己拍的彩球留著
      const keys = Object.keys(A.STICKERS).filter(k => !A.STICKERS[k].special), n = 10 + Math.floor(Math.random() * 6), now = performance.now();
      for (let i = 0; i < n; i++) {
        const p = this.spot(t.items);
        const it = { k: pickOne(keys), x: Math.round(p[0]), y: Math.round(p[1]), s: Math.round((0.8 + Math.random() * 0.4) * 20) / 20, r: Math.round((Math.random() - 0.5) * 40) };
        t.items.push(it);
        this.stage.born.set(it, now + i * 45);
      }
      this.stage.sel = -1;
      this.stage.selFace = false;
      this.stage.refresh(true);
      buzz();
      this.changed();
    },
    // 清空：貼紙、彩帶、燈串、樹頂都拿掉，只留下原本的樹
    clearItems() {
      if (this.locked()) return;
      const t = this.tree;
      if (!t.items.length && t.garland === 'none' && t.lights === 'none' && t.topper === 'none') { toast('樹上已經沒有裝飾了'); return; }
      this.snap();
      t.items = [];
      t.garland = 'none';
      t.lights = 'none';
      t.topper = 'none';
      this.stage.sel = -1;
      this.stage.refresh(true);
      this.changed();
      toast('裝飾都拿掉了，按右上的復原可以找回來');
    },
    selAction(act) {
      const i = this.stage.sel, it = this.tree.items[i];
      if (!it || this.locked()) return;
      this.snap();
      if (act === 'smaller') it.s = Math.max(0.4, Math.round((it.s - 0.15) * 20) / 20);
      if (act === 'bigger') it.s = Math.min(2.5, Math.round((it.s + 0.15) * 20) / 20);
      if (act === 'rotate') it.r = ((it.r + 20 + 180) % 360) - 180;
      if (act === 'front') { this.tree.items.splice(i, 1); this.tree.items.push(it); this.stage.sel = this.tree.items.length - 1; }
      if (act === 'copy') {
        if (this.tree.items.length >= MAX_ITEMS) { this.unsnap(); toast('吊飾最多放 ' + MAX_ITEMS + ' 個喔'); return; }
        if (it.k === 'photo-ball' && Balls.count(this.tree) >= BALL_MAX) { this.unsnap(); toast('客製化彩球最多 ' + BALL_MAX + ' 顆喔'); return; }
        const c = Object.assign({}, it, { x: clamp(it.x + 60, 0, A.W), y: clamp(it.y + 50, 0, A.H) });
        this.tree.items.push(c);
        this.stage.born.set(c, performance.now());
        this.stage.sel = this.tree.items.length - 1;
      }
      if (act === 'delete') { this.tree.items.splice(i, 1); this.stage.sel = -1; }
      this.stage.request();
      this.changed();
    },
    nudgeFace(dir) {
      if (this.locked()) return;
      if (dir === 'remove') { this.stage.selFace = false; this.set('face', 'none'); return; }
      const t = this.tree, rg = A.faceRange(t), step = 30;
      const d = { up: [0, -step], down: [0, step], left: [-step, 0], right: [step, 0] }[dir] || [0, 0];
      const nx = dir === 'center' ? 0 : clamp(t.fx + d[0], rg.x0, rg.x1), ny = dir === 'center' ? 0 : clamp(t.fy + d[1], rg.y0, rg.y1);
      if (nx === t.fx && ny === t.fy) { toast(dir === 'center' ? '表情已經在正中間了' : '再過去就超出範圍了'); return; }
      this.snap();
      t.fx = nx;
      t.fy = ny;
      this.stage.request();
      this.saveDraft();
    },
    key(e) {
      if (this.stage.selFace) {
        const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
        if (dir) { this.nudgeFace(dir); return true; }
        return false;
      }
      const it = this.tree.items[this.stage.sel], step = e.shiftKey ? 40 : 10;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) { this.snap(); it.x = clamp(it.x + moves[e.key][0], 0, A.W); it.y = clamp(it.y + moves[e.key][1], 0, A.H); this.stage.request(); this.saveDraft(); return true; }
      if (e.key === 'Delete' || e.key === 'Backspace') { this.selAction('delete'); return true; }
      return false;
    },
    // ----- 背景：自由選色 -----
    setColor(hex) {
      if (this.locked()) return;
      if (!this.colorSnap) { this.snap(); this.colorSnap = true; }
      this.tree.bg = 'solid';
      this.tree.color = hex;
      this.stage.refresh(true);
      this.thumbsFor = '';
      this.syncPressed();
      $('#photoUse').hidden = !this.stage.photo;
      this.saveDraft();
    },
    endColor() { this.colorSnap = false; },
    loadPicker() {
      const [h, s, v] = hexHsv(this.tree.color);
      if (s > 0.02 && v > 0.02) this.pick.h = h;
      this.pick.s = s;
      this.pick.v = v;
      this.paintPicker();
    },
    paintPicker() {
      const p = this.pick, pad = $('#svPad'), k = $('#svKnob');
      $('#hue').value = Math.round(p.h);
      pad.style.setProperty('--hue', Math.round(p.h));
      k.style.left = p.s * 100 + '%';
      k.style.top = (1 - p.v) * 100 + '%';
      k.style.background = hsvHex(p.h, p.s, p.v);
      pad.setAttribute('aria-valuetext', '鮮豔度 ' + Math.round(p.s * 100) + '%，亮度 ' + Math.round(p.v * 100) + '%');
    },
    applyPick() { this.setColor(hsvHex(this.pick.h, this.pick.s, this.pick.v)); this.paintPicker(); },
    // ----- 背景：照片 -----
    async pickPhoto(file) {
      if (!file || this.locked()) return;
      if (file.type && !/^image\//.test(file.type)) { toast('請選一張照片'); return; }
      toast('照片處理中…');
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImage(url);
        this.setPhoto(limitCanvas(img, 2048), true);
        toast('換好了！照片只存在你的手機裡');
      } catch (e) {
        toast('這張照片讀不出來，換一張試試看');
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    setPhoto(canvas, fresh) {
      if (fresh) this.snap();
      this.stage.photo = { canvas: canvas, avg: averageColor(canvas) };
      this.tree.bg = 'photo';
      this.stage.refresh(true);
      const data = limitCanvas(canvas, 1280).toDataURL('image/jpeg', 0.82);
      $('#photoThumb').src = data;
      if (fresh && !store.set('xmas.photo', data)) store.del('xmas.photo');
      this.thumbsFor = '';
      this.changed();
    },
    async restorePhoto() {
      const data = store.get('xmas.photo', null);
      try {
        const img = await loadImage(data);
        const keep = this.tree.bg;
        this.setPhoto(limitCanvas(img, 2048), false);
        if (keep !== 'photo') { this.tree.bg = keep; this.stage.refresh(true); this.changed(); }
      } catch (e) {
        store.del('xmas.photo');
        if (this.tree.bg === 'photo') { this.tree.bg = 'solid'; this.stage.refresh(true); this.changed(); }
      }
    },
    usePhoto() {
      if (!this.stage.photo || this.tree.bg === 'photo' || this.locked()) return;
      this.set('bg', 'photo');
    },
    removePhoto() {
      if (this.locked()) return;
      if (this.tree.bg === 'photo') { this.snap(); this.tree.bg = 'solid'; }
      this.stage.photo = null;
      store.del('xmas.photo');
      $('#photoThumb').removeAttribute('src');
      this.stage.refresh(true);
      this.thumbsFor = '';
      this.changed();
      toast('照片刪掉了');
    },
    // ----- 下方面板 -----
    buildPanels() {
      const baseRow = $('#baseRow');
      Object.keys(A.BASES).forEach(k => {
        baseRow.appendChild(el('button', { type: 'button', class: 'card-btn', 'data-set': 'base', 'data-val': k }, [el('canvas', { width: 152, height: 202, 'aria-hidden': 'true' }), el('span', { text: A.BASES[k].name })]));
      });
      // 「裝飾」分頁的吊飾：第一個是客製化彩球，後面依序是星星閃亮、糖果、甜點、吊飾，全部排在同一列
      const ORNAMENT_ORDER = [['star', 'sparkle'], ['candy'], ['dessert'], ['ornament']];
      const grid = $('#stickerGrid');
      // 客製化彩球（彩球中間有相機，一看就知道可以拍照）
      const bc = el('canvas', { width: 152, height: 152, 'aria-hidden': 'true' }), bx = bc.getContext('2d');
      bx.setTransform(0.68, 0, 0, 0.68, 76, 90);
      A.drawPhotoBall(bx, null, 21);
      grid.appendChild(el('button', { type: 'button', class: 'ball-card', id: 'stk-photo-ball', 'data-photo-ball': true, 'aria-label': '客製化彩球：拍一張照片做成彩球' }, [bc, el('b', { text: '客製化彩球' }), el('small', { text: '拍照做成彩球' })]));
      ORNAMENT_ORDER.forEach(list => {
        Object.keys(A.STICKERS).filter(k => list.indexOf(A.STICKERS[k].cat) >= 0 && !A.STICKERS[k].special).forEach(k => {
          const cv = el('canvas', { width: 100, height: 100, 'aria-hidden': 'true' }), x = cv.getContext('2d');
          const off = k === 'comet' ? [-48, 30] : [0, 0];
          x.setTransform(0.64, 0, 0, 0.64, 50 + off[0] * 0.64, 50 + off[1] * 0.64);
          A.STICKERS[k].draw(x, A.hash(k));
          grid.appendChild(el('button', { type: 'button', class: 'sticker-btn', 'data-add': k, id: 'stk-' + k, 'aria-label': '加上' + A.STICKERS[k].name, title: A.STICKERS[k].name }, [cv]));
        });
      });
      const chips = (box, set, obj, swatch) => Object.keys(obj).forEach(k => box.appendChild(el('button', { type: 'button', class: 'chip', 'data-set': set, 'data-val': k }, [swatch ? swatch(k) : null, el('span', { text: obj[k].name || obj[k] })])));
      chips($('#garlandRow'), 'garland', A.GARLANDS, k => el('i', { class: 'sw g-' + k }));
      chips($('#lightsRow'), 'lights', A.LIGHTS, k => el('i', { class: 'sw l-' + k }));
      chips($('#topperRow'), 'topper', A.TOPPERS, k => {
        if (k === 'none') return el('i', { class: 'sw g-none' });
        const cv = el('canvas', { width: 96, height: 96, 'aria-hidden': 'true' }), x = cv.getContext('2d'), ic = A.TOPPERS[k].icon || [0, -70, 0.4];
        x.fillStyle = '#316737'; roundRectPath(x, 2, 2, 92, 92, 20); x.fill();
        x.setTransform(ic[2], 0, 0, ic[2], 48 - ic[0] * ic[2], 48 - ic[1] * ic[2]);
        A.TOPPERS[k].draw(x, 0, 0, 40 + k.length);
        return cv;
      });
      chips($('#faceRow'), 'face', A.FACES, k => {
        if (k === 'none') return el('i', { class: 'sw g-none' });
        const cv = el('canvas', { width: 64, height: 64, 'aria-hidden': 'true' }), x = cv.getContext('2d');
        x.fillStyle = '#9fd36a'; x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill();
        x.setTransform(0.42, 0, 0, 0.42, 32, 22);
        A.face(x, 0, 0, 1, k, 5);
        return cv;
      });
      const sceneRow = $('#sceneRow');
      Object.keys(A.SCENES).forEach(k => sceneRow.appendChild(el('button', { type: 'button', class: 'card-btn scene-card', 'data-set': 'bg', 'data-val': k }, [el('canvas', { width: 128, height: 160, 'aria-hidden': 'true' }), el('span', { text: A.SCENES[k].name })])));
      const presets = $('#presets');
      Object.keys(A.BGS).forEach(k => presets.appendChild(el('button', { type: 'button', class: 'preset', 'data-color': A.BGS[k].color, 'aria-label': '背景用' + A.BGS[k].name, title: A.BGS[k].name, style: 'background:' + A.BGS[k].color })));
    },
    // 場景小圖：取畫面中間到下面那一段，房子山海都看得到
    sceneThumbs(only) {
      if (this.scenesDone && !only) return;
      this.scenesDone = true;
      const cards = $$('#sceneRow .card-btn').filter(c => !only || A.SCENES[c.dataset.val].image === only);
      let i = 0;
      const next = () => {
        if (i >= cards.length) return;
        const card = cards[i++], cv = $('canvas', card), x = cv.getContext('2d'), sc = cv.width / A.W;
        x.setTransform(sc, 0, 0, sc, 0, -560 * sc);
        const t = A.clean({ bg: card.dataset.val, snow: false });
        A.drawBackdrop(x, t, SEED, { dim: false });
        A.drawGround(x, SEED + 50, A.groundOf(t));
        setTimeout(next, 0);
      };
      next();
    },
    renderThumbs() {
      const t = this.tree, key = t.bg + '|' + t.color + '|' + (this.stage.photo ? this.stage.photo.avg : '');
      if (this.thumbsFor === key) return;
      this.thumbsFor = key;
      const opts = { photoAvg: this.stage.photo && this.stage.photo.avg };
      const fill = A.paletteOf(t, opts).color;
      const cards = $$('#baseRow .card-btn');
      let i = 0;
      const next = () => {
        if (this.thumbsFor !== key || i >= cards.length) return;
        const card = cards[i++], cv = $('canvas', card), x = cv.getContext('2d'), base = card.dataset.val;
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = fill;
        x.fillRect(0, 0, cv.width, cv.height);
        const sc = cv.width / 960;
        x.setTransform(sc, 0, 0, sc, -60 * sc, -380 * sc);
        if (A.SCENES[t.bg] && A.SCENES[t.bg].image) A.drawBackdrop(x, A.clean({ bg: t.bg, snow: false }), SEED, {});
        A.drawGround(x, SEED + 50, A.groundOf(t));
        const bt = A.clean({ base: base, bg: t.bg, color: t.color, face: base === 'snowman' ? 'smile' : 'none' });
        A.drawBase(x, bt, SEED + 60, opts);
        if (base === 'snowman') A.drawFaces(x, bt, SEED);
        setTimeout(next, 0);
      };
      next();
    },
    selectTab(name, keepOpen) {
      const sheet = $('#sheet');
      if (this.tab === name && !keepOpen && !sheet.classList.contains('collapsed')) { this.collapse(true); return; }
      this.collapse(false);
      if (this.tab !== name && (this.stage.sel >= 0 || this.stage.selFace)) { this.stage.sel = -1; this.stage.selFace = false; this.syncSel(); this.stage.request(); }
      this.tab = name;
      $$('#tabbar [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
      $$('.pane').forEach(p => { p.hidden = p.id !== 'pane-' + name; });
      if (name === 'base') this.renderThumbs();
      if (name === 'bg') {
        this.sceneThumbs();
        if (!this.bgSubInit) { this.bgSubInit = true; this.selectSub($('#bgSeg'), this.tree.bg === 'photo' ? 'photo' : this.tree.bg === 'solid' ? 'color' : 'scene'); }
      }
    },
    collapse(on) {
      $('#sheet').classList.toggle('collapsed', on);
      $('#grabber').setAttribute('aria-expanded', String(!on));
    },
    selectSub(seg, name) {
      $$('[data-sub]', seg).forEach(b => b.setAttribute('aria-selected', String(b.dataset.sub === name)));
      $$('[data-subpane]', seg.closest('.pane')).forEach(p => { p.hidden = p.dataset.subpane !== name; });
      if (seg.id === 'stickerSeg') $('#itemCount').hidden = name !== 'ornament';   // 「0 / 60」只跟吊飾有關
      if (name === 'color') this.loadPicker();
    },
    bind() {
      $('#tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) this.selectTab(b.dataset.tab); });
      $('#grabber').addEventListener('click', () => this.collapse(!$('#sheet').classList.contains('collapsed')));
      $$('.seg').forEach(seg => seg.addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) this.selectSub(seg, b.dataset.sub); }));
      $('#sheet').addEventListener('click', e => {
        const s = e.target.closest('[data-set]');
        if (s) { this.set(s.dataset.set, s.dataset.val); return; }
        if (e.target.closest('[data-photo-ball]')) { this.openBallCam(); return; }
        const a = e.target.closest('[data-add]');
        if (a) { this.add(a.dataset.add); return; }
        const pr = e.target.closest('[data-color]');
        if (pr) { this.setColor(pr.dataset.color); this.endColor(); this.loadPicker(); }
      });
      $('#undoBtn').addEventListener('click', () => this.undo());
      $('#surpriseBtn').addEventListener('click', () => this.surprise());
      $('#clearBtn').addEventListener('click', () => this.clearItems());
      $('#homeBtn').addEventListener('click', () => Welcome.show());
      $('#selBar').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) this.selAction(b.dataset.act); });
      ['#faceBar', '#facePad'].forEach(id => $(id).addEventListener('click', e => { const b = e.target.closest('[data-face]'); if (b) this.nudgeFace(b.dataset.face); }));
      ['#fName', '#fSub'].forEach(s => $(s).addEventListener('input', () => { this.updateCaption(); this.saveDraft(); }));
      // 上方的 Merry Christmas 要不要寫（可以復原）
      $('#fMerry').addEventListener('change', e => { this.set('merry', e.target.checked); this.syncAll(); });
      // 下方的「ＸＸＸ的聖誕樹」要不要寫（關掉時名字欄不用填）
      $('#fNameOn').addEventListener('change', e => { this.set('label', e.target.checked); this.syncAll(); });
      $('#fName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#fSub').focus(); } });
      $('#treeForm').addEventListener('submit', e => { e.preventDefault(); this.submit(); });
      // 自由選色：上面的方塊調深淺和鮮豔度，下面的彩虹條調顏色
      const hue = $('#hue'), pad = $('#svPad');
      hue.addEventListener('input', () => {
        this.pick.h = +hue.value;
        if (this.pick.s < 0.25) this.pick.s = 0.55;
        if (this.pick.v < 0.25) this.pick.v = 0.55;
        this.applyPick();
      });
      hue.addEventListener('change', () => this.endColor());
      const fromPad = e => {
        const r = pad.getBoundingClientRect();
        this.pick.s = clamp((e.clientX - r.left) / r.width, 0, 1);
        this.pick.v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
        this.applyPick();
      };
      pad.addEventListener('pointerdown', e => {
        if (this.locked()) return;
        try { pad.setPointerCapture(e.pointerId); } catch (err) { /* 略過 */ }
        this.padding = true;
        fromPad(e);
      });
      pad.addEventListener('pointermove', e => { if (this.padding) fromPad(e); });
      const padEnd = () => { if (this.padding) { this.padding = false; this.endColor(); } };
      pad.addEventListener('pointerup', padEnd);
      pad.addEventListener('pointercancel', padEnd);
      pad.addEventListener('keydown', e => {
        const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
        if (!d) return;
        e.preventDefault();
        this.pick.s = clamp(this.pick.s + d[0], 0, 1);
        this.pick.v = clamp(this.pick.v + d[1], 0, 1);
        this.applyPick();
        this.endColor();
      });
      // 照片
      $('#camBtn').addEventListener('click', () => { if (!this.locked()) $('#camInput').click(); });
      $('#albumBtn').addEventListener('click', () => { if (!this.locked()) $('#albumInput').click(); });
      ['#camInput', '#albumInput'].forEach(id => $(id).addEventListener('change', e => { const f = e.target.files && e.target.files[0]; this.pickPhoto(f); e.target.value = ''; }));
      $('#photoUse').addEventListener('click', () => this.usePhoto());
      $('#photoRemove').addEventListener('click', () => this.removePhoto());
      // 送出以後
      $('#gpOpen').addEventListener('click', () => this.openGift());
      $('#doneDownload').addEventListener('click', () => this.downloadFinal());
      $('#resDownload').addEventListener('click', () => { closeModal($('#resultModal')); this.downloadFinal(); });
      $('#doneEdit').addEventListener('click', () => this.continueEdit());
      $('#resEdit').addEventListener('click', () => this.continueEdit());
      $('#doneNew').addEventListener('click', () => this.newTree());
      $('#resNew').addEventListener('click', () => this.newTree());
    },
    syncPressed() {
      const t = this.tree;
      $$('#sheet [data-set]').forEach(b => b.setAttribute('aria-pressed', String(String(t[b.dataset.set]) === b.dataset.val)));
    },
    syncAll() {
      const t = this.tree, ph = this.stage.photo;
      this.syncPressed();
      $('#itemCount').textContent = t.items.length + ' / ' + MAX_ITEMS;
      $('#undoBtn').disabled = !this.hist.length;
      $('#facePad').hidden = !(t.face !== 'none' || t.base === 'snowman');
      $('#photoNow').hidden = !ph;
      $('#photoUse').hidden = !ph || t.bg === 'photo';
      $('#fMerry').checked = t.merry !== false;
      $('#merryField').classList.toggle('off', t.merry === false);
      $('#fNameOn').checked = t.label !== false;
      $('#nameField').classList.toggle('off', t.label === false);
      $('#fName').disabled = t.label === false;
      this.syncSel();
    },
    syncSel() {
      const lock = this.stage.lock, onItem = this.stage.sel >= 0 && !lock, onFace = this.stage.selFace && !lock;
      $('#selBar').hidden = !onItem;
      $('#faceBar').hidden = !onFace;
    },
    // ----- 完成：先問要不要存圖 → 送出 → 小動物來送禮 → 打開禮物 → 小紙條 -----
    submit() {
      if (this.busy || this.stage.lock) return;
      $('#fName').blur();
      $('#fSub').blur();
      this.stage.sel = -1;
      this.stage.selFace = false;
      this.syncSel();
      this.stage.request();
      openDownload({ tree: this.tree, caption: this.caption(), animals: [], photo: this.stage.photo }, {
        title: '樹做好了！',
        text: '要不要先把它存成圖片？送出以後，會有小動物被你的樹吸引過來喔。',
        next: { label: '送出，看看誰會來', run: () => this.send() }
      });
    },
    send() {
      if (this.busy) return;
      track('send-tree', '送出聖誕樹');
      this.tree.note = Math.floor(Math.random() * NOTES.length);
      this.saveDraft();
      // 記住上一次來的是誰，下次比較不會又是同一隻
      const tree = JSON.parse(JSON.stringify(this.tree)), pick = A.pickAnimals(tree, null, store.get('xmas.lastAnimal', null));
      store.set('xmas.lastAnimal', pick.animals[0]);
      this.busy = true;
      this.stage.lock = true;
      this.stage.sel = -1;
      this.stage.selFace = false;
      this.syncSel();
      $('#studio').classList.add('playing');
      const cap = this.caption();
      // 狗狗的圖載好了才讓牠走進來
      A.ready(pick.animals).then(() => this.busy && this.stage.arrive(pick.animals, () => {
        this.busy = false;
        this.done = { pick: pick, tree: tree, cap: cap, resultShown: false };
        const names = pick.animals.map(k => A.ANIMALS[k].name);
        $('#gpTitle').textContent = '你的聖誕樹吸引了' + names.join('和') + '！';
        $('#gpText').textContent = pick.reason + '，還帶了一份禮物給你！';
        $('#gpOpen').textContent = '打開禮物';
        gpAnimal(pick.animals[0]);
        $('#giftPrompt').hidden = false;
        this.stage.readyGifts();
      }));
    },
    openGift(i) {
      const d = this.done;
      if (!d) return;
      if (i == null || i < 0) {
        i = d.pick.animals.findIndex((a, j) => this.stage.giftOpen[j] !== 'open');
        if (i < 0) i = 0;
      }
      this.stage.openGift(i, () => this.giftNote(i));
    },
    giftNote(i) {
      const d = this.done;
      if (!d) return;
      const kind = d.pick.animals[i], name = A.ANIMALS[kind].name;
      preloadMystery();
      showParcel(() => showNote({ kind: kind, text: noteText(d.tree.note, i), head: name + '寫給你的信', sign: name }, () => {
        if (this.done !== d) return;
        const left = d.pick.animals.some((a, j) => this.stage.giftOpen[j] !== 'open');
        if (left) {
          $('#gpTitle').textContent = '還有一份禮物！';
          gpAnimal(d.pick.animals[d.pick.animals.findIndex((a, j) => this.stage.giftOpen[j] !== 'open')]);
          $('#gpText').textContent = '點另一份禮物，看看裡面寫了什麼。';
          $('#gpOpen').textContent = '打開下一份';
        } else {
          $('#giftPrompt').hidden = true;
        }
        const next = () => {
          if (this.done !== d) return;
          if (!d.resultShown) { d.resultShown = true; this.showResult(); }
          else if (!left) $('#doneBar').hidden = false;
        };
        // 最後一封信看完，牛牛還送一份神秘禮物
        if (left) next(); else showMystery(next);
      }));
    },
    showResult() {
      const m = $('#resultModal');
      openModal(m);
      m._onClose = () => { if (this.done && $('#giftPrompt').hidden) $('#doneBar').hidden = false; };
    },
    downloadFinal() {
      const d = this.done;
      if (!d) return;
      openDownload({ tree: d.tree, caption: d.cap, animals: d.pick.animals, photo: this.stage.photo });
    },
    leavePlay() {
      $$('.modal').forEach(m => { m._onClose = null; m.hidden = true; });
      this.busy = false;
      this.stage.anim = null;
      this.stage.lock = false;
      this.stage.extras.animals = [];
      this.stage.resetGifts();
      this.done = null;
      $('#giftPrompt').hidden = true;
      $('#doneBar').hidden = true;
      $('#studio').classList.remove('playing');
      this.stage.request();
    },
    continueEdit() { this.leavePlay(); this.syncAll(); },
    newTree(quiet) {
      this.leavePlay();
      this.hist = [];
      if (this.stage.photo) { this.stage.photo = null; store.del('xmas.photo'); $('#photoThumb').removeAttribute('src'); }
      this.stage.setTree(DEFAULT_TREE);
      $('#fSub').value = '';
      this.updateCaption();
      this.thumbsFor = '';
      this.selectTab('base', true);
      this.changed();
      if (!quiet) toast('換一棵新的樹，重新開始吧！');
    }
  };

  // ---------- 歡迎畫面 ----------
  // ---------- 按「開始」後的開場（約 1.9 秒） ----------
  // 一棵樹長出來、放在最上層；雪一直下，從畫面底下積起來，蓋滿整個畫面變成白色，再淡出到工作台。
  // 樹畫在工作台那棵樹的同一個位置，白色淡掉時剛好接上
  const SnowIntro = {
    GROW: 0.32, PILE0: 0.2, COVER: 1.38, HOLD: 1.45, END: 1.9, rate: 1,
    play(o) {
      const wrap = $('#snowIntro'), cv = $('#snowIntroCv');
      wrap.style.opacity = '1';
      wrap.hidden = false;
      const r = wrap.getBoundingClientRect(), vw = r.width, vh = r.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
      const x = cv.getContext('2d'), tree = this.treeLayer(o.stage, o.tree, cv.width, cv.height, dpr);
      const flakes = this.flakes(vw, vh), T = this;
      const easePile = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      const easeBack = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
      let t0 = 0, last = 0, covered = false;
      const frame = now => {
        if (!t0) t0 = last = now;
        const t = ((now - t0) / 1000) * T.rate, dt = Math.min(0.05, (now - last) / 1000) * T.rate;
        last = now;
        // 積雪的高度：從 0 長到比畫面高一點（波浪的上緣也要蓋過畫面頂端）
        const p = Math.min(1, Math.max(0, (t - T.PILE0) / (T.COVER - T.PILE0)));
        const top = vh - easePile(p) * (vh + 48);
        const edge = xx => top + 13 * (0.55 * Math.sin(xx / 47 + 1.7 + t * 1.1) + 0.3 * Math.sin(xx / 19 + 0.6 - t * 0.7) + 0.15 * Math.sin(xx / 7.3 + 2.1));
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.clearRect(0, 0, vw, vh);
        // 雪花：碰到積雪就被「收進去」，再從上面重新落下
        x.fillStyle = '#fff';
        for (const f of flakes) {
          f.y += f.v * dt;
          f.t += dt;
          const fx = f.x + f.a * Math.sin(f.t * f.f + f.ph);
          if (f.y > edge(fx)) { f.y = -8 - Math.random() * 90; f.x = Math.random() * vw; continue; }
          if (f.y < -6) continue;
          x.globalAlpha = f.o;
          x.beginPath();
          x.arc(fx, f.y, f.r, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
        // 積雪：先畫淡藍色的一層，再往下 6px 畫白色，留出雪堆上緣的一條陰影
        if (p > 0) {
          const pile = dy => {
            x.beginPath();
            x.moveTo(-10, vh + 10);
            for (let xx = -10; xx <= vw + 10; xx += 8) x.lineTo(xx, edge(xx) + dy);
            x.lineTo(vw + 10, vh + 10);
            x.closePath();
            x.fill();
          };
          x.fillStyle = '#e4edf7';
          pile(0);
          x.fillStyle = '#fff';
          pile(6);
        }
        // 樹在最上層：前 0.3 秒從樹根長出來
        if (tree) {
          const g = Math.min(1, t / T.GROW), sc = 0.55 + 0.45 * easeBack(g);
          x.setTransform(1, 0, 0, 1, 0, 0);
          x.globalAlpha = Math.min(1, g * 2.5);
          x.translate(tree.px, tree.py);
          x.scale(sc, sc);
          x.translate(-tree.px, -tree.py);
          x.drawImage(tree.c, 0, 0);
          x.setTransform(1, 0, 0, 1, 0, 0);
          x.globalAlpha = 1;
        }
        if (!covered && t >= T.COVER) { covered = true; o.covered(); }
        if (t >= T.HOLD) wrap.style.opacity = String(Math.max(0, 1 - (t - T.HOLD) / (T.END - T.HOLD)));
        if (t >= T.END) { wrap.hidden = true; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); o.done(); return; }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },
    // 工作台那棵樹（只有基底）畫在開場畫布上同一個位置；px、py 是樹根，長出來的動畫以這裡為中心
    treeLayer(stage, tree, w, h, dpr) {
      const sr = stage.cv.getBoundingClientRect();
      if (!sr.width || !sr.height || !stage.k) return null;
      const s = (stage.k * sr.height) / stage.cv.height, a = s * dpr;   // 每個場景單位是幾個 CSS px
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.setTransform(a, 0, 0, a, (sr.left + stage.ox * s) * dpr, sr.top * dpr);
      A.drawBase(g, A.clean(tree), 777 + 60, {});
      return { c: c, px: (sr.left + (stage.ox + A.W / 2) * s) * dpr, py: (sr.top + 1480 * s) * dpr };
    },
    flakes(vw, vh) {
      const n = Math.round(Math.min(260, Math.max(90, (vw * vh) / 2400)));
      return Array.from({ length: n }, () => ({
        x: Math.random() * vw, y: -10 - Math.random() * vh * 1.05, t: 0,
        r: 1.6 + Math.random() * 3.4, v: 430 + Math.random() * 430, a: 5 + Math.random() * 16,
        f: 1.4 + Math.random() * 1.8, ph: Math.random() * 6.3, o: 0.72 + Math.random() * 0.28
      }));
    }
  };

  const Welcome = {
    init() {
      this.buildCover();
      // 「開始」一定是一棵新的松樹，先播下雪的開場；做到一半的樹用下面的「繼續上次那棵樹」
      $('#startBtn').addEventListener('click', () => this.start());
      $('#resumeBtn').addEventListener('click', () => this.go(false));
      this.sync();
      const fit = () => this.fit();
      if (window.ResizeObserver) new ResizeObserver(fit).observe($('#welcome'));
      window.addEventListener('resize', fit);
      fit();
      this.play();
    },
    // 標題的四個詞、背景星星：都從 cover-parts.png 切出來，用百分比放在原圖的位置；兩隻狗狗是 animal-dog.png、animal-poodle.png
    buildCover() {
      const art = $('#coverArt'), W = COVER.size[0], H = COVER.size[1], SW = COVER.sheet[0], SH = COVER.sheet[1];
      const pct = (v, t) => ((v / t) * 100).toFixed(3) + '%';
      // (x, y, w, h)：在插畫上的位置；(sx, sy, sw, sh)：在 cover-parts.png 上要切出來的那一塊
      const place = (e, x, y, w, h, sx, sy, sw, sh) => {
        e.style.left = pct(x, W); e.style.top = pct(y, H); e.style.width = pct(w, W); e.style.height = pct(h, H);
        e.style.backgroundSize = pct(SW, sw) + ' ' + pct(SH, sh);
        e.style.backgroundPosition = pct(sx, SW - sw) + ' ' + pct(sy, SH - sh);
      };
      const r = A.rng(2026);
      COVER.stars.forEach(([x, y, w, h, sx, sy, big]) => {
        const e = el('i', { class: 'cover-star' });
        place(e, x, y, w, h, sx, sy, w, h);
        e.style.setProperty('--d', ((big ? 4 : 3) + r() * 2.2).toFixed(2) + 's');
        e.style.setProperty('--dl', (-r() * 6).toFixed(2) + 's');
        art.appendChild(e);
      });
      const dogs = COVER.dogs.map(d => {
        const im = el('img', { src: d.src, alt: '', draggable: 'false', decoding: 'async' }), e = el('i', { class: 'cover-dog cover-dog-' + d.side }, [im]);
        e.style.left = pct(d.x, W); e.style.top = pct(d.y, H); e.style.width = pct(d.w, W); e.style.height = pct(d.h, H);
        art.appendChild(e);
        return im;
      });
      COVER.words.forEach(([x, y, w, h, sx, sy, sw, sh], i) => {
        const e = el('i', { class: 'cover-word' });
        place(e, x, y, w, h, sx, sy, sw, sh);
        e.style.setProperty('--dl', (0.12 + i * 0.22).toFixed(2) + 's');
        art.appendChild(e);
      });
      const bg = $('#coverBg'), parts = new Image();
      parts.src = 'cover-parts.png';
      const ready = img => new Promise(res => { if (img.complete && img.naturalWidth) res(); else { img.addEventListener('load', res); img.addEventListener('error', res); } });
      this.ready = Promise.all([ready(bg), ready(parts)].concat(dogs.map(ready)));
      this.ready.then(() => bg.classList.add('on'));
    },
    // 一進來：圖載好（最多等 0.9 秒）後，標題一個詞一個詞跳出來，接著是說明和按鈕
    play() {
      const w = $('#welcome');
      w.classList.remove('play');
      Promise.race([this.ready, sleep(900)]).then(() => { void w.offsetWidth; w.classList.add('play'); });
    },
    // RWD：主視覺依螢幕大小放到最大，下面留位置給說明和按鈕；比較寬時兩邊延伸底色，再撒幾顆會閃的星星
    fit() {
      const w = $('#welcome'), r = w.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const ui = $('#welUi').getBoundingClientRect().height + 8, ratio = COVER.size[0] / COVER.size[1];
      const bottom = (COVER.art[1] + 20) / COVER.size[1], titleY = COVER.words[0][1] / COVER.size[1];
      const avail = r.height - ui, gap = Math.max(48, r.height * 0.075);   // 封面頂部到標題至少留 gap
      let h = Math.min(r.width / ratio, avail / bottom, (avail - gap) / (bottom - titleY));
      h = Math.max(h, Math.min(r.width / ratio, r.height * 0.55));
      const lift = Math.max(0, gap - titleY * h);   // 標題離頂部不夠遠時，整張圖往下移
      const top = Math.round(lift + Math.max(0, avail - lift - bottom * h) * 0.5);
      const art = $('#coverArt');
      art.style.height = Math.round(h) + 'px';
      art.style.top = top + 'px';
      this.sky(r.width, r.height, h * ratio, h, ui);
    },
    sky(vw, vh, aw, ah, ui) {
      const key = [vw, vh, aw].map(Math.round).join('x');
      if (this.skyKey === key) return;
      this.skyKey = key;
      const sky = $('#coverSky'), side = (vw - aw) / 2;
      sky.textContent = '';
      if (side < 60) return;
      const rnd = A.rng(41), sc = ah / COVER.size[1], SW = COVER.sheet[0], SH = COVER.sheet[1];
      const big = COVER.stars.filter(s => s[6]), small = COVER.stars.filter(s => !s[6]);
      const n = Math.min(30, Math.round((side * (vh - ui)) / 15000));
      for (let i = 0; i < n; i++) {
        const s = rnd() < 0.3 ? big[Math.floor(rnd() * big.length)] : small[Math.floor(rnd() * small.length)];
        const w = s[2] * sc, h = s[3] * sc;
        if (side < w + 16) continue;
        const x = i % 2 ? vw - side + 8 + rnd() * (side - w - 16) : 8 + rnd() * (side - w - 16);
        const y = 8 + rnd() * Math.max(0, vh - ui - h - 16);
        const e = el('i', { class: 'cover-star' });
        e.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;background-size:' + (SW * sc).toFixed(1) + 'px ' + (SH * sc).toFixed(1) + 'px;background-position:' + (-s[4] * sc).toFixed(1) + 'px ' + (-s[5] * sc).toFixed(1) + 'px';
        e.style.setProperty('--d', (3 + rnd() * 2.6).toFixed(2) + 's');
        e.style.setProperty('--dl', (-rnd() * 6).toFixed(2) + 's');
        sky.appendChild(e);
      }
    },
    sync() {
      const has = !!store.get('xmas.draft', null);
      $('#startLabel').textContent = '開始做我的聖誕樹';
      $('#resumeBtn').textContent = '繼續上次那棵樹';
      $('#resumeBtn').hidden = !has;
    },
    theme(c) { const m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', c); },
    // 按「開始」：工作台先在封面底下準備好，下雪蓋滿畫面時收起封面，白色淡掉就看到工作台
    start() {
      if (this.starting) return;
      track('start-tree', '開始做聖誕樹');
      const fresh = !!store.get('xmas.draft', null);
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { this.go(fresh); return; }
      this.starting = true;
      const studio = $('#studio');
      studio.classList.add('no-anim');   // 封面還蓋著，面板直接展開，不用播收合動畫
      studio.hidden = false;
      Editor.show(true);   // 第一次的小提示等開場播完再出現
      if (fresh) Editor.newTree(true);
      fitCanvas($('#stageArea'), $('#stage'));
      Editor.stage.resize();
      SnowIntro.play({
        stage: Editor.stage, tree: Editor.tree,
        covered: () => { $('#welcome').hidden = true; studio.classList.remove('no-anim'); this.theme('#ffffff'); },
        done: () => { this.starting = false; this.theme('#1d3324'); Editor.hint(); }
      });
    },
    go(fresh) {
      $('#welcome').hidden = true;
      $('#studio').hidden = false;
      this.theme('#1d3324');
      Editor.show();
      if (fresh) Editor.newTree(true);
    },
    show() {
      clearTimeout(Editor.draftTimer);
      store.set('xmas.draft', { tree: Editor.tree, name: $('#fName').value, sub: $('#fSub').value });
      Editor.stage.sel = -1;
      Editor.stage.selFace = false;
      Editor.syncSel();
      this.sync();
      $('#studio').hidden = true;
      $('#welcome').hidden = false;
      this.theme('#920b16');
      this.skyKey = '';
      this.fit();
      this.play();
    }
  };

  // ---------- 開始 ----------
  function grainTile() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'), img = x.createImageData(128, 128), r = A.rng(11);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r();
      img.data[i] = 66; img.data[i + 1] = 42; img.data[i + 2] = 35;
      img.data[i + 3] = v < 0.55 ? 0 : Math.round(((v - 0.55) / 0.45) * 18);
    }
    x.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }
  function snowTile() {
    const c = document.createElement('canvas');
    c.width = c.height = 420;
    const x = c.getContext('2d'), r = A.rng(99);
    for (let i = 0; i < 22; i++) A.dot(x, 10 + r() * 400, 10 + r() * 400, 1.6 + r() * 2.2, 'rgba(255,246,227,0.5)', 500 + i);
    return c.toDataURL('image/png');
  }
  // 插畫背景圖載好了：重畫用到它的地方
  window.addEventListener('xmas-image', e => {
    const used = bg => A.SCENES[bg] && A.SCENES[bg].image === e.detail;
    if (used(Editor.stage.tree.bg)) { Editor.stage.refresh(true); Editor.thumbsFor = ''; if (Editor.tab === 'base') Editor.renderThumbs(); }
    if (Editor.scenesDone) Editor.sceneThumbs(e.detail);
  });
  function start() {
    try { document.documentElement.style.setProperty('--snow', 'url(' + snowTile() + ')'); } catch (e) { /* 只是背景花紋 */ }
    try { document.documentElement.style.setProperty('--grain', 'url(' + grainTile() + ')'); } catch (e) { /* 只是紙紋 */ }
    bindModals();
    Editor.init();
    Welcome.init();
    loadFonts().then(() => Editor.stage.refresh(true));
  }
  window.XmasApp = { Editor: Editor, Welcome: Welcome, Stage: Stage, SnowIntro: SnowIntro, NOTES: NOTES, NOTE_END: NOTE_END, noteText: noteText, showNote: showNote, showMystery: showMystery };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
