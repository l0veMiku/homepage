/* 《摸鱼大师》 / Slack Master — content registry & tuning data (classic script, ES5) */
(function (root) {
  'use strict';

  var content = {
    version: '0.5.1',

    rules: {
      daySeconds: 60,
      maxHearts: 3,
      stunTime: 1.2,
      perfectWindow: 0.15,
      perfectBonus: 5,
      endingTime: 0.7,
      coinSfxInterval: 0.35,
      quotaGrowth: 1.15,
      quotaLinearFromDay: 8,
      quotaLinear: 3,
      quotaCap: 500,
      workRate: 2.0,
      slackRate: 8.0,
      workPerLevel: 0.20,
      slackPerLevel: 0.25,
      warnPerLevel: 0.10,
      greedStep: 0.8,
      greedMaxStacks: 5,
      greedMultPerStack: 0.20,
      fakeoutBonus: 10,
      angerMax: 100,
      angerLagThreshold: 0.15,
      angerLagRate: 9,
      angerDecayRate: 3,
      angerCaughtGain: 25,
      demonCoinMult: 1.5,
      demonWarnMult: 0.9,
      demonWarnMin: 0.45,
      demonTransformTime: 1.65,
      demonFakeOutChance: 0.30
    },

    upgrades: {
      work: { max: 20, prices: [80, 106, 139, 184, 243, 321, 423, 559, 737, 973, 1285, 1696, 2239, 2955, 3901, 5149, 6796, 8971, 11842, 15631] },
      slack: { max: 8, prices: [80, 106, 139, 184, 243, 321, 423, 559] },
      warn: { max: 4, prices: [120, 210, 370, 650] }
    },

    titles: {
      order: [
        { key: 'titleMaster', min: 8 },
        { key: 'titleKing', min: 5 },
        { key: 'titlePantry', min: 3 },
        { key: 'titleApprentice', min: 1 },
        { key: 'titleIntern', min: 0 }
      ]
    },

    bosses: Object.create(null),
    scenes: Object.create(null),

    defaultBossId: 'manager',
    defaultSceneId: 'office',
    demonFromDay: 11
  };

  content.bosses.manager = {
    id: 'manager',
    name: { zh: '秃顶老板', en: 'The Boss' },
    pacing: {
      openingBusy: { base: 2.0, spread: 1.0 },
      busy: { base: 3.0, spread: 2.5, perDay: 0.08, min: 2.0, max: 5.5 },
      warn: { base: 1.0, perDay: 0.04, min: 0.5, perLevel: 0.10 },
      watch: { base: 1.5, perDay: 0.12, max: 3.5 },
      fakeOut: { fromDay: 3, chance: 0.20 }
    }
  };

  // 后期老板：第 11 天起「黑化恶魔老板」登场（节奏与 manager 完全一致，视觉/角色升级）
  content.bosses.demon = {
    id: 'demon',
    name: { zh: '恶魔老板', en: 'Demon Boss' },
    pacing: {
      openingBusy: { base: 2.0, spread: 1.0 },
      busy: { base: 3.0, spread: 2.5, perDay: 0.08, min: 2.0, max: 5.5 },
      warn: { base: 1.0, perDay: 0.04, min: 0.5, perLevel: 0.10 },
      watch: { base: 1.5, perDay: 0.12, max: 3.5 },
      fakeOut: { fromDay: 3, chance: 0.30 }
    }
  };

  content.scenes.office = {
    id: 'office',
    name: { zh: '办公室', en: 'Office' }
  };

  function isObject(v) {
    return !!v && typeof v === 'object';
  }

  function validId(id) {
    return typeof id === 'string' && id.length > 0;
  }

  function registerBoss(def) {
    if (!isObject(def) || !validId(def.id)) return null;
    content.bosses[def.id] = def;
    return def;
  }

  function registerScene(def) {
    if (!isObject(def) || !validId(def.id)) return null;
    content.scenes[def.id] = def;
    return def;
  }

  function getBoss(id) {
    if (validId(id) && Object.prototype.hasOwnProperty.call(content.bosses, id)) {
      return content.bosses[id];
    }
    return content.bosses[content.defaultBossId] || null;
  }

  function getScene(id) {
    if (validId(id) && Object.prototype.hasOwnProperty.call(content.scenes, id)) {
      return content.scenes[id];
    }
    return content.scenes[content.defaultSceneId] || null;
  }

  // Selection hooks: day 11+ permanent Demon Boss; Day 1-10 enraged bosses also use demon art.
  function selectBoss(day, meta) {
    if (meta && meta.enraged === true) return 'demon';
    if (content.demonFromDay && day >= content.demonFromDay) return 'demon';
    return content.defaultBossId;
  }

  function selectScene(day, meta) {
    return content.defaultSceneId;
  }

  content.registerBoss = registerBoss;
  content.registerScene = registerScene;
  content.getBoss = getBoss;
  content.getScene = getScene;
  content.selectBoss = selectBoss;
  content.selectScene = selectScene;

  root.MoyuContent = content;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = content;
  }
})(typeof window !== 'undefined' ? window : globalThis);
