/*!
 * 摸鱼大师 / Slack Master — art.js  (MiniMax-M4) · 渲染核心
 * 纯 Canvas 2D 代码矢量绘制：无外部图片 / 字体 / 网络 / 依赖；
 * 不读写 localStorage，不绑定事件或定时器，不发网络请求。
 * 逻辑坐标 720×1280；drawScene(ctx, view) 每次调用都画满整个场景（含背景）。
 * 本文件只含：色板 / 基础工具 / 缓存 / 注册表 / 通用员工与 FX / drawScene 编排。
 * 场景与老板通过注册表注入：art_scene_office.js（office）、art_boss_manager.js（manager）。
 * API: window.MoyuArt = { version, drawScene(ctx, view), registerBoss, registerScene,
 *                        getBoss, getScene, hasBoss, hasScene, defaults, utils }
 * view 可选字段：bossId / sceneId（缺省 manager / office）、
 * bossT / bossDur（老板状态计时，用于 busy 小动作与进出补间；缺失按老板内部时钟兜底）、
 * prevBossState（预览/调试用：指定上一状态以复现 watch→busy / 假动作 过渡）。
 */
(function (root) {
  'use strict';

  var W = 720, H = 1280, PAD = 40;
  var PI = Math.PI, TAU = PI * 2;
  var LW = 6; // 主描边粗细
  var DASH = [12, 9]; // 眩晕轨道虚线

  /* ================= 色板（GDD §6.2，详见 docs/ART_DIRECTION.md） ================= */
  var C = {
    ink: '#16202b',
    wallTop: '#34485d',
    wall: '#2b3a4a',
    wallLow: '#243242',
    wainscot: '#202d3a',
    floorTop: '#1d2833',
    floorLow: '#161f28',
    lamp: '#ffcf6b',
    danger: '#ff5d5d',
    dangerDeep: '#c8322f',
    gold: '#ffc94a',
    goldDeep: '#d98e1a',
    green: '#63d471',
    skin: '#ffd6ae',
    skinShade: '#f2b188',
    skinBoss: '#f7c9a0',
    bossShade: '#e3a074',
    hair: '#2b2320',
    hairEmp: '#1e1a1c',
    shirt: '#4d8ef0',
    shirtShade: '#356fd6',
    collar: '#eef4ff',
    tie: '#e8433f',
    polo: '#ece4d0',
    poloShade: '#cdc3aa',
    desk: '#a9714b',
    deskTop: '#c98a5e',
    deskDark: '#7d5235',
    bdesk: '#5b6b7c',
    bdeskTop: '#75889b',
    bdeskDark: '#3b4857',
    chair: '#4a5d73',
    chairLight: '#5b7189',
    chairBoss: '#7a5240',
    chairBossLight: '#93664f',
    paper: '#f4f7fa',
    paperShade: '#cfd9e4',
    plant: '#3fa66b',
    plantDark: '#2c7f52',
    pot: '#d9794f',
    potDark: '#b55f3b',
    monitor: '#1b2430',
    monitorEdge: '#2c3948',
    phone: '#eef4ff',
    key: '#dfe6ee',
    keyDark: '#aab7c6',
    mug: '#f4f7fa',
    bag: '#ff7a4d',
    bagDark: '#d9542a',
    cactus: '#4bbd7a',
    mouth: '#6b1f24',
    tongue: '#ff8f8f',
    white: '#ffffff',
    blush: 'rgba(255,120,120,0.5)'
  };

  /* ================= 基础工具 ================= */
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

  function rr(g, x, y, w, h, r) {
    var m = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + m, y);
    g.arcTo(x + w, y, x + w, y + h, m);
    g.arcTo(x + w, y + h, x, y + h, m);
    g.arcTo(x, y + h, x, y, m);
    g.arcTo(x, y, x + w, y, m);
    g.closePath();
  }

  function fillInk(g, fill, lw) {
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = lw || LW;
    g.strokeStyle = C.ink;
    g.stroke();
  }

  function circle(g, x, y, r, fill, lw) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw !== 0) { g.lineWidth = lw || LW; g.strokeStyle = C.ink; g.stroke(); }
  }

  function ellipse(g, x, y, rx, ry, fill, lw) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw !== 0) { g.lineWidth = lw || LW; g.strokeStyle = C.ink; g.stroke(); }
  }

  function seg(g, x1, y1, x2, y2, lw, color) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.lineWidth = lw;
    g.strokeStyle = color || C.ink;
    g.stroke();
  }

  function starPath(g, cx, cy, r, r2, n, rot) {
    g.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = rot + i * PI / n;
      var rad = (i % 2 === 0) ? r : r2;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  // 描边管状肢体：先粗墨线再细色线
  function tube(g, x1, y1, cx, cy, x2, y2, color, w) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(cx, cy, x2, y2);
    g.lineWidth = w + 8;
    g.strokeStyle = C.ink;
    g.stroke();
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke();
  }

  function drop(g, x, y, s, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    g.beginPath();
    g.moveTo(0, -s);
    g.quadraticCurveTo(s * 0.9, s * 0.2, 0, s);
    g.quadraticCurveTo(-s * 0.9, s * 0.2, 0, -s);
    g.closePath();
    g.fillStyle = '#8fd8ff';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = C.ink;
    g.stroke();
    g.restore();
  }

  function coin(g, x, y, r, spin) {
    var sx = Math.abs(Math.cos(spin));
    g.save();
    g.translate(x, y);
    g.scale(0.3 + 0.7 * sx, 1);
    circle(g, 0, 0, r, C.gold, 4);
    g.beginPath();
    g.arc(0, 0, r * 0.58, 0, TAU);
    g.lineWidth = 3;
    g.strokeStyle = C.goldDeep;
    g.stroke();
    g.restore();
  }

  /* ================= 矢量符号字（? ! + PERFECT +5 +10），不依赖任何字体 ================= */
  var M = 0, L = 1, Q = 2;
  var GLYPHS = {
    '?': [[[M, 0.5, 1.7], [Q, 0.5, 0, 2, 0], [Q, 3.5, 0, 3.5, 1.6], [Q, 3.5, 2.7, 2.1, 3.2], [Q, 1.9, 3.5, 1.9, 4.2]],
           [[M, 1.9, 5.4], [L, 1.9, 5.42]]],
    '!': [[[M, 2, 0.1], [L, 2, 4.0]], [[M, 2, 5.4], [L, 2, 5.42]]],
    '+': [[[M, 0.5, 3], [L, 3.5, 3]], [[M, 2, 1.5], [L, 2, 4.5]]],
    'P': [[[M, 0.5, 6], [L, 0.5, 0], [L, 2.2, 0], [Q, 3.7, 0, 3.7, 1.5], [Q, 3.7, 3, 2.2, 3], [L, 0.5, 3]]],
    'E': [[[M, 3.5, 0], [L, 0.5, 0], [L, 0.5, 6], [L, 3.5, 6]], [[M, 0.5, 3], [L, 2.8, 3]]],
    'R': [[[M, 0.5, 6], [L, 0.5, 0], [L, 2.2, 0], [Q, 3.7, 0, 3.7, 1.5], [Q, 3.7, 3, 2.2, 3], [L, 0.5, 3]],
          [[M, 2.1, 3], [L, 3.6, 6]]],
    'F': [[[M, 3.5, 0], [L, 0.5, 0], [L, 0.5, 6]], [[M, 0.5, 3], [L, 2.8, 3]]],
    'C': [[[M, 3.5, 1.2], [Q, 3.0, 0, 1.9, 0], [Q, 0.4, 0, 0.4, 3], [Q, 0.4, 6, 1.9, 6], [Q, 3.0, 6, 3.5, 4.8]]],
    'T': [[[M, 0.2, 0], [L, 3.8, 0]], [[M, 2, 0], [L, 2, 6]]],
    '5': [[[M, 3.4, 0], [L, 0.9, 0], [L, 0.7, 2.5], [Q, 1.5, 2.1, 2.1, 2.1], [Q, 3.6, 2.1, 3.6, 4.0],
           [Q, 3.6, 6, 2.0, 6], [Q, 1.0, 6, 0.4, 5.1]]],
    '1': [[[M, 0.8, 1.2], [L, 2.0, 0], [L, 2.0, 6]], [[M, 0.7, 6], [L, 3.3, 6]]],
    '0': [[[M, 2, 0], [Q, 0.4, 0, 0.4, 3], [Q, 0.4, 6, 2, 6], [Q, 3.6, 6, 3.6, 3], [Q, 3.6, 0, 2, 0]]]
  };

  function glyphRun(g, str, cx, cy, h, color, lw, outline) {
    var u = h / 6, adv = 4.5 * u;
    var n = str.length;
    var x0 = cx - (adv * n - 0.5 * u) / 2;
    var y0 = cy - h / 2;
    var pass, i, k, j, p, cmd, paths, bx;
    for (pass = 0; pass < 2; pass++) {
      if (pass === 0 && !outline) continue;
      g.strokeStyle = pass === 0 ? outline : color;
      g.lineWidth = pass === 0 ? lw + 8 : lw;
      for (i = 0; i < n; i++) {
        paths = GLYPHS[str.charAt(i)];
        if (!paths) continue;
        bx = x0 + adv * i;
        for (k = 0; k < paths.length; k++) {
          p = paths[k];
          g.beginPath();
          for (j = 0; j < p.length; j++) {
            cmd = p[j];
            if (cmd[0] === M) g.moveTo(bx + cmd[1] * u, y0 + cmd[2] * u);
            else if (cmd[0] === L) g.lineTo(bx + cmd[1] * u, y0 + cmd[2] * u);
            else g.quadraticCurveTo(bx + cmd[1] * u, y0 + cmd[2] * u, bx + cmd[3] * u, y0 + cmd[4] * u);
          }
          g.stroke();
        }
      }
    }
  }

  /* ================= 缓存（离屏背景 + 渐变） ================= */
  var caches = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  var fallbackCache = null;

  function getCache(ctx) {
    var c = caches ? caches.get(ctx) : fallbackCache;
    if (!c) {
      c = { scale: 0, sceneId: '', bg: null, g: {} };
      if (caches) caches.set(ctx, c); else fallbackCache = c;
    }
    return c;
  }

  function grad(c, g, key, make) {
    var q = c.g[key];
    if (!q) q = c.g[key] = make(g);
    return q;
  }

  function mkVig(x) {
    var q = x.createRadialGradient(W / 2, H / 2, 360, W / 2, H / 2, 780);
    q.addColorStop(0, 'rgba(255,60,60,0)');
    q.addColorStop(0.55, 'rgba(255,60,60,0.10)');
    q.addColorStop(1, 'rgba(255,40,40,0.45)');
    return q;
  }

  function mkScrSlack(x) {
    var q = x.createLinearGradient(0, 818, 0, 978);
    q.addColorStop(0, '#3a1a6e');
    q.addColorStop(1, '#c2418a');
    return q;
  }

  function smooth(u) { u = clamp01(u); return u * u * (3 - 2 * u); }

  /* ================= 场景背景缓存（按 sceneId + scale 重建） ================= */
  function ensureBg(ctx, c, scene, env) {
    var s = 1;
    try {
      var m = ctx.getTransform();
      if (m && m.a > 0.01) s = m.a;
    } catch (e) { s = 1; }
    if (s > 2) s = 2;
    var sid = scene ? scene.id : '';
    if (c.bg && c.sceneId === sid && Math.abs(c.scale - s) < 0.01) return;
    c.scale = s;
    c.sceneId = sid;
    c.bg = null;
    if (typeof document === 'undefined') return;
    if (!scene || typeof scene.drawStatic !== 'function') return;
    var cv = document.createElement('canvas');
    cv.width = Math.round((W + PAD * 2) * s);
    cv.height = Math.round((H + PAD * 2) * s);
    var g = cv.getContext('2d');
    g.setTransform(s, 0, 0, s, PAD * s, PAD * s);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    scene.drawStatic(g, env);
    c.bg = cv;
  }

  /* ================= 注册表（场景 / 老板） ================= */
  var scenes = {}, bosses = {};
  var defaults = { bossId: 'manager', sceneId: 'office' };

  function registerScene(id, def) {
    if (!id || !def) return null;
    if (!def.id) def.id = id;
    scenes[id] = def;
    return def;
  }

  function registerBoss(id, def) {
    if (!id || !def) return null;
    if (!def.id) def.id = id;
    bosses[id] = def;
    return def;
  }

  function getScene(id) { return scenes[id] || null; }
  function getBoss(id) { return bosses[id] || null; }
  function hasScene(id) { return !!scenes[id]; }
  function hasBoss(id) { return !!bosses[id]; }

  // 未知 / 缺失 id 回退到默认值；仍缺失则返回 null（drawScene 跳过该层，不抛错）
  function resolveScene(id) { return scenes[id] || scenes[defaults.sceneId] || null; }
  function resolveBoss(id) { return bosses[id] || bosses[defaults.bossId] || null; }

  /* ================= 导出给内置 scene / boss 的 helpers ================= */
  var utils = {
    W: W, H: H, PAD: PAD, PI: PI, TAU: TAU, LW: LW, DASH: DASH, C: C,
    clamp01: clamp01, smooth: smooth,
    rr: rr, fillInk: fillInk, circle: circle, ellipse: ellipse, seg: seg,
    starPath: starPath, tube: tube, drop: drop, coin: coin, glyphRun: glyphRun,
    grad: grad, getCache: getCache
  };

  /* ================= 通用叠加：抓包红色气场线 ================= */
  var PRESSURE_ANCHOR = { x: 350, y: 352 };

  function drawPressure(g, t, a, cx, cy) {
    g.save();
    g.translate(cx, cy);
    g.rotate(t * 0.35);
    g.globalAlpha = a;
    g.fillStyle = C.danger;
    for (var i = 0; i < 16; i++) {
      g.rotate(TAU / 16);
      g.beginPath();
      g.moveTo(128, -8);
      g.lineTo(330, -30);
      g.lineTo(330, 30);
      g.lineTo(128, 8);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  /* ================= 员工（下半屏） ================= */
  var EX = 400, EY = 865;

  function spiral(g, x, y, r, rot) {
    g.beginPath();
    for (var i = 0; i <= 36; i++) {
      var u = i / 36;
      var a = rot + u * TAU * 2.1;
      var rad = r * u;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.lineWidth = 4;
    g.strokeStyle = C.ink;
    g.stroke();
  }

  function drawEmpHead(g, t) {
    var face = S.face;
    var jx = (face === 'caught') ? Math.sin(t * 85) * 3.5 * S.caught : 0;
    g.save();
    g.translate(jx, 0);

    ellipse(g, -88, 12, 13, 17, C.skin, LW);
    ellipse(g, 88, 12, 13, 17, C.skin, LW);
    ellipse(g, 0, 0, 90, 84, C.skin, LW);

    // 头发
    g.beginPath();
    g.moveTo(-90, -2);
    g.quadraticCurveTo(-98, -94, 0, -92);
    g.quadraticCurveTo(98, -94, 90, -2);
    g.lineTo(74, -32);
    g.lineTo(56, -46);
    g.lineTo(38, -26);
    g.lineTo(14, -48);
    g.lineTo(-10, -26);
    g.lineTo(-34, -48);
    g.lineTo(-58, -28);
    g.lineTo(-72, -42);
    g.closePath();
    fillInk(g, C.hairEmp, LW);
    g.beginPath();
    g.moveTo(-8, -88);
    g.quadraticCurveTo(-16, -124, 22, -128);
    g.quadraticCurveTo(4, -110, 12, -88);
    g.closePath();
    fillInk(g, C.hairEmp, LW);

    var ex = 34, ey = 4, i;
    // 黑眼圈
    g.save();
    g.globalAlpha = 0.75;
    g.strokeStyle = '#b07fa8';
    g.lineWidth = 6;
    for (i = -1; i <= 1; i += 2) {
      g.beginPath();
      g.arc(i * ex, ey + 6, 20, PI * 0.18, PI * 0.82);
      g.stroke();
    }
    g.restore();

    // 眼睛
    for (i = -1; i <= 1; i += 2) {
      var cx = i * ex;
      if (face === 'slack' || (face === 'smug' && i === -1)) {
        g.beginPath();
        g.arc(cx, ey + 8, 17, PI * 1.15, PI * 1.85);
        g.lineWidth = 7;
        g.strokeStyle = C.ink;
        g.stroke();
      } else if (face === 'stun') {
        spiral(g, cx, ey, 19, t * 7 * i);
      } else if (face === 'caught') {
        ellipse(g, cx, ey, 21, 25, C.white, 5);
        circle(g, cx + Math.sin(t * 90 + i) * 3.5, ey + Math.cos(t * 73) * 3.5, 4.5, C.ink, 0);
      } else {
        ellipse(g, cx, ey, 18, 21, C.white, 5);
        var px = (face === 'work' || face === 'calm') ? -7 : 0;
        var py = (face === 'work' || face === 'calm') ? 3 : 2;
        circle(g, cx + px, ey + py, 8, C.ink, 0);
        circle(g, cx + px + 3, ey + py - 3, 2.5, C.white, 0);
      }
    }

    // 眉毛
    g.strokeStyle = C.hairEmp;
    g.lineWidth = 7;
    if (face === 'work') {
      g.beginPath(); g.moveTo(-52, -30); g.lineTo(-18, -22); g.stroke();
      g.beginPath(); g.moveTo(52, -30); g.lineTo(18, -22); g.stroke();
    } else if (face === 'calm') {
      g.beginPath(); g.moveTo(-52, -34); g.quadraticCurveTo(-34, -40, -18, -34); g.stroke();
      g.beginPath(); g.moveTo(18, -34); g.quadraticCurveTo(34, -40, 52, -34); g.stroke();
    } else if (face === 'caught') {
      g.beginPath(); g.moveTo(-54, -44); g.lineTo(-18, -34); g.stroke();
      g.beginPath(); g.moveTo(54, -44); g.lineTo(18, -34); g.stroke();
    } else if (face === 'stun') {
      g.beginPath(); g.moveTo(-52, -34); g.quadraticCurveTo(-34, -42, -18, -32); g.stroke();
      g.beginPath(); g.moveTo(18, -32); g.quadraticCurveTo(34, -42, 52, -34); g.stroke();
    } else {
      g.beginPath(); g.moveTo(-52, -38); g.quadraticCurveTo(-34, -48, -16, -38); g.stroke();
      g.beginPath(); g.moveTo(16, -38); g.quadraticCurveTo(34, -48, 52, -38); g.stroke();
    }

    // 腮红
    if (face === 'slack' || face === 'smug') {
      ellipse(g, -58, 28, 15, 9, C.blush, 0);
      ellipse(g, 58, 28, 15, 9, C.blush, 0);
    }

    // 嘴
    if (face === 'slack') {
      g.beginPath();
      g.moveTo(-30, 32);
      g.quadraticCurveTo(0, 74, 30, 32);
      g.closePath();
      fillInk(g, C.mouth, 5);
      ellipse(g, 0, 52, 13, 8, C.tongue, 0);
      g.fillStyle = C.white;
      g.fillRect(-18, 34, 36, 6);
    } else if (face === 'smug') {
      g.beginPath();
      g.moveTo(-26, 38);
      g.quadraticCurveTo(0, 60, 26, 34);
      g.lineWidth = 6;
      g.strokeStyle = C.ink;
      g.stroke();
    } else if (face === 'caught') {
      ellipse(g, 0, 48, 19, 25, C.mouth, 5);
      g.fillStyle = C.white;
      g.fillRect(-13, 30, 26, 8);
    } else if (face === 'stun') {
      g.beginPath();
      g.moveTo(-24, 44);
      g.quadraticCurveTo(-12, 34, 0, 44);
      g.quadraticCurveTo(12, 54, 24, 44);
      g.lineWidth = 6;
      g.strokeStyle = C.ink;
      g.stroke();
    } else if (face === 'calm') {
      g.beginPath();
      g.moveTo(-18, 38);
      g.quadraticCurveTo(0, 52, 18, 38);
      g.lineWidth = 6;
      g.strokeStyle = C.ink;
      g.stroke();
    } else {
      rr(g, -20, 36, 40, 16, 6);
      fillInk(g, C.white, 5);
      seg(g, -20, 44, 20, 44, 3, C.ink);
      seg(g, -7, 36, -7, 52, 3, C.ink);
      seg(g, 7, 36, 7, 52, 3, C.ink);
    }

    // 汗
    if (face === 'work') {
      var u = (t * 0.9) % 1;
      drop(g, 70, -34 + u * 44, 9, 0);
    } else if (face === 'caught') {
      var v = 1 - S.caught;
      drop(g, -92 - v * 40, -40 - v * 24, 12, -0.7);
      drop(g, 96 + v * 46, -30 - v * 30, 12, 0.7);
      drop(g, 60 + v * 30, -84 - v * 40, 10, 0.4);
    }
    g.restore();
  }

  function drawEmployeeBack(g, t) {
    var lean = S.lean;
    // 椅子
    g.save();
    g.translate(EX, EY);
    rr(g, -112, -62, 224, 250, 36);
    fillInk(g, C.chair, LW);
    rr(g, -90, -40, 180, 56, 18);
    g.fillStyle = C.chairLight;
    g.fill();
    g.restore();

    g.save();
    g.translate(EX, EY + 175);
    g.rotate(lean);
    g.translate(0, -175);
    var bob = (S.mode === 'work') ? Math.sin(t * 26) * 1.6 : 0;

    // 躯干
    g.beginPath();
    g.moveTo(-128, 182);
    g.lineTo(-128, 128);
    g.quadraticCurveTo(-124, 96, -72, 88);
    g.lineTo(72, 88);
    g.quadraticCurveTo(124, 96, 128, 128);
    g.lineTo(128, 182);
    g.closePath();
    fillInk(g, C.shirt, LW);
    // 脖子
    rr(g, -23, 58, 46, 36, 9);
    fillInk(g, C.skinShade, LW);
    // 领子
    g.beginPath();
    g.moveTo(-32, 86);
    g.lineTo(-58, 116);
    g.lineTo(-8, 106);
    g.closePath();
    fillInk(g, C.collar, 5);
    g.beginPath();
    g.moveTo(32, 86);
    g.lineTo(58, 116);
    g.lineTo(8, 106);
    g.closePath();
    fillInk(g, C.collar, 5);
    // 领带
    g.beginPath();
    g.moveTo(-13, 100);
    g.lineTo(13, 100);
    g.lineTo(9, 118);
    g.lineTo(-9, 118);
    g.closePath();
    fillInk(g, C.tie, 5);
    g.beginPath();
    g.moveTo(-9, 118);
    g.lineTo(9, 118);
    g.lineTo(18, 166);
    g.lineTo(0, 184);
    g.lineTo(-18, 166);
    g.closePath();
    fillInk(g, C.tie, 5);

    g.translate(0, bob);
    drawEmpHead(g, t);
    g.restore();
  }

  function drawScreenWork(g, t, ratio) {
    var x = 38, y = 818, w = 184, h = 160, i;
    g.fillStyle = '#0f2a3a';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#1f7a63';
    g.fillRect(x, y, w, 16);
    g.fillStyle = C.danger; g.fillRect(x + 6, y + 5, 6, 6);
    g.fillStyle = C.lamp; g.fillRect(x + 16, y + 5, 6, 6);
    g.fillStyle = C.green; g.fillRect(x + 26, y + 5, 6, 6);
    var rows = 7, rh = 17, done = Math.round(clamp01(ratio) * rows);
    for (i = 0; i < rows; i++) {
      var ry = y + 22 + i * rh;
      g.fillStyle = (i < done) ? 'rgba(99,212,113,0.9)' : (i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.15)');
      g.fillRect(x + 6, ry, w - 12, rh - 4);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x + 10, ry + 4, 26, 4);
      g.fillRect(x + 44, ry + 4, 18, 4);
    }
    g.strokeStyle = 'rgba(140,225,255,0.5)';
    g.lineWidth = 2;
    for (i = 1; i < 5; i++) {
      seg(g, x + 6 + i * 34, y + 20, x + 6 + i * 34, y + 20 + rows * rh - 4, 2, 'rgba(140,225,255,0.35)');
    }
    // 闪烁光标格
    if (((t * 2.5) | 0) % 2 === 0) {
      g.strokeStyle = C.lamp;
      g.lineWidth = 3;
      g.strokeRect(x + 78, y + 22 + (rows - 1) * rh, 30, rh - 4);
    }
  }

  function drawScreenSlack(g, c, t) {
    var x = 38, y = 818, w = 184, h = 160, i;
    var sg = grad(c, g, 'scrSlack', mkScrSlack);
    g.fillStyle = sg;
    g.fillRect(x, y, w, h);
    // 砖块
    for (i = 0; i < 3; i++) {
      rr(g, x + 46 + i * 40, y + 42, 28, 20, 4);
      fillInk(g, C.gold, 3);
    }
    // 金币
    for (i = 0; i < 3; i++) {
      coin(g, x + 40 + i * 44, y + 84 + Math.sin(t * 5 + i) * 4, 9, t * 4 + i);
    }
    // 地面
    g.fillStyle = C.green;
    g.fillRect(x, y + h - 34, w, 8);
    g.fillStyle = '#5a3a22';
    g.fillRect(x, y + h - 26, w, 26);
    // 小人
    var hx = x + 20 + ((t * 46) % 130);
    var hy = y + h - 34 - Math.abs(Math.sin(t * 6.5)) * 22;
    rr(g, hx, hy - 26, 24, 26, 5);
    fillInk(g, C.danger, 3);
    g.fillStyle = C.white;
    g.fillRect(hx + 4, hy - 20, 5, 6);
    g.fillRect(hx + 14, hy - 20, 5, 6);
    // 爱心
    for (i = 0; i < 3; i++) {
      g.fillStyle = C.danger;
      g.fillRect(x + 8 + i * 14, y + 8, 9, 9);
    }
  }

  function drawEmployeeDesk(g, c, t) {
    var i;
    // 桌面
    g.fillStyle = C.deskTop;
    g.fillRect(-PAD, 1040, W + PAD * 2, 100);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(-PAD, 1044, W + PAD * 2, 10);
    g.fillStyle = C.desk;
    g.fillRect(-PAD, 1136, W + PAD * 2, H - 1136 + PAD);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(-PAD, 1136, W + PAD * 2, 16);
    rr(g, 120, 1166, 480, 96, 12);
    g.fillStyle = C.deskDark;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
    rr(g, 310, 1200, 100, 22, 11);
    fillInk(g, C.deskTop, 5);
    g.fillStyle = C.ink;
    g.fillRect(-PAD, 1036, W + PAD * 2, 7);
    g.fillRect(-PAD, 1132, W + PAD * 2, 7);

    // 显示器
    rr(g, 100, 986, 60, 52, 6);
    fillInk(g, C.monitorEdge, 5);
    rr(g, 76, 1030, 108, 16, 8);
    fillInk(g, C.monitorEdge, 5);
    rr(g, 28, 806, 204, 186, 14);
    fillInk(g, C.monitor, LW);
    if (S.mode === 'slack') drawScreenSlack(g, c, t);
    else drawScreenWork(g, t, S.ratio);
    g.strokeStyle = C.ink;
    g.lineWidth = 4;
    g.strokeRect(38, 818, 184, 160);

    // 马克杯
    rr(g, 246, 996, 40, 46, 8);
    fillInk(g, C.mug, 5);
    g.fillStyle = C.shirt;
    g.fillRect(249, 1012, 34, 9);
    g.beginPath();
    g.arc(246, 1018, 12, PI * 0.5, PI * 1.5);
    g.lineWidth = 6;
    g.strokeStyle = C.ink;
    g.stroke();

    // 键盘
    rr(g, 300, 1052, 224, 52, 10);
    fillInk(g, C.key, 5);
    for (i = 0; i < 3; i++) {
      for (var k = 0; k < 9; k++) {
        rr(g, 308 + k * 23.6, 1058 + i * 14, 19, 10, 3);
        g.fillStyle = C.keyDark;
        g.fill();
      }
    }

    // 薯片袋
    g.save();
    g.translate(592, 1000);
    if (S.mode === 'slack') g.rotate(0.12 + Math.sin(t * 2) * 0.03);
    rr(g, -34, -46, 68, 92, 10);
    fillInk(g, C.bag, 5);
    g.fillStyle = C.bagDark;
    g.fillRect(-30, -42, 60, 12);
    ellipse(g, 0, 6, 19, 19, C.gold, 4);
    if (S.mode === 'slack') {
      ellipse(g, -12, -50, 12, 8, C.gold, 4);
      ellipse(g, 8, -54, 12, 8, C.gold, 4);
    }
    g.restore();
    // 薯片屑
    ellipse(g, 552, 1060, 6, 4, C.gold, 3);
    ellipse(g, 628, 1068, 5, 3, C.gold, 3);
    ellipse(g, 610, 1052, 4, 3, C.gold, 3);

    // 仙人掌
    rr(g, 664, 950, 26, 60, 12);
    fillInk(g, C.cactus, 5);
    rr(g, 644, 972, 22, 14, 7);
    fillInk(g, C.cactus, 5);
    rr(g, 644, 966, 12, 22, 6);
    fillInk(g, C.cactus, 5);
    circle(g, 677, 948, 6, C.danger, 3);
    g.beginPath();
    g.moveTo(650, 1004);
    g.lineTo(704, 1004);
    g.lineTo(696, 1046);
    g.lineTo(658, 1046);
    g.closePath();
    fillInk(g, C.pot, 5);
  }

  function phone(g, x, y, rot, t) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    // 屏幕外柔光（4 层递减的暖黄圆角矩形，等效 ~20px 径向衰减）
    g.fillStyle = '#ffe9a8';
    for (var k = 4; k >= 1; k--) {
      g.globalAlpha = 0.07;
      rr(g, -31 - k * 5, -54 - k * 5, 62 + k * 10, 108 + k * 10, 12 + k * 5);
      g.fill();
    }
    g.globalAlpha = 1;
    rr(g, -31, -54, 62, 108, 12);
    fillInk(g, C.phone, 5);
    rr(g, -24, -45, 48, 90, 6);
    g.fillStyle = '#ffe9a8';
    g.fill();
    g.fillStyle = C.danger;
    g.fillRect(-18, -38, 36, 22);
    g.fillStyle = C.shirt;
    g.fillRect(-18, -10, 16, 16);
    g.fillStyle = C.green;
    g.fillRect(2, -10, 16, 16);
    g.fillStyle = C.gold;
    g.fillRect(-18, 12, 36, 10);
    g.fillStyle = C.ink;
    g.fillRect(-18, 28, 22, 6);
    g.restore();
  }

  function drawEmployeeFront(g, t) {
    g.save();
    g.translate(EX, EY + 175);
    g.rotate(S.lean);
    g.translate(0, -175);
    var mode = S.mode;
    var lx, ly, rx, ry, i;

    if (mode === 'slack') {
      // 残影不画；左手拿薯片，右手举手机
      tube(g, -112, 118, -146, 104, -100, 66, C.shirt, 26);
      circle(g, -98, 62, 18, C.skin, LW);
      ellipse(g, -84, 46, 13, 9, C.gold, 4);
      tube(g, 112, 118, 182, 148, 152, 6, C.shirt, 26);
      phone(g, 152, -10, 0.2 + Math.sin(t * 2.4) * 0.05, t);
      circle(g, 150, 22, 19, C.skin, LW);
    } else {
      var ph = (mode === 'work') ? t * (S.live ? 30 : 8) : 0;
      var amp = (mode === 'work') ? (S.live ? 16 : 7) : 0;
      var lUp = Math.abs(Math.sin(ph));
      var rUp = Math.abs(Math.sin(ph + 1.7));
      lx = -52; ly = 190 - lUp * amp;
      rx = 52; ry = 190 - rUp * amp;
      if (mode === 'caught') {
        ly = 176 + Math.sin(t * 70) * 2;
        ry = 176 + Math.cos(t * 64) * 2;
      }
      if (mode === 'work' && S.live) {
        // 手部残影
        for (i = 3; i >= 1; i--) {
          g.globalAlpha = 0.26 - i * 0.06;
          var pl = Math.abs(Math.sin(ph - i * 0.35));
          var pr = Math.abs(Math.sin(ph + 1.7 - i * 0.35));
          circle(g, lx, 190 - pl * amp, 17, C.skin, 0);
          circle(g, rx, 190 - pr * amp, 17, C.skin, 0);
        }
        g.globalAlpha = 1;
      }
      tube(g, -112, 118, -128, 164, lx, ly - 8, C.shirt, 26);
      tube(g, 112, 118, 128, 164, rx, ry - 8, C.shirt, 26);
      circle(g, lx, ly, 18, C.skin, LW);
      circle(g, rx, ry, 18, C.skin, LW);
      if (mode === 'work' && S.live) {
        // 敲击线
        g.strokeStyle = C.ink;
        g.lineWidth = 4;
        for (i = -1; i <= 1; i += 2) {
          var k = ((t * 6 + (i > 0 ? 0.5 : 0)) % 1);
          g.globalAlpha = 1 - k;
          g.beginPath();
          g.arc(i * 52, 186, 26 + k * 14, PI * 1.15, PI * 1.85);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }

  function drawStunStars(g, t) {
    var cx = EX, cy = EY - 118;
    g.save();
    g.setLineDash(DASH);
    g.strokeStyle = 'rgba(255,201,74,0.55)';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(cx, cy, 92, 20, 0, 0, TAU);
    g.stroke();
    g.restore();
    for (var i = 0; i < 5; i++) {
      var a = t * 4.2 + i * TAU / 5;
      var d = Math.sin(a);
      var x = cx + Math.cos(a) * 92;
      var y = cy + d * 20;
      var r = 20 + d * 6;
      starPath(g, x, y, r, r * 0.45, 4, t * 3 + i);
      fillInk(g, C.gold, 5);
    }
  }

  function drawCaughtBurst(g, a) {
    g.save();
    g.globalAlpha = a * 0.9;
    starPath(g, EX, EY - 10, 170 + 60 * (1 - a), 118, 12, 0.2);
    g.fillStyle = C.white;
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = C.ink;
    g.stroke();
    g.restore();
  }

  function drawPerfectRays(g, t, a) {
    g.save();
    g.translate(EX, EY - 20);
    g.rotate(t * 0.6);
    g.globalAlpha = a * 0.55;
    g.fillStyle = C.gold;
    for (var i = 0; i < 14; i++) {
      g.rotate(TAU / 14);
      g.beginPath();
      g.moveTo(60, -12);
      g.lineTo(182, -26);
      g.lineTo(182, 26);
      g.lineTo(60, 12);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function drawCoins(g, t) {
    var N = 7, P = 1.15, x0 = EX + 152, y0 = EY - 60;
    for (var i = 0; i < N; i++) {
      var u = ((t / P) + i / N) % 1;
      var side = (i % 2 === 0) ? 1 : -1;
      var px = x0 + side * (8 + 50 * u) + Math.sin(u * 6 + i) * 8;
      var py = y0 - 34 - u * 196;
      var a = u < 0.12 ? u / 0.12 : (u > 0.72 ? (1 - u) / 0.28 : 1);
      g.globalAlpha = a;
      coin(g, px, py, 15 * (0.55 + 0.45 * Math.min(1, u * 5)), t * 5 + i);
    }
    // "+" 符号（放在金币流左侧，避开右边的花盆）
    for (i = 0; i < 2; i++) {
      var v = ((t / 0.9) + i * 0.5) % 1;
      g.globalAlpha = v > 0.7 ? (1 - v) / 0.3 : 1;
      glyphRun(g, '+', x0 - 56 - i * 34, y0 - 30 - v * 100, 26, C.gold, 8, C.ink);
    }
    g.globalAlpha = 1;
  }

  /* ================= 主入口 ================= */
  var S = { mode: 'work', face: 'work', caught: 0, perfect: 0, lean: 0, ratio: 0, live: true };

  function drawScene(ctx, view) {
    if (!ctx) return;
    view = view || {};
    var c = getCache(ctx);

    var t = +view.t || 0;
    var phase = view.phase || 'playing';
    var live = (phase === 'playing' || phase === 'ending');
    var bossState = live ? (view.bossState || 'busy') : 'busy';
    var warnT = (bossState === 'warn') ? clamp01(+view.warnT || 0) : 0;
    var stunned = live && !!view.stunned;
    var caught = live ? clamp01(+view.caughtFlash || 0) : 0;
    var perfect = live ? clamp01(+view.perfectFlash || 0) : 0;
    var pendingCoins = Math.max(0, +view.pendingCoins || 0);
    var greedStacks = Math.max(0, +view.greedStacks || 0);
    var greedMult = +view.greedMult || 1;
    var anger = Math.max(0, Math.min(100, +view.anger || 0));
    var enraged = !!view.enraged;
    var transforming = !!view.transforming;
    var transformT = clamp01(+view.transformT || 0);
    var fakeoutFlash = live ? clamp01(+view.fakeoutFlash || 0) : 0;
    var rawSlack = live && !!view.slacking;
    var slack = rawSlack && !stunned && caught <= 0.02;
    var shake = Math.max(0, +view.shake || 0);
    var quota = +view.quota || 0;
    var ratio = quota > 0 ? clamp01((+view.progress || 0) / quota) : 0;
    var day = +view.day || 1;

    // 语义：只有真的被抓（caughtFlash > 0.05，或 watch 中仍在摸鱼的极少帧）才出红 ! / 暴怒 / 红晕
    var caughtNow = caught > 0.05 || (bossState === 'watch' && rawSlack);
    var vis = caughtNow ? 'caught' : bossState;

    var mode = 'work';
    if (caught > 0.02) mode = 'caught';
    else if (stunned) mode = 'stun';
    else if (slack) mode = 'slack';
    S.mode = mode;
    S.live = live;
    S.face = (mode === 'work' && perfect > 0.05) ? 'smug' : (mode === 'work' && !live ? 'calm' : mode);
    S.caught = caught;
    S.perfect = perfect;
    S.ratio = ratio;
    if (mode === 'slack') S.lean = -0.05 + Math.sin(t * 2.2) * 0.012;
    else if (mode === 'stun') S.lean = Math.sin(t * 9) * 0.03;
    else if (mode === 'caught') S.lean = -0.05 + Math.sin(t * 60) * 0.008;
    else if (live) S.lean = 0.035 + Math.sin(t * 24) * 0.006;
    else S.lean = Math.sin(t * 1.6) * 0.012;

    var scene = resolveScene(view.sceneId);
    var bossDef = resolveBoss(view.bossId);
    var anchor = (bossDef && bossDef.anchor) || PRESSURE_ANCHOR;

    var env = {
      W: W, H: H, PAD: PAD, PI: PI, TAU: TAU, LW: LW, DASH: DASH, C: C,
      utils: utils,
      ctx: ctx, cache: c,
      grad: function (key, make, g) { return grad(c, g || ctx, key, make); },
      t: t, view: view, live: live, phase: phase,
      bossState: bossState, vis: vis, warnT: warnT,
      caughtNow: caughtNow, caught: caught, perfect: perfect,
      pendingCoins: pendingCoins, greedStacks: greedStacks, greedMult: greedMult,
      anger: anger, enraged: enraged, transforming: transforming, transformT: transformT,
      fakeoutFlash: fakeoutFlash,
      slack: slack, rawSlack: rawSlack, stunned: stunned,
      mode: mode, ratio: ratio, day: day, quota: quota,
      shake: shake, paused: !!view.paused,
      scene: scene, boss: bossDef, bossAnchor: anchor
    };

    ensureBg(ctx, c, scene, env);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1) 底色（不随震屏偏移，避免黑边）
    ctx.fillStyle = (scene && scene.wall) || C.wall;
    ctx.fillRect(0, 0, W, H);

    // 2) 震屏
    if (shake > 0.01) {
      ctx.translate(
        shake * 0.9 * Math.sin(t * 91.7) * Math.cos(t * 13.3),
        shake * 0.9 * Math.cos(t * 77.3) * Math.sin(t * 21.1 + 1.3));
    }

    // 3) 背景（离屏缓存）与场景动态层
    if (c.bg) ctx.drawImage(c.bg, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
    else if (scene && typeof scene.drawStatic === 'function') scene.drawStatic(ctx, env);
    if (scene && typeof scene.back === 'function') scene.back(ctx, env);
    if (caughtNow) {
      ctx.fillStyle = 'rgba(18,10,22,0.30)';
      ctx.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
      // 奖励帧里把红色气场线压下去，别盖掉金色
      drawPressure(ctx, t, perfect > 0.3 ? 0.063 : 0.18, anchor.x, anchor.y);
    } else if (vis === 'watch') {
      // 干净盯梢：只做中性冷色压暗聚焦，不出任何红色
      ctx.fillStyle = 'rgba(12,18,28,0.14)';
      ctx.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
    }
    if (perfect > 0.01) drawPerfectRays(ctx, t, perfect);
    if (caught > 0.02) drawCaughtBurst(ctx, caught);

    // 4) 老板（注册表）
    if (bossDef && typeof bossDef.draw === 'function') bossDef.draw(ctx, env);

    // 5) 员工
    drawEmployeeBack(ctx, t);
    drawEmployeeDesk(ctx, c, t);
    drawEmployeeFront(ctx, t);
    if (mode === 'slack') drawCoins(ctx, t);
    if (mode === 'stun') drawStunStars(ctx, t);

    // 6) 场景前景层（可选）
    if (scene && typeof scene.front === 'function') scene.front(ctx, env);

    ctx.restore();

    // 7) 全屏叠加（不震屏）
    ctx.save();
    if (caughtNow) {
      var vg = grad(c, ctx, 'vig', mkVig);
      ctx.globalAlpha = (0.6 + 0.18 * Math.sin(t * 8)) * (perfect > 0.3 ? 0.5 : 1);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (caught > 0.01) {
      ctx.fillStyle = 'rgba(255,60,60,' + (0.34 * caught).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = caught;
      ctx.strokeStyle = C.danger;
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, W - 18, H - 18);
      ctx.globalAlpha = 1;
    }
    if (perfect > 0.01) {
      ctx.globalAlpha = Math.min(1, perfect * 1.4);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 16;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      ctx.strokeStyle = C.white;
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, W - 40, H - 40);
      var u = 1 - perfect;
      for (var i = 0; i < 6; i++) {
        var a = i * TAU / 6 + t * 1.4;
        var rad = 150 + u * 80;
        starPath(ctx, EX + Math.cos(a) * rad, EY - 10 + Math.sin(a) * rad * 0.72, 18, 7, 4, t * 3 + i);
        ctx.fillStyle = C.gold;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = C.ink;
        ctx.stroke();
      }
      var sc = 0.75 + 0.35 * Math.min(1, u * 5);
      ctx.save();
      ctx.translate(EX, 690 - u * 24);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.min(1, perfect * 1.8);
      // 先白底大描边，再墨线 + 亮金：红底上也读作"奖励"
      glyphRun(ctx, 'PERFECT +5', 0, 0, 52, C.white, 32, null);
      glyphRun(ctx, 'PERFECT +5', 0, 0, 52, C.gold, 16, C.ink);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    // 可选：老板插件全屏演出（例如恶魔老板变身闪光/震波/横幅）；不改变既有像素基线
    if (bossDef && typeof bossDef.overlay === 'function') {
      try { bossDef.overlay(ctx, env); } catch (eOverlay) { /* optional cinematic overlay */ }
    }
    if (view.paused) {
      ctx.fillStyle = 'rgba(10,14,20,0.42)';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  root.MoyuArt = {
    version: '1.4',
    drawScene: drawScene,
    registerBoss: registerBoss,
    registerScene: registerScene,
    getBoss: getBoss,
    getScene: getScene,
    hasBoss: hasBoss,
    hasScene: hasScene,
    defaults: defaults,
    utils: utils
  };
})(typeof window !== 'undefined' ? window : this);
