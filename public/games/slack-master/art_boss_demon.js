/*!
 * 摸鱼大师 / Slack Master — art_boss_demon.js  (MiniMax-M4)
 * 后期老板「恶魔老板 / Demon Boss」：MoyuArt.registerBoss('demon', {...})
 * 秃顶老板被地狱 KPI 逼成夸张卡通大魔王 —— 但还是坐在同一张办公桌后盯你摸鱼。
 * 姿态系统 / busy 小动作 / 状态过渡 / 焦黑老板桌 / 头与角 / 徽章 / 绩效之叉 / 岩浆咖啡 / KPI 报表 / 小恶魔鸭
 * 全部在本文件闭包内；只依赖 window.MoyuArt（art.js 必须先加载），不读写全局私有变量、DOM、事件、定时器。
 * 节奏与 manager 完全相同（content.js 的 pacing 一致），这里只是视觉/角色升级，不依赖任何新玩法字段。
 * 语义红线：干净 watch（env.vis === 'watch'）只用深红肤色 / 琥珀橙 / 暗色聚焦，绝不出红色 ! / 暴怒红脸 / 红色火焰。
 */
(function (root) {
  'use strict';
  var ART = root.MoyuArt;
  if (!ART || typeof ART.registerBoss !== 'function') {
    try { console.warn('[art_boss_demon] MoyuArt 未加载，demon 老板未注册'); } catch (e) { /* ignore */ }
    return;
  }
  var U = ART.utils;
  var C = U.C, PI = U.PI, TAU = U.TAU, LW = U.LW;
  var rr = U.rr, fillInk = U.fillInk, circle = U.circle, ellipse = U.ellipse, seg = U.seg,
    starPath = U.starPath, tube = U.tube, glyphRun = U.glyphRun, clamp01 = U.clamp01, smooth = U.smooth;

  var BX = 350, BY = 352;                  // 老板头中心（与 manager 对齐）
  var BADGE_X = BX + 118, BADGE_Y = 292;   // 右侧徽章
  var CUP_X = 232, CUP_Y = 534;            // 岩浆咖啡杯（桌面左前，避开手臂）
  var CUP_MX = 324, CUP_MY = 432;          // 抿一口时杯子的位置
  var TRI_X = 562, TRI_Y = 470;            // 绩效之叉握点
  var TRI_ROT = 0.07;                      // 平时斜靠角度
  var DUCK_X = 518, DUCK_Y = 528;          // 小恶魔橡皮鸭（桌沿前排）
  var BACK_DUR = 0.3;                      // watch → busy 回身
  var FAKE_DUR = 0.55;                     // 假动作（warn → busy）用叉挠角
  var INTRO_DUR = 1.25;                    // 日常恶魔登场（Day 12+）夸张版
  var TRANSFORM_DUR = 1.65;                // Day 11 普通老板 → 恶魔老板变身全过程
  var TRANSFORM_SWITCH = 0.80;             // 变身切换点：< 0.80 画普通老板，>= 0.80 画恶魔
  var BUSY_LOOP = 18;                      // busy 小动作循环长度（秒）

  /* ---------- 本地配色（与粗墨线卡通风格统一） ---------- */
  var K = {
    skin: '#e23b34', skinDeep: '#b3242c', skinDark: '#8a1b26',
    bone: '#f6ead0', boneShade: '#d6bf96',
    suit: '#2d2733', suitLight: '#463d50', shirt: '#f3efe6', tie: '#d6302f',
    chair: '#3a2a35', chairLight: '#4f3b49',
    woodTop: '#5d3d39', wood: '#3d2b2f', woodDark: '#251a21',
    char: '#1b1418',
    lava: '#ff7a1f', lavaHot: '#ffd84a', ember: '#ff5a2a',
    eye: '#ffd84a', eyeHot: '#fff6c0', eyeRing: '#ff9a2e', amber: '#ffb52e',
    wing: '#5b2334', wingDeep: '#3d1726',
    mug: '#e9dcc0', parch: '#f1e2bd', parchDark: '#c9ad7c',
    tri: '#c9282d', triDark: '#2a232b',
    mouth: '#3a0d14', smoke: '#6b2a33', smokeLight: '#8f4046'
  };
  // 角受热变色阶梯（避免每帧拼字符串）
  var HORN_HOT = [K.bone, '#ffd9a0', '#ffb86b', '#ff8a4a', '#ff6a3d'];

  /* ---------- 小工具 ---------- */
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeBack(u) { u = clamp01(u); var c1 = 1.70158, c3 = c1 + 1, x = u - 1; return 1 + c3 * x * x * x + c1 * x * x; }
  function easeOut(u) { u = clamp01(u); var x = 1 - u; return 1 - x * x * x; }

  /* ---------- KPI 报表用的拉丁字母（与核心 glyphRun 同一套矢量写法） ---------- */
  var GM = 0, GL = 1, GQ = 2;
  var TEXT = {
    K: [[[GM, 0.5, 0], [GL, 0.5, 6]], [[GM, 3.5, 0], [GL, 0.7, 3.3], [GL, 3.6, 6]]],
    P: [[[GM, 0.5, 6], [GL, 0.5, 0], [GL, 2.2, 0], [GQ, 3.7, 0, 3.7, 1.5], [GQ, 3.7, 3, 2.2, 3], [GL, 0.5, 3]]],
    I: [[[GM, 2, 0], [GL, 2, 6]], [[GM, 1, 0], [GL, 3, 0]], [[GM, 1, 6], [GL, 3, 6]]],
    D: [[[GM, 0.5, 0], [GL, 0.5, 6]], [[GM, 0.5, 0], [GL, 1.8, 0], [GQ, 3.6, 0, 3.6, 3], [GQ, 3.6, 6, 1.8, 6], [GL, 0.5, 6]]],
    E: [[[GM, 3.5, 0], [GL, 0.5, 0], [GL, 0.5, 6], [GL, 3.5, 6]], [[GM, 0.5, 3], [GL, 2.9, 3]]],
    M: [[[GM, 0.4, 6], [GL, 0.4, 0], [GL, 2, 3.5], [GL, 3.6, 0], [GL, 3.6, 6]]],
    O: [[[GM, 2, 0], [GQ, 0.5, 0, 0.5, 3], [GQ, 0.5, 6, 2, 6], [GQ, 3.5, 6, 3.5, 3], [GQ, 3.5, 0, 2, 0]]],
    N: [[[GM, 0.5, 6], [GL, 0.5, 0], [GL, 3.5, 6], [GL, 3.5, 0]]],
    B: [[[GM, 0.5, 6], [GL, 0.5, 0], [GL, 2.1, 0], [GQ, 3.5, 0, 3.5, 1.4], [GQ, 3.5, 2.8, 2.1, 2.8], [GL, 0.5, 2.8]], [[GM, 2.1, 2.8], [GQ, 3.7, 2.8, 3.7, 4.4], [GQ, 3.7, 6, 2.1, 6], [GL, 0.5, 6]]],
    S: [[[GM, 3.5, 1.1], [GQ, 3.0, 0, 1.9, 0], [GQ, 0.5, 0, 0.5, 1.5], [GQ, 0.5, 3, 1.9, 3], [GQ, 3.6, 3, 3.6, 4.6], [GQ, 3.6, 6, 1.9, 6], [GQ, 1.0, 6, 0.45, 4.9]]]
  };

  function runText(g, str, cx, cy, h, color, lw) {
    var u = h / 6, adv = 4.5 * u, n = str.length;
    var x0 = cx - (adv * n - 0.5 * u) / 2, y0 = cy - h / 2;
    g.strokeStyle = color;
    g.lineWidth = lw;
    for (var i = 0; i < n; i++) {
      var paths = TEXT[str.charAt(i)];
      if (!paths) continue;
      var bx = x0 + adv * i;
      for (var k = 0; k < paths.length; k++) {
        var p = paths[k];
        g.beginPath();
        for (var j = 0; j < p.length; j++) {
          var c = p[j];
          if (c[0] === GM) g.moveTo(bx + c[1] * u, y0 + c[2] * u);
          else if (c[0] === GL) g.lineTo(bx + c[1] * u, y0 + c[2] * u);
          else g.quadraticCurveTo(bx + c[1] * u, y0 + c[2] * u, bx + c[3] * u, y0 + c[4] * u);
        }
        g.stroke();
      }
    }
  }

  /* ---------- 缓存渐变（以原点为心，绘制时靠 translate 定位） ---------- */
  function mkGlow(x) {
    var q = x.createRadialGradient(0, 0, 4, 0, 0, 100);
    q.addColorStop(0, 'rgba(255,216,74,0.85)');
    q.addColorStop(0.45, 'rgba(255,122,31,0.34)');
    q.addColorStop(1, 'rgba(255,90,42,0)');
    return q;
  }
  function mkEye(x) {
    var q = x.createRadialGradient(0, 0, 2, 0, 0, 26);
    q.addColorStop(0, K.eyeHot);
    q.addColorStop(0.55, K.eye);
    q.addColorStop(1, K.eyeRing);
    return q;
  }
  function mkFocus(x) {
    // 中心透明 → 一圈压暗 → 外缘回到透明（矩形填充不留硬边）
    var q = x.createRadialGradient(0, 0, 140, 0, 0, 350);
    q.addColorStop(0, 'rgba(10,12,20,0)');
    q.addColorStop(0.6, 'rgba(10,12,20,0.42)');
    q.addColorStop(1, 'rgba(10,12,20,0)');
    return q;
  }

  function mkShadow(x) {
    var q = x.createLinearGradient(0, 0, 0, 200);
    q.addColorStop(0, 'rgba(10,12,20,0.5)');
    q.addColorStop(1, 'rgba(10,12,20,0)');
    return q;
  }
  function mkPortal(x) {
    var q = x.createRadialGradient(0, 0, 24, 0, 0, 350);
    q.addColorStop(0, 'rgba(255,216,74,0.42)');
    q.addColorStop(0.32, 'rgba(255,90,42,0.4)');
    q.addColorStop(0.68, 'rgba(110,18,32,0.48)');
    q.addColorStop(1, 'rgba(10,8,14,0)');
    return q;
  }
  function mkVignette(x) {
    var q = x.createRadialGradient(360, 540, 190, 360, 540, 760);
    q.addColorStop(0, 'rgba(14,4,12,0)');
    q.addColorStop(0.62, 'rgba(20,5,14,0.22)');
    q.addColorStop(1, 'rgba(10,3,9,0.86)');
    return q;
  }

  function glowAt(g, env, x, y, s, a) {
    if (a <= 0.02) return;
    g.save();
    g.globalAlpha = a > 1 ? 1 : a;
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = env.grad('demon.glow', mkGlow, g);
    g.beginPath();
    g.arc(0, 0, 100, 0, TAU);
    g.fill();
    g.restore();
  }

  // 卡通火苗：底边在 (x,y)，高 h，wob 为左右摆动
  function flame(g, x, y, w, h, wob, fill, lw) {
    g.beginPath();
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.6, y - h * 0.42, x - w * 0.1 + wob, y - h * 0.58, x + wob * 1.5, y - h);
    g.bezierCurveTo(x + w * 0.4 + wob, y - h * 0.52, x + w * 1.6, y - h * 0.38, x + w, y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (lw) { g.lineWidth = lw; g.strokeStyle = C.ink; g.stroke(); }
  }

  /* ================= 姿态：全部为数值 → 可线性插值 ================= */
  var POSE_KEYS = ['lean', 'sc', 'shrug', 'sq',
    'hRot', 'hDx', 'hDy', 'turn',
    'eye', 'eyeW', 'pupX', 'pupY', 'slit', 'glow',
    'brow', 'browAsym', 'mCurve', 'mOpen', 'fang',
    'wing', 'horn', 'hornGlow', 'rune',
    'lhX', 'lhY', 'rhX', 'rhY', 'claw', 'hold',
    'triRot', 'triDx', 'triDy', 'triSpin',
    'cup', 'cupTilt', 'scroll', 'scrollRot', 'scrollDx', 'scrollDy', 'fan',
    'tap', 'tapHit', 'chuckle', 'smoke', 'duck', 'spark', 'sparkBase',
    'tailAmp', 'tailWhip', 'tailUp'];

  function mkPose() {
    var o = {};
    for (var i = 0; i < POSE_KEYS.length; i++) o[POSE_KEYS[i]] = 0;
    return o;
  }

  function mixPose(out, a, b, k) {
    for (var i = 0; i < POSE_KEYS.length; i++) {
      var key = POSE_KEYS[i];
      out[key] = a[key] + (b[key] - a[key]) * k;
    }
    return out;
  }

  function gripX(o) { return TRI_X + o.triDx - 3; }
  function gripY(o) { return TRI_Y + o.triDy - 4; }

  var P_A = mkPose(), P_B = mkPose(), P_SNAP = mkPose();

  // busy 基态：后仰、半睁眼、坏笑着看 KPI 报表
  function poseRead(o) {
    o.lean = -0.012; o.sc = 1; o.shrug = 0; o.sq = 1;
    o.hRot = 0.10; o.hDx = 0; o.hDy = 6; o.turn = 0;
    o.eye = 0.55; o.eyeW = 0; o.pupX = 0; o.pupY = 9; o.slit = 0.35; o.glow = 0;
    o.brow = 0.25; o.browAsym = 0;
    o.mCurve = 1; o.mOpen = 0; o.fang = 1;
    o.wing = 0; o.horn = 1.06; o.hornGlow = 0; o.rune = 0;
    o.lhX = BX - 98; o.lhY = 490; o.rhX = BX + 98; o.rhY = 490; o.claw = 0; o.hold = 0;
    o.triRot = TRI_ROT; o.triDx = 0; o.triDy = 0; o.triSpin = 0;
    o.cup = 0; o.cupTilt = 0;
    o.scroll = 0; o.scrollRot = 0; o.scrollDx = 0; o.scrollDy = 0; o.fan = 0;
    o.tap = 0; o.tapHit = 0; o.chuckle = 0; o.smoke = 0; o.duck = 0; o.spark = 0; o.sparkBase = 0;
    o.tailAmp = 1; o.tailWhip = 0; o.tailUp = 0;
    return o;
  }

  // 干净盯梢（watch）：探出桌沿、巨大发光眼锁定玩家、双角压下来；无任何红色
  function poseFront(o) {
    o.lean = 0.05; o.sc = 1.06; o.shrug = 0; o.sq = 1;
    o.hRot = 0; o.hDx = 0; o.hDy = 10; o.turn = 0;
    o.eye = 1.2; o.eyeW = 0.5; o.pupX = 2; o.pupY = 9; o.slit = 0.25; o.glow = 0.35;
    o.brow = 1; o.browAsym = 0;
    o.mCurve = -0.5; o.mOpen = 0; o.fang = 0.7;
    o.wing = 0.45; o.horn = 1.16; o.hornGlow = 0.25; o.rune = 0.25;
    o.lhX = BX - 114; o.lhY = 534; o.claw = 1; o.hold = 1;
    o.triRot = -0.05; o.triDx = -6; o.triDy = -16; o.triSpin = 0;
    o.rhX = gripX(o); o.rhY = gripY(o);
    o.cup = 0; o.cupTilt = 0;
    o.scroll = 1; o.scrollRot = 0; o.scrollDx = 0; o.scrollDy = 0; o.fan = 0;
    o.tap = 0; o.tapHit = 0; o.chuckle = 0; o.smoke = 0; o.duck = 0; o.spark = 0; o.sparkBase = 0;
    o.tailAmp = 0.5; o.tailWhip = 0; o.tailUp = 0.5;
    return o;
  }

  // 抓包瞬间（caughtFlash > 0.05）：爆炸式暴怒
  function poseCaught(o) {
    poseFront(o);
    o.lean = 0; o.sc = 1.04; o.sq = 1; o.hDy = 6; o.hRot = 0;
    o.eye = 1.5; o.eyeW = 1; o.pupX = 0; o.pupY = 3; o.slit = 1; o.glow = 1;
    o.brow = 2; o.mCurve = -1; o.mOpen = 1; o.fang = 1;
    o.wing = 1; o.horn = 1.14; o.hornGlow = 1; o.rune = 1;
    o.lhX = BX - 122; o.lhY = 520; o.claw = 1;
    o.triRot = -0.1; o.triDx = -14; o.triDy = -20; o.spark = 1; o.sparkBase = 1;
    o.rhX = gripX(o); o.rhY = gripY(o);
    o.tailAmp = 0.2; o.tailWhip = 0; o.tailUp = 1;
    return o;
  }

  // 假动作（warn → busy）：用叉挠角 + 耸肩 + 挑眉坏笑，吐一小团烟
  function poseFake(o) {
    poseRead(o);
    o.lean = -0.02; o.sc = 1.03; o.shrug = 9;
    o.hRot = 0.08; o.hDx = 4; o.hDy = 2; o.turn = 4;
    o.eye = 0.62; o.pupX = 6; o.pupY = -3; o.slit = 0.4;
    o.brow = 0.2; o.browAsym = 1;
    o.mCurve = 1; o.mOpen = 0.32; o.fang = 1;
    o.wing = 0.3; o.horn = 1.08;
    o.scroll = 1;
    o.lhX = BX - 100; o.lhY = 498;
    o.hold = 1;
    o.triRot = -0.55; o.triDx = -22; o.triDy = -8; o.triSpin = 0;
    o.rhX = gripX(o); o.rhY = gripY(o);
    o.smoke = 1;
    return o;
  }

  /* ---------- busy 小动作（确定性：只依赖 bossT 与 t，无随机） ---------- */
  // [开始秒, 时长秒, 类型]
  var BEATS = [
    [0.95, 1.30, 'poke'],
    [2.60, 1.55, 'coffee'],
    [4.55, 1.35, 'twirl'],
    [6.35, 1.50, 'fan'],
    [8.30, 1.20, 'tap'],
    [9.95, 1.45, 'chuckle'],
    [11.90, 1.35, 'duck'],
    [13.75, 1.55, 'coffee'],
    [15.80, 1.45, 'fan']
  ];

  function grab(o, k, dx, dy, rot, spin) {
    o.hold = k;
    o.triDx = dx; o.triDy = dy; o.triRot = rot; o.triSpin = spin;
    o.rhX = lerp(o.rhX, gripX(o), k);
    o.rhY = lerp(o.rhY, gripY(o), k);
  }

  // 右手抓叉往下戳桌：火星四溅
  function actPoke(o, u) {
    var hold = smooth(u / 0.2) * (1 - smooth((u - 0.78) / 0.22));
    var wind = smooth(u / 0.24) * (1 - smooth((u - 0.3) / 0.08));
    var stab = smooth((u - 0.3) / 0.08) * (1 - smooth((u - 0.52) / 0.22));
    grab(o, hold, -4 * hold, -26 * wind + 12 * stab, TRI_ROT - 0.05 * wind + 0.02 * stab, 0);
    o.spark = stab; o.sparkBase = stab;
    o.scroll = hold;
    o.hDy += -4 * wind + 5 * stab;
    o.brow += 0.35 * hold;
    o.eye = lerp(o.eye, 0.7, hold);
    o.pupX = 9 * hold; o.pupY = lerp(o.pupY, 2, hold);
    o.tailWhip = 0.8 * stab;
  }

  // 抿岩浆咖啡：眯眼、蒸汽 + 火星
  function actCoffee(o, u) {
    var reach = smooth(u / 0.16) * (1 - smooth((u - 0.84) / 0.16));
    var lift = smooth((u - 0.18) / 0.22) * (1 - smooth((u - 0.68) / 0.2));
    o.scroll = reach;
    o.cup = lift;
    o.cupTilt = -0.3 * lift;
    var bx = BX - 98, by = 490;
    var gx = CUP_X + 28, gy = CUP_Y + 2;            // 握杯把
    var mx = CUP_MX + 28, my = CUP_MY + 4;
    o.lhX = bx + (gx - bx) * reach + (mx - gx) * lift;
    o.lhY = by + (gy - by) * reach + (my - gy) * lift;
    o.eye = lerp(o.eye, 0, lift);
    o.brow = lerp(o.brow, 0, lift);
    o.hRot -= 0.05 * lift; o.hDx -= 4 * lift; o.hDy -= 4 * lift;
    o.wing += 0.25 * lift * Math.sin(u * PI * 6);
  }

  // 抓着叉转两圈（叉头绕杆自转）
  function actTwirl(o, u) {
    var hold = smooth(u / 0.2) * (1 - smooth((u - 0.8) / 0.2));
    grab(o, hold, -10 * hold, -22 * hold, TRI_ROT + Math.sin(u * PI * 4) * 0.09 * hold,
      smooth((u - 0.18) / 0.6) * TAU * 2);
    o.scroll = hold;
    o.eye = lerp(o.eye, 0.85, hold);
    o.pupX = 10 * hold; o.pupY = lerp(o.pupY, -3, hold);
    o.brow += 0.45 * hold;
    o.hRot += 0.05 * hold;
    o.spark = 0.5 * hold;
  }

  // 用燃烧的 KPI 报表扇风
  function actFan(o, u) {
    var hold = smooth(u / 0.2) * (1 - smooth((u - 0.8) / 0.2));
    var w = Math.sin(u * PI * 7);
    o.fan = hold;
    o.scrollDx = -96 * hold + 16 * w * hold;
    o.scrollDy = -26 * hold - 8 * Math.abs(w) * hold;
    o.scrollRot = -0.22 * hold + 0.3 * w * hold;
    o.lhX = lerp(o.lhX, BX - 152, hold) + 16 * w * hold;
    o.lhY = lerp(o.lhY, 474, hold) - 8 * Math.abs(w) * hold;
    o.rhX = lerp(o.rhX, BX + 100, hold);
    o.rhY = lerp(o.rhY, 496, hold);
    o.eye = lerp(o.eye, 0.22, hold);
    o.brow = lerp(o.brow, 0, hold);
    o.lean -= 0.025 * hold;
    o.hRot -= 0.06 * hold;
    o.wing += 0.2 * hold * Math.sin(u * PI * 7 + 1);
  }

  // 爪子敲桌三下：留火花
  function actTap(o, u) {
    var hold = smooth(u / 0.18) * (1 - smooth((u - 0.82) / 0.18));
    var beat = Math.abs(Math.sin(u * PI * 3));
    o.scroll = hold;
    o.tap = hold;
    o.tapHit = 1 - beat;
    o.claw = hold;
    o.lhX = lerp(o.lhX, BX - 112, hold);
    o.lhY = lerp(o.lhY, 502 + 22 * hold - 16 * hold * beat, hold);
    o.hDy += 1.5 * hold * beat;
    o.eye = lerp(o.eye, 0.45, hold);
    o.pupX = -9 * hold; o.pupY = lerp(o.pupY, 8, hold);
    o.brow += 0.3 * hold;
  }

  // 邪恶耸肩低笑：肩膀抖、尾巴甩
  function actChuckle(o, u) {
    var hold = smooth(u / 0.2) * (1 - smooth((u - 0.8) / 0.2));
    var sh = Math.sin(u * PI * 9);
    o.chuckle = hold;
    o.shrug = 7 * hold + 5 * sh * hold;
    o.hDy += -3 * hold + 3 * sh * hold;
    o.eye = lerp(o.eye, 0, hold);
    o.mOpen = 0.5 * hold;
    o.brow = lerp(o.brow, 0.6, hold);
    o.lean -= 0.02 * hold;
    o.wing += 0.25 * sh * hold;
    o.tailWhip = 1.3 * sh * hold;
    o.tailAmp = 1 + 1.2 * hold;
  }

  // 用叉柄戳小恶魔鸭：鸭子被戳扁弹起
  function actDuck(o, u) {
    var hold = smooth(u / 0.22) * (1 - smooth((u - 0.78) / 0.22));
    var jab = smooth((u - 0.36) / 0.1) * (1 - smooth((u - 0.56) / 0.14));
    grab(o, hold, -36 * jab - 8 * hold, -10 * jab, TRI_ROT + 0.05 * jab, 0);
    o.duck = jab;
    o.scroll = hold;
    o.eye = lerp(o.eye, 0.8, hold);
    o.pupX = 9 * hold; o.pupY = lerp(o.pupY, 8, hold);
    o.brow += 0.3 * hold;
    o.hRot += 0.04 * hold;
  }

  var ACTS = { poke: actPoke, coffee: actCoffee, twirl: actTwirl, fan: actFan,
    tap: actTap, chuckle: actChuckle, duck: actDuck };

  function applyBusyAction(o, bt) {
    var lt = bt % BUSY_LOOP;
    for (var i = 0; i < BEATS.length; i++) {
      var b = BEATS[i];
      var u = (lt - b[0]) / b[1];
      if (u <= 0 || u >= 1) continue;
      ACTS[b[2]](o, u);
      return;
    }
  }

  // 日常恶魔登场（Day 12+）：更强的压扁回弹、巨大角、火焰/冲击波、举叉
  function applyIntro(o, bt, t) {
    var u = clamp01(bt / INTRO_DUR);
    var pop = easeBack(clamp01(bt / 0.42));
    var settle = smooth(clamp01((u - 0.38) / 0.62));
    o.sc = 0.62 + 0.38 * pop;
    o.sq = 0.82 + 0.18 * easeBack(clamp01(bt / 0.34));
    o.hDy += 26 * (1 - smooth(clamp01(bt / 0.5)));
    o.lean = -0.04 * (1 - settle);
    o.horn = bt > 0.08 ? 1.5 * easeBack(clamp01((bt - 0.08) / 0.38)) : 0.35;
    o.hornGlow = 1 - settle;
    o.eye = 1.25; o.eyeW = 0.45; o.slit = 1; o.glow = 0.9 * (1 - settle * 0.65);
    o.brow = 1.25 * (1 - settle * 0.45);
    o.mCurve = -0.35;
    o.mOpen = 0.72 * (1 - smooth(clamp01((bt - 0.35) / 0.5)));
    o.fang = 1;
    o.wing = 0.85 * (1 - settle * 0.5);
    o.rune = 1 - settle;
    o.shrug = 12 * (1 - smooth(clamp01(bt / 0.45)));
    o.hRot += Math.sin(bt * 26) * 0.055 * (1 - settle);
    o.triDy = -26 * (1 - smooth(clamp01(bt / 0.5)));
    o.triRot = TRI_ROT - 0.2 * (1 - smooth(clamp01(bt / 0.45)));
    o.rhX = gripX(o); o.rhY = gripY(o);
    o.hold = 0.5 * (1 - settle);
    o.tailAmp = 2.3;
    o.tailWhip = Math.sin(bt * 17) * 1.1 * (1 - settle);
    o.tailUp = 0.8 * (1 - settle);
    return o;
  }

  // Day 11 变身揭晓（普通老板 → 恶魔老板）：u=0 爆出，u=1 回到正常 busy 姿态
  function applyTransformReveal(o, u, t) {
    var e = clamp01(u);
    var pop = easeBack(clamp01(e / 0.42));
    var settle = smooth(clamp01((e - 0.35) / 0.65));
    poseRead(o);
    o.sc = 0.28 + 0.72 * pop;
    o.sq = 0.72 + 0.28 * easeBack(clamp01(e / 0.32));
    o.lean = -0.055 * (1 - settle);
    o.hDy += 30 * (1 - smooth(clamp01(e / 0.45)));
    o.horn = 0.5 + 1.0 * easeBack(clamp01((e - 0.02) / 0.34));
    o.hornGlow = 1 - settle * 0.75;
    o.eye = 1.35; o.eyeW = 0.6; o.slit = 1; o.glow = 1 - settle * 0.55;
    o.brow = 1.5 * (1 - settle * 0.4);
    o.mCurve = -0.65;
    o.mOpen = 0.95 * (1 - smooth(clamp01((e - 0.4) / 0.4)));
    o.fang = 1;
    o.wing = 1.15 * (1 - settle * 0.55);
    o.rune = 1 - settle * 0.8;
    o.shrug = 14 * (1 - smooth(clamp01(e / 0.45)));
    o.lhX = BX - 120; o.lhY = 512; o.claw = 1; o.hold = 0.6;
    o.triDx = -18; o.triDy = -32 * (1 - smooth(clamp01(e / 0.5)));
    o.triRot = -0.25 * (1 - settle);
    o.rhX = gripX(o); o.rhY = gripY(o);
    o.scroll = 0;
    o.tailAmp = 2.8;
    o.tailWhip = Math.sin(e * 20) * 1.6 * (1 - settle);
    o.tailUp = 1 - settle;
    return o;
  }

  /* ---------- 状态 → 姿态 ---------- */
  var B = {
    prev: '', from: '', clock: 0, pose: mkPose(), warned: false,
    entranceDay: 0, entranceActive: false, entranceKind: ''
  };

  function evalBusy(o, bt, t, from, live, introOn) {
    poseRead(o);
    o.hDy += 1.6 * Math.sin(t * 1.9);                 // 呼吸
    o.hRot += Math.sin(t * 1.7) * 0.012;
    o.wing += Math.sin(t * 3.1) * 0.06;               // 翅膀轻扇
    var pdy = 1.2 * Math.sin(t * 1.9 + 0.5);
    o.scrollDy += pdy; o.lhY += pdy; o.rhY += pdy;
    if (!live) { o.tailAmp = 1.3; return o; }         // 菜单/结算：待机，不切动作
    if (introOn) { applyIntro(o, bt, t); return o; }
    if (from === 'watch' && bt < BACK_DUR) {
      // watch → busy：从探身盯人缩回桌后，尾巴一甩 + 得意坏笑
      var u = bt / BACK_DUR;
      evalFront(P_A, t);
      mixPose(o, P_A, o, easeBack(u));
      o.hRot += 0.05 * Math.sin(u * PI * 3) * (1 - u);
      o.tailWhip = 1.6 * (1 - u) * Math.cos(u * PI * 2);
      o.tailAmp = 1 + 1.5 * (1 - u);
      o.mCurve = 1;
      o.browAsym = 0.8 * Math.sin(u * PI);
      return o;
    }
    if (from === 'warn' && bt < FAKE_DUR) {
      // 假动作：叉尖挠角 → 挑眉坏笑 → 回去看报表
      var v = bt / FAKE_DUR;
      poseFake(P_B);
      P_B.triRot += Math.sin(v * PI * 6) * 0.05;      // 挠
      P_B.hRot += Math.sin(v * PI * 6) * 0.012;
      P_B.rhX = gripX(P_B); P_B.rhY = gripY(P_B);
      P_B.smoke = clamp01(v / 0.75);
      if (v < 0.42) { evalFront(P_A, t); mixPose(o, P_A, P_B, smooth(v / 0.42)); }
      else mixPose(o, P_B, o, smooth((v - 0.42) / 0.58));
      o.smoke = P_B.smoke * (1 - smooth((v - 0.5) / 0.5));
      return o;
    }
    applyBusyAction(o, bt);
    return o;
  }

  function evalFront(o, t) {
    poseFront(o);
    o.hDy += 1.2 * Math.sin(t * 2.0);
    o.lean += 0.005 * Math.sin(t * 2.0 + 0.6);
    o.hRot += 0.01 * Math.sin(t * 0.9);
    o.pupX += 2.2 * Math.sin(t * 1.1);               // 眼神轻微扫视
    o.wing += 0.08 * Math.sin(t * 2.6);
    return o;
  }

  function evalCaught(o, t) {
    poseCaught(o);
    o.hRot += Math.sin(t * 30) * 0.006;
    o.hDy += Math.sin(t * 34) * 1.5;
    o.hornGlow = 0.85 + Math.sin(t * 9) * 0.15;
    o.wing += Math.sin(t * 22) * 0.12;
    return o;
  }

  function evalWarn(o, warnT, t) {
    // 起点 = 上一帧 busy 姿态（看报表 / 正在抿咖啡…），终点 = watch 的正面姿态
    if (B.hasSnap) mixPose(o, P_SNAP, P_SNAP, 0);
    else poseRead(P_SNAP);
    evalFront(P_B, t);
    mixPose(o, P_SNAP, P_B, smooth(warnT));
    // 预警特有的前摇：两端为 0，保证 warnT=1 与 watch 正面姿态逐参数一致
    var mid = Math.sin(warnT * PI);
    var wob = smooth(warnT / 0.15) * (1 - smooth((warnT - 0.8) / 0.2));
    var fr = 7 + 22 * warnT;
    o.hRot += Math.sin(t * fr) * (0.012 + 0.03 * warnT) * wob;
    o.lean += Math.sin(t * fr) * 0.01 * (0.4 + warnT) * wob;
    o.turn += 10 * mid;
    o.hDy -= 4 * mid;
    o.mOpen += 0.3 * mid;
    o.browAsym += 0.6 * mid;
    o.glow += 0.55 * mid;
    o.hornGlow += 0.75 * mid;
    o.rune += 0.75 * mid;
    o.tailAmp += 1.2 * warnT;
    return o;
  }

  // perfect：很短的「嗯，识相」——挑眉 + 点头
  function applySalute(o, pf) {
    var k = Math.min(1, pf * 2.2);
    o.browAsym = Math.max(o.browAsym, k);
    o.brow = lerp(o.brow, 0.1, k);
    o.hDy += 7 * k;
    o.hRot += 0.05 * k;
    o.mCurve = Math.max(o.mCurve, 0.8 * k);
    o.mOpen = 0;
  }

  /* ================= 绘制：头 ================= */
  function drawHorn(g, env, side, p) {
    var s = p.horn;
    if (s <= 0.03) return;
    var hot = clamp01(p.hornGlow);
    g.save();
    g.translate(side * 50, -62);
    g.scale(side, 1);
    g.rotate(side > 0 ? 0.04 : -0.12);              // 左角略歪
    g.scale(s, s);
    if (hot > 0.02) glowAt(g, env, 8, -40, 0.9 * s, 0.55 * hot);
    g.beginPath();
    g.moveTo(-17, 12);
    g.quadraticCurveTo(12, -36, -8, -86);            // 内缘
    if (side > 0) {
      // 右角外缘有个小缺口
      g.quadraticCurveTo(19, -63, 26, -39);
      g.lineTo(16, -28);
      g.lineTo(28, -24);
      g.quadraticCurveTo(33, -12, 19, 12);
    } else {
      g.quadraticCurveTo(46, -40, 19, 12);
    }
    g.closePath();
    g.fillStyle = HORN_HOT[Math.round(hot * 4)];
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = hot > 0.6 ? '#c9282d' : K.char;    // 焦黑角尖
    g.beginPath();
    g.arc(-6, -84, 26, 0, TAU);
    g.fill();
    g.strokeStyle = K.boneShade;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-12, -22); g.quadraticCurveTo(8, -14, 30, -24);
    g.moveTo(-6, -44); g.quadraticCurveTo(10, -38, 26, -46);
    g.stroke();
    g.restore();
    g.lineWidth = LW;
    g.strokeStyle = C.ink;
    g.stroke();
    if (side < 0) {
      // 左角贴着创可贴
      g.save();
      g.translate(12, -30);
      g.rotate(0.5);
      rr(g, -15, -6, 30, 12, 5);
      fillInk(g, '#f0c79a', 3);
      g.fillStyle = '#fbe6c8';
      g.fillRect(-5, -4, 10, 8);
      g.restore();
    }
    g.restore();
  }

  function drawEar(g, side) {
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.moveTo(84, -28);
    g.quadraticCurveTo(128, -42, 152, -20);
    g.quadraticCurveTo(130, 12, 88, 28);
    g.closePath();
    fillInk(g, K.skin, LW);
    g.beginPath();
    g.moveTo(96, -10);
    g.quadraticCurveTo(120, -20, 136, -14);
    g.quadraticCurveTo(120, 4, 98, 12);
    g.closePath();
    g.fillStyle = K.skinDark;
    g.fill();
    g.restore();
  }

  function drawEye(g, env, side, p, tx) {
    var cx = side * 38 + tx, cy = -6;
    if (p.glow > 0.03) glowAt(g, env, cx, cy, 0.6, p.glow * 0.8);
    if (p.eye <= 0.12) {
      // 眯眼：一条满足的弧线
      g.beginPath();
      g.arc(cx, cy - 8, 20, PI * 0.14, PI * 0.86);
      g.lineWidth = 7;
      g.strokeStyle = C.ink;
      g.stroke();
      return;
    }
    var k = clamp01((p.eye - 0.12) / 0.88);
    var big = Math.max(0, p.eye - 1);
    var rx = 22 + 6 * p.eyeW + 6 * big;
    var ry = (23 + 7 * p.eyeW + 8 * big) * (0.3 + 0.7 * k);
    g.save();
    g.translate(cx, cy);
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, TAU);
    g.fillStyle = env.grad('demon.eye', mkEye, g);
    g.fill();
    g.restore();
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.clip();
    var pr = Math.min(ry * 0.74, 15 + 3 * big);
    var py = cy + p.pupY * Math.min(1, ry / 20);
    var px = cx + p.pupX;
    ellipse(g, px, py, 3.5 + 6.5 * p.slit + 2 * big, pr, C.ink, 0);
    if (ry > 13) circle(g, px + 6, py - 7, 3, C.white, 0);
    // 上眼睑：越怒越往鼻梁压
    var slant = p.brow * 5;
    var lidY = cy - ry + ry * 1.55 * (1 - k) + 2;
    g.beginPath();
    g.moveTo(cx - rx - 3, cy - ry - 4);
    g.lineTo(cx + rx + 3, cy - ry - 4);
    g.lineTo(cx - side * (rx + 3), lidY + slant);
    g.quadraticCurveTo(cx, lidY + 3, cx + side * (rx + 3), lidY - slant);
    g.closePath();
    g.fillStyle = K.skinDeep;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
    g.restore();
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
  }

  function drawBrow(g, side, p, tx) {
    var b = p.brow < 0 ? 0 : (p.brow > 2 ? 2 : p.brow);
    var lift = (side > 0 ? -14 : 5) * p.browAsym;    // 挑眉
    var yOut = -36 - 5 * b + lift;
    var yIn = -30 + 10 * b + lift * 0.4;
    var xOut = side * 72 + tx, xIn = side * 14 + tx;
    var mx = (xOut + xIn) / 2 + side * 4, my = (yOut + yIn) / 2;
    g.beginPath();
    g.moveTo(xOut, yOut - 9);
    g.quadraticCurveTo(mx, my - 14, xIn, yIn - 7);
    g.lineTo(xIn, yIn + 7);
    g.quadraticCurveTo(mx, my + 8, xOut, yOut + 8);
    g.closePath();
    g.fillStyle = C.ink;
    g.fill();
  }

  function drawMouth(g, p, tx) {
    var o = p.mOpen, i, fx;
    if (o < 0.08) {
      var c = p.mCurve;
      var hw = 26 + 10 * Math.max(0, c);
      var my = 54, y0 = my - 4 * c, yc = my + 26 * c;
      g.beginPath();
      g.moveTo(tx - hw, y0);
      g.quadraticCurveTo(tx, yc, tx + hw, y0);
      g.lineWidth = 6;
      g.strokeStyle = C.ink;
      g.stroke();
      if (p.fang > 0.05) {
        for (i = -1; i <= 1; i += 2) {
          fx = tx + i * hw * 0.62;
          var fy = 0.6922 * y0 + 0.3078 * yc;
          g.beginPath();
          g.moveTo(fx - 7, fy + 3);
          g.lineTo(fx, fy - 15 * p.fang);
          g.lineTo(fx + 7, fy + 3);
          g.closePath();
          fillInk(g, C.white, 4);
        }
      }
      return;
    }
    var k = (o - 0.08) / 0.92;
    var w = 30 + 62 * k, h = 14 + 40 * k, cy = 58 + 6 * k;
    rr(g, tx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.42);
    fillInk(g, K.mouth, 5);
    if (k > 0.4) ellipse(g, tx, cy + h / 2 - 5, w * 0.24, h * 0.2, C.tongue, 0);
    if (k > 0.3) {
      var fh = 12 + 10 * k;
      for (i = -1; i <= 1; i += 2) {
        fx = tx + i * w * 0.26;
        g.beginPath();
        g.moveTo(fx - 9, cy - h / 2 + 2);
        g.lineTo(fx, cy - h / 2 + 2 + fh);
        g.lineTo(fx + 9, cy - h / 2 + 2);
        g.closePath();
        fillInk(g, C.white, 4);
        fx = tx + i * w * 0.4;
        g.beginPath();
        g.moveTo(fx - 7, cy + h / 2 - 2);
        g.lineTo(fx, cy + h / 2 - 2 - fh * 0.8);
        g.lineTo(fx + 7, cy + h / 2 - 2);
        g.closePath();
        fillInk(g, C.white, 4);
      }
    }
  }

  function drawHead(g, env, t, p) {
    g.save();
    g.translate(p.hDx, p.hDy);
    g.rotate(p.hRot);

    if (p.anger > 0.02) {
      // 暗环垫在头下层，把脸从核心的红色气场线里抠出来
      g.globalAlpha = 0.35 * Math.min(1, p.anger);
      ellipse(g, 0, 0, 106, 100, C.ink, 0);
      g.globalAlpha = 1;
    }
    drawHorn(g, env, -1, p);
    drawHorn(g, env, 1, p);
    drawEar(g, -1);
    drawEar(g, 1);
    ellipse(g, 0, 0, 94, 88, K.skin, LW);
    // 下半脸暗部
    g.save();
    g.beginPath();
    g.ellipse(0, 0, 91, 85, 0, 0, TAU);
    g.clip();
    ellipse(g, 0, 104, 112, 58, K.skinDeep, 0);
    g.restore();
    // 脑门高光
    g.save();
    g.globalAlpha = 0.26;
    g.strokeStyle = C.white;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(-18, -24, 46, PI * 1.12, PI * 1.42);
    g.stroke();
    g.restore();

    var tx = p.turn;
    drawEye(g, env, -1, p, tx);
    drawEye(g, env, 1, p, tx);
    drawBrow(g, -1, p, tx);
    drawBrow(g, 1, p, tx);
    // 鼻子
    ellipse(g, tx * 1.2, 16, 13, 10, K.skinDeep, 5);
    // 山羊胡
    g.beginPath();
    g.moveTo(tx - 12, 68);
    g.quadraticCurveTo(tx - 10, 88, tx, 96);
    g.quadraticCurveTo(tx + 10, 88, tx + 12, 68);
    g.closePath();
    fillInk(g, C.ink, 4);
    drawMouth(g, p, tx);
    // 翘胡子
    var mo = 30 - 12 * Math.max(0, p.mCurve) * (p.mOpen > 0.08 ? 0.4 : 1);
    g.beginPath();
    g.moveTo(tx, 30);
    g.quadraticCurveTo(tx - 26, 20, tx - 58, mo);
    g.quadraticCurveTo(tx - 30, 44, tx, 40);
    g.quadraticCurveTo(tx + 30, 44, tx + 58, mo);
    g.quadraticCurveTo(tx + 26, 20, tx, 30);
    g.closePath();
    fillInk(g, C.ink, 4);

    if (p.eyeFlame > 0.05) {
      // 暴怒：眼里喷火
      for (var i = -1; i <= 1; i += 2) {
        flame(g, i * 38 + tx, -20, 14, 34 + 12 * Math.sin(t * 20 + i), Math.sin(t * 17 + i) * 6, K.lava, 4);
        flame(g, i * 38 + tx, -20, 7, 20, Math.sin(t * 23 + i) * 3, K.lavaHot, 0);
      }
    }
    g.restore();
  }

  /* ================= 绘制：背层（椅 / 翼 / 躯干 / 头） ================= */
  function drawWing(g, side, flap, spread) {
    g.save();
    g.translate(BX + side * 92, 462);
    g.scale(side, 1);
    g.rotate(-0.26 - flap * 0.14 - spread * 0.3);
    var s = 0.92 + spread * 0.24;
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(18, -74, 98, -98);
    g.quadraticCurveTo(84, -76, 92, -52);
    g.quadraticCurveTo(70, -64, 62, -34);
    g.quadraticCurveTo(44, -44, 34, -16);
    g.quadraticCurveTo(16, -22, 0, 0);
    g.closePath();
    fillInk(g, K.wing, 5);
    g.strokeStyle = K.wingDeep;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(4, -6); g.quadraticCurveTo(40, -60, 92, -92);
    g.moveTo(6, -4); g.quadraticCurveTo(40, -34, 86, -54);
    g.moveTo(6, -4); g.quadraticCurveTo(30, -22, 60, -36);
    g.stroke();
    g.restore();
  }

  function drawRune(g, env, p) {
    var x = BX + 62, y = 486, r = clamp01(p.rune);
    if (r > 0.05) glowAt(g, env, x, y, 0.36, r * 0.9);
    g.beginPath();
    g.moveTo(x, y - 15);
    g.lineTo(x + 11, y);
    g.lineTo(x + 4, y);
    g.lineTo(x + 4, y + 13);
    g.lineTo(x - 4, y + 13);
    g.lineTo(x - 4, y);
    g.lineTo(x - 11, y);
    g.closePath();
    g.fillStyle = r > 0.5 ? K.lavaHot : K.lava;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = C.ink;
    g.stroke();
  }

  function drawBossBack(g, env, t, p) {
    // 老板椅（焦黑）
    rr(g, BX - 104, 316, 208, 236, 34);
    fillInk(g, K.chair, LW);
    rr(g, BX - 80, 336, 160, 66, 18);
    g.fillStyle = K.chairLight;
    g.fill();

    g.save();
    g.translate(BX, 520);
    g.scale(p.sc, p.sc * p.sq);
    g.rotate(p.lean);
    g.translate(-BX, -520);

    drawWing(g, -1, p.wing, p.wing);
    drawWing(g, 1, p.wing, p.wing);

    g.save();
    g.translate(0, -p.shrug);
    // 炭黑西装
    g.beginPath();
    g.moveTo(BX - 150, 570);
    g.lineTo(BX - 150, 506);
    g.quadraticCurveTo(BX - 146, 462, BX - 92, 452);
    g.lineTo(BX - 40, 446);
    g.lineTo(BX + 40, 446);
    g.lineTo(BX + 92, 452);
    g.quadraticCurveTo(BX + 146, 462, BX + 150, 506);
    g.lineTo(BX + 150, 570);
    g.closePath();
    fillInk(g, K.suit, LW);
    // 脖子
    rr(g, BX - 28, 420, 56, 60, 12);
    fillInk(g, K.skinDeep, LW);
    // 衬衫 V
    g.beginPath();
    g.moveTo(BX - 44, 446);
    g.lineTo(BX, 516);
    g.lineTo(BX + 44, 446);
    g.closePath();
    g.fillStyle = K.shirt;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
    // 领带（歪一点）
    g.beginPath();
    g.moveTo(BX - 13, 450); g.lineTo(BX + 13, 450); g.lineTo(BX + 9, 468); g.lineTo(BX - 9, 468);
    g.closePath();
    fillInk(g, K.tie, 5);
    g.beginPath();
    g.moveTo(BX - 9, 468); g.lineTo(BX + 9, 468); g.lineTo(BX + 16, 512); g.lineTo(BX, 526); g.lineTo(BX - 16, 512);
    g.closePath();
    fillInk(g, K.tie, 5);
    // 翻领
    g.beginPath();
    g.moveTo(BX - 44, 446); g.lineTo(BX - 86, 478); g.lineTo(BX - 54, 520); g.lineTo(BX, 516);
    g.closePath();
    fillInk(g, K.suitLight, 5);
    g.beginPath();
    g.moveTo(BX + 44, 446); g.lineTo(BX + 86, 478); g.lineTo(BX + 54, 520); g.lineTo(BX, 516);
    g.closePath();
    fillInk(g, K.suitLight, 5);
    drawRune(g, env, p);
    g.restore();

    g.save();
    g.translate(BX, BY);
    drawHead(g, env, t, p);
    g.restore();
    g.restore();
  }

  /* ================= 绘制：老板桌与摆件 ================= */
  function crack(g, pts, lw, color) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineWidth = lw;
    g.strokeStyle = color;
    g.stroke();
  }

  var CRACKS = [
    [186, 560, 176, 586, 194, 606, 180, 634, 190, 650],
    [176, 586, 158, 598, 150, 616],
    [430, 560, 442, 584, 428, 608, 444, 636, 436, 650],
    [442, 584, 466, 594, 478, 612],
    [272, 540, 294, 546, 318, 536, 342, 544],
    [462, 534, 492, 544, 522, 536]
  ];

  function drawMug(g, cx, cy, rot, t, steam) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1.15, 1.15);
    g.beginPath();
    g.arc(17, 0, 10, -PI * 0.5, PI * 0.5);
    g.lineWidth = 10;
    g.strokeStyle = C.ink;
    g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = K.mug;
    g.stroke();
    rr(g, -17, -17, 34, 34, 6);
    fillInk(g, K.mug, 5);
    g.fillStyle = K.lava;
    g.fillRect(-14, -4, 28, 7);
    g.fillStyle = K.lavaHot;
    g.fillRect(-14, -4, 28, 3);
    if (steam > 0.02) {
      // 杯口小火苗
      var w = Math.sin(t * 9) * 3;
      flame(g, 0, -16, 9, 20 + 4 * Math.sin(t * 13), w, K.lava, 4);
      flame(g, 0, -16, 4, 11, w * 0.5, K.lavaHot, 0);
      for (var i = 0; i < 2; i++) {
        var u = (t * 0.7 + i * 0.5) % 1;
        g.save();
        g.globalAlpha = 0.6 * steam * (1 - u);
        g.strokeStyle = K.lavaHot;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(-12 + i * 24, -28 - u * 40);
        g.quadraticCurveTo(-20 + i * 24, -38 - u * 40, -10 + i * 24, -48 - u * 40);
        g.stroke();
        g.restore();
      }
    }
    g.restore();
  }

  function drawDuck(g, squash) {
    g.save();
    g.translate(DUCK_X, DUCK_Y - 16 * squash);
    g.scale(1 + 0.16 * squash, 1 - 0.32 * squash);
    g.beginPath();
    g.moveTo(14, -8); g.lineTo(31, -16); g.lineTo(20, 4);
    g.closePath();
    fillInk(g, C.gold, 4);
    ellipse(g, 0, 0, 21, 15, C.gold, 5);
    circle(g, -9, -17, 12, C.gold, 5);
    g.beginPath();
    g.moveTo(-19, -19); g.lineTo(-31, -14); g.lineTo(-19, -10);
    g.closePath();
    fillInk(g, K.lava, 4);
    g.beginPath();
    g.moveTo(-16, -27); g.lineTo(-14, -38); g.lineTo(-9, -28);
    g.closePath();
    fillInk(g, K.bone, 3);
    g.beginPath();
    g.moveTo(-8, -28); g.lineTo(-4, -38); g.lineTo(-1, -26);
    g.closePath();
    fillInk(g, K.bone, 3);
    circle(g, -12, -19, 2.8, C.ink, 0);
    seg(g, -17, -24, -8, -22, 3, C.ink);
    g.restore();
  }

  function drawScroll(g, w, h, t, fan) {
    rr(g, -w / 2, -h / 2, w, h, 4);
    fillInk(g, K.parch, LW);
    g.fillStyle = K.parchDark;
    g.fillRect(-w / 2 + 8, -h / 2 + 4, w - 16, 8);
    // KPI 字
    runText(g, 'KPI', -18, -8, 30, C.ink, 6);
    // 业绩下行折线（老板最恨的图）
    g.beginPath();
    g.moveTo(40, -22); g.lineTo(56, -8); g.lineTo(66, -16); g.lineTo(80, 6);
    g.lineWidth = 5;
    g.strokeStyle = C.danger;
    g.stroke();
    g.beginPath();
    g.moveTo(80, 6); g.lineTo(70, 4); g.moveTo(80, 6); g.lineTo(80, -5);
    g.stroke();
    g.beginPath();
    g.moveTo(-70, 18); g.lineTo(-20, 26); g.lineTo(30, 18); g.lineTo(74, 28);
    g.lineWidth = 4;
    g.strokeStyle = K.parchDark;
    g.stroke();
    // 焦边 + 余烬
    g.beginPath();
    g.moveTo(w / 2 - 46, h / 2);
    g.quadraticCurveTo(w / 2 - 30, h / 2 - 16, w / 2 - 18, h / 2 - 22);
    g.quadraticCurveTo(w / 2 - 6, h / 2 - 34, w / 2, h / 2 - 40);
    g.lineTo(w / 2, h / 2);
    g.closePath();
    g.fillStyle = K.char;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = K.lava;
    g.stroke();
    var wob = Math.sin(t * 10) * 3;
    flame(g, w / 2 - 16, h / 2 - 16, 8, 20 + 6 * Math.sin(t * 12) + 10 * fan, wob, K.lava, 4);
    flame(g, w / 2 - 16, h / 2 - 16, 4, 11 + 5 * fan, wob * 0.5, K.lavaHot, 0);
  }

  function drawTrident(g, p, t) {
    g.save();
    g.translate(TRI_X + p.triDx, TRI_Y + p.triDy);
    g.rotate(p.triRot);
    seg(g, 0, 56, 0, -206, 13, C.ink);
    seg(g, 0, 56, 0, -206, 6, K.tri);
    circle(g, 0, 56, 8, K.triDark, 4);
    var sp = Math.cos(p.triSpin);
    if (sp < 0.24 && sp > -0.24) sp = (sp < 0 ? -0.24 : 0.24);
    for (var i = -1; i <= 1; i += 2) {
      var x = i * 27 * sp;
      g.beginPath();
      g.moveTo(0, -190);
      g.quadraticCurveTo(x, -190, x, -212);
      g.lineTo(x, -234);
      g.lineWidth = 13;
      g.strokeStyle = C.ink;
      g.stroke();
      g.lineWidth = 6;
      g.strokeStyle = K.tri;
      g.stroke();
      g.beginPath();
      g.moveTo(x - 10, -230); g.lineTo(x, -256); g.lineTo(x + 10, -230);
      g.closePath();
      fillInk(g, K.tri, 5);
    }
    g.beginPath();
    g.moveTo(-10, -204); g.lineTo(0, -258); g.lineTo(10, -204);
    g.closePath();
    fillInk(g, K.tri, 5);
    g.beginPath();
    g.moveTo(-12, -198); g.lineTo(12, -198); g.lineTo(0, -186);
    g.closePath();
    fillInk(g, K.triDark, 4);
    if (p.spark > 0.05) {
      // 叉尖冒火星
      for (var k = 0; k < 5; k++) {
        var a = t * 9 + k * 1.26;
        var d = 26 + 14 * Math.sin(t * 13 + k * 2.1);
        var sx = Math.cos(a) * d * 1.2, sy = -230 + Math.sin(a) * d * 0.45;
        g.globalAlpha = Math.min(1, p.spark) * (0.55 + 0.45 * Math.sin(t * 17 + k));
        starPath(g, sx, sy, 8, 3, 4, t * 6 + k);
        g.fillStyle = K.lavaHot;
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function drawDesk(g, env, t, p, lampA, vis) {
    var i, lavaA;
    // 桌面（焦木）
    rr(g, 108, 520, 484, 40, 10);
    fillInk(g, K.woodTop, LW);
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.fillRect(118, 526, 464, 8);
    // 正面
    rr(g, 122, 552, 456, 100, 8);
    fillInk(g, K.wood, LW);
    g.fillStyle = K.woodDark;
    g.fillRect(128, 630, 444, 16);
    rr(g, 300, 578, 100, 30, 6);
    g.fillStyle = K.woodDark;
    g.fill();

    // 岩浆裂纹（干净 watch 只发琥珀橙光，不出红）
    lavaA = 0.5 + 0.5 * clamp01(p.rune) + 0.12 * Math.sin(t * 3.2);
    for (i = 0; i < CRACKS.length; i++) {
      g.globalAlpha = 0.3 * lavaA;
      crack(g, CRACKS[i], 11, K.lava);
      g.globalAlpha = Math.min(1, 0.75 + 0.25 * lavaA);
      crack(g, CRACKS[i], 5, K.lava);
      crack(g, CRACKS[i], 2, K.lavaHot);
    }
    g.globalAlpha = 1;

    // 台灯（与办公室场景的光晕同位；灯罩烧成炭黑）
    rr(g, 116, 508, 62, 14, 6);
    fillInk(g, K.triDark, 5);
    seg(g, 147, 510, 130, 432, 7, C.ink);
    seg(g, 130, 432, 168, 404, 7, C.ink);
    g.beginPath();
    g.moveTo(158, 388);
    g.lineTo(196, 378);
    g.lineTo(226, 422);
    g.lineTo(172, 436);
    g.closePath();
    fillInk(g, K.suitLight, 5);
    circle(g, 199, 430, 10, '#ffd76b', 0);
    if (lampA > 0.05) {
      g.save();
      g.globalAlpha = 0.18 * lampA;
      g.fillStyle = C.lamp;
      g.beginPath();
      g.moveTo(174, 436);
      g.lineTo(226, 422);
      g.lineTo(300, 524);
      g.lineTo(130, 524);
      g.closePath();
      g.fill();
      g.restore();
      g.save();
      g.globalAlpha = 0.42 * lampA;
      ellipse(g, 212, 534, 86, 11, C.lamp, 0);
      g.restore();
    }

    // 小恶魔鸭
    // 咖啡杯（还在桌上时；被端起来时画在老板前层）
    if (p.cup <= 0.02) drawMug(g, CUP_X, CUP_Y, 0, t, vis === 'busy' ? 1 : 0.4);
  }

  /* ================= 绘制：前层（尾 / 报表 / 手臂 / 叉 / 杯 / 手） ================= */
  var ARM = { x: 0, y: 0 };

  // 肘部控制点：垂直于肩→手方向，取"朝外 + 朝下"的一侧
  function armCtrl(side, sx, sy, hx, hy) {
    var mx = (sx + hx) / 2, my = (sy + hy) / 2;
    var dx = hx - sx, dy = hy - sy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    if (ny + 0.6 * nx * side < 0) { nx = -nx; ny = -ny; }
    var bend = Math.min(34, 14 + len * 0.12);
    ARM.x = mx + nx * bend;
    ARM.y = my + ny * bend + 6;
  }

  function drawHand(g, x, y, claw, dir) {
    if (claw > 0.05) {
      for (var i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(x + i * 10 - 5, y + 12);
        g.lineTo(x + i * 10 + dir * 2, y + 12 + 16 * claw);
        g.lineTo(x + i * 10 + 5, y + 12);
        g.closePath();
        fillInk(g, K.bone, 4);
      }
    }
    circle(g, x, y, 19, K.skin, LW);
  }

  function drawTail(g, t, p) {
    var s = Math.sin(t * 2.2) * (0.4 + 0.5 * p.tailAmp) + p.tailWhip;
    if (s > 1.6) s = 1.6; else if (s < -1.6) s = -1.6;
    var up = p.tailUp;
    var x3 = 104 + 22 * s - 12 * up, y3 = 606 - 22 * Math.abs(s) - 46 * up;
    var cx2 = 196 + 12 * s, cy2 = 650 - 12 * Math.abs(s) - 40 * up;
    g.beginPath();
    g.moveTo(198, 514);
    g.bezierCurveTo(150, 518, cx2, cy2, x3, y3);
    g.lineWidth = 22;
    g.strokeStyle = C.ink;
    g.stroke();
    g.lineWidth = 12;
    g.strokeStyle = K.skin;
    g.stroke();
    var a = Math.atan2(y3 - cy2, x3 - cx2);
    g.save();
    g.translate(x3, y3);
    g.rotate(a);
    g.beginPath();
    g.moveTo(30, 0);
    g.quadraticCurveTo(10, 6, -6, 21);
    g.quadraticCurveTo(2, 4, -8, 0);
    g.quadraticCurveTo(2, -4, -6, -21);
    g.quadraticCurveTo(10, -6, 30, 0);
    g.closePath();
    fillInk(g, K.skin, 5);
    g.restore();
  }

  function drawBossFront(g, env, t, p) {
    var i;
    g.save();
    g.translate(BX, 520);
    g.scale(p.sc, p.sc * p.sq);
    g.rotate(p.lean);
    g.translate(-BX, -520);

    // 尾巴：搭在桌沿垂到桌前
    drawTail(g, t, p);

    // KPI 报表：scroll 0 = 举着看，1 = 摊在桌上
    var pk = p.scroll, pw = 190, ph = 96;
    var sx = BX + p.scrollDx + 26 * pk, sy = 494 + 18 * pk + p.scrollDy;
    g.save();
    g.translate(sx, sy);
    g.rotate(-0.04 * (1 - pk) + p.scrollRot);
    g.scale(1 - 0.22 * p.fan, (1 - 0.7 * pk) * (1 - 0.18 * p.fan));
    drawScroll(g, pw, ph, t, p.fan);
    g.restore();

    // 手臂
    var shy = 500 - p.shrug;
    armCtrl(-1, BX - 142, shy, p.lhX, p.lhY - 6);
    tube(g, BX - 142, shy, ARM.x, ARM.y, p.lhX, p.lhY - 6, K.suit, 26);
    armCtrl(1, BX + 142, shy, p.rhX, p.rhY - 6);
    tube(g, BX + 142, shy, ARM.x, ARM.y, p.rhX, p.rhY - 6, K.suit, 26);

    // 小恶魔鸭：摆在桌沿前排；抵消老板的前倾 / 缩放，鸭子不会跟着晃
    g.save();
    g.translate(BX, 520); g.rotate(-p.lean); g.scale(1 / p.sc, 1 / (p.sc * p.sq)); g.translate(-BX, -520);
    drawDuck(g, p.duck);
    g.restore();

    // 绩效之叉
    drawTrident(g, p, t);

    // 咖啡杯（被端起来时）
    if (p.cup > 0.02) {
      drawMug(g, CUP_X + (CUP_MX - CUP_X) * p.cup, CUP_Y + (CUP_MY - CUP_Y) * p.cup, p.cupTilt, t, 1);
    }

    // 爪子敲桌的火花
    if (p.tap > 0.05 && p.tapHit > 0.55) {
      g.save();
      g.globalAlpha = Math.min(1, p.tap * (p.tapHit - 0.55) * 2.4);
      for (i = -1; i <= 1; i += 2) {
        var hx = p.lhX + i * 26, hy = p.lhY + 20;
        starPath(g, hx, hy, 11, 4, 4, t * 9 + i);
        g.fillStyle = K.lavaHot;
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = C.ink;
        g.stroke();
      }
      g.restore();
    }
    // 叉柄戳桌的火星
    if (p.sparkBase > 0.05) {
      g.save();
      g.globalAlpha = Math.min(1, p.sparkBase);
      var bx = TRI_X + p.triDx, by = TRI_Y + p.triDy + 52;
      for (i = 0; i < 4; i++) {
        var a = -PI * (0.15 + 0.23 * i) + Math.sin(t * 20 + i) * 0.2;
        var d = 20 + 26 * p.sparkBase + (i % 2) * 10;
        starPath(g, bx + Math.cos(a) * d, by + Math.sin(a) * d * 0.7, 9, 3.5, 4, t * 8 + i);
        g.fillStyle = K.lavaHot;
        g.fill();
      }
      g.restore();
    }

    // 手
    drawHand(g, p.lhX, p.lhY, p.claw, 0);
    drawHand(g, p.rhX, p.rhY, 0, 0);

    // 假动作吐烟
    if (p.smoke > 0.02) {
      for (i = 0; i < 3; i++) {
        var v = clamp01(p.smoke * 1.2 - i * 0.12);
        if (v <= 0 || v >= 1) continue;
        g.globalAlpha = 0.8 * (1 - v);
        circle(g, BX - 30 - i * 16 - v * 18, BY + 44 - v * 54, 8 + 15 * v, i % 2 ? K.smokeLight : K.smoke, 3);
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /* ================= 变身 / 登场演出 ================= */
  function bolt(g, x1, y1, x2, y2, seed, alpha, lw) {
    if (alpha <= 0.02) return;
    var n = 7, pts = [], i, u, px, py, pass;
    for (i = 0; i <= n; i++) {
      u = i / n;
      px = x1 + (x2 - x1) * u + (i === 0 || i === n ? 0 : Math.sin(seed * 13.7 + i * 4.3) * 32 * (1 - Math.abs(u - 0.5) * 1.2));
      py = y1 + (y2 - y1) * u + (i === 0 || i === n ? 0 : Math.cos(seed * 9.1 + i * 5.7) * 18);
      pts.push([px, py]);
    }
    g.save();
    g.globalAlpha = Math.min(1, alpha);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass === 0 ? K.lava : '#fff6c0';
      g.lineWidth = pass === 0 ? (lw || 5) * 3.2 : (lw || 5);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke();
    }
    g.restore();
  }

  function drawPortal(g, env, t, k) {
    if (k <= 0.01) return;
    g.save();
    g.translate(BX, 424);
    g.globalAlpha = Math.min(1, k);
    g.fillStyle = env.grad('demon.portal', mkPortal, g);
    g.beginPath();
    g.arc(0, 0, 300, 0, TAU);
    g.fill();
    g.save();
    g.rotate(t * (0.8 + 1.6 * k));
    for (var ring = 0; ring < 3; ring++) {
      var r = 138 + ring * 46;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.lineWidth = ring === 0 ? 7 : 4;
      g.strokeStyle = ring === 1 ? K.lavaHot : K.lava;
      g.globalAlpha = Math.min(1, k) * (ring === 1 ? 0.82 : 0.55);
      g.stroke();
      for (var j = 0; j < 12; j++) {
        var a = j * TAU / 12 + ring * 0.35;
        g.beginPath();
        g.arc(Math.cos(a) * r, Math.sin(a) * r, 5 + (j % 3), 0, TAU);
        g.fillStyle = j % 2 ? K.lavaHot : K.ember;
        g.fill();
      }
    }
    g.restore();
    g.restore();
  }

  // 普通老板身后的恶魔剪影（角/翼/躯体随变身逼近而浮现）
  function drawDemonShadow(g, env, t, k) {
    if (k <= 0.01) return;
    g.save();
    g.translate(BX, 438);
    var pop = easeBack(clamp01(k));
    g.scale(0.72 + 0.28 * pop, 0.72 + 0.28 * pop);
    g.globalAlpha = Math.min(0.9, 0.9 * k);
    var s, h, e;
    for (s = -1; s <= 1; s += 2) {
      g.beginPath();
      g.moveTo(s * 72, -52);
      g.quadraticCurveTo(s * 228, -158, s * 302, -74);
      g.quadraticCurveTo(s * 244, -26, s * 260, 62);
      g.quadraticCurveTo(s * 208, 16, s * 170, 92);
      g.quadraticCurveTo(s * 150, 22, s * 112, 78);
      g.quadraticCurveTo(s * 96, 8, s * 58, 22);
      g.closePath();
      g.fillStyle = '#3c0d1d';
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = '#6b172b';
      g.stroke();
    }
    for (h = -1; h <= 1; h += 2) {
      g.beginPath();
      g.moveTo(h * 34, -90);
      g.quadraticCurveTo(h * 86, -150, h * 122, -238);
      g.quadraticCurveTo(h * 148, -180, h * 112, -140);
      g.quadraticCurveTo(h * 92, -118, h * 76, -76);
      g.closePath();
      g.fillStyle = '#5a1624';
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = K.ember;
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-172, 152);
    g.quadraticCurveTo(-132, 20, -76, -42);
    g.lineTo(76, -42);
    g.quadraticCurveTo(132, 20, 172, 152);
    g.closePath();
    g.fillStyle = '#3c0d1d';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#6b172b';
    g.stroke();
    for (e = -1; e <= 1; e += 2) {
      g.save();
      g.globalAlpha = Math.min(1, k) * 0.8;
      g.translate(e * 46, -6);
      g.fillStyle = env.grad('demon.glow', mkGlow, g);
      g.beginPath();
      g.arc(0, 0, 48, 0, TAU);
      g.fill();
      g.restore();
    }
    g.restore();
  }

  // Day 11 变身前半（0–0.80s）：普通秃顶老板被地狱法阵/红雷/恶魔剪影包围
  function drawTransformManager(g, env, bt, t) {
    drawPortal(g, env, t, smooth(clamp01(bt / 0.42)));
    drawDemonShadow(g, env, t, smooth(clamp01((bt - 0.10) / 0.58)));
    var manager = ART.getBoss('manager');
    var me = Object.create(env);
    me.boss = manager;
    me.bossState = 'busy';
    me.vis = 'busy';
    me.warnT = 0;
    me.caughtNow = false;
    me.caught = 0;
    me.perfect = 0;
    me.mode = 'work';
    me.anger = 0;
    me.enraged = false;
    me.transforming = false;
    me.fakeoutFlash = 0;
    if (env.view) {
      me.view = Object.create(env.view);
      me.view.anger = 0;
      me.view.enraged = false;
      me.view.transforming = false;
      me.view.fakeoutFlash = 0;
    }
    var sh = (0.25 + 0.75 * smooth(clamp01((bt - 0.24) / 0.36))) * 11;
    if (manager && typeof manager.draw === 'function') {
      g.save();
      g.translate(Math.sin(t * 93 + bt * 30) * sh * 0.75, Math.cos(t * 77 + bt * 40) * sh * 0.65);
      g.rotate(Math.sin(t * 61 + bt * 25) * 0.008 * sh);
      manager.draw(g, me);
      g.restore();
    }
    var eyeK = smooth(clamp01((bt - 0.28) / 0.34));
    if (eyeK > 0.02) {
      for (var e = -1; e <= 1; e += 2) {
        g.save();
        g.globalAlpha = Math.min(1, eyeK);
        g.translate(BX + e * 36 + Math.sin(t * 93 + bt * 30) * sh * 0.4, BY - 10 + Math.cos(t * 77 + bt * 40) * sh * 0.35);
        g.fillStyle = env.grad('demon.glow', mkGlow, g);
        g.globalAlpha = Math.min(1, eyeK) * 0.7;
        g.beginPath();
        g.arc(0, 0, 24, 0, TAU);
        g.fill();
        g.globalAlpha = Math.min(1, eyeK);
        g.beginPath();
        g.moveTo(-15, 0);
        g.quadraticCurveTo(0, -8, 15, -1);
        g.quadraticCurveTo(0, 6, -15, 0);
        g.closePath();
        g.fillStyle = K.ember;
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = C.ink;
        g.stroke();
        g.restore();
      }
    }
    var burst = smooth(clamp01((bt - 0.3) / 0.4));
    if (burst > 0.02) {
      g.save();
      g.globalAlpha = burst;
      for (var i = 0; i < 5; i++) {
        var fx = BX - 200 + i * 100 + Math.sin(t * 5 + i) * 12;
        flame(g, fx, 548, 20, (34 + 28 * Math.sin(bt * 22 + i)) * burst, Math.sin(t * 11 + i) * 6, K.lava, 4);
      }
      g.restore();
    }
  }

  function drawShockRings(g, cx, cy, u, alpha, maxR) {
    if (u < 0 || u >= 1) return;
    g.save();
    g.translate(cx, cy);
    for (var i = 0; i < 3; i++) {
      var p = clamp01((u - i * 0.08) / (1 - i * 0.08));
      if (p <= 0 || p >= 1) continue;
      var r = 44 + (maxR || 370) * easeOut(p);
      g.globalAlpha = alpha * (1 - p) * (i === 0 ? 1 : 0.55);
      g.strokeStyle = i === 0 ? K.lavaHot : K.lava;
      g.lineWidth = Math.max(3, 20 * (1 - p));
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    g.restore();
  }

  // 全屏变身演出（由核心的 bossDef.overlay 在员工/桌之后调用）
  function drawTransformOverlay(g, env, t, bt) {
    var W = env.W || 720, H = env.H || 1280;
    var dark = smooth(clamp01(bt / 0.22)) * (1 - smooth(clamp01((bt - 1.3) / 0.35)));
    if (dark > 0.02) {
      g.save();
      g.globalAlpha = dark * 0.95;
      g.fillStyle = env.grad('demon.vignette', mkVignette, g);
      g.fillRect(0, 0, W, H);
      g.restore();
    }
    if (bt > 0.26 && bt < 1.34) {
      var la = smooth(clamp01((bt - 0.26) / 0.1)) * (1 - smooth(clamp01((bt - 0.78) / 0.5)));
      var flick = 0.55 + 0.45 * Math.sin(t * 42 + bt * 19);
      bolt(g, 70, 80, BX - 86, 316, 1.7, la * flick * 0.95, 5);
      if (bt > 0.38) bolt(g, 654, 64, BX + 108, 322, 3.1, la * (0.5 + 0.5 * Math.sin(t * 55 + 1)) * 0.85, 4);
      if (bt > 0.52) bolt(g, 34, 436, BX - 148, 496, 5.3, la * (0.45 + 0.55 * Math.sin(t * 61 + 2)) * 0.8, 4);
      if (bt > 0.62) bolt(g, 704, 390, BX + 152, 470, 7.9, la * (0.4 + 0.6 * Math.sin(t * 67 + 3)) * 0.75, 4);
    }
    if (bt > 0.66 && bt < 1.12) {
      var pre = smooth(clamp01((bt - 0.66) / 0.14));
      var fade = bt < TRANSFORM_SWITCH ? 1 : (1 - smooth(clamp01((bt - TRANSFORM_SWITCH) / 0.3)));
      var flash = pre * fade;
      if (flash > 0.01) {
        g.save();
        g.globalAlpha = Math.min(1, flash);
        g.fillStyle = 'rgba(255,244,214,1)';
        g.fillRect(0, 0, W, H);
        g.restore();
      }
    }
    if (bt >= TRANSFORM_SWITCH) {
      var su = clamp01((bt - TRANSFORM_SWITCH) / 0.68);
      drawShockRings(g, BX, 430, su, 0.95);
      var st = clamp01((bt - TRANSFORM_SWITCH) / 0.42);
      if (st < 1) {
        g.save();
        g.translate(BX, 430);
        g.globalAlpha = 0.55 * (1 - st);
        g.fillStyle = K.lavaHot;
        starPath(g, 0, 0, 210 + 180 * easeOut(st), 108, 16, t * 2);
        g.fill();
        g.restore();
      }
      if (bt > 0.95 && bt < 1.62) {
        var bu = clamp01((bt - 0.95) / 0.24);
        var out = clamp01((bt - 1.45) / 0.17);
        var sc = 0.55 + 0.45 * easeBack(bu);
        g.save();
        g.translate(360, 700);
        g.rotate(-0.055);
        g.scale(sc * (1 + 0.025 * Math.sin(t * 24)), sc);
        g.globalAlpha = Math.min(1, bu * 1.6) * (1 - out);
        var bw = 600, bh = 118;
        g.beginPath();
        g.moveTo(-bw / 2, -bh / 2);
        g.lineTo(bw / 2, -bh / 2);
        g.lineTo(bw / 2 + 34, 0);
        g.lineTo(bw / 2, bh / 2);
        g.lineTo(-bw / 2, bh / 2);
        g.lineTo(-bw / 2 - 34, 0);
        g.closePath();
        g.fillStyle = K.skinDeep;
        g.fill();
        g.lineWidth = 10;
        g.strokeStyle = C.ink;
        g.stroke();
        g.lineWidth = 5;
        g.strokeStyle = K.lavaHot;
        g.stroke();
        for (var bi2 = -1; bi2 <= 1; bi2 += 2) {
          g.save();
          g.translate(bi2 * (bw / 2 - 24), 0);
          starPath(g, 0, 0, 32, 13, 8, t * 1.5 * bi2);
          g.fillStyle = K.lavaHot;
          g.fill();
          g.lineWidth = 5;
          g.strokeStyle = C.ink;
          g.stroke();
          g.restore();
        }
        runText(g, 'DEMON BOSS', 3, 3, 54, C.ink, 20);
        runText(g, 'DEMON BOSS', 0, 0, 54, K.lavaHot, 11);
        runText(g, 'DEMON BOSS', 0, 0, 54, C.white, 4);
        g.restore();
      }
      var al = 1 - clamp01((bt - 0.9) / 0.72);
      if (al > 0.02) {
        for (var i = 0; i < 12; i++) {
          var a = i * TAU / 12 + t * (1.5 + (i % 3) * 0.4);
          var d = 80 + 215 * clamp01((bt - TRANSFORM_SWITCH) / 0.7) + (i % 4) * 18;
          g.save();
          g.globalAlpha = al;
          starPath(g, BX + Math.cos(a) * d, 360 + Math.sin(a) * d * 0.72, 12, 5, 4, t * 5 + i);
          g.fillStyle = i % 2 ? K.lavaHot : K.ember;
          g.fill();
          g.restore();
        }
      }
    }
  }

  // 日常恶魔登场全屏演出（Day 12+）：暗角 + 短闪电 + 落地闪光 + 冲击波
  function drawDailyOverlay(g, env, t, bt) {
    var W = env.W || 720, H = env.H || 1280;
    var k = clamp01(bt / INTRO_DUR);
    var dark = (1 - smooth(clamp01((k - 0.4) / 0.6))) * Math.min(1, k * 5);
    if (dark > 0.01) {
      g.save();
      g.globalAlpha = dark * 0.85;
      g.fillStyle = env.grad('demon.vignette', mkVignette, g);
      g.fillRect(0, 0, W, H);
      g.restore();
    }
    if (bt < 0.55) {
      var la = (1 - smooth(clamp01((bt - 0.2) / 0.35))) * (0.5 + 0.5 * Math.sin(t * 46));
      bolt(g, 60, 80, BX - 96, 300, 2.4, la * 0.8, 4);
      bolt(g, 660, 100, BX + 120, 310, 4.7, la * 0.7, 4);
    }
    if (bt > 0.16 && bt < 0.5) {
      var fl = (1 - smooth(clamp01((bt - 0.22) / 0.28))) * smooth(clamp01((bt - 0.16) / 0.05));
      if (fl > 0.01) {
        g.save();
        g.globalAlpha = Math.min(0.5, fl * 0.65);
        g.fillStyle = 'rgba(255,230,180,1)';
        g.fillRect(0, 0, W, H);
        g.restore();
      }
    }
    if (bt > 0.16) drawShockRings(g, BX, 430, clamp01((bt - 0.16) / 0.75), 0.7, 280);
  }

  function drawEntranceOverlay(g, env) {
    if (env.phase !== 'playing') return;
    if (env.bossState !== 'busy' || env.vis !== 'busy') return;
    var v = env.view || {};
    var t = env.t || 0;
    // v0.5: mid-day anger enrage (Day 1-10) uses the same full transformation show, driven by transformT.
    if (v.transforming) {
      var tt = clamp01(+v.transformT || 0);
      drawTransformOverlay(g, env, t, tt * TRANSFORM_DUR);
      return;
    }
    if (!B.entranceActive) return;
    var bt = (typeof v.bossT === 'number' && isFinite(v.bossT)) ? Math.max(0, v.bossT) : Math.max(0, B.clock || 0);
    if (B.entranceKind === 'transform' && bt < TRANSFORM_DUR) drawTransformOverlay(g, env, t, bt);
    else if (B.entranceKind === 'daily' && bt < INTRO_DUR) drawDailyOverlay(g, env, t, bt);
  }

  /* ================= 绘制：特效层 ================= */
  function drawBackFx(g, env, t, p, vis, warnT, introK, entranceMode, bt) {
    var i, q;
    if (vis === 'caught') {
      // 背后火焰炸开（外圈橙红 + 内圈亮黄）
      for (i = 0; i < 9; i++) {
        var u = i / 8;
        var x = BX - 224 + u * 448;
        var edge = Math.abs(u - 0.5) * 2;
        var h = 150 + 150 * edge + 30 * Math.sin(t * 15 + i * 1.9);
        h = h > 340 ? 340 : h;
        var wob = Math.sin(t * 16 + i * 2.3) * 10;
        flame(g, x, 540, 30, h, wob, K.ember, 5);
        flame(g, x, 540, 17, h * 0.62, wob * 0.6, K.lavaHot, 0);
      }
      return;
    }
    if (vis === 'warn') {
      // 预警：火苗随 warnT 升高（橙黄，不出红）
      var amt = 0.25 + 0.75 * warnT;
      for (i = 0; i < 8; i++) {
        var w = i / 7;
        var fx = BX - 210 + w * 420;
        var e = Math.abs(w - 0.5) * 2;
        var fh = (40 + 120 * e + 22 * Math.sin(t * (6 + 6 * warnT) + i * 1.9)) * amt;
        if (fh < 12) continue;
        flame(g, fx, 540, 24, fh, Math.sin(t * 9 + i * 2.3) * 7, K.lava, 4);
        flame(g, fx, 540, 12, fh * 0.58, Math.sin(t * 9 + i * 2.3) * 4, K.lavaHot, 0);
      }
      return;
    }
    if (vis === 'watch') {
      // 干净盯梢：克制的暗色聚光（中心透明，把注意力压到老板脸上）
      q = env.grad('demon.focus', mkFocus, g);
      g.save();
      g.translate(BX, 340);
      g.fillStyle = q;
      g.fillRect(-350, -350, 700, 700);
      g.restore();
      return;
    }
    // busy：Day 11 变身爆裂 / Day 12+ 夸张登场
    if (entranceMode === 'transform') {
      drawPortal(g, env, t, 0.95);
      var eT = clamp01((bt - TRANSFORM_SWITCH) / (TRANSFORM_DUR - TRANSFORM_SWITCH));
      var burst = 1 - smooth(clamp01((eT - 0.12) / 0.7));
      for (i = 0; i < 9; i++) {
        var bx2 = BX - 250 + i * 62.5;
        var edgeT = Math.abs(i - 4) / 4;
        var fhT = (140 + 190 * edgeT + 30 * Math.sin(t * 16 + i * 2.1)) * (0.35 + 0.65 * burst);
        flame(g, bx2, 548, 26, fhT, Math.sin(t * 13 + i) * 9, K.ember, 5);
        flame(g, bx2, 548, 14, fhT * 0.62, Math.sin(t * 15 + i) * 5, K.lavaHot, 0);
      }
      drawShockRings(g, BX, 420, clamp01(eT / 0.8), 0.9);
      return;
    }
    if (entranceMode === 'daily' && introK >= 0 && introK < 1) {
      var k = introK;
      var rise = smooth(clamp01(k / 0.22));
      var fall = 1 - smooth(clamp01((k - 0.55) / 0.4));
      drawPortal(g, env, t, smooth(clamp01(k / 0.35)) * fall);
      for (i = 0; i < 6; i++) {
        var fx2 = BX - 210 + i * 84;
        var edgeD = Math.abs(i - 2.5) / 2.5;
        var fh2 = (60 + 125 * edgeD + 18 * Math.sin(t * 12 + i)) * rise * fall;
        if (fh2 > 10) {
          flame(g, fx2, 545, 22, fh2, Math.sin(t * 10 + i * 1.7) * 7, K.ember, 4);
          flame(g, fx2, 545, 11, fh2 * 0.58, Math.sin(t * 10 + i * 1.7) * 4, K.lavaHot, 0);
        }
      }
      drawShockRings(g, BX, 420, clamp01(k / 0.65), 0.65);
      for (i = 0; i < 9; i++) {
        var a0 = -PI * (0.08 + 0.84 * i / 8);
        var d = 64 + 195 * easeOut(Math.min(1, k / 0.72));
        g.save();
        g.globalAlpha = 0.75 * (1 - k) * (1 - k);
        circle(g, BX + Math.cos(a0) * d * 1.25, 440 + Math.sin(a0) * d * 0.75,
          28 + 46 * k, i % 2 ? K.smoke : K.smokeLight, 0);
        g.restore();
      }
      return;
    }
  }

  // 干净盯梢：两只角的影子越过桌沿朝玩家压下来（纯暗色，不带红）
  function drawHornShadow(g, env) {
    g.save();
    g.translate(BX, 512);
    g.fillStyle = env.grad('demon.shadow', mkShadow, g);
    for (var s = -1; s <= 1; s += 2) {
      g.beginPath();
      g.moveTo(s * 30, 0);
      g.quadraticCurveTo(s * 104, 34, s * 168, 200);
      g.lineTo(s * 108, 200);
      g.quadraticCurveTo(s * 76, 56, s * 30, 0);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function drawEmbers(g, t, amt, speed) {
    if (amt <= 0.02) return;
    for (var i = 0; i < 10; i++) {
      var u = (t * speed * (0.2 + 0.05 * (i % 3)) + i * 0.37) % 1;
      var left = (i % 2 === 0);
      var x = (left ? 136 : 468) + ((i * 37) % 96) + Math.sin(t * 1.3 + i) * 8;
      var y = 518 - u * 150;
      var a = (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) * amt;
      if (a <= 0.03) continue;
      g.globalAlpha = a;
      circle(g, x, y, 3.5 + (i % 3), i % 2 ? K.lava : K.lavaHot, 0);
    }
    g.globalAlpha = 1;
  }

  function angerMark(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = K.lavaHot;
    g.lineWidth = 6;
    for (var i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      g.beginPath();
      g.arc(s * 0.62, 0, s * 0.62, PI * 0.95, PI * 1.55);
      g.stroke();
    }
    g.restore();
  }

  /* ================= 绘制：头顶徽章 ================= */
  function drawBadge(g, t, vis, warnT) {
    var i, a;
    if (vis === 'warn') {
      // 燃烧的问号：橙黄火焰 + 琥珀圆底，尺寸 / 脉动随 warnT 加速
      var pop = 0.45 + 0.55 * Math.min(1, warnT * 5);
      pop += Math.sin(t * (9 + 22 * warnT)) * 0.07;
      g.save();
      g.translate(BADGE_X, BADGE_Y);
      g.scale(pop, pop);
      for (i = 0; i < 5; i++) {
        a = -PI * (0.14 + 0.72 * i / 4);
        var hh = 28 + 12 * Math.sin(t * (8 + 14 * warnT) + i * 1.7);
        g.save();
        g.translate(Math.cos(a) * 38, Math.sin(a) * 38);
        g.rotate(a + PI / 2);
        flame(g, 0, 8, 13, hh, Math.sin(t * 11 + i) * 4, K.lava, 4);
        flame(g, 0, 8, 6, hh * 0.55, Math.sin(t * 11 + i) * 2, K.lavaHot, 0);
        g.restore();
      }
      circle(g, 0, 0, 45, K.amber, LW);
      circle(g, 0, 0, 36, K.lavaHot, 0);
      glyphRun(g, '?', 0, 1, 54, C.ink, 12, null);
      g.restore();
    } else if (vis === 'watch') {
      // 中性「盯」徽章：深色圆底 + 两只琥珀眼 + 一对小角（绝不用红 !）
      var s = 1 + 0.045 * Math.sin(t * 2.4);
      g.save();
      g.translate(BADGE_X, BADGE_Y);
      g.scale(s, s);
      for (i = -1; i <= 1; i += 2) {
        g.beginPath();
        g.moveTo(i * 20, -40);
        g.quadraticCurveTo(i * 40, -62, i * 30, -76);
        g.quadraticCurveTo(i * 34, -56, i * 42, -34);
        g.closePath();
        fillInk(g, K.bone, 5);
      }
      circle(g, 0, 0, 50, K.bone, LW);
      circle(g, 0, 0, 42, '#1c2330', 0);
      for (i = -1; i <= 1; i += 2) {
        ellipse(g, i * 17, -1, 13, 15, K.amber, 0);
        ellipse(g, i * 17 + 2, 4, 4.5, 8, C.ink, 0);
      }
      g.restore();
    } else if (vis === 'caught') {
      // 巨大的红色尖刺 !（白字 + 墨线），叠在核心的红色 overlay 上仍然清晰
      var sc = 1 + 0.1 * Math.sin(t * 14);
      g.save();
      g.translate(BX + 124, 296);
      g.scale(sc, sc);
      for (i = 0; i < 5; i++) {
        a = -PI * (0.2 + 0.6 * i / 4);
        g.save();
        g.translate(Math.cos(a) * 56, Math.sin(a) * 56);
        g.rotate(a + PI / 2);
        flame(g, 0, 8, 13, 24 + 9 * Math.sin(t * 18 + i * 1.7), Math.sin(t * 15 + i) * 4, K.lavaHot, 4);
        g.restore();
      }
      starPath(g, 0, 0, 68, 48, 10, t * 0.9);
      fillInk(g, C.danger, LW);
      glyphRun(g, '!', 0, 0, 60, C.white, 13, C.ink);
      g.save();
      g.rotate(-0.34);
      glyphRun(g, '!', -30, 4, 34, C.white, 8, C.ink);
      g.rotate(0.68);
      glyphRun(g, '!', 30, 4, 34, C.white, 8, C.ink);
      g.restore();
      g.restore();
    }
  }

  function drawFakeoutBubble(g, env, t) {
    var f = clamp01(+env.fakeoutFlash || 0);
    if (f <= 0.01) return;
    var pop = 0.78 + 0.22 * smooth(clamp01((1 - f) / 0.16));
    g.save();
    g.translate(BX - 176, 302);
    g.rotate(-0.03 + Math.sin(t * 16) * 0.015);
    g.scale(pop, pop);
    g.globalAlpha = Math.min(1, f * 2.8);
    rr(g, -82, -42, 164, 78, 22);
    fillInk(g, K.amber, 6);
    g.beginPath();
    g.moveTo(30, 34);
    g.lineTo(50, 58);
    g.lineTo(4, 35);
    g.closePath();
    fillInk(g, K.amber, 6);
    glyphRun(g, '+10', 0, 0, 44, C.ink, 11, null);
    g.restore();
  }

  function lampAlpha(env) {
    var sc = env.scene;
    return (sc && typeof sc.lampAlpha === 'function') ? sc.lampAlpha(env) : 1;
  }

  /* ================= 注册 ================= */
  ART.registerBoss('demon', {
    id: 'demon',
    anchor: { x: BX, y: BY },
    draw: function (g, env) {
      try {
        var t = env.t, view = env.view || {};
        var boss = env.bossState, vis = env.vis, warnT = env.warnT, live = env.live;

        // 老板状态计时：优先用 view.bossT/bossDur；缺失时用内部时钟兜底（按 dt 累加）
        var bossDur = (typeof view.bossDur === 'number' && isFinite(view.bossDur)) ? Math.max(0, view.bossDur) : 0;
        var bossT = (typeof view.bossT === 'number' && isFinite(view.bossT)) ? Math.max(0, view.bossT) : -1;
        if (boss !== B.prev) {
          B.from = (B.prev === '') ? '' : B.prev;
          B.clock = 0;
        }
        var bt;
        if (bossDur > 0 && bossT >= 0) { bt = bossT; B.clock = bossT; }
        else {
          var dtv = (typeof view.dt === 'number' && view.dt > 0) ? Math.min(view.dt, 0.1) : (1 / 60);
          B.clock += dtv;
          bt = B.clock;
        }
        var from = (typeof view.prevBossState === 'string' && view.prevBossState) ? view.prevBossState : B.from;
        if (!live) from = '';
        var dayNum = +view.day || 1;
        var demonDay = (typeof view.demonFromDay === 'number' && isFinite(view.demonFromDay)) ? view.demonFromDay : 11;
        var playing = env.phase === 'playing';
        // v0.5: Day 1-10 anger-triggered enrage. Engine sets transforming + transformT (1.65s).
        var midTransform = !!(playing && view.transforming);
        var midBt = midTransform ? clamp01(+view.transformT || 0) * TRANSFORM_DUR : 0;

        // 入场只在进入新一天的 playing 时触发一次（修复 watch→busy 后误重播 intro）；Day 11 为变身，Day 12+ 为夸张登场
        if (!live) {
          B.entranceDay = 0;
          B.entranceActive = false;
          B.entranceKind = '';
        } else if (playing && B.entranceDay !== dayNum) {
          B.entranceDay = dayNum;
          B.entranceActive = true;
          B.entranceKind = dayNum === demonDay ? 'transform' : (dayNum > demonDay ? 'daily' : '');
        }
        var transformOn = !!(playing && B.entranceActive && B.entranceKind === 'transform' && boss === 'busy' && vis === 'busy');
        if (transformOn && bt >= TRANSFORM_DUR) {
          B.entranceActive = false;
          transformOn = false;
        }
        var dailyIntroOn = !!(playing && B.entranceActive && B.entranceKind === 'daily' && boss === 'busy' && vis === 'busy' && bt < INTRO_DUR);
        if (B.entranceActive && B.entranceKind === 'daily' && bt >= INTRO_DUR) {
          B.entranceActive = false;
          dailyIntroOn = false;
        }
        var activeTransform = midTransform || transformOn;
        var transBt = midTransform ? midBt : bt;

        // 变身前半段：先画普通秃顶老板（带 portal/恶魔剪影/红眼），到 0.80s 才切恶魔
        if (activeTransform && transBt < TRANSFORM_SWITCH) {
          B.prev = boss;
          B.from = '';
          B.clock = transBt;
          drawTransformManager(g, env, transBt, t);
          return;
        }

        var P = B.pose;
        P.anger = 0; P.eyeFlame = 0;
        if (activeTransform) {
          applyTransformReveal(P, (transBt - TRANSFORM_SWITCH) / Math.max(0.001, TRANSFORM_DUR - TRANSFORM_SWITCH), t);
        } else if (vis === 'caught') {
          evalCaught(P, t); P.anger = 1; P.eyeFlame = 1;
        } else if (vis === 'watch') {
          evalFront(P, t);
        } else if (vis === 'warn') {
          evalWarn(P, warnT, t);
        } else {
          evalBusy(P, bt, t, from, live, dailyIntroOn);
        }
        if (view.enraged && !midTransform && vis !== 'caught' && vis !== 'watch') P.eyeFlame = 1;
        if (vis !== 'caught' && env.perfect > 0.05) applySalute(P, env.perfect);
        var introK = (dailyIntroOn && boss === 'busy' && vis === 'busy') ? clamp01(bt / INTRO_DUR) : -1;
        var entranceMode = activeTransform ? 'transform' : (dailyIntroOn ? 'daily' : '');

        // warn 的起点 = 上一帧 busy 姿态
        if (boss === 'busy' && live && vis === 'busy') {
          mixPose(P_SNAP, P, P, 0);
          B.hasSnap = true;
          if (bt > FAKE_DUR && !transformOn && !dailyIntroOn) B.from = '';
        }
        if (!live) B.from = '';
        B.prev = boss;

        drawBackFx(g, env, t, P, vis, warnT, introK, entranceMode, activeTransform ? transBt : bt);
        if (view.enraged && !activeTransform && (vis === 'busy' || vis === 'warn')) {
          // 怒气恶魔：更旺的火焰气场（干净盯梢保持克制，不冒红 !）
          for (var ef = 0; ef < 6; ef++) {
            var ex = BX - 210 + ef * 84;
            var edgeE = Math.abs(ef - 2.5) / 2.5;
            var eh = (58 + 86 * edgeE + 18 * Math.sin(t * 12 + ef * 1.7)) * (vis === 'warn' ? 1.15 : 0.82);
            flame(g, ex, 548, 20, eh, Math.sin(t * 11 + ef) * 6, K.ember, 4);
            flame(g, ex, 548, 11, eh * 0.58, Math.sin(t * 13 + ef) * 4, K.lavaHot, 0);
          }
        }
        drawBossBack(g, env, t, P);
        drawDesk(g, env, t, P, lampAlpha(env), vis);
        drawBossFront(g, env, t, P);
        if (vis === 'watch') drawHornShadow(g, env);
        if (vis === 'caught') angerMark(g, BX - 96, BY - 74, 15);
        drawEmbers(g, t, (vis === 'busy' || transformOn) ? 0.9 : (vis === 'warn' ? 1 : (vis === 'watch' ? 0.35 : 0)),
          vis === 'warn' ? 1.8 : 1);
        drawBadge(g, t, vis, warnT);
        if (env.fakeoutFlash > 0.01) drawFakeoutBubble(g, env, t);
      } catch (e) {
        if (!B.warned) {
          B.warned = true;
          try { console.warn('[art_boss_demon] draw 出错：', e); } catch (e2) { /* ignore */ }
        }
      }
    },
    overlay: function (g, env) {
      try {
        drawEntranceOverlay(g, env);
      } catch (e) {
        if (!B.warned) {
          B.warned = true;
          try { console.warn('[art_boss_demon] overlay 出错：', e); } catch (e2) { /* ignore */ }
        }
      }
    }
  });
})(typeof window !== 'undefined' ? window : this);
