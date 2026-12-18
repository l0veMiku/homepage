/*!
 * 摸鱼大师 / Slack Master — art_scene_office.js  (MiniMax-M4)
 * 内置办公室场景：MoyuArt.registerScene('office', {...})
 * 只依赖 window.MoyuArt（核心 art.js 必须先加载）；不读写全局私有变量。
 * 绘制代码与重构前 art.js 中的静态背景 / 挂钟 / 台灯逐字一致。
 */
(function (root) {
  'use strict';
  var ART = root.MoyuArt;
  if (!ART || typeof ART.registerScene !== 'function') {
    try { console.warn('[art_scene_office] MoyuArt 未加载，office 场景未注册'); } catch (e) { /* ignore */ }
    return;
  }
  var U = ART.utils;
  var C = U.C, W = U.W, H = U.H, PAD = U.PAD, PI = U.PI, TAU = U.TAU, LW = U.LW;
  var rr = U.rr, fillInk = U.fillInk, circle = U.circle, seg = U.seg;

  function mkLamp(x) {
    var q = x.createRadialGradient(206, 474, 6, 206, 474, 176);
    q.addColorStop(0, 'rgba(255,207,107,0.55)');
    q.addColorStop(0.5, 'rgba(255,207,107,0.18)');
    q.addColorStop(1, 'rgba(255,207,107,0)');
    return q;
  }

  function leaf(g, x, y, ang, len, wid, fill) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.5, -wid, len, 0);
    g.quadraticCurveTo(len * 0.5, wid, 0, 0);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
    seg(g, len * 0.12, 0, len * 0.82, 0, 3, C.plantDark);
    g.restore();
  }

  function drawStaticBg(g) {
    var i, x, y;
    // 墙
    var wg = g.createLinearGradient(0, 0, 0, 780);
    wg.addColorStop(0, C.wallTop);
    wg.addColorStop(0.55, C.wall);
    wg.addColorStop(1, C.wallLow);
    g.fillStyle = wg;
    g.fillRect(-PAD, -PAD, W + PAD * 2, 780 + PAD);
    // 墙裙
    g.fillStyle = C.wainscot;
    g.fillRect(-PAD, 610, W + PAD * 2, 170);
    g.fillStyle = C.ink;
    g.fillRect(-PAD, 604, W + PAD * 2, 8);
    // 地板
    var fg = g.createLinearGradient(0, 760, 0, H);
    fg.addColorStop(0, C.floorTop);
    fg.addColorStop(1, C.floorLow);
    g.fillStyle = fg;
    g.fillRect(-PAD, 760, W + PAD * 2, H - 760 + PAD);
    g.fillStyle = C.ink;
    g.fillRect(-PAD, 754, W + PAD * 2, 10);
    g.strokeStyle = 'rgba(255,255,255,0.045)';
    g.lineWidth = 3;
    for (i = -5; i <= 5; i++) {
      g.beginPath();
      g.moveTo(360 + i * 78, 766);
      g.lineTo(360 + i * 210, H + PAD);
      g.stroke();
    }

    // 百叶窗（右上）
    var wx = 496, wy = 252, ww = 194, wh = 250;
    rr(g, wx - 10, wy - 10, ww + 20, wh + 20, 12);
    g.fillStyle = '#1b2632';
    g.fill();
    var sg = g.createLinearGradient(0, wy, 0, wy + wh);
    sg.addColorStop(0, '#5f93c4');
    sg.addColorStop(1, '#b9dcf2');
    g.fillStyle = sg;
    g.fillRect(wx, wy, ww, wh);
    for (i = 0; i < 12; i++) {
      y = wy + 4 + i * 20.4;
      g.fillStyle = '#dfe7ee';
      g.fillRect(wx, y, ww, 14);
      g.fillStyle = '#aebccc';
      g.fillRect(wx, y + 10, ww, 4);
    }
    seg(g, wx + 26, wy, wx + 26, wy + wh, 3, '#1b2632');
    seg(g, wx + ww - 26, wy, wx + ww - 26, wy + wh, 3, '#1b2632');
    seg(g, wx + ww - 26, wy + wh, wx + ww - 26, wy + wh + 44, 3, '#1b2632');
    circle(g, wx + ww - 26, wy + wh + 48, 6, '#dfe7ee', 3);
    rr(g, wx - 20, wy + wh + 10, ww + 40, 14, 6);
    g.fillStyle = '#1b2632';
    g.fill();

    // 挂钟（左上，指针动态）
    circle(g, 110, 300, 56, C.ink, 0);
    circle(g, 110, 300, 47, '#f4f1e8', 0);
    g.strokeStyle = 'rgba(22,32,43,0.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(110, 300, 38, 0, TAU);
    g.stroke();
    for (i = 0; i < 12; i++) {
      var a = i / 12 * TAU;
      var r1 = (i % 3 === 0) ? 30 : 36;
      seg(g, 110 + Math.sin(a) * r1, 300 - Math.cos(a) * r1,
          110 + Math.sin(a) * 42, 300 - Math.cos(a) * 42,
          (i % 3 === 0) ? 5 : 3, C.ink);
    }

    // 文件柜（左下）
    rr(g, 16, 640, 92, 140, 8);
    fillInk(g, C.bdesk, LW);
    for (i = 0; i < 3; i++) {
      rr(g, 24, 650 + i * 42, 76, 34, 5);
      g.fillStyle = C.bdeskDark;
      g.fill();
      rr(g, 50, 662 + i * 42, 24, 8, 4);
      g.fillStyle = C.bdeskTop;
      g.fill();
    }
    // 柜顶文件堆
    for (i = 0; i < 3; i++) {
      g.save();
      g.translate(62, 632 - i * 11);
      g.rotate(-0.06 + i * 0.07);
      rr(g, -40, -8, 80, 12, 3);
      fillInk(g, i === 1 ? C.paperShade : C.paper, 4);
      g.restore();
    }

    // 绿植（右下，窗下）
    leaf(g, 648, 706, -2.25, 120, 30, C.plantDark);
    leaf(g, 648, 706, -0.85, 128, 30, C.plantDark);
    leaf(g, 648, 706, -1.85, 168, 38, C.plant);
    leaf(g, 648, 706, -1.25, 186, 40, C.plant);
    leaf(g, 648, 706, -0.62, 160, 36, C.plant);
    g.beginPath();
    g.moveTo(604, 694);
    g.lineTo(692, 694);
    g.lineTo(680, 780);
    g.lineTo(616, 780);
    g.closePath();
    fillInk(g, C.pot, LW);
    rr(g, 598, 684, 100, 20, 8);
    fillInk(g, C.potDark, LW);

    // 窗光落在地板上
    g.fillStyle = 'rgba(190,225,250,0.055)';
    for (i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(470 + i * 6, 800 + i * 34);
      g.lineTo(720, 800 + i * 34);
      g.lineTo(720, 822 + i * 34);
      g.lineTo(462 + i * 6, 822 + i * 34);
      g.closePath();
      g.fill();
    }
  }

  function drawClockHands(g, t) {
    var sec = Math.floor(t * 5) / 5;
    var sa = (sec % 60) / 60 * TAU;
    var ma = (t / 240) * TAU;
    var ha = (t / 2880) * TAU + 0.9;
    g.save();
    g.translate(110, 300);
    seg(g, 0, 0, Math.sin(ha) * 22, -Math.cos(ha) * 22, 7, C.ink);
    seg(g, 0, 0, Math.sin(ma) * 34, -Math.cos(ma) * 34, 5, C.ink);
    seg(g, 0, 0, Math.sin(sa) * 38, -Math.cos(sa) * 38, 3, C.danger);
    circle(g, 0, 0, 5, C.ink, 0);
    g.restore();
  }

  function drawLampGlow(g, env, t, a) {
    if (a <= 0.01) return;
    var rg = env.grad('office.lamp', mkLamp);
    g.save();
    g.globalAlpha = a * (0.92 + 0.08 * Math.sin(t * 3.1));
    g.fillStyle = rg;
    g.fillRect(30, 298, 352, 352);
    g.restore();
  }

  // 台灯亮度（由语义状态 vis 决定；老板桌的台灯光锥也复用它）
  function lampAlpha(env) {
    var vis = env.vis;
    return (vis === 'busy') ? 1 : (vis === 'warn' ? 0.65 : 0.2);
  }

  ART.registerScene('office', {
    id: 'office',
    wall: C.wall,
    lampAlpha: lampAlpha,
    drawStatic: function (g, env) { drawStaticBg(g); },
    back: function (g, env) {
      drawClockHands(g, env.t);
      drawLampGlow(g, env, env.t, lampAlpha(env));
    }
  });
})(typeof window !== 'undefined' ? window : this);
