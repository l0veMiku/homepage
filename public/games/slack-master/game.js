/* 《摸鱼大师》 / Slack Master — controller: UI, audio, storage, input, canvas loop */
(function () {
  'use strict';

  var content = window.MoyuContent;
  var logicLib = window.MoyuLogic;
  var VERSION = '0.4.0';
  var SAVE_KEY = 'moyu_master_save_v1';
  var LOGICAL_W = 720;
  var LOGICAL_H = 1280;
  var RULES = content.rules;
  var UPGRADES = content.upgrades;
  var UPGRADE_KEYS = ['work', 'slack', 'warn'];

  /* ------------------------------------------------------------------ */
  /* i18n                                                                */
  /* ------------------------------------------------------------------ */
  var I18N = {
    zh: {
      titleMain: '摸鱼大师',
      titleSub: 'SLACK MASTER',
      tagline: '按住摸鱼 · 松开装忙',
      start: '开始摸鱼',
      howto: '玩法说明',
      reset: '重置存档',
      resetConfirm: '再次点击确认重置',
      dayFmt: 'DAY {n}',
      bestFmt: '最佳连续 {n} 天 · {title}',
      soundOn: '音效：开',
      soundOff: '音效：关',
      pause: '暂停',
      paused: '已暂停',
      resume: '继续',
      backMenu: '回到菜单',
      hint: '按住摸鱼 · 松开装忙',
      progress: '进度',
      sec: 's',
      tutTitle: '玩法说明',
      tut1t: '按住 = 摸鱼',
      tut1d: '按住屏幕或空格，金币哗哗涨',
      tut2t: '松开 = 装忙',
      tut2d: '松开立刻敲键盘，工作进度上涨',
      tut3t: '盯梢前松手',
      tut3d: '看到“?”后，最后 {w}松手 +5 金币；老板正对你时别摸鱼，被看到才会冒 !',
      tut3dNum: '0.15 秒',
      tutStart: '开始摸鱼',
      tutGot: '知道了',
      endingWin: '下班成功！',
      endingHearts: '被老板抓包！',
      endingTime: '配额没做完…',
      sumWin: '下班成功！',
      sumWinSub: '第 {n} 天通过',
      sumFail: '摸鱼失败',
      sumFailSub: '第 {n} 天 · 差一点',
      reasonLabel: '失败原因',
      reasonTime: '配额没做完',
      reasonHearts: '被老板抓包',
      todayCoins: '今日金币',
      banked: '总金币',
      streakFmt: '最高连续 {n} 天 · 称号「{title}」',
      upg_work: '工作速度',
      upg_slack: '摸鱼收益',
      upg_warn: '预警直觉',
      levelFmt: '等级 {lv} / {max}',
      upgradeBtn: '升级',
      max: 'MAX',
      needFmt: '还差 {n}',
      warnPrefix: '预警',
      nextDayBtn: '开始第 {n} 天',
      retryBtn: '重试第 {n} 天',
      share: '分享成绩',
      copied: '已复制 ✓',
      titleIntern: '实习生',
      titleApprentice: '摸鱼学徒',
      titlePantry: '茶水间战神',
      titleKing: '带薪摸鱼王',
      titleMaster: '摸鱼大师'
    },
    en: {
      titleMain: 'Slack Master',
      titleSub: '摸鱼大师',
      tagline: 'Hold to slack. Release to work.',
      start: 'Start',
      howto: 'How to Play',
      reset: 'Reset Save',
      resetConfirm: 'Click again to confirm',
      dayFmt: 'DAY {n}',
      bestFmt: 'Best streak {n} · {title}',
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      pause: 'Pause',
      paused: 'Paused',
      resume: 'Resume',
      backMenu: 'Main Menu',
      hint: 'Hold to slack · release to work',
      progress: 'Work',
      sec: 's',
      tutTitle: 'How to Play',
      tut1t: 'Hold = Slack',
      tut1d: 'Hold anywhere or press Space to earn coins.',
      tut2t: 'Release = Work',
      tut2d: 'Release to type — work progress goes up.',
      tut3t: 'Let go before the boss turns',
      tut3d: 'Release in the last {w} after "?" for +5. Keep working while he stares — the "!" only pops when he catches you.',
      tut3dNum: '0.15s',
      tutStart: 'Start Slacking',
      tutGot: 'Got it',
      endingWin: 'Clocked Out!',
      endingHearts: 'Caught by the Boss!',
      endingTime: 'Quota Not Met…',
      sumWin: 'Clocked Out!',
      sumWinSub: 'Day {n} Cleared',
      sumFail: 'Day Failed',
      sumFailSub: 'Day {n} · So close',
      reasonLabel: 'Reason',
      reasonTime: 'Quota not met',
      reasonHearts: 'Caught by the boss',
      todayCoins: "Today's Coins",
      banked: 'Banked Coins',
      streakFmt: 'Best streak {n} days · {title}',
      upg_work: 'Work Speed',
      upg_slack: 'Slack Income',
      upg_warn: 'Warning Sense',
      levelFmt: 'Lv {lv} / {max}',
      upgradeBtn: 'Upgrade',
      max: 'MAX',
      needFmt: 'Need {n}',
      warnPrefix: 'Warn',
      nextDayBtn: 'Start Day {n}',
      retryBtn: 'Retry Day {n}',
      share: 'Share',
      copied: 'Copied ✓',
      titleIntern: 'Intern',
      titleApprentice: 'Slack Apprentice',
      titlePantry: 'Pantry Legend',
      titleKing: 'Paid Break King',
      titleMaster: 'Slack Master'
    }
  };

  function t(key, vars) {
    var tbl = I18N[lang] || I18N.zh;
    var s = tbl[key] !== undefined ? tbl[key] : (I18N.zh[key] !== undefined ? I18N.zh[key] : key);
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] !== undefined ? vars[k] : m;
      });
    }
    return s;
  }

  function titleKey(best) {
    var order = content.titles && content.titles.order ? content.titles.order : [];
    for (var i = 0; i < order.length; i++) {
      if (best >= order[i].min) return order[i].key;
    }
    return 'titleIntern';
  }
  function getTitle(best, language) {
    var tbl = I18N[language] || I18N.zh;
    return tbl[titleKey(best)];
  }

  /* ------------------------------------------------------------------ */
  /* DOM refs                                                            */
  /* ------------------------------------------------------------------ */
  function $(id) { return document.getElementById(id); }
  var el = {
    app: $('app'),
    stage: $('stage'),
    canvas: $('game'),
    hud: $('hud'),
    hudDay: $('hud-day'),
    pauseBtn: $('pause-btn'),
    timeBar: document.querySelector('.time-bar'),
    hudTimeFill: $('hud-time-fill'),
    hudTime: $('hud-time'),
    hudTimeLabel: $('hud-time-label'),
    hudProgressLabel: $('hud-progress-label'),
    hudProgress: $('hud-progress'),
    hudProgressFill: $('hud-progress-fill'),
    hudHearts: $('hud-hearts'),
    hudCoins: $('hud-coins'),
    hint: $('hint'),
    hintText: $('hint-text'),
    endingOverlay: $('ending-overlay'),
    endingText: $('ending-text'),
    menu: $('menu'),
    langBtn: $('lang-btn'),
    soundBtn: $('sound-btn'),
    menuTitle: $('menu-title'),
    menuSubtitle: $('menu-subtitle'),
    menuTagline: $('menu-tagline'),
    menuDay: $('menu-day'),
    menuBest: $('menu-best'),
    startBtn: $('start-btn'),
    howtoBtn: $('howto-btn'),
    resetBtn: $('reset-btn'),
    pauseOverlay: $('pause-overlay'),
    pauseTitle: $('pause-title'),
    resumeBtn: $('resume-btn'),
    pauseMenuBtn: $('pause-menu-btn'),
    soundBtnPause: $('sound-btn-pause'),
    tutorialOverlay: $('tutorial-overlay'),
    tutorialTitle: $('tutorial-title'),
    tut: {
      1: { title: $('tut-1-title'), desc: $('tut-1-desc') },
      2: { title: $('tut-2-title'), desc: $('tut-2-desc') },
      3: { title: $('tut-3-title'), desc: $('tut-3-desc') }
    },
    tutorialNext: $('tutorial-next'),
    summary: $('summary'),
    summaryTitle: $('summary-title'),
    summarySub: $('summary-sub'),
    summaryReason: $('summary-reason'),
    summaryCoinsLabel: $('summary-coins-label'),
    summaryCoins: $('summary-coins'),
    summaryBankLabel: $('summary-bank-label'),
    summaryBank: $('summary-bank'),
    summaryStreak: $('summary-streak'),
    nextDayBtn: $('next-day-btn'),
    retryBtn: $('retry-btn'),
    shareBtn: $('share-btn'),
    cards: {}
  };
  UPGRADE_KEYS.forEach(function (key) {
    el.cards[key] = {
      name: $('upg-' + key + '-name'),
      lv: $('upg-' + key + '-lv'),
      effect: $('upg-' + key + '-effect'),
      need: $('upg-' + key + '-need'),
      btn: $('upgrade-' + key)
    };
  });
  el.heartEls = Array.prototype.slice.call(el.hudHearts.querySelectorAll('.heart'));

  var ctx = el.canvas.getContext('2d');

  /* ------------------------------------------------------------------ */
  /* URL params, seed, prefs                                             */
  /* ------------------------------------------------------------------ */
  var params = new URLSearchParams(location.search);
  var paramLang = params.get('lang');
  var paramSeedRaw = params.get('seed');
  var doReset = params.get('reset') === '1';
  var DEBUG_AUDIO = params.get('debugAudio') === '1';
  var seed = (paramSeedRaw !== null && paramSeedRaw !== '' && isFinite(Number(paramSeedRaw)))
    ? (Number(paramSeedRaw) >>> 0)
    : (Date.now() >>> 0);

  var lang = 'zh';
  var sound = true;
  var tutorialSeen = false;
  var tutorialOpen = false;
  var tutorialMode = 'first';

  var resetArmed = false;
  var resetTimer = null;
  var shareTimer = null;

  var hintHighlitOnce = false;
  var hintHighlightUntil = 0;

  var lastFrame = performance.now();
  var startTime = performance.now();
  var dpr = 1;
  var artErrorLogged = false;
  var fallbackErrorLogged = false;

  var engine = null;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function detectLang() {
    try {
      return (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    } catch (e) { return 'zh'; }
  }

  function defaultSave() {
    return {
      version: 1,
      day: 1,
      bankedCoins: 0,
      upgrades: { work: 0, slack: 0, warn: 0 },
      streak: 0,
      bestStreak: 0,
      bestCoinsDay: 0,
      lang: detectLang(),
      sound: true,
      tutorialSeen: false
    };
  }

  function cleanupResetParam() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('reset');
      history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
    } catch (e) { /* ignore */ }
  }

  function initPrefsAndSaved() {
    var defaults = defaultSave();
    var parsed = null;
    if (doReset) {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
      cleanupResetParam();
    } else {
      var raw = null;
      try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
      if (raw) {
        try {
          var p = JSON.parse(raw);
          if (p && typeof p === 'object') parsed = p;
        } catch (e2) { parsed = null; }
      }
    }
    if (parsed) {
      lang = (parsed.lang === 'zh' || parsed.lang === 'en') ? parsed.lang : defaults.lang;
      sound = typeof parsed.sound === 'boolean' ? parsed.sound : true;
      tutorialSeen = typeof parsed.tutorialSeen === 'boolean' ? parsed.tutorialSeen : false;
    } else if (doReset) {
      // matches original: ?reset=1 clears prefs too, leaving hardcoded zh default unless ?lang= is given
      lang = 'zh';
      sound = true;
      tutorialSeen = false;
    } else {
      lang = defaults.lang;
      sound = true;
      tutorialSeen = false;
    }
    if (paramLang === 'zh' || paramLang === 'en') lang = paramLang;
    if (paramSeedRaw !== null && paramSeedRaw !== '' && isFinite(Number(paramSeedRaw))) {
      seed = Number(paramSeedRaw) >>> 0;
    }
    if (!parsed) return null;
    return {
      day: parsed.day,
      bankedCoins: parsed.bankedCoins,
      upgrades: parsed.upgrades,
      streak: parsed.streak,
      bestStreak: parsed.bestStreak,
      bestCoinsDay: parsed.bestCoinsDay
    };
  }

  function saveGame() {
    var st = engine.getSnapshot();
    var data = {
      version: 1,
      day: st.day,
      bankedCoins: st.bankedCoins,
      upgrades: { work: st.upgrades.work, slack: st.upgrades.slack, warn: st.upgrades.warn },
      streak: st.streak,
      bestStreak: st.bestStreak,
      bestCoinsDay: st.bestCoinsDay,
      lang: lang,
      sound: sound,
      tutorialSeen: tutorialSeen
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ */
  /* Audio (WebAudio synth, no files)                                    */
  /* ------------------------------------------------------------------ */
  var audioState = { ctx: null, noiseBuf: null, lastCoinAt: 0 };

  function ensureAudio() {
    if (audioState.ctx) {
      try {
        if (audioState.ctx.state === 'suspended') audioState.ctx.resume();
      } catch (e) { /* ignore */ }
      return audioState.ctx;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioState.ctx = new AC();
      try { if (audioState.ctx.state === 'suspended') audioState.ctx.resume(); } catch (e2) { /* ignore */ }
    } catch (e) {
      audioState.ctx = null;
    }
    return audioState.ctx;
  }

  function tone(c, type, f0, f1, dur, start, vol, delay) {
    var t0 = start + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, f0), t0);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.012, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noiseBurst(c, dur, start, vol, delay) {
    if (!audioState.noiseBuf) {
      var len = Math.max(1, Math.floor(c.sampleRate * 0.5));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      var s = 0x1234567;
      for (var i = 0; i < len; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        data[i] = (s / 4294967296) * 2 - 1;
      }
      audioState.noiseBuf = buf;
    }
    var t0 = start + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = audioState.noiseBuf;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // 恶魔变身（Day 11）：蓄力 + 心跳 + 雷电 + 爆裂落地 + 恶魔低笑 + 低音重音（约 1.85s）
  function demonIntroSfx(c, now) {
    tone(c, 'sine', 46, 32, 0.62, now, 0.22);
    tone(c, 'sine', 60, 36, 0.86, now, 0.13, 0.04);
    tone(c, 'sawtooth', 64, 150, 0.5, now, 0.09, 0.12);
    tone(c, 'sawtooth', 128, 420, 0.42, now, 0.055, 0.28);
    tone(c, 'square', 220, 880, 0.34, now, 0.04, 0.42);
    // 心跳
    tone(c, 'sine', 74, 42, 0.17, now, 0.18, 0.22);
    tone(c, 'sine', 68, 40, 0.16, now, 0.16, 0.5);
    // 闪电劈落
    noiseBurst(c, 0.26, now, 0.17, 0.44);
    tone(c, 'sawtooth', 190, 45, 0.26, now, 0.18, 0.44);
    noiseBurst(c, 0.22, now, 0.15, 0.62);
    tone(c, 'square', 330, 70, 0.2, now, 0.11, 0.62);
    // 爆裂变身（对齐 art 的 TRANSFORM_SWITCH = 0.80s）
    noiseBurst(c, 0.46, now, 0.23, 0.8);
    tone(c, 'sine', 150, 28, 0.55, now, 0.32, 0.8);
    tone(c, 'sawtooth', 240, 52, 0.34, now, 0.12, 0.8);
    tone(c, 'triangle', 1568, 1568, 0.1, now, 0.1, 0.86);
    tone(c, 'triangle', 2093, 2093, 0.2, now, 0.09, 0.95);
    noiseBurst(c, 0.55, now, 0.06, 0.98);
    // 恶魔低笑（6 音节）
    var seq = [[440, 350, 0.13], [392, 304, 0.12], [470, 372, 0.13], [355, 276, 0.12], [512, 392, 0.15], [300, 150, 0.22]];
    var dly = 1.14;
    var i;
    for (i = 0; i < seq.length; i++) {
      tone(c, 'sawtooth', seq[i][0], seq[i][1], seq[i][2], now, 0.11, dly);
      tone(c, 'square', seq[i][0] * 0.5, seq[i][1] * 0.5, seq[i][2], now, 0.04, dly);
      dly += seq[i][2] * 0.84;
    }
    tone(c, 'sawtooth', 110, 66, 0.66, now, 0.075, 1.12);
    // 低音号角式重音
    tone(c, 'triangle', 146.83, 146.83, 0.18, now, 0.13, 1.28);
    tone(c, 'triangle', 220, 220, 0.18, now, 0.11, 1.28);
    tone(c, 'triangle', 130.81, 130.81, 0.24, now, 0.14, 1.46);
    tone(c, 'triangle', 196, 196, 0.24, now, 0.12, 1.46);
  }

  // 恶魔日常登场（Day 12+）：短促地狱风声 + 落地 + 4 音节坏笑（约 1.15s）
  function demonDailySfx(c, now) {
    noiseBurst(c, 0.26, now, 0.13);
    tone(c, 'sawtooth', 78, 220, 0.3, now, 0.13);
    tone(c, 'sine', 110, 64, 0.25, now, 0.12, 0.04);
    noiseBurst(c, 0.3, now, 0.17, 0.25);
    tone(c, 'sine', 96, 34, 0.4, now, 0.25, 0.25);
    tone(c, 'sawtooth', 180, 50, 0.24, now, 0.1, 0.25);
    tone(c, 'triangle', 1318, 1318, 0.1, now, 0.085, 0.33);
    tone(c, 'triangle', 1760, 1760, 0.14, now, 0.07, 0.41);
    var seq = [[430, 344, 0.1], [382, 300, 0.1], [466, 362, 0.1], [310, 168, 0.18]];
    var dly = 0.56;
    for (var i = 0; i < seq.length; i++) {
      tone(c, 'sawtooth', seq[i][0], seq[i][1], seq[i][2], now, 0.1, dly);
      tone(c, 'square', seq[i][0] * 0.5, seq[i][1] * 0.5, seq[i][2], now, 0.035, dly);
      dly += seq[i][2] * 0.85;
    }
  }

  function playSfx(name) {
    if (!sound) return;
    var perfNow = (window.performance && performance.now) ? performance.now() : Date.now();
    if (name === 'coin') {
      if (perfNow - audioState.lastCoinAt < RULES.coinSfxInterval * 1000 - 5) return;
      audioState.lastCoinAt = perfNow;
    }
    if (DEBUG_AUDIO) {
      try { console.log('[sfx] ' + name); } catch (e) { /* ignore */ }
    }
    var c = audioState.ctx;
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      var now = c.currentTime;
      switch (name) {
        case 'click':
          tone(c, 'square', 1100, 900, 0.055, now, 0.11);
          break;
        case 'coin':
          tone(c, 'triangle', 880, 1320, 0.045, now, 0.12);
          break;
        case 'warn':
          noiseBurst(c, 0.12, now, 0.07);
          tone(c, 'sawtooth', 120, 300, 0.12, now, 0.1);
          break;
        case 'watch':
          tone(c, 'sine', 82, 74, 0.18, now, 0.24);
          tone(c, 'sine', 82, 74, 0.18, now, 0.18, 0.22);
          break;
        case 'perfect':
          tone(c, 'sine', 988, 988, 0.09, now, 0.17);
          tone(c, 'sine', 1318, 1318, 0.16, now, 0.17, 0.09);
          break;
        case 'caught':
          tone(c, 'sawtooth', 220, 70, 0.35, now, 0.22);
          noiseBurst(c, 0.13, now, 0.14);
          break;
        case 'success':
          tone(c, 'triangle', 523.25, 523.25, 0.14, now, 0.16);
          tone(c, 'triangle', 659.25, 659.25, 0.14, now, 0.16, 0.11);
          tone(c, 'triangle', 783.99, 783.99, 0.2, now, 0.17, 0.22);
          break;
        case 'fail':
          tone(c, 'sawtooth', 392, 392, 0.18, now, 0.13);
          tone(c, 'sawtooth', 261.63, 240, 0.24, now, 0.13, 0.18);
          break;
        case 'upgrade':
          tone(c, 'square', 784, 784, 0.09, now, 0.11);
          tone(c, 'square', 1174.66, 1174.66, 0.14, now, 0.11, 0.09);
          break;
        case 'demonIntro':
          demonIntroSfx(c, now);
          break;
        case 'demonDaily':
          demonDailySfx(c, now);
          break;
        default:
          break;
      }
    } catch (e) { /* silent fail */ }
  }

  function onEngineEvent(ev) {
    if (!ev) return;
    if (ev.type === 'sfx') {
      playSfx(ev.name);
    } else if (ev.type === 'save') {
      saveGame();
    } else if (ev.type === 'state') {
      onStateChange();
    }
  }

  /* ------------------------------------------------------------------ */
  /* UI rendering (all gameplay reads via engine.getSnapshot())          */
  /* ------------------------------------------------------------------ */
  function soundSvgOn() {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.2v5.6h4.1L13.5 19V5L8.1 9.2H4z" fill="currentColor"/><path d="M16.2 8.6a5 5 0 0 1 0 6.8M18.8 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  }
  function soundSvgOff() {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.2v5.6h4.1L13.5 19V5L8.1 9.2H4z" fill="currentColor"/><path d="M16.4 9.4l5 5.2m0-5.2l-5 5.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  }

  function renderMenu() {
    var st = engine.getSnapshot();
    el.menuTitle.textContent = t('titleMain');
    el.menuSubtitle.textContent = t('titleSub');
    el.menuTagline.textContent = t('tagline');
    el.startBtn.textContent = t('start');
    el.howtoBtn.textContent = t('howto');
    el.langBtn.textContent = lang === 'zh' ? 'EN' : '中文';
    el.langBtn.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
    el.soundBtn.innerHTML = sound ? soundSvgOn() : soundSvgOff();
    el.soundBtn.setAttribute('aria-label', sound ? t('soundOn') : t('soundOff'));
    el.menuDay.textContent = t('dayFmt', { n: st.day });
    el.menuBest.textContent = t('bestFmt', { n: st.bestStreak, title: getTitle(st.bestStreak, lang) });
    el.resetBtn.textContent = resetArmed ? t('resetConfirm') : t('reset');
    el.resetBtn.classList.toggle('confirming', resetArmed);
    document.title = lang === 'zh' ? '摸鱼大师 / Slack Master' : 'Slack Master — Hold to Slack, Don\'t Get Caught';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }

  function renderPause() {
    el.pauseTitle.textContent = t('paused');
    el.resumeBtn.textContent = t('resume');
    el.pauseMenuBtn.textContent = t('backMenu');
    el.soundBtnPause.innerHTML = '<span class="btn-ico">' + (sound ? soundSvgOn() : soundSvgOff()) + '</span>' + (sound ? t('soundOn') : t('soundOff'));
  }

  function renderHudLabels() {
    el.hudProgressLabel.textContent = t('progress');
    el.hudTimeLabel.textContent = t('sec');
    el.hintText.textContent = t('hint');
    el.pauseBtn.setAttribute('aria-label', t('pause'));
  }

  function renderTutorial() {
    el.tutorialTitle.textContent = t('tutTitle');
    el.tut[1].title.textContent = t('tut1t');
    el.tut[1].desc.textContent = t('tut1d');
    el.tut[2].title.textContent = t('tut2t');
    el.tut[2].desc.textContent = t('tut2d');
    el.tut[3].title.textContent = t('tut3t');
    el.tut[3].desc.innerHTML = t('tut3d', { w: '<b class="gold-num">' + t('tut3dNum') + '</b>' });
    el.tutorialNext.textContent = tutorialMode === 'first' ? t('tutStart') : t('tutGot');
  }

  function upgradeEffectText(key, st) {
    var lv = st.upgrades[key];
    var max = UPGRADES[key].max;
    if (key === 'work') {
      var curW = st.workRate.toFixed(1);
      if (lv >= max) return curW + '/s';
      var nextW = (RULES.workRate * (1 + RULES.workPerLevel * (lv + 1))).toFixed(1);
      return curW + '/s → ' + nextW + '/s';
    }
    if (key === 'slack') {
      var curS = st.slackRate.toFixed(1);
      if (lv >= max) return curS + '/s';
      var nextS = (RULES.slackRate * (1 + RULES.slackPerLevel * (lv + 1))).toFixed(1);
      return curS + '/s → ' + nextS + '/s';
    }
    var curR = (RULES.warnPerLevel * lv).toFixed(1);
    if (lv >= max) return t('warnPrefix') + ' +' + curR + 's';
    var nextR = (RULES.warnPerLevel * (lv + 1)).toFixed(1);
    return t('warnPrefix') + ' +' + curR + 's → +' + nextR + 's';
  }

  function renderUpgradeCards(st) {
    UPGRADE_KEYS.forEach(function (key) {
      var card = el.cards[key];
      var lv = st.upgrades[key];
      var max = UPGRADES[key].max;
      card.name.textContent = t('upg_' + key);
      card.lv.textContent = t('levelFmt', { lv: lv, max: max });
      card.effect.textContent = upgradeEffectText(key, st);
      if (lv >= max) {
        card.btn.textContent = t('max');
        card.btn.disabled = true;
        card.need.textContent = '';
      } else {
        var price = UPGRADES[key].prices[lv];
        card.btn.innerHTML = t('upgradeBtn') + ' · ' + price + '<span class="coin-dot coin-dot-sm" aria-hidden="true"></span>';
        var can = st.bankedCoins >= price;
        card.btn.disabled = !can;
        card.need.textContent = can ? '' : t('needFmt', { n: Math.ceil(price - st.bankedCoins) });
      }
    });
  }

  function renderSummary(snapshot) {
    var st = snapshot || engine.getSnapshot();
    var s = st.summary;
    if (!s) return;
    el.summary.classList.toggle('is-fail', !s.success);
    el.summaryTitle.textContent = s.success ? t('sumWin') : t('sumFail');
    el.summarySub.textContent = s.success
      ? t('sumWinSub', { n: s.day })
      : t('sumFailSub', { n: s.day });
    if (s.success) {
      el.summaryReason.hidden = true;
      el.summaryReason.textContent = '';
    } else {
      el.summaryReason.hidden = false;
      el.summaryReason.textContent = t('reasonLabel') + '：' + t(s.reason === 'hearts' ? 'reasonHearts' : 'reasonTime');
    }
    el.summaryCoinsLabel.textContent = t('todayCoins');
    el.summaryBankLabel.textContent = t('banked');
    el.summaryCoins.textContent = String(s.coinsEarned);
    el.summaryBank.textContent = String(Math.round(st.bankedCoins));
    el.summaryStreak.textContent = t('streakFmt', { n: st.bestStreak, title: getTitle(st.bestStreak, lang) });
    el.nextDayBtn.hidden = !s.success;
    el.retryBtn.hidden = s.success;
    el.nextDayBtn.textContent = t('nextDayBtn', { n: st.day });
    el.retryBtn.textContent = t('retryBtn', { n: st.day });
    el.shareBtn.textContent = t('share');
    if (shareTimer) { clearTimeout(shareTimer); shareTimer = null; }
    renderUpgradeCards(st);
  }

  function endingTextFor(st) {
    if (st.endingSuccess) return t('endingWin');
    return st.endingReason === 'hearts' ? t('endingHearts') : t('endingTime');
  }

  function renderChrome() {
    renderMenu();
    renderPause();
    renderHudLabels();
    renderTutorial();
    var st = engine.getSnapshot();
    if (st.state === 'summary' && st.summary) renderSummary(st);
    if (st.state === 'ending') {
      el.endingText.textContent = endingTextFor(st);
      el.endingText.classList.toggle('bad', !st.endingSuccess);
    }
  }

  function syncVisibility() {
    var st = engine.getSnapshot();
    var state = st.state;
    var inRun = state === 'playing' || state === 'paused' || state === 'ending';
    el.menu.hidden = !(state === 'menu' && !tutorialOpen);
    el.hud.hidden = !inRun;
    el.hint.hidden = !inRun;
    el.pauseOverlay.hidden = state !== 'paused';
    el.endingOverlay.hidden = state !== 'ending';
    el.summary.hidden = state !== 'summary';
    el.tutorialOverlay.hidden = !tutorialOpen;
    if (state === 'ending') {
      el.endingText.textContent = endingTextFor(st);
      el.endingText.classList.toggle('bad', !st.endingSuccess);
    }
  }

  function syncAttrs() {
    var st = engine.getSnapshot();
    var sl = st.slacking ? 'true' : 'false';
    var stn = st.stunned ? 'true' : 'false';
    if (el.app.dataset.state !== st.state) el.app.dataset.state = st.state;
    if (el.app.dataset.boss !== st.bossState) el.app.dataset.boss = st.bossState;
    if (el.app.dataset.slacking !== sl) el.app.dataset.slacking = sl;
    if (el.app.dataset.stunned !== stn) el.app.dataset.stunned = stn;
    var inRun = st.state === 'playing' || st.state === 'paused';
    // red danger feedback only while the caught flash is fading
    var danger = inRun && st.caughtFlash > 0.05;
    el.stage.classList.toggle('danger', danger);
    // neutral "being watched" cue (no red) while the boss stares and nothing was caught
    var watched = inRun && st.bossState === 'watch' && st.caughtFlash <= 0.05;
    el.stage.classList.toggle('watched', watched);
  }

  var hudCache = { day: '', time: '', prog: '', coins: '', hearts: -1, timePct: '', progPct: '', hintHL: null };

  function updateHud(force) {
    var hl;
    if (!force && el.hud.hidden && el.hint.hidden) return;
    var s = engine.getSnapshot();
    var dTxt = 'DAY ' + s.day;
    var secs = Math.max(0, Math.ceil(s.timeLeft));
    var tTxt = String(secs);
    var pTxt = Math.floor(s.progress) + ' / ' + s.quota;
    var cTxt = String(Math.round(s.runCoins));
    var timePct = clamp(s.timeLeft / RULES.daySeconds * 100, 0, 100).toFixed(1) + '%';
    var progPct = s.quota > 0 ? clamp(s.progress / s.quota * 100, 0, 100).toFixed(1) + '%' : '0%';
    if (hudCache.day !== dTxt) { hudCache.day = dTxt; el.hudDay.textContent = dTxt; }
    if (hudCache.time !== tTxt) { hudCache.time = tTxt; el.hudTime.textContent = tTxt; }
    if (hudCache.prog !== pTxt) { hudCache.prog = pTxt; el.hudProgress.textContent = pTxt; }
    if (hudCache.coins !== cTxt) { hudCache.coins = cTxt; el.hudCoins.textContent = cTxt; }
    if (hudCache.hearts !== s.hearts) {
      hudCache.hearts = s.hearts;
      for (var hi = 0; hi < el.heartEls.length; hi++) {
        el.heartEls[hi].classList.toggle('full', hi < s.hearts);
      }
      el.hudHearts.setAttribute('aria-label', 'hearts ' + s.hearts + '/' + RULES.maxHearts);
    }
    if (force || hudCache.timePct !== timePct) {
      hudCache.timePct = timePct;
      el.hudTimeFill.style.width = timePct;
      el.timeBar.classList.toggle('low', s.timeLeft <= 10);
    }
    if (force || hudCache.progPct !== progPct) {
      hudCache.progPct = progPct;
      el.hudProgressFill.style.width = progPct;
    }
    hl = s.state === 'playing' && performance.now() < hintHighlightUntil;
    if (hudCache.hintHL !== hl) {
      hudCache.hintHL = hl;
      el.hint.classList.toggle('highlight', hl);
    }
  }

  function onStateChange() {
    renderChrome();
    syncVisibility();
    updateHud(true);
    syncAttrs();
  }

  /* ------------------------------------------------------------------ */
  /* Controller actions                                                  */
  /* ------------------------------------------------------------------ */
  function startDay() {
    tutorialOpen = false;
    lastFrame = performance.now();
    engine.startDay();
    if (!hintHighlitOnce) {
      hintHighlitOnce = true;
      hintHighlightUntil = performance.now() + 3000;
    }
    onStateChange();
  }

  function prepareMenu() {
    tutorialOpen = false;
    engine.resetToMenu();
    onStateChange();
  }

  function pauseGame() {
    if (!engine.pause()) return;
    onStateChange();
  }

  function resumeGame() {
    if (!engine.resume()) return;
    lastFrame = performance.now();
    onStateChange();
  }

  function buyUpgrade(key) {
    if (!engine.buyUpgrade(key)) return;
    playSfx('upgrade');
    renderSummary();
    updateHud(true);
    syncAttrs();
  }

  function shareText() {
    var st = engine.getSnapshot();
    var best = st.bestStreak;
    var bestCoins = st.bestCoinsDay;
    var title = getTitle(best, lang);
    if (lang === 'zh') {
      return '我在《摸鱼大师》连续摸鱼 ' + best + ' 天，最高单日摸走 ' + bestCoins + ' 金币，称号「' + title + '」！你能撑几天？';
    }
    return 'I survived ' + best + ' days in Slack Master, earned ' + bestCoins + ' coins in a single day — rank: ' + title + '. Can you beat me?';
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, ta.value.length); } catch (e) { /* ignore */ }
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  function shareScore() {
    var text = shareText();
    var showCopied = function () {
      el.shareBtn.textContent = t('copied');
      if (shareTimer) clearTimeout(shareTimer);
      shareTimer = setTimeout(function () {
        shareTimer = null;
        el.shareBtn.textContent = t('share');
      }, 1500);
    };
    var fallback = function () {
      if (legacyCopy(text)) showCopied();
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(showCopied, fallback);
      } else {
        fallback();
      }
    } catch (e) {
      fallback();
    }
  }

  function resetSaveKeepPrefs() {
    var keepLang = lang;
    var keepSound = sound;
    tutorialSeen = false;
    tutorialOpen = false;
    lang = keepLang;
    sound = keepSound;
    engine.resetMeta();
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    saveGame();
    onStateChange();
  }

  function handleResetClick() {
    ensureAudio();
    playSfx('click');
    if (!resetArmed) {
      resetArmed = true;
      renderMenu();
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        resetTimer = null;
        resetArmed = false;
        renderMenu();
      }, 3000);
      return;
    }
    resetArmed = false;
    if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
    resetSaveKeepPrefs();
  }

  function toggleLang() {
    lang = lang === 'zh' ? 'en' : 'zh';
    saveGame();
    playSfx('click');
    renderChrome();
    updateHud(true);
    if (tutorialOpen) renderTutorial();
  }

  function toggleSound() {
    sound = !sound;
    saveGame();
    if (sound) playSfx('click');
    renderChrome();
  }

  function openTutorial(mode) {
    tutorialMode = mode;
    tutorialOpen = true;
    renderTutorial();
    syncVisibility();
  }

  function closeTutorial() {
    var wasFirst = tutorialMode === 'first';
    tutorialOpen = false;
    tutorialSeen = true;
    saveGame();
    if (wasFirst) {
      startDay();
    } else {
      onStateChange();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Input events                                                        */
  /* ------------------------------------------------------------------ */
  function onPointerDown(e) {
    ensureAudio();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var target = e.target;
    if (target && target.closest && target.closest('button')) return;
    var accepted = engine.pointerDown(e.pointerId);
    if (!accepted) return;
    e.preventDefault();
    var id = e.pointerId;
    try { el.stage.setPointerCapture(id); } catch (err) { /* ignore */ }
    syncAttrs();
    updateHud(true);
  }

  function endPointer(id, isCancel) {
    var wasActive = engine.pointerUp(id, isCancel);
    if (!wasActive) return;
    try { el.stage.releasePointerCapture(id); } catch (err) { /* ignore */ }
    syncAttrs();
    updateHud(true);
  }

  window.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointerup', function (e) { endPointer(e.pointerId, false); });
  window.addEventListener('pointercancel', function (e) { endPointer(e.pointerId, true); });
  window.addEventListener('pointerleave', function (e) { endPointer(e.pointerId, false); }, true);

  window.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ' && e.key !== 'Spacebar') return;
    e.preventDefault();
    ensureAudio();
    if (e.repeat) return;
    if (engine.spaceDown()) {
      syncAttrs();
      updateHud(true);
    }
  }, { passive: false });

  window.addEventListener('keyup', function (e) {
    if (e.code !== 'Space' && e.key !== ' ' && e.key !== 'Spacebar') return;
    e.preventDefault();
    if (e.repeat) return;
    if (engine.spaceUp()) {
      syncAttrs();
      updateHud(true);
    }
  }, { passive: false });

  window.addEventListener('blur', function () {
    engine.forceReleaseAll();
    syncAttrs();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      engine.forceReleaseAll();
      if (engine.getSnapshot().state === 'playing') {
        pauseGame();
      } else {
        syncAttrs();
      }
    } else {
      lastFrame = performance.now();
    }
  });

  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });

  /* ------------------------------------------------------------------ */
  /* Canvas loop & rendering                                             */
  /* ------------------------------------------------------------------ */
  function drawScene(now, dt) {
    var view = engine.getView();
    view.t = Math.max(0, (now - startTime) / 1000);
    view.dt = dt;
    view.lang = lang;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    var drew = false;
    if (window.MoyuArt && typeof window.MoyuArt.drawScene === 'function') {
      ctx.save();
      try {
        window.MoyuArt.drawScene(ctx, view);
        drew = true;
      } catch (err) {
        if (!artErrorLogged) {
          artErrorLogged = true;
          try { console.warn('MoyuArt.drawScene failed; using fallback renderer.', err); } catch (e) { /* ignore */ }
        }
      }
      try { ctx.restore(); } catch (e2) { /* ignore */ }
    }
    if (!drew) {
      if (window.MoyuFallback && typeof window.MoyuFallback.draw === 'function') {
        try {
          window.MoyuFallback.draw(ctx, view);
        } catch (err3) {
          if (!fallbackErrorLogged) {
            fallbackErrorLogged = true;
            try { console.warn('MoyuFallback.draw failed.', err3); } catch (e3) { /* ignore */ }
          }
        }
      }
    }
  }

  function frame(now) {
    var raw = (now - lastFrame) / 1000;
    lastFrame = now;
    var dt = clamp(isFinite(raw) ? raw : 0, 0, 0.05);
    engine.tick(dt);
    updateHud(false);
    syncAttrs();
    drawScene(now, dt);
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Event wiring                                                        */
  /* ------------------------------------------------------------------ */
  el.startBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    if (!tutorialSeen) openTutorial('first');
    else startDay();
  });
  el.howtoBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    openTutorial('help');
  });
  el.tutorialNext.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    closeTutorial();
  });
  el.pauseBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    pauseGame();
  });
  el.resumeBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    resumeGame();
  });
  el.pauseMenuBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    prepareMenu();
  });
  el.soundBtn.addEventListener('click', function () {
    ensureAudio();
    toggleSound();
  });
  el.soundBtnPause.addEventListener('click', function () {
    ensureAudio();
    toggleSound();
  });
  el.langBtn.addEventListener('click', function () {
    ensureAudio();
    toggleLang();
  });
  el.resetBtn.addEventListener('click', handleResetClick);
  el.nextDayBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    startDay();
  });
  el.retryBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    startDay();
  });
  el.shareBtn.addEventListener('click', function () {
    ensureAudio();
    playSfx('click');
    shareScore();
  });
  UPGRADE_KEYS.forEach(function (key) {
    el.cards[key].btn.addEventListener('click', function () {
      ensureAudio();
      playSfx('click');
      buyUpgrade(key);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Canvas sizing                                                       */
  /* ------------------------------------------------------------------ */
  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.canvas.width = Math.round(LOGICAL_W * dpr);
    el.canvas.height = Math.round(LOGICAL_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);

  /* ------------------------------------------------------------------ */
  /* Debug API shell (GDD §7.5) — forwards to engine.debug               */
  /* ------------------------------------------------------------------ */
  function getState() {
    var s = engine.getSnapshot();
    s.lang = lang;
    s.sound = sound;
    s.tutorialSeen = tutorialSeen;
    s.tutorialOpen = tutorialOpen;
    s.seed = seed;
    s.artLoaded = !!(window.MoyuArt && typeof window.MoyuArt.drawScene === 'function');
    s.contentVersion = content.version;
    s.logicVersion = logicLib.version;
    return s;
  }

  function debugSetBoss(next) {
    engine.debug.setBoss(next);
    syncAttrs();
    updateHud(true);
  }

  function debugSetSlacking(v) {
    engine.debug.setSlacking(v);
    syncAttrs();
    updateHud(true);
  }

  function debugSetDay(n) {
    engine.debug.setDay(n);
    onStateChange();
  }

  function debugAddBankedCoins(n) {
    engine.debug.addBankedCoins(n);
    if (engine.getSnapshot().state === 'summary') renderSummary();
    renderMenu();
    updateHud(true);
  }

  function debugClearPendingTimers() {
    if (shareTimer) { clearTimeout(shareTimer); shareTimer = null; el.shareBtn.textContent = t('share'); }
    if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
    resetArmed = false;
    engine.debug.clearPendingTimers();
    updateHud(true);
    syncAttrs();
  }

  function debugRandomizeSeed(n) {
    var v = Number(n);
    if (!isFinite(v)) return;
    seed = v >>> 0;
    engine.debug.randomizeSeed(v);
  }

  window.__MOYU__ = {
    version: VERSION,
    getState: getState,
    debug: {
      setBoss: debugSetBoss,
      setTimeLeft: function (sec) {
        engine.debug.setTimeLeft(sec);
        updateHud(true);
      },
      setProgress: function (n) {
        engine.debug.setProgress(n);
        updateHud(true);
      },
      setHearts: function (n) {
        engine.debug.setHearts(n);
        updateHud(true);
      },
      setRunCoins: function (n) {
        engine.debug.setRunCoins(n);
        updateHud(true);
      },
      addBankedCoins: debugAddBankedCoins,
      setSlacking: debugSetSlacking,
      setDay: debugSetDay,
      forceEndDay: function () {
        engine.debug.forceEndDay();
      },
      winDay: function () {
        engine.debug.winDay();
      },
      loseDay: function (reason) {
        engine.debug.loseDay(reason);
      },
      clearPendingTimers: debugClearPendingTimers,
      randomizeSeed: debugRandomizeSeed
    }
  };

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */
  var savedGameplay = initPrefsAndSaved();
  engine = logicLib.createEngine({
    content: content,
    seed: seed,
    saved: savedGameplay,
    onEvent: onEngineEvent
  });
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  resizeCanvas();
  onStateChange();
  requestAnimationFrame(frame);
})();
