/* 《摸鱼大师》 / Slack Master — pure game engine (no DOM / Canvas / Audio / storage / timers) */
(function (root) {
  'use strict';

  var VERSION = '0.5.1';
  var UPGRADE_KEYS = ['work', 'slack', 'warn'];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function readInt(v, def, min, max) {
    var n = typeof v === 'number' ? v : parseInt(v, 10);
    if (!isFinite(n)) return def;
    n = Math.floor(n);
    if (n < min) n = min;
    if (max !== undefined && n > max) n = max;
    return n;
  }
  function readNum(v, def, min) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    if (!isFinite(n)) return def;
    if (min !== undefined && n < min) n = min;
    return n;
  }

  /* Seeded RNG (mulberry32) — exact same sequence as the original game.js */
  function mulberry32(a) {
    var s = a >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function deriveRng(seedVal, dayVal) {
    return mulberry32(((seedVal >>> 0) + Math.imul(dayVal | 0, 0xC2B2AE35)) >>> 0);
  }

  function createEngine(options) {
    options = options || {};
    var C = options.content || root.MoyuContent;
    if (!C) throw new Error('MoyuLogic.createEngine: content is required');
    var R = C.rules;
    var UP = C.upgrades;
    var onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;
    var saved = (options.saved && typeof options.saved === 'object') ? options.saved : {};

    var seed = isFinite(Number(options.seed)) ? (Number(options.seed) >>> 0) : 0;

    /* ---- persistent meta (validated from saved) ---- */
    var day = readInt(saved.day, 1, 1, 99999);
    var bankedCoins = readNum(saved.bankedCoins, 0, 0);
    var upgrades = { work: 0, slack: 0, warn: 0 };
    var savedUp = (saved.upgrades && typeof saved.upgrades === 'object') ? saved.upgrades : {};
    UPGRADE_KEYS.forEach(function (key) {
      upgrades[key] = readInt(savedUp[key], 0, 0, UP[key].max);
    });
    var streak = readInt(saved.streak, 0, 0, 99999);
    var bestStreak = readInt(saved.bestStreak, 0, 0, 99999);
    if (bestStreak < streak) bestStreak = streak;
    var bestCoinsDay = readInt(saved.bestCoinsDay, 0, 0);

    /* ---- runtime state ---- */
    var state = 'menu'; // 'menu' | 'playing' | 'paused' | 'ending' | 'summary'
    var bossId = C.defaultBossId;
    var sceneId = C.defaultSceneId;
    var bossDef = null;
    var sceneDef = null;

    var timeLeft = R.daySeconds;
    var quota = 60;
    var progress = 0;
    var runCoins = 0;
    var hearts = R.maxHearts;
    var pendingCoins = 0;
    var greedStacks = 0;
    var greedTimer = 0;
    var anger = 0;
    var enraged = false;
    var transforming = false;
    var transformT = 0;
    var transformTimer = 0;
    var forcedWillFake = null;

    var stun = 0;
    var stunned = false;
    var bossState = 'busy'; // 'busy' | 'warn' | 'watch'
    var bossTimer = 0;
    var bossDur = 0;
    var warnDur = 1;
    var warnT = 0;
    var willFake = false;
    var perfectAwarded = false;

    var slacking = false;
    var needRelease = false;
    var input = { pointerId: null, space: false };

    var caughtFlash = 0;
    var perfectFlash = 0;
    var fakeoutFlash = 0;
    var shake = 0;

    var summary = null;
    var endingTimer = 0;
    var endingSuccess = false;
    var endingReason = '';

    var coinSfxTimer = 0;
    var rng = deriveRng(seed, day);

    /* ---- events ---- */
    function emit(ev) {
      if (onEvent) onEvent(ev);
    }
    function emitSfx(name) {
      emit({ type: 'sfx', name: name });
    }

    /* ---- content resolution ---- */
    function resolveBoss() {
      var chosen = C.selectBoss(day, { day: day, state: state, enraged: enraged });
      var def = C.getBoss(chosen) || C.getBoss(C.defaultBossId);
      if (!def) def = C.bosses[C.defaultBossId];
      bossDef = def;
      bossId = (def && typeof def.id === 'string' && def.id) ? def.id : C.defaultBossId;
    }
    function resolveScene() {
      var chosen = C.selectScene(day, { day: day, state: state });
      var def = C.getScene(chosen) || C.getScene(C.defaultSceneId);
      if (!def) def = C.scenes[C.defaultSceneId];
      sceneDef = def;
      sceneId = (def && typeof def.id === 'string' && def.id) ? def.id : C.defaultSceneId;
    }
    function pacing() { return bossDef.pacing; }

    /* ---- formulas (same numeric order & RNG call order as original) ---- */
    function quotaExp(d) { return Math.ceil(R.daySeconds * Math.pow(R.quotaGrowth, d - 1)); }
    function quotaFor(d) {
      var from = R.quotaLinearFromDay;
      if (R.quotaLinear && typeof from === 'number' && d > from) {
        var q = quotaExp(from) + R.quotaLinear * (d - from);
        if (R.quotaCap) q = Math.min(R.quotaCap, q);
        return Math.ceil(q);
      }
      return quotaExp(d);
    }
    function workRateValue() { return R.workRate * (1 + R.workPerLevel * upgrades.work); }
    function slackRateValue() { return R.slackRate * (1 + R.slackPerLevel * upgrades.slack); }
    function greedMultValue() { return 1 + R.greedMultPerStack * greedStacks; }
    function warnDurationValue() {
      var w = pacing().warn;
      var dur = Math.max(w.min, w.base - w.perDay * (day - 1)) + w.perLevel * upgrades.warn;
      if (bossId === 'demon') dur = Math.max(R.demonWarnMin, dur * R.demonWarnMult);
      return dur;
    }
    function watchDurationValue() {
      var wa = pacing().watch;
      return Math.min(wa.max, wa.base + wa.perDay * (day - 1));
    }
    function busyDurationValue() {
      var b = pacing().busy;
      return clamp(b.base + rng() * b.spread - b.perDay * (day - 1), b.min, b.max);
    }
    function openingBusyDurationValue() {
      var o = pacing().openingBusy;
      return o.base + rng() * o.spread;
    }
    function fakeOutRoll() {
      if (forcedWillFake !== null) {
        var forced = forcedWillFake;
        forcedWillFake = null;
        return forced;
      }
      var f = pacing().fakeOut;
      return day >= f.fromDay && rng() < f.chance;
    }
    function upgradeCost(key) {
      var lv = upgrades[key];
      if (lv >= UP[key].max) return null;
      return UP[key].prices[lv];
    }
    function bossTValue() {
      return bossDur > 0 ? clamp(bossDur - bossTimer, 0, bossDur) : 0;
    }
    function phaseForView() {
      if (state === 'menu') return 'menu';
      if (state === 'ending') return 'ending';
      if (state === 'summary') return 'summary';
      return 'playing'; // playing or paused
    }

    /* ---- public read APIs ---- */
    function getSnapshot() {
      var costs = { work: upgradeCost('work'), slack: upgradeCost('slack'), warn: upgradeCost('warn') };
      return {
        state: state,
        phase: phaseForView(),
        paused: state === 'paused',
        day: day,
        timeLeft: timeLeft,
        quota: quota,
        progress: progress,
        runCoins: runCoins,
        pendingCoins: pendingCoins,
        greedStacks: greedStacks,
        greedTimer: greedTimer,
        greedMult: greedMultValue(),
        anger: anger,
        enraged: enraged,
        transforming: transforming,
        transformT: transforming ? transformT : 0,
        fakeoutFlash: fakeoutFlash,
        bankedCoins: bankedCoins,
        hearts: hearts,
        bossId: bossId,
        sceneId: sceneId,
        bossState: bossState,
        bossTimer: bossTimer,
        bossDur: bossDur,
        bossT: bossTValue(),
        warnDur: warnDur,
        warnT: bossState === 'warn' ? warnT : 0,
        warnRemaining: bossState === 'warn' ? Math.max(0, bossTimer) : 0,
        willFake: willFake,
        perfectAwarded: perfectAwarded,
        slacking: slacking,
        stunned: stunned,
        stun: stun,
        upgrades: { work: upgrades.work, slack: upgrades.slack, warn: upgrades.warn },
        upgradeCosts: costs,
        workRate: workRateValue(),
        slackRate: slackRateValue(),
        streak: streak,
        bestStreak: bestStreak,
        bestCoinsDay: bestCoinsDay,
        summary: summary ? {
          success: summary.success,
          reason: summary.reason,
          coinsEarned: summary.coinsEarned,
          day: summary.day
        } : null,
        caughtFlash: caughtFlash,
        perfectFlash: perfectFlash,
        shake: shake,
        endingSuccess: endingSuccess,
        endingReason: endingReason
      };
    }

    function getView() {
      return {
        phase: phaseForView(),
        paused: state === 'paused',
        day: day,
        timeLeft: timeLeft,
        quota: quota,
        progress: progress,
        runCoins: runCoins,
        pendingCoins: pendingCoins,
        greedStacks: greedStacks,
        greedMult: greedMultValue(),
        anger: enraged ? (R.angerMax || 100) : (day >= (C.demonFromDay || 11) ? 0 : anger),
        enraged: enraged,
        transforming: transforming,
        transformT: transforming ? transformT : 0,
        fakeoutFlash: fakeoutFlash,
        hearts: hearts,
        bossId: bossId,
        sceneId: sceneId,
        demonFromDay: C.demonFromDay || 11,
        bossState: bossState,
        warnT: bossState === 'warn' ? warnT : 0,
        bossT: bossTValue(),
        bossDur: bossDur,
        slacking: slacking,
        stunned: stunned,
        caughtFlash: caughtFlash,
        perfectFlash: perfectFlash,
        shake: shake
      };
    }

    /* ---- boss state machine & settlement ---- */
    function resetGreed() {
      greedStacks = 0;
      greedTimer = 0;
    }

    function bankPending() {
      var amt = pendingCoins > 0 ? pendingCoins : 0;
      runCoins += amt;
      pendingCoins = 0;
      resetGreed();
      if (amt > 0) emitSfx('bank');
      return amt;
    }

    function finishTransform() {
      transforming = false;
      transformT = 0;
      transformTimer = 0;
      bossState = 'busy';
      var opening = openingBusyDurationValue();
      bossDur = opening;
      bossTimer = opening;
      warnT = 0;
      willFake = false;
      perfectAwarded = false;
    }

    function beginEnrage(force) {
      if (state !== 'playing' || transforming || enraged) return false;
      if (bossId === 'demon') return false;
      if (!force && day >= (C.demonFromDay || 11)) return false;
      // pending coins are banked safely before the transformation; input is locked.
      forceReleaseAll();
      stun = 0;
      stunned = false;
      enraged = true;
      anger = R.angerMax || 100;
      bossId = 'demon';
      bossDef = C.getBoss('demon') || bossDef;
      transforming = true;
      transformT = 0;
      transformTimer = R.demonTransformTime || 1.65;
      bossState = 'busy';
      bossDur = transformTimer;
      bossTimer = transformTimer;
      warnT = 0;
      willFake = false;
      perfectAwarded = false;
      emitSfx('demonIntro');
      return true;
    }

    function enterBossState(next) {
      bossState = next;
      if (next === 'busy') {
        bossDur = busyDurationValue();
        bossTimer = bossDur;
        warnT = 0;
        willFake = false;
      } else if (next === 'warn') {
        warnDur = warnDurationValue();
        bossDur = warnDur;
        bossTimer = bossDur;
        warnT = 0;
        perfectAwarded = false;
        willFake = fakeOutRoll();
        emitSfx('warn');
      } else if (next === 'watch') {
        bossDur = watchDurationValue();
        bossTimer = bossDur;
        warnT = 0;
        willFake = false;
        emitSfx('watch');
      }
    }

    function settleDay(success, reason) {
      var completedDay = day;
      if (success) bankPending();
      else {
        pendingCoins = 0;
        resetGreed();
      }
      var earned = Math.round(runCoins);
      if (success) {
        bankedCoins += earned;
        streak += 1;
        if (streak > bestStreak) bestStreak = streak;
        if (earned > bestCoinsDay) bestCoinsDay = earned;
        day = completedDay + 1;
        summary = { success: true, reason: 'time', coinsEarned: earned, day: completedDay };
      } else {
        streak = 0;
        runCoins = 0;
        summary = { success: false, reason: reason === 'hearts' ? 'hearts' : 'time', coinsEarned: 0, day: completedDay };
      }
      emit({ type: 'save' });
    }

    function beginEnding(success, reason) {
      if (state !== 'playing') return;
      settleDay(success, reason);
      forceReleaseAll();
      state = 'ending';
      endingTimer = R.endingTime;
      endingSuccess = !!success;
      endingReason = success ? 'time' : (reason === 'hearts' ? 'hearts' : 'time');
      emitSfx(success ? 'success' : 'fail');
      emit({ type: 'state', state: 'ending' });
    }

    function enterSummary() {
      if (state === 'summary') return;
      endingTimer = 0;
      state = 'summary';
      forceReleaseAll();
      emit({ type: 'state', state: 'summary' });
    }

    function resetToMenu() {
      state = 'menu';
      forceReleaseAll(true);
      timeLeft = R.daySeconds;
      quota = quotaFor(day);
      progress = 0;
      runCoins = 0;
      hearts = R.maxHearts;
      pendingCoins = 0;
      resetGreed();
      anger = 0;
      enraged = false;
      transforming = false;
      transformT = 0;
      transformTimer = 0;
      forcedWillFake = null;
      fakeoutFlash = 0;
      stun = 0;
      stunned = false;
      bossState = 'busy';
      bossTimer = 0;
      bossDur = 0;
      warnT = 0;
      willFake = false;
      perfectAwarded = false;
      caughtFlash = 0;
      perfectFlash = 0;
      shake = 0;
      endingTimer = 0;
      endingSuccess = false;
      endingReason = '';
      summary = null;
      slacking = false;
      needRelease = false;
      input.pointerId = null;
      input.space = false;
      resolveBoss();
      resolveScene();
    }

    function startDay() {
      endingTimer = 0;
      endingSuccess = false;
      endingReason = '';
      state = 'playing';
      timeLeft = R.daySeconds;
      quota = quotaFor(day);
      progress = 0;
      runCoins = 0;
      hearts = R.maxHearts;
      pendingCoins = 0;
      resetGreed();
      anger = 0;
      enraged = false;
      transforming = false;
      transformT = 0;
      transformTimer = 0;
      forcedWillFake = null;
      fakeoutFlash = 0;
      stun = 0;
      stunned = false;
      caughtFlash = 0;
      perfectFlash = 0;
      shake = 0;
      summary = null;
      slacking = false;
      needRelease = false;
      input.pointerId = null;
      input.space = false;
      coinSfxTimer = 0;
      warnT = 0;
      willFake = false;
      perfectAwarded = false;
      resolveBoss();
      resolveScene();
      rng = deriveRng(seed, day);
      bossState = 'busy';
      var opening = openingBusyDurationValue();
      bossDur = opening;
      bossTimer = opening;
      if (bossId === 'demon') {
        emitSfx(day === (C.demonFromDay || 11) ? 'demonIntro' : 'demonDaily');
      }
      emit({ type: 'save' });
    }

    function pause() {
      if (state !== 'playing') return false;
      forceReleaseAll();
      state = 'paused';
      return true;
    }

    function resume() {
      if (state !== 'paused') return false;
      state = 'playing';
      return true;
    }

    /* ---- input ---- */
    function canPressNow() {
      return state === 'playing' && !stunned && stun <= 0 && !needRelease && !transforming;
    }

    function checkPerfect() {
      if (state !== 'playing') return false;
      if (bossState !== 'warn') return false;
      if (bossTimer > R.perfectWindow + 1e-6) return false;
      if (bossTimer < -1e-6) return false;
      if (perfectAwarded) return false;
      perfectAwarded = true;
      runCoins += R.perfectBonus;
      perfectFlash = 1;
      emitSfx('perfect');
      return true;
    }

    function handleCaught() {
      if (state !== 'playing' || bossState !== 'watch' || !slacking) return false;
      if (stun > 0 || stunned || transforming) return false;
      var lost = pendingCoins;
      slacking = false;
      pendingCoins = 0;
      resetGreed();
      hearts = Math.max(0, hearts - 1);
      stun = R.stunTime;
      stunned = true;
      caughtFlash = 1;
      shake = 14;
      needRelease = true;
      coinSfxTimer = 0;
      emitSfx('caught');
      if (lost > 0) emitSfx('pendingLost');
      if (hearts <= 0) {
        beginEnding(false, 'hearts');
      } else if (day < (C.demonFromDay || 11) && !enraged) {
        anger = Math.min(R.angerMax, anger + R.angerCaughtGain);
        if (anger >= R.angerMax) beginEnrage();
      }
      return true;
    }

    function doRelease(playerInitiated) {
      if (input.pointerId === null && !input.space) needRelease = false;
      var was = slacking;
      slacking = false;
      if (state === 'playing') {
        if (pendingCoins > 0) bankPending();
        else resetGreed();
      }
      if (was && playerInitiated && state === 'playing') checkPerfect();
    }

    function forceReleaseAll(skipBank) {
      if (!skipBank && state === 'playing') {
        if (pendingCoins > 0) bankPending();
        else resetGreed();
      }
      input.pointerId = null;
      input.space = false;
      slacking = false;
      needRelease = false;
    }

    function pointerDown(id) {
      if (state !== 'playing' || transforming) return false;
      if (input.pointerId !== null) return false;
      input.pointerId = id;
      if (canPressNow()) {
        slacking = true;
        if (bossState === 'watch') handleCaught();
      }
      return true;
    }

    function pointerUp(id, isCancel) {
      if (input.pointerId !== id) return false;
      input.pointerId = null;
      if (!input.space) doRelease(!isCancel);
      return true;
    }

    function spaceDown() {
      if (state !== 'playing' || transforming) return false;
      if (input.space) return false;
      input.space = true;
      if (canPressNow()) {
        slacking = true;
        if (bossState === 'watch') handleCaught();
      }
      return true;
    }

    function spaceUp() {
      if (!input.space) return false;
      input.space = false;
      if (input.pointerId === null) doRelease(true);
      return true;
    }

    /* ---- tick ---- */
    function decayFx(dt) {
      if (caughtFlash > 0) caughtFlash = Math.max(0, caughtFlash - dt / 0.6);
      if (perfectFlash > 0) perfectFlash = Math.max(0, perfectFlash - dt / 0.5);
      if (fakeoutFlash > 0) fakeoutFlash = Math.max(0, fakeoutFlash - dt / 0.6);
      if (shake > 0) shake = Math.max(0, shake - (14 / 0.35) * dt);
    }

    function updateAnger(dt) {
      if (day >= (C.demonFromDay || 11) || enraged || transforming) return;
      if (anger >= R.angerMax) {
        beginEnrage();
        return;
      }
      var elapsed = R.daySeconds - timeLeft;
      var planned = quota > 0 ? quota * elapsed / R.daySeconds : 0;
      var deficit = planned - progress;
      if (progress < quota && deficit > quota * R.angerLagThreshold) {
        anger = Math.min(R.angerMax, anger + R.angerLagRate * dt);
      } else if (anger > 0) {
        anger = Math.max(0, anger - R.angerDecayRate * dt);
      }
      if (anger >= R.angerMax && hearts > 0) beginEnrage();
    }

    function updatePlaying(dt) {
      decayFx(dt);

      // 怒气触发的中途变身：时间、老板状态机、资源、眩晕全部冻结，只推进演出
      if (transforming) {
        var transDur = R.demonTransformTime || 1.65;
        transformTimer -= dt;
        transformT = clamp(1 - transformTimer / transDur, 0, 1);
        if (transformTimer <= 0) finishTransform();
        return;
      }

      // stun
      if (stun > 0) {
        stun -= dt;
        if (stun <= 0) {
          stun = 0;
          stunned = false;
          if ((input.pointerId !== null || input.space) && !needRelease && state === 'playing') {
            slacking = true;
          }
        }
      }
      if (stun > 0) slacking = false; // forced busy while stunned

      // boss state machine
      bossTimer -= dt;
      if (bossState === 'warn') {
        warnT = clamp(1 - bossTimer / warnDur, 0, 1);
      }
      if (bossTimer <= 0) {
        if (bossState === 'busy') {
          enterBossState('warn');
        } else if (bossState === 'warn') {
          if (willFake) {
            // 假动作：玩家还按着就拿 +10，继续摸鱼、保留倍率；已松手则没有 +10
            if (slacking) {
              runCoins += R.fakeoutBonus;
              fakeoutFlash = 1;
              emitSfx('fakeoutWin');
            }
            enterBossState('busy');
          } else {
            enterBossState('watch');
          }
        } else if (bossState === 'watch') {
          enterBossState('busy');
        }
      }
      // being on the phone while watched = caught
      var caughtThisTick = false;
      if (slacking && bossState === 'watch') {
        if (handleCaught()) {
          caughtThisTick = true;
          if (state !== 'playing' || transforming) return;
        }
      }

      // resources
      if (slacking) {
        var demonMult = bossId === 'demon' ? R.demonCoinMult : 1;
        pendingCoins += slackRateValue() * greedMultValue() * demonMult * dt;
        greedTimer += dt;
        while (greedTimer >= R.greedStep && greedStacks < R.greedMaxStacks) {
          greedTimer -= R.greedStep;
          greedStacks += 1;
        }
        if (greedStacks >= R.greedMaxStacks) greedTimer = 0;
        coinSfxTimer += dt;
        if (coinSfxTimer >= R.coinSfxInterval) {
          coinSfxTimer -= R.coinSfxInterval;
          emitSfx('coin');
        }
      } else {
        progress = Math.min(quota, progress + workRateValue() * dt);
      }

      // anger rises only when work lags behind the clock, or from catches
      if (!caughtThisTick) updateAnger(dt);
      if (transforming || state !== 'playing') return;

      // clock
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        beginEnding(progress >= quota, 'time');
      }
    }

    function updateEnding(dt) {
      decayFx(dt);
      endingTimer -= dt;
      if (endingTimer <= 0) enterSummary();
    }

    function tick(dt) {
      dt = Number(dt);
      if (!isFinite(dt) || dt < 0) dt = 0;
      if (state === 'playing') updatePlaying(dt);
      else if (state === 'ending') updateEnding(dt);
    }

    /* ---- shop / meta ---- */
    function buyUpgrade(key) {
      if (state !== 'summary') return false;
      var def = UP[key];
      if (!def) return false;
      var lv = upgrades[key];
      if (!(lv < def.max)) return false;
      var price = def.prices[lv];
      if (bankedCoins < price) return false;
      bankedCoins -= price;
      upgrades[key] = lv + 1;
      emit({ type: 'save' });
      return true;
    }

    function resetRunFields(opening) {
      timeLeft = R.daySeconds;
      quota = quotaFor(day);
      progress = 0;
      runCoins = 0;
      hearts = R.maxHearts;
      pendingCoins = 0;
      resetGreed();
      anger = 0;
      enraged = false;
      transforming = false;
      transformT = 0;
      transformTimer = 0;
      forcedWillFake = null;
      fakeoutFlash = 0;
      stun = 0;
      stunned = false;
      caughtFlash = 0;
      perfectFlash = 0;
      shake = 0;
      summary = null;
      endingSuccess = false;
      endingReason = '';
      slacking = false;
      needRelease = false;
      input.pointerId = null;
      input.space = false;
      coinSfxTimer = 0;
      warnT = 0;
      willFake = false;
      perfectAwarded = false;
      endingTimer = 0;
      rng = deriveRng(seed, day);
      bossState = 'busy';
      bossDur = opening ? openingBusyDurationValue() : busyDurationValue();
      bossTimer = bossDur;
    }

    function resetMeta() {
      day = 1;
      bankedCoins = 0;
      upgrades = { work: 0, slack: 0, warn: 0 };
      streak = 0;
      bestStreak = 0;
      bestCoinsDay = 0;
      summary = null;
      endingSuccess = false;
      endingReason = '';
      resetToMenu();
    }

    function setSeed(n) {
      var v = Number(n);
      if (!isFinite(v)) return false;
      seed = v >>> 0;
      rng = deriveRng(seed, day);
      return true;
    }

    /* ---- debug API (mirrors original controller debug semantics) ---- */
    var debug = {
      setBoss: function (next) {
        if (next !== 'busy' && next !== 'warn' && next !== 'watch') return false;
        if (state !== 'playing' && state !== 'paused') return false;
        if (next === 'busy') {
          bossState = 'busy';
          bossDur = busyDurationValue();
          bossTimer = bossDur;
          warnT = 0;
          willFake = false;
        } else if (next === 'warn') {
          bossState = 'warn';
          warnDur = warnDurationValue();
          bossDur = warnDur;
          bossTimer = bossDur;
          warnT = 0;
          perfectAwarded = false;
          willFake = fakeOutRoll();
          emitSfx('warn');
        } else {
          bossState = 'watch';
          bossDur = watchDurationValue();
          bossTimer = bossDur;
          warnT = 0;
          willFake = false;
          emitSfx('watch');
          if (slacking && state === 'playing') handleCaught();
        }
        return true;
      },
      setTimeLeft: function (sec) {
        var v = Number(sec);
        timeLeft = isFinite(v) ? Math.max(0, v) : 0;
      },
      setProgress: function (n) {
        var v = Number(n);
        progress = isFinite(v) ? clamp(v, 0, quota) : 0;
      },
      setHearts: function (n) {
        var v = Number(n);
        hearts = isFinite(v) ? clamp(Math.floor(v), 0, R.maxHearts) : R.maxHearts;
      },
      setRunCoins: function (n) {
        var v = Number(n);
        runCoins = isFinite(v) ? Math.max(0, v) : 0;
      },
      setPending: function (n) {
        var v = Number(n);
        pendingCoins = isFinite(v) ? Math.max(0, v) : 0;
      },
      setGreedStacks: function (n) {
        var v = Number(n);
        greedStacks = isFinite(v) ? clamp(Math.floor(v), 0, R.greedMaxStacks) : 0;
        greedTimer = 0;
      },
      setAnger: function (n) {
        var v = Number(n);
        anger = isFinite(v) ? clamp(v, 0, R.angerMax) : 0;
      },
      forceEnrage: function () {
        return beginEnrage(true);
      },
      setWillFake: function (v) {
        forcedWillFake = !!v;
        return true;
      },
      addBankedCoins: function (n) {
        var v = Number(n);
        if (!isFinite(v)) return false;
        bankedCoins = Math.max(0, bankedCoins + v);
        emit({ type: 'save' });
        return true;
      },
      setSlacking: function (v) {
        var want = !!v;
        if (want) {
          if (!canPressNow()) return false;
          slacking = true;
          if (bossState === 'watch') handleCaught();
        } else {
          input.pointerId = null;
          input.space = false;
          needRelease = false;
          if (slacking) doRelease(true);
        }
        return true;
      },
      setDay: function (n) {
        var d = readInt(n, day, 1, 99999);
        day = d;
        if (state === 'summary' || state === 'ending') {
          enraged = false;
          anger = 0;
          resetToMenu();
          return true;
        }
        enraged = false;
        anger = 0;
        resolveBoss();
        resolveScene();
        resetRunFields(state === 'playing' || state === 'paused');
        return true;
      },
      forceEndDay: function () {
        if (state === 'paused') state = 'playing';
        if (state !== 'playing') return false;
        beginEnding(progress >= quota, 'time');
        return true;
      },
      winDay: function () {
        if (state === 'ending') { enterSummary(); return true; }
        if (state !== 'playing' && state !== 'paused') return false;
        settleDay(true, 'time');
        forceReleaseAll();
        endingTimer = 0;
        state = 'summary';
        endingSuccess = true;
        endingReason = 'time';
        emitSfx('success');
        emit({ type: 'state', state: 'summary' });
        return true;
      },
      loseDay: function (reason) {
        if (state === 'ending') { enterSummary(); return true; }
        if (state !== 'playing' && state !== 'paused') return false;
        var r = reason === 'hearts' ? 'hearts' : 'time';
        settleDay(false, r);
        forceReleaseAll();
        endingTimer = 0;
        state = 'summary';
        endingSuccess = false;
        endingReason = r;
        emitSfx('fail');
        emit({ type: 'state', state: 'summary' });
        return true;
      },
      clearPendingTimers: function () {
        if (state === 'ending' || endingTimer > 0) {
          endingTimer = 0;
          if (state === 'ending') enterSummary();
        }
      },
      randomizeSeed: function (n) {
        var v = Number(n);
        if (!isFinite(v)) return false;
        seed = v >>> 0;
        rng = deriveRng(seed, day);
        return true;
      }
    };

    /* ---- init (constructor starts in menu, like original) ---- */
    resolveBoss();
    resolveScene();
    quota = quotaFor(day);
    rng = deriveRng(seed, day);

    return {
      getSnapshot: getSnapshot,
      getView: getView,
      resetToMenu: resetToMenu,
      startDay: startDay,
      pause: pause,
      resume: resume,
      tick: tick,
      pointerDown: pointerDown,
      pointerUp: pointerUp,
      spaceDown: spaceDown,
      spaceUp: spaceUp,
      forceReleaseAll: forceReleaseAll,
      buyUpgrade: buyUpgrade,
      resetMeta: resetMeta,
      setSeed: setSeed,
      debug: debug
    };
  }

  var api = {
    version: VERSION,
    createEngine: createEngine,
    deriveRng: deriveRng,
    mulberry32: mulberry32
  };

  root.MoyuLogic = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
