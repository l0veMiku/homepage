/* 《摸鱼大师》 / Slack Master — controller: UI, audio, storage, input, canvas loop */
(function () {
  'use strict';

  var content = window.MoyuContent;
  var logicLib = window.MoyuLogic;
  var VERSION = '0.5.1';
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
      tagline: '按住摸鱼 · 松手落袋',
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
      tut1d: '金币先进“待入账”，连摸越久越嚣张（最高 ×2）；工作进度暂停',
      tut2t: '松开 = 装忙 + 落袋',
      tut2d: '待入账变成已入账；被老板抓到，待入账全没',
      tut3t: '盯梢前松手 / 赌假动作',
      tut3d: '“?”最后 {w}松手 +5；一直按住撑过假动作 +10；老板真回头看会被抓',
      tut3dNum: '0.15 秒',
      tut4t: '老板怒火',
      tut4d: '工作落后或被抓好怒涨，满 100 当场变成恶魔；恶魔时待入账 ×1.5、预警更短、假动作更多',
      coinsLabel: '已入账',
      pendingLabel: '待入账',
      angerLabel: '老板怒火',
      enragedLabel: '恶魔化',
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
      tagline: 'Hold to slack. Release to bank.',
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
      tut1d: 'Coins wait in Pending. Hold longer to raise greed (up to ×2). Work pauses.',
      tut2t: 'Release = Work + Bank',
      tut2d: 'Pending coins become banked. Get caught and all pending coins are gone.',
      tut3t: 'Let go early / Gamble the fake-out',
      tut3d: 'Release in the last {w} after "?" for +5. Hold through a fake-out for +10 — but a real stare gets you caught.',
      tut3dNum: '0.15s',
      tut4t: 'Boss Anger',
      tut4d: 'Falling behind or getting caught feeds anger. At 100 he turns into a demon: ×1.5 pending, shorter warns, more fake-outs.',
      coinsLabel: 'Banked',
      pendingLabel: 'Pending',
      angerLabel: 'Boss Anger',
      enragedLabel: 'ENRAGED',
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
    hudCoinsLabel: $('hud-coins-label'),
    hudPending: $('hud-pending'),
    hudPendingLabel: $('hud-pending-label'),
    hudPendingWrap: $('hud-pending').parentNode,
    hudGreed: $('hud-greed'),
    hudGreedPips: $('hud-greed-pips'),
    hudAnger: $('hud-anger'),
    hudAngerLabel: $('hud-anger-label'),
    hudAngerPct: $('hud-anger-pct'),
    angerFill: $('anger-fill'),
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
      3: { title: $('tut-3-title'), desc: $('tut-3-desc') },
      4: { title: $('tut-4-title'), desc: $('tut-4-desc') }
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
  var AUDIO_MASTER = 0.82;
  var audioState = {
    ctx: null,
    noiseBuf: null,
    lastCoinAt: -1e9,
    bus: null,
    master: null,
    voices: [],
    coinIdx: 0
  };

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
      var c = new AC();
      var bus = c.createGain();
      bus.gain.value = 0.94;
      var master = c.createGain();
      master.gain.value = sound ? AUDIO_MASTER : 0.0001;
      try {
        var comp = c.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 20;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.2;
        bus.connect(comp);
        comp.connect(master);
      } catch (eComp) {
        bus.connect(master);
      }
      master.connect(c.destination);
      audioState.ctx = c;
      audioState.bus = bus;
      audioState.master = master;
      try { if (c.state === 'suspended') c.resume(); } catch (e2) { /* ignore */ }
    } catch (e) {
      audioState.ctx = null;
      audioState.bus = null;
      audioState.master = null;
    }
    return audioState.ctx;
  }

  function connectOut(c, node, pan) {
    var dest = audioState.bus || c.destination;
    if (typeof pan === 'number' && pan && typeof c.createStereoPanner === 'function') {
      try {
        var p = c.createStereoPanner();
        p.pan.value = clamp(pan, -1, 1);
        node.connect(p);
        p.connect(dest);
        return;
      } catch (ePan) { /* fall through */ }
    }
    node.connect(dest);
  }

  function trackVoice(src) {
    audioState.voices.push(src);
    src.onended = function () {
      var i = audioState.voices.indexOf(src);
      if (i >= 0) audioState.voices.splice(i, 1);
    };
  }

  function stopVoices(at) {
    var list = audioState.voices.slice();
    audioState.voices.length = 0;
    for (var i = 0; i < list.length; i++) {
      try { list[i].stop(at); } catch (e) { /* already stopped */ }
    }
  }

  // 音效总开关：关闭时即时收尾全部正在播放的合成声，避免尾音漏出
  function setAudioEnabled(on) {
    var c = audioState.ctx;
    if (!c || !audioState.master) return;
    var g = audioState.master.gain;
    var now = c.currentTime;
    try {
      g.cancelScheduledValues(now);
      if (on) {
        g.setValueAtTime(AUDIO_MASTER, now);
      } else {
        var cur = g.value;
        g.setValueAtTime(cur > 0.0002 ? cur : AUDIO_MASTER, now);
        g.linearRampToValueAtTime(0.0001, now + 0.025);
        stopVoices(now + 0.035);
      }
    } catch (e) {
      try { g.value = on ? AUDIO_MASTER : 0.0001; } catch (e2) { /* ignore */ }
      if (!on) stopVoices(now);
    }
  }

  function tone(c, type, f0, f1, dur, start, vol, delay, opts) {
    opts = opts || {};
    var t0 = Math.max(0, start + (delay || 0));
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    var freq0 = Math.max(18, f0);
    var freq1 = f1 ? Math.max(18, f1) : freq0;
    osc.frequency.setValueAtTime(freq0, t0);
    if (freq1 !== freq0) {
      if (opts.linear) osc.frequency.linearRampToValueAtTime(freq1, t0 + dur);
      else osc.frequency.exponentialRampToValueAtTime(freq1, t0 + dur);
    }
    if (opts.detune) {
      try { osc.detune.setValueAtTime(opts.detune, t0); } catch (eDetune) { /* ignore */ }
    }
    var peak = Math.max(0.0002, vol);
    var atk = Math.min(opts.attack !== undefined ? opts.attack : 0.012, dur * 0.5);
    if (atk < 0.001) atk = 0.001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    connectOut(c, g, opts.pan);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
    trackVoice(osc);
    return osc;
  }

  function noiseBurst(c, dur, start, vol, delay, opts) {
    opts = opts || {};
    if (!audioState.noiseBuf) {
      var len = Math.max(1, Math.floor(c.sampleRate * 2));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      var s = 0x1234567;
      for (var i = 0; i < len; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        data[i] = (s / 4294967296) * 2 - 1;
      }
      audioState.noiseBuf = buf;
    }
    var t0 = Math.max(0, start + (delay || 0));
    var src = c.createBufferSource();
    src.buffer = audioState.noiseBuf;
    var g = c.createGain();
    var peak = Math.max(0.0002, vol);
    var atk = Math.min(opts.attack !== undefined ? opts.attack : 0.006, dur * 0.5);
    if (atk < 0.001) atk = 0.001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (opts.filter && typeof c.createBiquadFilter === 'function') {
      try {
        var flt = c.createBiquadFilter();
        flt.type = opts.filter;
        flt.frequency.setValueAtTime(Math.max(20, opts.freq || 1200), t0);
        if (opts.sweep) flt.frequency.exponentialRampToValueAtTime(Math.max(20, opts.sweep), t0 + dur);
        flt.Q.value = opts.q || 0.8;
        src.connect(flt);
        flt.connect(g);
      } catch (eFlt) {
        src.connect(g);
      }
    } else {
      src.connect(g);
    }
    connectOut(c, g, opts.pan);
    var playDur = Math.min(dur + 0.04, audioState.noiseBuf.duration);
    src.start(t0, 0, playDur);
    src.stop(t0 + playDur + 0.02);
    trackVoice(src);
    return src;
  }

  // 恶魔变身（Day 11 / 怒气满）：蓄力 + 心跳 + 两道雷电 + 爆裂落地 + 恶魔低笑 + 低音号角（约 1.85s）
  function demonIntroSfx(c, now) {
    // 0.00–0.70 蓄力：低频轰鸣 + 上升音阶 + 风声
    tone(c, 'sine', 52, 32, 0.72, now, 0.19);
    tone(c, 'sine', 70, 42, 0.68, now, 0.10, 0.03);
    tone(c, 'sawtooth', 55, 110, 0.60, now, 0.055, 0.02);
    tone(c, 'sawtooth', 110, 250, 0.50, now, 0.05, 0.12);
    tone(c, 'square', 220, 500, 0.36, now, 0.032, 0.32);
    noiseBurst(c, 0.62, now, 0.045, 0, { filter: 'lowpass', freq: 150, sweep: 300, q: 0.7 });
    // 心跳
    tone(c, 'sine', 86, 46, 0.14, now, 0.17, 0.14);
    tone(c, 'sine', 78, 42, 0.14, now, 0.15, 0.38);
    // 0.44 / 0.62 两道闪电
    noiseBurst(c, 0.22, now, 0.14, 0.44, { filter: 'highpass', freq: 900, sweep: 2600, q: 0.7 });
    tone(c, 'sawtooth', 200, 46, 0.26, now, 0.15, 0.44);
    tone(c, 'triangle', 820, 140, 0.14, now, 0.05, 0.46);
    noiseBurst(c, 0.20, now, 0.12, 0.62, { filter: 'bandpass', freq: 1800, sweep: 600, q: 0.8 });
    tone(c, 'square', 340, 78, 0.18, now, 0.085, 0.62);
    // 0.80 爆裂落地（对齐 art 的 TRANSFORM_SWITCH = 0.80s）
    noiseBurst(c, 0.46, now, 0.18, 0.8, { filter: 'lowpass', freq: 2200, sweep: 180, q: 0.7 });
    tone(c, 'sine', 170, 30, 0.62, now, 0.28, 0.8);
    tone(c, 'triangle', 126, 58, 0.40, now, 0.09, 0.8);
    tone(c, 'sawtooth', 260, 50, 0.36, now, 0.095, 0.8);
    noiseBurst(c, 0.38, now, 0.055, 0.9, { filter: 'bandpass', freq: 700, sweep: 3200, q: 1.1 });
    tone(c, 'triangle', 1567.98, 1567.98, 0.10, now, 0.08, 0.86);
    tone(c, 'triangle', 2093, 2093, 0.20, now, 0.07, 0.95);
    // 恶魔低笑（6 音节，左右微错开 + 低八度）
    var seq = [[392, 310, 0.12], [355, 272, 0.11], [440, 340, 0.12], [330, 252, 0.11], [466, 356, 0.13], [294, 154, 0.19]];
    var dly = 1.04;
    var i;
    for (i = 0; i < seq.length; i++) {
      var nd = seq[i];
      var pan = (i % 2) ? 0.12 : -0.12;
      tone(c, 'sawtooth', nd[0], nd[1], nd[2], now, 0.082, dly, { pan: pan });
      tone(c, 'square', nd[0] * 0.5, nd[1] * 0.5, nd[2], now, 0.03, dly, { pan: pan });
      tone(c, 'sawtooth', nd[0] * 1.01, nd[1] * 1.01, nd[2] * 0.9, now, 0.022, dly + 0.006);
      dly += nd[2] * 0.82;
    }
    tone(c, 'sawtooth', 110, 62, 0.62, now, 0.06, 1.03);
    // 结尾低音号角（小三度 / 五度）
    var chord = [[0, 146.83, 0.16], [0, 220, 0.16], [0.2, 130.81, 0.24], [0.2, 196, 0.24], [0.2, 155.56, 0.24]];
    for (var j = 0; j < chord.length; j++) {
      var cd = chord[j];
      tone(c, 'triangle', cd[1], cd[1], cd[2], now, 0.095, 1.35 + cd[0]);
      tone(c, 'sine', cd[1] * 0.5, cd[1] * 0.5, cd[2], now, 0.03, 1.35 + cd[0]);
    }
  }

  // 恶魔日常登场（Day 12+）：地狱风声 + 落地 + 4 音节坏笑 + 低频尾音（约 1.15s）
  function demonDailySfx(c, now) {
    noiseBurst(c, 0.30, now, 0.11, 0, { filter: 'bandpass', freq: 420, sweep: 1600, q: 0.9 });
    tone(c, 'sawtooth', 90, 210, 0.28, now, 0.09);
    noiseBurst(c, 0.26, now, 0.14, 0.22, { filter: 'lowpass', freq: 1800, sweep: 220, q: 0.8 });
    tone(c, 'sine', 105, 38, 0.40, now, 0.21, 0.22);
    tone(c, 'sawtooth', 210, 56, 0.24, now, 0.08, 0.22);
    tone(c, 'triangle', 1318.51, 1318.51, 0.10, now, 0.07, 0.30);
    tone(c, 'triangle', 1760, 1760, 0.14, now, 0.06, 0.38);
    var seq = [[370, 305, 0.10], [335, 270, 0.10], [415, 330, 0.10], [280, 150, 0.17]];
    var dly = 0.50;
    for (var i = 0; i < seq.length; i++) {
      var nd = seq[i];
      var pan = (i % 2) ? 0.10 : -0.10;
      tone(c, 'sawtooth', nd[0], nd[1], nd[2], now, 0.078, dly, { pan: pan });
      tone(c, 'square', nd[0] * 0.5, nd[1] * 0.5, nd[2], now, 0.028, dly, { pan: pan });
      dly += nd[2] * 0.85;
    }
    tone(c, 'triangle', 146.83, 146.83, 0.20, now, 0.07, 0.95);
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
          // 柔和木质按键感，避免旧版 square 的刺耳感
          tone(c, 'triangle', 820, 640, 0.045, now, 0.075);
          tone(c, 'sine', 1640, 1280, 0.03, now, 0.03, 0.004);
          break;
        case 'coin':
          // 金币音每次微调音高/声像，连续摸鱼不机械；钟琴泛音 + 高频气声
          audioState.coinIdx = (audioState.coinIdx + 1) % 4;
          var ci = audioState.coinIdx;
          var det = [1, 1.0293, 0.9715, 1.0595][ci];
          var cpan = (ci % 2 === 0) ? -0.07 : 0.07;
          tone(c, 'triangle', 880 * det, 1320 * det, 0.05, now, 0.055, 0, { pan: cpan });
          tone(c, 'sine', 1760 * det, 1976 * det, 0.085, now, 0.05, 0.015, { pan: cpan });
          noiseBurst(c, 0.035, now, 0.014, 0.005, { filter: 'highpass', freq: 5200, q: 0.7, pan: cpan });
          break;
        case 'warn':
          // “？”上扬两音：好奇、紧张但不等同于抓包
          tone(c, 'triangle', 560, 520, 0.06, now, 0.085);
          tone(c, 'triangle', 620, 620, 0.085, now, 0.07, 0.045);
          tone(c, 'triangle', 830, 830, 0.12, now, 0.072, 0.13);
          noiseBurst(c, 0.05, now, 0.018, 0, { filter: 'bandpass', freq: 1700, q: 1.1 });
          break;
        case 'watch':
          // 低沉双拍心跳 + 低频风声：一耳朵分辨“真回头”
          tone(c, 'sine', 96, 58, 0.20, now, 0.23);
          tone(c, 'sine', 82, 52, 0.20, now, 0.19, 0.18);
          tone(c, 'triangle', 164, 132, 0.11, now, 0.04, 0.01);
          noiseBurst(c, 0.07, now, 0.045, 0.01, { filter: 'lowpass', freq: 230, q: 0.8 });
          break;
        case 'perfect':
          // 三连钟琴琶音 + 高频闪光
          tone(c, 'triangle', 1318.51, 1318.51, 0.075, now, 0.085);
          tone(c, 'triangle', 1760, 1760, 0.095, now, 0.08, 0.065);
          tone(c, 'sine', 2637.02, 2637.02, 0.17, now, 0.055, 0.125);
          tone(c, 'sine', 1318.51, 1318.51, 0.22, now, 0.035, 0.125);
          noiseBurst(c, 0.14, now, 0.025, 0.09, { filter: 'highpass', freq: 5200, q: 0.7 });
          break;
        case 'bank':
          // 收银机式落袋：低频“咚” + 金属点钞 + 双音确认
          tone(c, 'triangle', 220, 146.83, 0.065, now, 0.07);
          noiseBurst(c, 0.045, now, 0.03, 0.005, { filter: 'bandpass', freq: 1500, q: 0.9 });
          tone(c, 'triangle', 880, 880, 0.065, now, 0.055, 0.018);
          tone(c, 'triangle', 1174.66, 1174.66, 0.085, now, 0.06, 0.075);
          tone(c, 'sine', 1760, 1760, 0.12, now, 0.035, 0.105);
          break;
        case 'fakeoutWin':
          // 得逞坏笑感：快速上扬两音 + 点亮高频
          noiseBurst(c, 0.11, now, 0.028, 0, { filter: 'highpass', freq: 2800, q: 0.7 });
          tone(c, 'triangle', 440, 660, 0.11, now, 0.08);
          tone(c, 'triangle', 660, 990, 0.10, now, 0.08, 0.078);
          tone(c, 'square', 220, 330, 0.085, now, 0.022, 0.02);
          tone(c, 'sine', 1975.5, 1975.5, 0.14, now, 0.045, 0.16);
          break;
        case 'pendingLost':
          // 金币洒落 + 泄气下滑
          noiseBurst(c, 0.26, now, 0.06, 0, { filter: 'bandpass', freq: 1500, sweep: 260, q: 0.9 });
          tone(c, 'triangle', 987.77, 783.99, 0.07, now, 0.07, 0.01);
          tone(c, 'triangle', 783.99, 587.33, 0.09, now, 0.065, 0.1);
          tone(c, 'triangle', 587.33, 392, 0.13, now, 0.06, 0.2);
          tone(c, 'sine', 246.94, 164.81, 0.22, now, 0.055, 0.27);
          break;
        case 'anger':
          // 低频闷雷/心跳：怒气跨过 50/75 时的压迫提示
          tone(c, 'sine', 66, 45, 0.36, now, 0.105);
          tone(c, 'triangle', 132, 88, 0.30, now, 0.038, 0.01);
          noiseBurst(c, 0.30, now, 0.032, 0.01, { filter: 'lowpass', freq: 190, sweep: 95, q: 0.7 });
          break;
        case 'caught':
          // 拍桌 + 低音冲击 + 双音警报；比旧版更厚但不炸耳
          noiseBurst(c, 0.05, now, 0.07, 0.015, { filter: 'highpass', freq: 2200, q: 0.7 });
          noiseBurst(c, 0.12, now, 0.15, 0, { filter: 'lowpass', freq: 1700, sweep: 480, q: 0.8 });
          tone(c, 'sine', 150, 40, 0.38, now, 0.22);
          tone(c, 'sawtooth', 260, 88, 0.34, now, 0.11);
          tone(c, 'triangle', 680, 440, 0.11, now, 0.085, 0.03);
          tone(c, 'triangle', 520, 330, 0.16, now, 0.08, 0.14);
          break;
        case 'success':
          // 四音上行 + 结尾三和弦，与 0.7s 结算演出对齐
          tone(c, 'triangle', 523.25, 523.25, 0.13, now, 0.10);
          tone(c, 'triangle', 659.25, 659.25, 0.13, now, 0.10, 0.09);
          tone(c, 'triangle', 783.99, 783.99, 0.14, now, 0.105, 0.18);
          tone(c, 'triangle', 1046.5, 1046.5, 0.22, now, 0.11, 0.29);
          tone(c, 'sine', 1046.5, 1046.5, 0.30, now, 0.045, 0.29);
          tone(c, 'triangle', 523.25, 523.25, 0.26, now, 0.055, 0.40);
          tone(c, 'triangle', 659.25, 659.25, 0.26, now, 0.05, 0.40);
          tone(c, 'triangle', 783.99, 783.99, 0.28, now, 0.055, 0.40);
          noiseBurst(c, 0.22, now, 0.02, 0.30, { filter: 'highpass', freq: 4800, q: 0.7 });
          break;
        case 'fail':
          // 三音下行“泄气”小号
          noiseBurst(c, 0.18, now, 0.025, 0, { filter: 'lowpass', freq: 500, q: 0.7 });
          tone(c, 'triangle', 392, 349.23, 0.18, now, 0.105);
          tone(c, 'triangle', 311.13, 277.18, 0.22, now, 0.105, 0.18);
          tone(c, 'triangle', 233.08, 174.61, 0.34, now, 0.115, 0.40);
          tone(c, 'sine', 98, 73.42, 0.30, now, 0.08, 0.40);
          break;
        case 'upgrade':
          // 三连升级号角 + 金属闪粉
          tone(c, 'triangle', 392, 392, 0.12, now, 0.055);
          tone(c, 'triangle', 783.99, 783.99, 0.08, now, 0.085);
          tone(c, 'triangle', 987.77, 987.77, 0.08, now, 0.085, 0.07);
          tone(c, 'triangle', 1318.51, 1318.51, 0.16, now, 0.09, 0.14);
          noiseBurst(c, 0.20, now, 0.022, 0.13, { filter: 'highpass', freq: 5000, q: 0.7 });
          break;
        case 'reset':
          // 重置存档：短促下行“清空”
          noiseBurst(c, 0.20, now, 0.035, 0, { filter: 'bandpass', freq: 1400, sweep: 320, q: 0.8 });
          tone(c, 'triangle', 440, 220, 0.18, now, 0.075);
          tone(c, 'sine', 880, 440, 0.12, now, 0.04, 0.02);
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
    el.hudCoinsLabel.textContent = t('coinsLabel');
    el.hudPendingLabel.textContent = t('pendingLabel');
    el.hudAngerLabel.textContent = t('angerLabel');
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
    el.tut[4].title.textContent = t('tut4t');
    el.tut[4].desc.textContent = t('tut4d');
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
      el.summaryReason.textContent = t('reasonLabel') + (lang === 'zh' ? '：' : ': ') + t(s.reason === 'hearts' ? 'reasonHearts' : 'reasonTime');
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
    var enr = st.enraged ? 'true' : 'false';
    if (el.app.dataset.state !== st.state) el.app.dataset.state = st.state;
    if (el.app.dataset.boss !== st.bossState) el.app.dataset.boss = st.bossState;
    if (el.app.dataset.slacking !== sl) el.app.dataset.slacking = sl;
    if (el.app.dataset.stunned !== stn) el.app.dataset.stunned = stn;
    if (el.app.dataset.enraged !== enr) el.app.dataset.enraged = enr;
    var inRun = st.state === 'playing' || st.state === 'paused';
    // red danger feedback only while the caught flash is fading
    var danger = inRun && st.caughtFlash > 0.05;
    el.stage.classList.toggle('danger', danger);
    // neutral "being watched" cue (no red) while the boss stares and nothing was caught
    var watched = inRun && st.bossState === 'watch' && st.caughtFlash <= 0.05;
    el.stage.classList.toggle('watched', watched);
  }

  var hudCache = {
    day: '', time: '', prog: '', coins: '', hearts: -1, timePct: '', progPct: '', hintHL: null,
    pending: '', pendingZero: null, greed: '', stacks: -1,
    angerShow: null, angerPct: '', angerHot: null, angerEnraged: null
  };

  function updateHud(force) {
    var hl;
    if (!force && el.hud.hidden && el.hint.hidden) return;
    var s = engine.getSnapshot();
    var dTxt = 'DAY ' + s.day;
    var secs = Math.max(0, Math.ceil(s.timeLeft));
    var tTxt = String(secs);
    var pTxt = Math.floor(s.progress) + ' / ' + s.quota;
    var cTxt = String(Math.round(s.runCoins));
    var pendingTxt = String(Math.round(s.pendingCoins));
    var pendingZero = s.pendingCoins <= 0.0001;
    var greedTxt = '×' + s.greedMult.toFixed(1);
    var stackCount = s.greedStacks;
    var timePct = clamp(s.timeLeft / RULES.daySeconds * 100, 0, 100).toFixed(1) + '%';
    var progPct = s.quota > 0 ? clamp(s.progress / s.quota * 100, 0, 100).toFixed(1) + '%' : '0%';

    if (hudCache.day !== dTxt) { hudCache.day = dTxt; el.hudDay.textContent = dTxt; }
    if (hudCache.time !== tTxt) { hudCache.time = tTxt; el.hudTime.textContent = tTxt; }
    if (hudCache.prog !== pTxt) { hudCache.prog = pTxt; el.hudProgress.textContent = pTxt; }
    if (hudCache.coins !== cTxt) { hudCache.coins = cTxt; el.hudCoins.textContent = cTxt; }
    if (hudCache.pending !== pendingTxt) { hudCache.pending = pendingTxt; el.hudPending.textContent = pendingTxt; }
    if (hudCache.pendingZero !== pendingZero) {
      hudCache.pendingZero = pendingZero;
      el.hudPendingWrap.classList.toggle('zero', pendingZero);
    }
    if (force || hudCache.greed !== greedTxt) { hudCache.greed = greedTxt; el.hudGreed.textContent = greedTxt; }
    if (force || hudCache.stacks !== stackCount) {
      hudCache.stacks = stackCount;
      var pips = el.hudGreedPips.children;
      for (var pi = 0; pi < pips.length; pi++) pips[pi].classList.toggle('on', pi < stackCount);
    }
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

    var demonFrom = content.demonFromDay || 11;
    var angerShow = s.enraged || s.day < demonFrom;
    var angerVal = s.enraged ? 100 : (s.day >= demonFrom ? 0 : Math.round(s.anger));
    var angerPctTxt = String(angerVal) + '%';
    var angerHot = !s.enraged && s.day < demonFrom && s.anger >= 70;
    var angerEnraged = !!s.enraged;
    if (force || hudCache.angerShow !== angerShow) {
      hudCache.angerShow = angerShow;
      el.hudAnger.hidden = !angerShow;
    }
    if (angerShow) {
      if (force || hudCache.angerEnraged !== angerEnraged) {
        hudCache.angerEnraged = angerEnraged;
        el.hudAnger.classList.toggle('enraged', angerEnraged);
        el.hudAngerLabel.textContent = angerEnraged ? t('enragedLabel') : t('angerLabel');
      }
      if (force || hudCache.angerPct !== angerPctTxt) {
        hudCache.angerPct = angerPctTxt;
        var ap = String(clamp(angerVal, 0, 100)) + '%';
        el.angerFill.style.width = ap;
        el.hudAngerPct.textContent = angerPctTxt;
      }
      if (force || hudCache.angerHot !== angerHot) {
        hudCache.angerHot = angerHot;
        el.hudAnger.classList.toggle('hot', angerHot);
      }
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
    disarmResetConfirm();
    angerSoundTier = 0;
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
    disarmResetConfirm();
    angerSoundTier = 0;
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
    disarmResetConfirm();
    hintHighlitOnce = false;
    hintHighlightUntil = 0;
    angerSoundTier = 0;
    tutorialSeen = false;
    tutorialOpen = false;
    lang = keepLang;
    sound = keepSound;
    engine.resetMeta();
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    saveGame();
    onStateChange();
  }

  function disarmResetConfirm() {
    if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
    resetArmed = false;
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
    disarmResetConfirm();
    resetSaveKeepPrefs();
    playSfx('reset');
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
    setAudioEnabled(sound);
    saveGame();
    if (sound) playSfx('click');
    renderChrome();
  }

  function openTutorial(mode) {
    disarmResetConfirm();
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

  function isSpaceKey(e) {
    return e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar';
  }

  window.addEventListener('keydown', function (e) {
    if (!isSpaceKey(e)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // 菜单/暂停/教程/结算里把空格还给原生按钮，键盘也能确认操作
    if (engine.getSnapshot().state !== 'playing') return;
    e.preventDefault();
    ensureAudio();
    if (e.repeat) return;
    if (engine.spaceDown()) {
      syncAttrs();
      updateHud(true);
    }
  }, { passive: false });

  window.addEventListener('keyup', function (e) {
    if (!isSpaceKey(e)) return;
    if (engine.getSnapshot().state !== 'playing') return;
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

  var angerSoundTier = 0;
  function updateAngerAudio() {
    if (!sound) { angerSoundTier = 0; return; }
    var s = engine.getSnapshot();
    if (s.state !== 'playing') return;
    var demonFrom = content.demonFromDay || 11;
    var tier = (s.enraged || s.day >= demonFrom) ? 0 : (s.anger >= 75 ? 2 : (s.anger >= 50 ? 1 : 0));
    if (tier > angerSoundTier) playSfx('anger');
    angerSoundTier = tier;
  }

  function frame(now) {
    var raw = (now - lastFrame) / 1000;
    lastFrame = now;
    var dt = clamp(isFinite(raw) ? raw : 0, 0, 0.05);
    engine.tick(dt);
    updateHud(false);
    updateAngerAudio();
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
    s.audio = {
      ready: !!audioState.ctx,
      state: audioState.ctx ? audioState.ctx.state : 'none',
      voices: audioState.voices.length,
      master: audioState.master ? Math.round(audioState.master.gain.value * 1000) / 1000 : 0
    };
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

  function debugSetPending(n) {
    engine.debug.setPending(n);
    updateHud(true);
  }
  function debugSetGreedStacks(n) {
    engine.debug.setGreedStacks(n);
    updateHud(true);
  }
  function debugSetAnger(n) {
    engine.debug.setAnger(n);
    updateHud(true);
  }
  function debugForceEnrage() {
    var ok = engine.debug.forceEnrage();
    syncAttrs();
    updateHud(true);
    return ok;
  }
  function debugSetWillFake(v) {
    return engine.debug.setWillFake(v);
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
      setPending: debugSetPending,
      setGreedStacks: debugSetGreedStacks,
      setAnger: debugSetAnger,
      forceEnrage: debugForceEnrage,
      setWillFake: debugSetWillFake,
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
