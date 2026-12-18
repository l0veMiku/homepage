/*!
 * 摸鱼大师 / Slack Master — art_boss_manager.js  (MiniMax-M4)
 * 内置老板：MoyuArt.registerBoss('manager', {...})
 * 姿态系统 / busy 小动作 / 状态过渡 / 老板桌 / 头 / 徽章 / 报纸 / 咖啡杯 / 手表 全部在本文件闭包内。
 * 只依赖 window.MoyuArt（核心 art.js 必须先加载）；不读写全局私有变量。
 * 绘制代码与重构前 art.js 中的老板部分逐字一致。
 */
(function (root) {
  'use strict';
  var ART = root.MoyuArt;
  if (!ART || typeof ART.registerBoss !== 'function') {
    try { console.warn('[art_boss_manager] MoyuArt 未加载，manager 老板未注册'); } catch (e) { /* ignore */ }
    return;
  }
  var U = ART.utils;
  var C = U.C, PI = U.PI, TAU = U.TAU, LW = U.LW;
  var rr = U.rr, fillInk = U.fillInk, circle = U.circle, ellipse = U.ellipse, seg = U.seg,
    starPath = U.starPath, tube = U.tube, glyphRun = U.glyphRun, clamp01 = U.clamp01, smooth = U.smooth;

  var BX = 350, BY = 352;
  var CUP_X = 309, CUP_Y = 505;      // 咖啡杯在桌上的中心
  var CUP_MX = 330, CUP_MY = 428;    // 抿一口时杯子的位置
  var BACK_DUR = 0.3;                // watch → busy 回身时长（秒）
  var FAKE_DUR = 0.5;                // 假动作（warn → busy）挠头时长（秒）
  var BUSY_LOOP = 18;                // busy 小动作循环长度（秒）

  /* ---------- 姿态：全部为数值 → 可线性插值 ---------- */
  var POSE_KEYS = ['lean', 'sc', 'shrug', 'hRot', 'hDx', 'hDy', 'turn',
    'eye', 'eyeW', 'pupX', 'pupY', 'brow', 'browAsym', 'mCurve', 'mOpen',
    'flush', 'flare', 'anger', 'paper', 'paperRot', 'paperDx', 'paperDy',
    'lhX', 'lhY', 'rhX', 'rhY', 'cup', 'cupTilt', 'flip', 'watch', 'tap', 'tapHit', 'yawn'];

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

  function easeBack(u) { u = clamp01(u); var c1 = 1.70158, c3 = c1 + 1, x = u - 1; return 1 + c3 * x * x * x + c1 * x * x; }

  var P_A = mkPose(), P_B = mkPose();

  // 看报（busy 基态）
  function poseRead(o) {
    o.lean = 0; o.sc = 1; o.shrug = 0;
    o.hRot = 0.13; o.hDx = 0; o.hDy = 8; o.turn = 0;
    o.eye = 0; o.eyeW = 0; o.pupX = 0; o.pupY = 0;
    o.brow = 0; o.browAsym = 0;
    o.mCurve = 0.9; o.mOpen = 0;
    o.flush = 0; o.flare = 0; o.anger = 0;
    o.paper = 0; o.paperRot = 0; o.paperDx = 0; o.paperDy = 0;
    o.lhX = BX - 102; o.lhY = 490; o.rhX = BX + 102; o.rhY = 490;
    o.cup = 0; o.cupTilt = 0; o.flip = 0; o.watch = 0; o.tap = 0; o.tapHit = 0; o.yawn = 0;
    return o;
  }

  // 干净盯梢（watch）：正对玩家、眉头紧锁、睁大眼、身体前倾；无任何红色
  function poseFront(o) {
    o.lean = 0.035; o.sc = 1.05; o.shrug = 0;
    o.hRot = 0; o.hDx = 0; o.hDy = 6; o.turn = 0;
    o.eye = 1; o.eyeW = 0.55; o.pupX = 4; o.pupY = 6;
    o.brow = 1; o.browAsym = 0;
    o.mCurve = -0.35; o.mOpen = 0;
    o.flush = 0; o.flare = 0; o.anger = 0;
    o.paper = 1; o.paperRot = 0; o.paperDx = 0; o.paperDy = 0;
    o.lhX = BX - 108; o.lhY = 532; o.rhX = BX + 108; o.rhY = 532;
    o.cup = 0; o.cupTilt = 0; o.flip = 0; o.watch = 0; o.tap = 0; o.tapHit = 0; o.yawn = 0;
    return o;
  }

  // 抓包瞬间（caughtFlash > 0.05）：暴怒 + 红脸 + 胡子炸开 + 怒气符号
  function poseCaught(o) {
    poseFront(o);
    o.lean = 0; o.sc = 1.07;
    o.hRot = 0; o.hDy = 6;
    o.eye = 1; o.eyeW = 1; o.pupX = 0; o.pupY = 4;
    o.brow = 2; o.browAsym = 0;
    o.mCurve = -1; o.mOpen = 1;
    o.flare = 1; o.anger = 1;
    return o;
  }

  // 假动作（warn → busy）"嗯？"：挠头 + 耸肩 + 挑眉，不看玩家
  function poseScratch(o) {
    poseRead(o);
    o.lean = -0.01; o.sc = 1.02; o.shrug = 9;
    o.hRot = 0.11; o.hDx = 5; o.hDy = 3; o.turn = 5;
    o.eye = 0.5; o.pupX = 2; o.pupY = 9;
    o.brow = 0.3; o.browAsym = 1;
    o.mCurve = 0; o.mOpen = 0.3;
    o.paper = 0.55; o.paperRot = 0.05;
    o.lhX = BX - 102; o.lhY = 502;
    o.rhX = BX + 78; o.rhY = BY - 52;
    return o;
  }

  /* ---------- busy 小动作（确定性：只依赖 bossT 与 t，无随机） ---------- */
  var BUSY_BEATS = [
    // [开始秒, 时长秒, 类型（0 翻页 / 1 抿咖啡 / 2 轮换）, 轮换序号]
    [0.60, 0.85, 0, 0],
    [2.20, 1.35, 1, 0],
    [4.20, 1.25, 2, 0],
    [5.90, 0.85, 0, 0],
    [7.60, 1.35, 1, 0],
    [9.80, 0.85, 0, 0],
    [11.40, 1.25, 2, 1],
    [13.30, 1.35, 1, 0],
    [15.40, 0.85, 0, 0],
    [17.00, 1.25, 2, 2]
  ];

  function actFlip(o, u) {
    var c = Math.cos(u * PI), s = Math.sin(u * PI);
    o.flip = u;
    if (u < 0.5) {
      o.rhX = BX + 92 * c + 6;      // 手跟着翻过去的那一页
      o.rhY = 488 - 12 * s;
    } else {
      var k = smooth((u - 0.5) / 0.5);
      o.rhX = BX + 6 + 96 * k;      // 翻完手回到右缘
      o.rhY = (488 - 12 * s) + (490 - (488 - 12 * s)) * k;
    }
    o.paperRot += 0.05 * s;
    o.hDy += 2 * s;
  }

  function actCoffee(o, u) {
    var reach = smooth(u / 0.18) * (1 - smooth((u - 0.82) / 0.18));
    var lift = smooth((u - 0.2) / 0.22) * (1 - smooth((u - 0.66) / 0.2));
    o.cup = lift;
    o.cupTilt = -0.28 * lift;
    var bx = BX - 102, by = 490;
    var gx = CUP_X - 24, gy = CUP_Y + 2;
    var mx = CUP_MX - 24, my = CUP_MY + 4;
    o.lhX = bx + (gx - bx) * reach + (mx - gx) * lift;
    o.lhY = by + (gy - by) * reach + (my - gy) * lift;
    o.paperRot -= 0.05 * reach;     // 单手拿报，报纸歪一点
    o.hRot -= 0.03 * lift;
    o.hDx -= 5 * lift;
  }

  function actRotate(o, u, v) {
    var e = smooth(Math.min(u, 1 - u) / 0.25);
    if (v === 0) {
      // 哈欠：头后仰 + 张大嘴 + 伸懒腰
      o.yawn = e;
      o.hRot -= 0.17 * e;
      o.hDy -= 7 * e;
      o.sc += 0.025 * e;
      o.lean -= 0.02 * e;
      o.mOpen = Math.max(o.mOpen, 0.4 * e);
    } else if (v === 1) {
      // 看表：抬手到胸前、低头、半睁眼看表
      o.watch = e;
      o.rhX -= 34 * e;
      o.rhY -= 58 * e;
      o.hRot += 0.09 * e;
      o.hDx += 6 * e;
      o.eye = 0.5 * e;
      o.pupX = 5 * e;
      o.pupY = 9 * e;
      o.mCurve -= 0.7 * e;
    } else {
      // 手指敲桌：三下
      var beat = Math.abs(Math.sin(u * PI * 3));
      o.tap = e;
      o.tapHit = 1 - beat;
      o.rhX += 14 * e;
      o.rhY += 42 * e - 14 * e * beat;
      o.hDy += 1.5 * e * beat;
    }
  }

  function applyBusyAction(o, bt, t) {
    var lt = bt % BUSY_LOOP;
    var seed = ((Math.floor(t / 6.3) % 3) + 3) % 3;   // 轮换种子：随全局 t 变化
    for (var i = 0; i < BUSY_BEATS.length; i++) {
      var b = BUSY_BEATS[i];
      var u = (lt - b[0]) / b[1];
      if (u <= 0 || u >= 1) continue;
      if (b[2] === 0) actFlip(o, u);
      else if (b[2] === 1) actCoffee(o, u);
      else actRotate(o, u, (seed + b[3]) % 3);
      return;
    }
  }

  /* ---------- 状态 → 姿态 ---------- */
  var B = { prev: '', from: '', clock: 0, snap: false, snapBt: 0, snapT: 0, pose: mkPose() };

  function evalBusy(o, bt, t, from, live) {
    poseRead(o);
    // 呼吸 / 身体轻微起伏
    o.hDy += 1.6 * Math.sin(t * 1.9);
    o.hRot += Math.sin(t * 1.7) * 0.012;
    var pdy = 1.2 * Math.sin(t * 1.9 + 0.5);
    o.paperDy += pdy; o.lhY += pdy; o.rhY += pdy;
    if (!live) return o;                       // 菜单/结算：待机办公室，不切动作
    if (from === 'watch' && bt < BACK_DUR) {
      // watch → busy：从正面姿态平滑转回看报（带一点回弹 / 摇头）
      var u = bt / BACK_DUR;
      evalFront(P_A, t);
      mixPose(o, P_A, o, easeBack(u));
      o.hRot += 0.05 * Math.sin(u * PI * 3) * (1 - u);
      return o;
    }
    if (from === 'warn' && bt < FAKE_DUR) {
      // 假动作（warn → busy）："嗯？"挠头耸肩，然后回去看报
      var v = bt / FAKE_DUR;
      poseScratch(P_B);
      if (v < 0.45) { evalFront(P_A, t); mixPose(o, P_A, P_B, smooth(v / 0.45)); }
      else mixPose(o, P_B, o, smooth((v - 0.45) / 0.55));
      return o;
    }
    applyBusyAction(o, bt, t);
    return o;
  }

  function evalFront(o, t) {
    poseFront(o);
    o.hDy += 1.2 * Math.sin(t * 2.0);           // 极轻微呼吸，避免像静止贴图
    o.lean += 0.005 * Math.sin(t * 2.0 + 0.6);
    o.hRot += 0.01 * Math.sin(t * 0.9);
    o.pupX += 2.2 * Math.sin(t * 1.1);          // 眼神轻微扫视
    return o;
  }

  function evalCaught(o, t) {
    poseCaught(o);
    o.hRot += Math.sin(t * 30) * 0.005;
    o.flush = 0.16 + Math.sin(t * 9) * 0.04;
    return o;
  }

  function evalWarn(o, warnT, t) {
    // 起点 = 上一帧 busy 的姿态（看报 / 正在抿咖啡…），终点 = watch 的正面姿态
    if (B.snap) evalBusy(P_A, B.snapBt, B.snapT, '', true);
    else poseRead(P_A);
    evalFront(P_B, t);
    mixPose(o, P_A, P_B, smooth(warnT));
    // 预警特有的前摇：两端为 0，保证 warnT=1 与 watch 正面姿态逐参数一致
    var mid = Math.sin(warnT * PI);
    var wob = smooth(warnT / 0.15) * (1 - smooth((warnT - 0.8) / 0.2));
    var fr = 7 + 22 * warnT;
    o.hRot += Math.sin(t * fr) * (0.012 + 0.03 * warnT) * wob;
    o.lean += Math.sin(t * fr) * 0.01 * (0.4 + warnT) * wob;
    o.turn += 12 * mid;
    o.hDy -= 5 * mid;
    o.mOpen += 0.42 * mid;
    o.browAsym += mid;
    return o;
  }

  /* ---------- 绘制 ---------- */
  function angerMark(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = C.danger;
    g.lineWidth = 6;
    for (var i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      g.beginPath();
      g.arc(s * 0.62, 0, s * 0.62, PI * 0.95, PI * 1.55);
      g.stroke();
    }
    g.restore();
  }

  // 眉：0 放松 / 1 紧锁（严肃） / 2 怒
  var BROW_LV = [
    [-58, -34, -38, -44, -18, -36],
    [-62, -44, -40, -40, -16, -31],
    [-64, -52, -39, -40, -14, -28]
  ];

  function drawBossBrows(g, p, tx) {
    var b = p.brow < 0 ? 0 : (p.brow > 2 ? 2 : p.brow);
    var i = b >= 1 ? 1 : 0, k = b - i;
    var A = BROW_LV[i], Bq = BROW_LV[i + 1];
    var ox = A[0] + (Bq[0] - A[0]) * k, oy = A[1] + (Bq[1] - A[1]) * k;
    var mx = A[2] + (Bq[2] - A[2]) * k, my = A[3] + (Bq[3] - A[3]) * k;
    var ix = A[4] + (Bq[4] - A[4]) * k, iy = A[5] + (Bq[5] - A[5]) * k;
    var a = p.browAsym;
    g.strokeStyle = C.hair;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(-ox + tx, oy + 4 * a);
    g.quadraticCurveTo(-mx + tx, my + 3 * a, -ix + tx, iy + 5 * a);
    g.stroke();
    g.beginPath();
    g.moveTo(ix + tx, iy - 8 * a);
    g.quadraticCurveTo(mx + tx, my - 16 * a, ox + tx, oy - 8 * a);
    g.stroke();
  }

  function drawBossEyes(g, p, tx) {
    var ex = 36, ey = -8;
    for (var i = -1; i <= 1; i += 2) {
      var cx = i * ex + tx;
      if (p.eye <= 0.12) {
        g.beginPath();
        g.arc(cx, ey - 6, 19, PI * 0.12, PI * 0.88);
        g.lineWidth = 7;
        g.strokeStyle = C.ink;
        g.stroke();
        continue;
      }
      var k = (p.eye - 0.12) / 0.88;
      var rx = 19 + 6 * p.eyeW, ry = (21 + 7 * p.eyeW) * (0.32 + 0.68 * k);
      g.save();
      g.beginPath();
      g.ellipse(cx, ey, rx, ry, 0, 0, TAU);
      g.fillStyle = C.white;
      g.fill();
      g.clip();
      var pr = Math.min(7, ry * 0.5);
      var py = ey + p.pupY * Math.min(1, ry / 20);
      circle(g, cx + p.pupX, py, pr, C.ink, 0);
      if (p.anger > 0.5) {
        g.beginPath();
        g.arc(cx + p.pupX, py, 13, 0, TAU);
        g.lineWidth = 3;
        g.strokeStyle = C.danger;
        g.stroke();
      }
      if (k < 0.85) {
        var lid = ey - ry + ry * 1.8 * (1 - k);
        g.fillStyle = C.skinBoss;
        g.fillRect(cx - rx - 2, ey - ry - 2, rx * 2 + 4, lid - (ey - ry) + 2);
        g.beginPath();
        g.moveTo(cx - rx - 2, lid);
        g.quadraticCurveTo(cx, lid + 6 * (1 - k), cx + rx + 2, lid);
        g.lineWidth = 5;
        g.strokeStyle = C.ink;
        g.stroke();
      }
      g.restore();
      g.beginPath();
      g.ellipse(cx, ey, rx, ry, 0, 0, TAU);
      g.lineWidth = 5;
      g.strokeStyle = C.ink;
      g.stroke();
    }
  }

  function drawBossMouth(g, p, tx) {
    var o = p.mOpen;
    if (p.yawn > 0.12) {
      // 哈欠：竖着张大嘴
      var yr = p.yawn;
      ellipse(g, tx, 56, 11 + 7 * yr, 12 + 13 * yr, C.mouth, 5);
      if (yr > 0.5) ellipse(g, tx, 62 + 6 * yr, 8, 5, C.tongue, 0);
      return;
    }
    if (o < 0.08) {
      var hw = 17 + 5 * Math.max(0, -p.mCurve);
      g.beginPath();
      g.moveTo(tx - hw, 48);
      g.quadraticCurveTo(tx, 48 + 16 * p.mCurve, tx + hw, 48);
      g.lineWidth = 5;
      g.strokeStyle = C.ink;
      g.stroke();
      return;
    }
    var k = (o - 0.08) / 0.92;
    var w = 14 + 42 * k * k, h = 16 + 14 * k, cy = 60 + 3 * k;
    rr(g, tx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.45);
    fillInk(g, C.mouth, 5);
    if (k > 0.45) { g.fillStyle = C.white; g.fillRect(tx - w / 2 + 6, cy - h / 2 + 3, w - 12, 8); }
    if (k > 0.55) ellipse(g, tx, cy + h / 2 - 4, 13, 6, C.tongue, 0);
  }

  function drawBossHead(g, t, p) {
    g.save();
    g.translate(p.hDx, p.hDy);
    g.rotate(p.hRot);

    if (p.anger > 0.02) {
      // 暗环垫在头下层，把脸从红色气场线里抠出来
      g.globalAlpha = 0.35 * Math.min(1, p.anger);
      ellipse(g, 0, 0, 104, 98, C.ink, 0);
      g.globalAlpha = 1;
    }
    ellipse(g, -93, 10, 15, 19, C.skinBoss, LW);
    ellipse(g, 93, 10, 15, 19, C.skinBoss, LW);
    ellipse(g, 0, 0, 94, 88, C.skinBoss, LW);
    if (p.flush > 0) {
      g.globalAlpha = p.flush;
      ellipse(g, 0, 0, 88, 82, C.danger, 0);
      g.globalAlpha = 1;
    }
    // 地中海侧发
    g.beginPath();
    g.moveTo(-93, 14);
    g.quadraticCurveTo(-100, -38, -66, -70);
    g.quadraticCurveTo(-82, -30, -74, 12);
    g.closePath();
    fillInk(g, C.hair, 5);
    g.beginPath();
    g.moveTo(93, 14);
    g.quadraticCurveTo(100, -38, 66, -70);
    g.quadraticCurveTo(82, -30, 74, 12);
    g.closePath();
    fillInk(g, C.hair, 5);
    // 头顶一撮
    g.beginPath();
    g.moveTo(-10, -82);
    g.quadraticCurveTo(-2, -104, 16, -90);
    g.quadraticCurveTo(4, -92, 6, -82);
    g.closePath();
    fillInk(g, C.hair, 5);
    // 脑门高光
    g.save();
    g.globalAlpha = 0.45;
    g.strokeStyle = C.white;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(-18, -30, 44, PI * 1.12, PI * 1.45);
    g.stroke();
    g.restore();

    var tx = p.turn;
    drawBossBrows(g, p, tx);
    drawBossEyes(g, p, tx);
    // 鼻子
    ellipse(g, tx * 1.25, 20, 17, 14, C.bossShade, 5);
    drawBossMouth(g, p, tx);

    // 胡子
    var mo = 46 - 20 * p.flare;
    g.beginPath();
    g.moveTo(tx, 30);
    g.quadraticCurveTo(tx - 30, 24, tx - 60, mo);
    g.quadraticCurveTo(tx - 30, 54, tx, 42);
    g.quadraticCurveTo(tx + 30, 54, tx + 60, mo);
    g.quadraticCurveTo(tx + 30, 24, tx, 30);
    g.closePath();
    fillInk(g, C.hair, 5);

    if (p.anger > 0.05) {
      g.globalAlpha = Math.min(1, p.anger);
      angerMark(g, 56, -56, 15);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function drawBossBack(g, t, p) {
    // 老板椅
    rr(g, BX - 100, 318, 200, 230, 30);
    fillInk(g, C.chairBoss, LW);
    rr(g, BX - 78, 336, 156, 66, 18);
    g.fillStyle = C.chairBossLight;
    g.fill();

    g.save();
    g.translate(BX, 520);
    g.scale(p.sc, p.sc);
    g.rotate(p.lean);
    g.translate(-BX, -520);

    g.save();
    g.translate(0, -p.shrug);
    // 躯干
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
    fillInk(g, C.polo, LW);
    // 脖子
    rr(g, BX - 28, 420, 56, 60, 12);
    fillInk(g, C.bossShade, LW);
    // 领口
    g.beginPath();
    g.moveTo(BX - 40, 444);
    g.lineTo(BX, 496);
    g.lineTo(BX + 40, 444);
    g.closePath();
    g.fillStyle = C.bossShade;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = C.ink;
    g.stroke();
    g.beginPath();
    g.moveTo(BX - 40, 444);
    g.lineTo(BX - 62, 478);
    g.lineTo(BX - 14, 490);
    g.closePath();
    fillInk(g, C.poloShade, 5);
    g.beginPath();
    g.moveTo(BX + 40, 444);
    g.lineTo(BX + 62, 478);
    g.lineTo(BX + 14, 490);
    g.closePath();
    fillInk(g, C.poloShade, 5);
    circle(g, BX, 512, 5, C.poloShade, 3);
    circle(g, BX, 534, 5, C.poloShade, 3);
    g.restore();

    g.save();
    g.translate(BX, BY);
    drawBossHead(g, t, p);
    g.restore();
    g.restore();
  }

  function drawCup(g, cx, cy, rot, steam, t) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    rr(g, -17, -17, 34, 34, 6);
    fillInk(g, C.mug, 5);
    g.fillStyle = C.danger;
    g.fillRect(-14, -5, 28, 7);
    if (steam > 0.02) {
      for (var i = 0; i < 2; i++) {
        var u = (t * 0.6 + i * 0.5) % 1;
        g.save();
        g.globalAlpha = 0.55 * steam * (1 - u);
        g.strokeStyle = C.white;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(-9 + i * 14, -25 - u * 46);
        g.quadraticCurveTo(-17 + i * 14, -35 - u * 46, -7 + i * 14, -45 - u * 46);
        g.stroke();
        g.restore();
      }
    }
    g.restore();
  }

  function drawBossDesk(g, c, t, p, lampA, day, steam) {
    var i;
    // 桌面
    rr(g, 108, 520, 484, 40, 10);
    fillInk(g, C.bdeskTop, LW);
    // 正面
    rr(g, 122, 552, 456, 100, 8);
    fillInk(g, C.bdesk, LW);
    g.fillStyle = C.bdeskDark;
    g.fillRect(128, 630, 444, 16);
    rr(g, 300, 576, 100, 30, 6);
    g.fillStyle = C.bdeskDark;
    g.fill();

    // 台灯（左）
    rr(g, 116, 508, 62, 14, 6);
    fillInk(g, C.monitorEdge, 5);
    seg(g, 147, 510, 130, 432, 7, C.ink);
    seg(g, 130, 432, 168, 404, 7, C.ink);
    g.beginPath();
    g.moveTo(158, 388);
    g.lineTo(196, 378);
    g.lineTo(226, 422);
    g.lineTo(172, 436);
    g.closePath();
    fillInk(g, C.lamp, 5);
    circle(g, 199, 430, 10, '#fff3c4', 0);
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

    // 文件堆（右，天数越多越厚）
    var sheets = Math.max(1, Math.min(5, day | 0));
    for (i = 0; i < sheets; i++) {
      g.save();
      g.translate(546, 512 - i * 10);
      g.rotate(-0.05 + (i % 3) * 0.05);
      rr(g, -36, -7, 72, 11, 3);
      fillInk(g, i % 2 ? C.paperShade : C.paper, 4);
      g.restore();
    }
    rr(g, 524, 500, 44, 10, 3);
    fillInk(g, C.danger, 4);

    // 保温杯（右）
    rr(g, 482, 446, 30, 76, 8);
    fillInk(g, '#5f8f86', 5);
    rr(g, 480, 440, 34, 16, 6);
    fillInk(g, C.monitorEdge, 5);
    g.fillStyle = C.danger;
    g.fillRect(485, 476, 24, 8);

    // 咖啡杯（还在桌上时；被端起来时画在老板前层）
    if (p.cup <= 0.02) drawCup(g, CUP_X, CUP_Y, 0, steam, t);
  }

  function newspaper(g, cx, cy, w, h, rot) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    rr(g, -w / 2, -h / 2, w, h, 6);
    fillInk(g, C.paper, LW);
    g.fillStyle = C.ink;
    g.fillRect(-w / 2 + 10, -h / 2 + 10, w - 20, 14);
    g.fillStyle = C.paperShade;
    for (var i = 0; i < 3; i++) {
      g.fillRect(-w / 2 + 10, -h / 2 + 32 + i * 14, (w - 20) * 0.55, 6);
      g.fillRect(w * 0.12, -h / 2 + 32 + i * 14, (w - 20) * 0.36, 6);
    }
    g.restore();
  }

  // 翻页：一页纸绕中缝从右翻到左
  function drawPageFlip(g, w, h, u) {
    var c = Math.cos(u * PI), lift = Math.sin(u * PI);
    var pw = (w / 2 - 8) * c, py = -lift * 10;
    g.beginPath();
    g.moveTo(0, -h / 2 + 6);
    g.lineTo(pw, -h / 2 + 6 + py);
    g.lineTo(pw, h / 2 - 6 + py);
    g.lineTo(0, h / 2 - 6);
    g.closePath();
    g.fillStyle = C.paperShade;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = C.ink;
    g.stroke();
  }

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

  function drawWristwatch(g, sx, sy, cx, cy, hx, hy) {
    var k = 0.72, a = 1 - k;
    var x = a * a * sx + 2 * a * k * cx + k * k * hx;
    var y = a * a * sy + 2 * a * k * cy + k * k * hy;
    var tx = 2 * a * (cx - sx) + 2 * k * (hx - cx);
    var ty = 2 * a * (cy - sy) + 2 * k * (hy - cy);
    var len = Math.sqrt(tx * tx + ty * ty) || 1;
    var nx = -ty / len, ny = tx / len;
    seg(g, x - nx * 13, y - ny * 13, x + nx * 13, y + ny * 13, 9, C.ink);
    circle(g, x, y, 8, '#f4f1e8', 3);
    seg(g, x, y, x + nx * 4, y + ny * 4, 2, C.ink);
  }

  function drawBossFront(g, t, p, noteA) {
    var i;
    g.save();
    g.translate(BX, 520);
    g.scale(p.sc, p.sc);
    g.rotate(p.lean);
    g.translate(-BX, -520);

    // 报纸：paper 0 = 举着看，1 = 摊在桌上
    var pk = p.paper, pw = 190 + 10 * pk, ph = 96 + 14 * pk;
    g.save();
    g.translate(BX + p.paperDx, 494 + 18 * pk + p.paperDy);
    g.rotate(-0.04 * (1 - pk) + p.paperRot);
    g.scale(1, 1 - 0.7 * pk);
    newspaper(g, 0, 0, pw, ph, 0);
    if (p.flip > 0.01 && p.flip < 0.99) drawPageFlip(g, pw, ph, p.flip);
    g.restore();

    // 手臂
    var sy = 500 - p.shrug;
    armCtrl(-1, BX - 142, sy, p.lhX, p.lhY - 6);
    tube(g, BX - 142, sy, ARM.x, ARM.y, p.lhX, p.lhY - 6, C.polo, 26);
    armCtrl(1, BX + 142, sy, p.rhX, p.rhY - 6);
    tube(g, BX + 142, sy, ARM.x, ARM.y, p.rhX, p.rhY - 6, C.polo, 26);
    drawWristwatch(g, BX + 142, sy, ARM.x, ARM.y, p.rhX, p.rhY - 6);

    // 咖啡杯（被端起来时）
    if (p.cup > 0.02) {
      drawCup(g, CUP_X + (CUP_MX - CUP_X) * p.cup, CUP_Y + (CUP_MY - CUP_Y) * p.cup, p.cupTilt, 0, t);
    }

    // 手指敲桌的撞击线
    if (p.tap > 0.05) {
      g.save();
      g.globalAlpha = Math.min(1, p.tap * (0.35 + 0.65 * p.tapHit));
      g.strokeStyle = C.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(p.rhX - 30, p.rhY + 12, 14, PI * 0.75, PI * 1.4);
      g.stroke();
      g.beginPath();
      g.arc(p.rhX + 30, p.rhY + 12, 14, -PI * 0.4, PI * 0.25);
      g.stroke();
      g.restore();
    }

    // 手
    circle(g, p.lhX, p.lhY, 19, C.skinBoss, LW);
    circle(g, p.rhX, p.rhY, 19, C.skinBoss, LW);

    // 悠闲音符（只在平稳 busy 时出现）
    if (noteA > 0.02) {
      var u = (t * 0.5) % 1;
      g.save();
      g.globalAlpha = 0.95 * noteA * (1 - u * u);
      g.translate(BX - 168 + Math.sin(u * 5) * 14, 372 - u * 80);
      g.scale(1.5, 1.5);
      ellipse(g, 0, 0, 11, 8, C.green, 4);
      seg(g, 10, -2, 10, -34, 6, C.ink);
      seg(g, 10, -34, 25, -27, 6, C.ink);
      g.restore();
    }
    g.restore();
  }

  function drawBadge(g, t, vis, warnT) {
    var i;
    if (vis === 'warn') {
      var pop = 0.45 + 0.55 * Math.min(1, warnT * 5);
      pop += Math.sin(t * (9 + 22 * warnT)) * 0.07;
      g.save();
      g.translate(BX + 118, 292);
      g.scale(pop, pop);
      circle(g, 0, 0, 46, C.lamp, LW);
      glyphRun(g, '?', 0, 0, 54, C.ink, 12, null);
      g.restore();
    } else if (vis === 'watch') {
      // 中性"盯"徽章：深色圆底 + 两只浅黄眼睛，轻微呼吸脉动（绝不用红 !）
      var s = 1 + 0.045 * Math.sin(t * 2.4);
      g.save();
      g.translate(BX + 118, 292);
      g.scale(s, s);
      circle(g, 0, 0, 50, C.paper, LW);
      circle(g, 0, 0, 42, C.ink, 0);
      for (i = -1; i <= 1; i += 2) {
        ellipse(g, i * 17, -1, 13, 15, '#fff3c4', 0);
        circle(g, i * 17 + 3, 4, 6.5, C.ink, 0);
      }
      g.restore();
    } else if (vis === 'caught') {
      var sc = 1 + 0.1 * Math.sin(t * 14);
      g.save();
      g.translate(BX + 124, 296);
      g.scale(sc, sc);
      starPath(g, 0, 0, 62, 44, 10, t * 0.9);
      fillInk(g, C.danger, LW);
      glyphRun(g, '!', 0, 0, 58, C.white, 13, C.ink);
      g.restore();
    }
  }

  /* ---------- v0.5：怒气阶段与假动作气泡（绝不画红 ! / 红怒脸） ---------- */
  function drawAngerBack(g, t, k) {
    if (k < 0.45) return;
    var stage2 = k >= 0.75;
    var pulse = 0.5 + 0.5 * Math.sin(t * (stage2 ? 7.2 : 4.4));
    g.save();
    g.globalAlpha = (stage2 ? 0.20 : 0.10) * (0.75 + 0.25 * pulse);
    ellipse(g, BX, 430, stage2 ? 238 + 10 * pulse : 215, 174, C.danger, 0);
    if (stage2) {
      g.globalAlpha = 0.18 * (0.6 + 0.4 * pulse);
      ellipse(g, BX, 448, 278, 205, C.danger, 0);
    }
    g.restore();
  }

  function drawAngerSteam(g, t, k) {
    if (k < 0.45) return;
    var stage2 = k >= 0.75;
    var n = stage2 ? 5 : 3;
    for (var i = 0; i < n; i++) {
      var u = ((t * (stage2 ? 0.62 : 0.42) + i / n) % 1);
      var x = BX - 62 + i * (124 / Math.max(1, n - 1)) + Math.sin(t * 3.1 + i * 1.7) * 7;
      var y = 268 - u * 58;
      var r = (stage2 ? 11 : 8) + u * (stage2 ? 11 : 7);
      g.save();
      g.globalAlpha = (u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82) * (stage2 ? 0.58 : 0.4);
      circle(g, x + Math.sin(u * 6 + i) * 6, y, r, '#eef3f8', 0);
      g.restore();
    }
  }

  function drawAngerFront(g, t, k) {
    if (k < 0.45) return;
    drawAngerSteam(g, t, k);
    if (k >= 0.75) {
      g.save();
      g.globalAlpha = 0.9;
      angerMark(g, BX + 66, BY - 66, 13);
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
    fillInk(g, C.lamp, 6);
    g.beginPath();
    g.moveTo(30, 34);
    g.lineTo(50, 58);
    g.lineTo(4, 35);
    g.closePath();
    fillInk(g, C.lamp, 6);
    glyphRun(g, '+10', 0, 0, 44, C.ink, 11, null);
    g.restore();
  }

  // 老板桌台灯光锥亮度：优先用场景提供的 lampAlpha(env)，场景没给就当常亮
  function lampAlpha(env) {
    var sc = env.scene;
    return (sc && typeof sc.lampAlpha === 'function') ? sc.lampAlpha(env) : 1;
  }

  ART.registerBoss('manager', {
    id: 'manager',
    anchor: { x: BX, y: BY },
    draw: function (g, env) {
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

      var P = B.pose;
      if (vis === 'caught') evalCaught(P, t);
      else if (vis === 'watch') evalFront(P, t);
      else if (vis === 'warn') evalWarn(P, warnT, t);
      else evalBusy(P, bt, t, from, live);

      if (boss === 'busy' && live) {
        B.snap = true; B.snapBt = bt; B.snapT = t;
        if (bt > FAKE_DUR) B.from = '';
      }
      if (!live) B.from = '';
      B.prev = boss;

      var noteA = (vis === 'busy') ? (live ? clamp01((bt - 0.35) / 0.3) : 1) : 0;
      var steamA = (vis === 'busy') ? 1 : 0;
      var lampA = lampAlpha(env);
      var angerK = live ? clamp01((+view.anger || 0) / 100) : 0;
      if (vis === 'caught') angerK = 0;
      if (angerK >= 0.5) {
        var stage2 = angerK >= 0.75;
        P.brow = Math.max(P.brow, stage2 ? 2 : 1.4);
        P.flush = Math.max(P.flush, stage2 ? 0.14 : 0.08);
        P.sc = Math.max(P.sc, stage2 ? 1.055 : 1.02);
        if (vis === 'busy') P.mCurve = Math.min(P.mCurve, -0.18);
      }

      if (angerK >= 0.5) drawAngerBack(g, t, angerK);
      drawBossBack(g, t, P);
      drawBossDesk(g, env.cache, t, P, lampA, env.day, steamA);
      drawBossFront(g, t, P, noteA);
      if (angerK >= 0.5) drawAngerFront(g, t, angerK);
      drawBadge(g, t, vis, warnT);
      if (env.fakeoutFlash > 0.01) drawFakeoutBubble(g, env, t);
    }
  });
})(typeof window !== 'undefined' ? window : this);
