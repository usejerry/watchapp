import storage from '@system.storage';
import sensor from '@system.sensor';
import {
  SLOT_POSITIONS,
  PLANTS,
  THEMES,
  DECORS,
  CRITTERS,
  SYNERGIES,
  getPlantById,
  getDecorById
} from '../../common/catalog.js';
import {
  createInitialState,
  hydrateState,
  advanceTime,
  getTimePhase,
  getSlotStage,
  getSlotProgress,
  harvestSlot,
  performSmartCare,
  getRecommendedCareAction,
  plantInSlot,
  selectTheme,
  selectDecor,
  getActiveCritters,
  getActiveSynergy,
  interactCritter,
  triggerCritterCombo,
  applyStepCount,
  getDailyDiary,
  claimDailyDiary,
  completeBreathingSession,
  claimRainbowDew
} from '../../common/engine.js';

const SAVE_KEY_A = 'pt_a';
const SAVE_KEY_B = 'pt_b';
const SAVE_KEY_C = 'pt_c';

// 本地开发测试开关：发版已关闭，恢复正式初始数值
const DEV_RICH_MODE = false;
const DEV_MIN_DEW = 9999;
const DEV_MIN_CRYSTAL = 999;

const IMG_BG_DAY = '/common/img/bg_moss_day.jpg';
const IMG_BG_NIGHT = '/common/img/bg_moss_night.jpg';
const IMG_BG_DESERT_DAY = '/common/img/bg_desert_day.jpg';
const IMG_BG_DESERT_NIGHT = '/common/img/bg_desert_night.jpg';
const IMG_BG_SAKURA_DAY = '/common/img/bg_sakura_day.jpg';
const IMG_BG_SAKURA_NIGHT = '/common/img/bg_sakura_night.jpg';
const IMG_BG_CORAL_DAY = '/common/img/bg_coral_day.jpg';
const IMG_BG_CORAL_NIGHT = '/common/img/bg_coral_night.jpg';
const IMG_BG_AURORA_DAY = '/common/img/bg_aurora_day.jpg';
const IMG_BG_AURORA_NIGHT = '/common/img/bg_aurora_night.jpg';

const IMG_DEW = '/common/img/ui_dew.png';
const IMG_CRYSTAL = '/common/img/ui_crystal.png';
const IMG_SPRAY = '/common/img/ui_spray.png';
const IMG_WIPE = '/common/img/ui_wipe.png';
const IMG_SPROUT = '/common/img/plant_sprout.png';

const FROG_FRAMES_L = [
  '/common/img/critter_tree_frog_l0.png',
  '/common/img/critter_tree_frog_l1.png',
  '/common/img/critter_tree_frog_l2.png',
  '/common/img/critter_tree_frog_l3.png'
];
const FROG_FRAMES_R = [
  '/common/img/critter_tree_frog_r0.png',
  '/common/img/critter_tree_frog_r1.png',
  '/common/img/critter_tree_frog_r2.png',
  '/common/img/critter_tree_frog_r3.png'
];
const BUG_FRAMES_L = [
  '/common/img/critter_ladybug_l0.png',
  '/common/img/critter_ladybug_l1.png',
  '/common/img/critter_ladybug_l2.png',
  '/common/img/critter_ladybug_l3.png'
];
const BUG_FRAMES_R = [
  '/common/img/critter_ladybug_r0.png',
  '/common/img/critter_ladybug_r1.png',
  '/common/img/critter_ladybug_r2.png',
  '/common/img/critter_ladybug_r3.png'
];
const FLY_FRAMES_L = [
  '/common/img/critter_firefly_l0.png',
  '/common/img/critter_firefly_l1.png',
  '/common/img/critter_firefly_l2.png',
  '/common/img/critter_firefly_l3.png'
];
const FLY_FRAMES_R = [
  '/common/img/critter_firefly_r0.png',
  '/common/img/critter_firefly_r1.png',
  '/common/img/critter_firefly_r2.png',
  '/common/img/critter_firefly_r3.png'
];
const BFLY_FRAMES_L = [
  '/common/img/critter_sakura_butterfly_l0.png',
  '/common/img/critter_sakura_butterfly_l1.png',
  '/common/img/critter_sakura_butterfly_l2.png',
  '/common/img/critter_sakura_butterfly_l3.png'
];
const BFLY_FRAMES_R = [
  '/common/img/critter_sakura_butterfly_r0.png',
  '/common/img/critter_sakura_butterfly_r1.png',
  '/common/img/critter_sakura_butterfly_r2.png',
  '/common/img/critter_sakura_butterfly_r3.png'
];
const GECKO_FRAMES_L = [
  '/common/img/critter_sand_gecko_l0.png',
  '/common/img/critter_sand_gecko_l1.png',
  '/common/img/critter_sand_gecko_l2.png',
  '/common/img/critter_sand_gecko_l3.png'
];
const GECKO_FRAMES_R = [
  '/common/img/critter_sand_gecko_r0.png',
  '/common/img/critter_sand_gecko_r1.png',
  '/common/img/critter_sand_gecko_r2.png',
  '/common/img/critter_sand_gecko_r3.png'
];
const SNAIL_FRAMES_L = [
  '/common/img/critter_crystal_snail_l0.png',
  '/common/img/critter_crystal_snail_l1.png',
  '/common/img/critter_crystal_snail_l2.png',
  '/common/img/critter_crystal_snail_l3.png'
];
const SNAIL_FRAMES_R = [
  '/common/img/critter_crystal_snail_r0.png',
  '/common/img/critter_crystal_snail_r1.png',
  '/common/img/critter_crystal_snail_r2.png',
  '/common/img/critter_crystal_snail_r3.png'
];

// 预分配序列帧节拍表（零运行时分配）
const FROG_IDLE_SEQ = [0, 0, 0, 0, 0, 1, 1, 1, 0, 0];
const BUG_IDLE_SEQ = [0, 0, 0, 1, 1, 0, 0, 3, 3, 0];
const BUG_WALK_SEQ = [0, 2];
const FLY_SEQ = [0, 1, 2, 3, 0, 3, 2, 3, 0, 3, 2, 3];
const BFLY_SEQ = [0, 3, 2, 1, 0, 3, 2, 3];
const GECKO_IDLE_SEQ = [0, 0, 0, 0, 1, 1, 1, 0, 3, 3, 3, 0];
const GECKO_WALK_SEQ = [2, 3, 2, 0];
const SNAIL_SEQ = [0, 2, 0, 2, 1, 1, 0, 3, 3];

// 5 款摆件 4 帧序列图与节拍表 + 彩虹露珠 4 帧闪烁序列图
const DECOR_FRAMES = {
  moss_hut: [
    '/common/img/decor_moss_hut_f0.png',
    '/common/img/decor_moss_hut_f1.png',
    '/common/img/decor_moss_hut_f2.png',
    '/common/img/decor_moss_hut_f3.png'
  ],
  stone_lantern: [
    '/common/img/decor_stone_lantern_f0.png',
    '/common/img/decor_stone_lantern_f1.png',
    '/common/img/decor_stone_lantern_f2.png',
    '/common/img/decor_stone_lantern_f3.png'
  ],
  bamboo_fountain: [
    '/common/img/decor_bamboo_fountain_f0.png',
    '/common/img/decor_bamboo_fountain_f1.png',
    '/common/img/decor_bamboo_fountain_f2.png',
    '/common/img/decor_bamboo_fountain_f3.png'
  ],
  windmill: [
    '/common/img/decor_windmill_f0.png',
    '/common/img/decor_windmill_f1.png',
    '/common/img/decor_windmill_f2.png',
    '/common/img/decor_windmill_f3.png'
  ],
  elf_tent: [
    '/common/img/decor_elf_tent_f0.png',
    '/common/img/decor_elf_tent_f1.png',
    '/common/img/decor_elf_tent_f2.png',
    '/common/img/decor_elf_tent_f3.png'
  ]
};
const DECOR_SEQ_DEFAULT = [0, 1, 2, 3];
const DECOR_SEQ_FOUNTAIN = [0, 0, 0, 1, 2, 3, 0];
const DECOR_SEQ_TENT = [0, 1, 0, 3, 2];
const DECOR_SEQ_LANTERN = [0, 1, 2, 3, 1];
const DECOR_SEQ_HUT = [0, 1, 2, 3, 0, 0];

const RAINBOW_FRAMES = [
  '/common/img/ui_rainbow_dew_f0.png',
  '/common/img/ui_rainbow_dew_f1.png',
  '/common/img/ui_rainbow_dew_f2.png',
  '/common/img/ui_rainbow_dew_f3.png'
];

const FROG_SPOTS = [
  { x: 298, y: 314 },
  { x: 238, y: 330 },
  { x: 342, y: 296 },
  { x: 266, y: 292 },
  { x: 196, y: 322 }
];

const LADYBUG_SPOTS = [
  { x: 170, y: 312 },
  { x: 120, y: 298 },
  { x: 152, y: 278 },
  { x: 214, y: 318 },
  { x: 248, y: 332 },
  { x: 196, y: 290 }
];

const GECKO_SPOTS = [
  { x: 288, y: 318 },
  { x: 224, y: 328 },
  { x: 332, y: 302 },
  { x: 184, y: 320 }
];

const RAINBOW_SPOTS = [
  { x: 96, y: 152 },
  { x: 326, y: 148 },
  { x: 148, y: 124 }
];

function idToIdx(list, id) {
  for (let i = 0; i < list.length; i += 1) {
    if (list[i].id === id) return i;
  }
  return 0;
}

function listToMask(catalogList, unlockedIds) {
  let mask = 0;
  if (!Array.isArray(unlockedIds)) return mask;
  for (let i = 0; i < catalogList.length; i += 1) {
    if (unlockedIds.indexOf(catalogList[i].id) >= 0) {
      mask |= (1 << i);
    }
  }
  return mask;
}

function maskToList(catalogList, mask) {
  const out = [];
  for (let i = 0; i < catalogList.length; i += 1) {
    if ((mask & (1 << i)) !== 0) {
      out.push(catalogList[i].id);
    }
  }
  return out;
}

// 紧凑 3 分片存档编码（确保每片严格 < 100 字节，符合 Lite Wearable storage.set 128 字节硬上限）
function encodeSaveChunks(st) {
  const a = [
    1,
    Math.floor((st.lastTick || 0) / 1000),
    st.level || 1,
    Math.floor(st.exp || 0),
    Math.floor(st.dew || 0),
    Math.floor(st.crystal || 0),
    Math.round(st.humidity || 0),
    Math.round(st.fogLevel || 0),
    Math.floor((st.boostUntil || 0) / 1000),
    idToIdx(THEMES, st.themeId),
    idToIdx(DECORS, st.decorId),
    st.critterBookClaimed ? 1 : 0,
    st.stepCredit || 0,
    st.totalStepsSynced || 0
  ].join(',');

  const slotParts = [];
  for (let i = 0; i < 4; i += 1) {
    const sl = st.slots[i];
    if (!sl || !sl.plantId) {
      slotParts.push('');
    } else {
      slotParts.push([
        idToIdx(PLANTS, sl.plantId),
        Math.floor(sl.growthSec || 0),
        Math.floor(sl.pendingDew || 0),
        Math.floor(sl.pendingCrystal || 0),
        sl.shiny ? 1 : 0
      ].join(','));
    }
  }
  const b = slotParts.join('|');

  const c = [
    listToMask(PLANTS, st.unlockedPlants),
    listToMask(THEMES, st.unlockedThemes),
    listToMask(DECORS, st.unlockedDecors),
    listToMask(CRITTERS, st.discoveredCritters),
    st.lastDiaryDate || ''
  ].join(',');

  return { a, b, c };
}

function decodeSaveChunks(aStr, bStr, cStr, nowMs) {
  if (!aStr || typeof aStr !== 'string') return null;
  const ap = aStr.split(',');
  if (ap.length < 11) return null;

  const raw = {
    lastTick: (Number(ap[1]) || Math.floor(nowMs / 1000)) * 1000,
    level: Number(ap[2]) || 1,
    exp: Number(ap[3]) || 0,
    dew: Number(ap[4]) || 0,
    crystal: Number(ap[5]) || 0,
    humidity: Number(ap[6]),
    fogLevel: Number(ap[7]),
    boostUntil: (Number(ap[8]) || 0) * 1000,
    themeId: (THEMES[Number(ap[9])] || THEMES[0]).id,
    decorId: (DECORS[Number(ap[10])] || DECORS[0]).id,
    critterBookClaimed: Number(ap[11]) === 1,
    stepCredit: Number(ap[12]) || 0,
    totalStepsSynced: Number(ap[13]) || 0,
    slots: []
  };

  const bp = typeof bStr === 'string' ? bStr.split('|') : [];
  for (let i = 0; i < 4; i += 1) {
    const seg = bp[i];
    if (!seg) {
      raw.slots.push({ slotId: i, plantId: null });
    } else {
      const sp = seg.split(',');
      const pl = PLANTS[Number(sp[0])];
      raw.slots.push({
        slotId: i,
        plantId: pl ? pl.id : null,
        plantedAt: raw.lastTick,
        growthSec: Number(sp[1]) || 0,
        pendingDew: Number(sp[2]) || 0,
        pendingCrystal: Number(sp[3]) || 0,
        shiny: Number(sp[4]) === 1
      });
    }
  }

  if (typeof cStr === 'string' && cStr.length > 0) {
    const cp = cStr.split(',');
    raw.unlockedPlants = maskToList(PLANTS, Number(cp[0]) || 1);
    raw.unlockedThemes = maskToList(THEMES, Number(cp[1]) || 1);
    raw.unlockedDecors = maskToList(DECORS, Number(cp[2]) || 1);
    raw.discoveredCritters = maskToList(CRITTERS, Number(cp[3]) || 0);
    raw.lastDiaryDate = cp[4] || '';
  }

  return hydrateState(raw, nowMs);
}

function getThemeBgSrc(themeId, isNight) {
  if (themeId === 'succulent_desert') {
    return isNight ? IMG_BG_DESERT_NIGHT : IMG_BG_DESERT_DAY;
  }
  if (themeId === 'sakura_zen') {
    return isNight ? IMG_BG_SAKURA_NIGHT : IMG_BG_SAKURA_DAY;
  }
  if (themeId === 'coral_cove') {
    return isNight ? IMG_BG_CORAL_NIGHT : IMG_BG_CORAL_DAY;
  }
  if (themeId === 'aurora_snow') {
    return isNight ? IMG_BG_AURORA_NIGHT : IMG_BG_AURORA_DAY;
  }
  return isNight ? IMG_BG_NIGHT : IMG_BG_DAY;
}

function pickNextSpot(spots, curX, curY) {
  let count = 0;
  for (let i = 0; i < spots.length; i += 1) {
    const dx = spots[i].x - curX;
    const dy = spots[i].y - curY;
    if (dx * dx + dy * dy > 784) {
      count += 1;
    }
  }
  if (count === 0) return spots[0];
  let pick = Math.floor(Math.random() * count);
  for (let i = 0; i < spots.length; i += 1) {
    const dx = spots[i].x - curX;
    const dy = spots[i].y - curY;
    if (dx * dx + dy * dy > 784) {
      if (pick === 0) return spots[i];
      pick -= 1;
    }
  }
  return spots[0];
}

export default {
  data: {
    bgSrc: IMG_BG_DAY,
    levelText: '1',
    dewText: '100',
    crystalText: '3',
    showStatus: true,
    hasSynergy: false,
    statusText: '湿度 82%',
    fogVisible: false,
    careIcon: IMG_SPRAY,
    careBadge: false,
    diaryDot: false,

    decorVisible: false,
    decorSrc: '/common/img/decor_moss_hut.png',
    decorX: 0,
    decorY: 0,
    decorSize: 76,

    // 拍平的 4 个植物槽位（避免嵌套对象替换触发 ACE Lite 512KB JS HEAP OOM）
    s0Has: false, s0Src: IMG_SPROUT, s0X: 0, s0Y: 0, s0W: 112, s0H: 112, s0Bub: false, s0BubIcon: IMG_DEW, s0BubTxt: '', s0Shiny: false, s0StarX: 0,
    s1Has: false, s1Src: IMG_SPROUT, s1X: 0, s1Y: 0, s1W: 112, s1H: 112, s1Bub: false, s1BubIcon: IMG_DEW, s1BubTxt: '', s1Shiny: false, s1StarX: 0,
    s2Has: false, s2Src: IMG_SPROUT, s2X: 0, s2Y: 0, s2W: 112, s2H: 112, s2Bub: false, s2BubIcon: IMG_DEW, s2BubTxt: '', s2Shiny: false, s2StarX: 0,
    s3Has: false, s3Src: IMG_SPROUT, s3X: 0, s3Y: 0, s3W: 112, s3H: 112, s3Bub: false, s3BubIcon: IMG_DEW, s3BubTxt: '', s3Shiny: false, s3StarX: 0,

    // 拍平的 6 只小生物字段（3 常驻 + 3 隐藏/主题访客）
    frogVis: false, frogSrc: FROG_FRAMES_L[0], frogX: 270, frogY: 282, frogW: 58, frogH: 58,
    bugVis: false, bugSrc: BUG_FRAMES_L[0], bugX: 148, bugY: 290, bugW: 44, bugH: 44,
    flyVis: false, flySrc: FLY_FRAMES_L[0], flyX: 208, flyY: 132, flyW: 48, flyH: 48,
    bflyVis: false, bflySrc: BFLY_FRAMES_L[0], bflyX: 204, bflyY: 130, bflyW: 52, bflyH: 52,
    geckoVis: false, geckoSrc: GECKO_FRAMES_L[0], geckoX: 262, geckoY: 290, geckoW: 58, geckoH: 58,
    snailVis: false, snailSrc: SNAIL_FRAMES_L[0], snailX: 140, snailY: 306, snailW: 48, snailH: 48,

    // 逗宠爱心 / 彩虹露珠 / 微型阵雨
    heartVis: false, heartX: 220, heartY: 260,
    rainbowVis: false, rainbowSrc: RAINBOW_FRAMES[0], rainbowX: 112, rainbowY: 150,
    rainVis: false, rainY0: 80, rainY1: 140, rainY2: 110, rainY3: 170,

    toastVisible: false,
    toastText: '',

    // 商店 / 生态箱弹窗
    modalOpen: false,
    modalMode: 'shop',
    decorTab: 'decor',
    modalTitle: '植物图鉴',
    tabDecor: '摆件',
    tabTheme: '瓶子',
    tabCritter: '访客',
    tabSynergy: '羁绊',
    cardImg: '/common/img/plant_bear_paw.png',
    cardName: '',
    cardMeta: '',
    cardBtnText: '种植',
    cardDisabled: false,

    // 每日生态微日记浮层
    diaryOpen: false,
    diaryTitle: '今日生态日记',
    diaryText: '',
    diarySub: '',
    diaryBtnText: '收下晨露',

    // 15 秒静心呼吸浮层
    breathOpen: false,
    breathTitle: '静心呼吸',
    breathSize: 100,
    breathRadius: 50,
    breathSecText: '15s',
    breathCue: '慢慢吸气…'
  },

  onInit() {
    this.state = createInitialState(Date.now());
    this.modalIndex = 0;
    this.pendingSlotId = -1;
    this.toastTimer = null;
    this.tickTimer = null;
    this.animTimer = null;
    this.bounceUntil = [0, 0, 0, 0];
    this.sensorActive = false;

    // 互动彩蛋 / 奇遇 / 天气 / 呼吸内部非响应式计时状态
    this.tapComboId = '';
    this.tapComboCount = 0;
    this.tapComboTime = 0;
    this.heartUntil = 0;
    this.heartBaseY = 260;

    this.rainbowUntil = 0;
    this.rainbowBaseY = 150;
    this.rainbowPhase = 0;
    this.nextRainbowCheckAt = Date.now() + 10000;

    this.rainUntil = 0;
    this.rainPhase = 0;
    this.decorPhase = 0;

    this.breathStartAt = 0;
    this.diaryAutoChecked = false;
    this.saveLoaded = false;
    this.lastSavedA = '';
    this.lastSavedB = '';
    this.lastSavedC = '';

    // 6 只小生物自主状态机
    this.actors = {
      frog: {
        x: 298, y: 314, fromX: 298, fromY: 314, toX: 298, toY: 314,
        facingLeft: true, mode: 'idle', timer: 0, duration: 2.0, phase: 0
      },
      ladybug: {
        x: 170, y: 312, fromX: 170, fromY: 312, toX: 170, toY: 312,
        facingLeft: true, mode: 'pause', timer: 0, duration: 1.2, phase: 1.3
      },
      firefly: {
        x: 233, y: 158, facingLeft: true, phase: 0
      },
      butterfly: {
        x: 228, y: 150, facingLeft: true, phase: 0.7
      },
      gecko: {
        x: 288, y: 318, fromX: 288, fromY: 318, toX: 288, toY: 318,
        facingLeft: true, mode: 'pause', timer: 0, duration: 1.6, phase: 0.4
      },
      snail: {
        x: 162, y: 326, dir: 1, phase: 0
      }
    };

    this.applyDevRichMode();
    this.initStaticI18n();
    this.loadSavedState();
    this.syncUI();
  },

  tr(key, fallback) {
    try {
      if (typeof this.$t === 'function') {
        const v = this.$t('strings.' + key);
        if (v && v !== 'strings.' + key) return v;
      }
    } catch (e) {}
    return fallback !== undefined ? fallback : key;
  },

  isEn() {
    return this.tr('lang', 'zh') === 'en';
  },

  initStaticI18n() {
    this.setVal('tabDecor', this.tr('tab_decor', '摆件'));
    this.setVal('tabTheme', this.tr('tab_theme', '瓶子'));
    this.setVal('tabCritter', this.tr('tab_critter', '访客'));
    this.setVal('tabSynergy', this.tr('tab_synergy', '羁绊'));
    this.setVal('breathTitle', this.tr('breath_title', '静心呼吸'));
    this.setVal('breathCue', this.tr('breath_in', '慢慢吸气…'));
    this.setVal('diaryTitle', this.tr('diary_title', '今日生态日记'));
  },

  formatDiaryText(diary) {
    if (!this.isEn()) return diary.text;
    const themeName = this.tr('t_' + diary.themeId, 'Moss Forest');
    const plantName = diary.plantId ? this.tr('p_' + diary.plantId, 'Moss Sprout') : this.tr('sprout_name', 'Moss Sprout');
    if (diary.synergyId) {
      const synName = this.tr('s_' + diary.synergyId, 'Eco Synergy');
      return '✦ ' + synName + ' glows! ' + plantName + ' thrives with fresh life.';
    }
    const idx = diary.templateIdx || 0;
    if (idx === 0) return 'Morning light fills ' + themeName + '. Tree Frog naps beside ' + plantName + '.';
    if (idx === 1) return 'A gentle breeze passed; Firefly left fresh dew beside ' + plantName + '.';
    if (idx === 2) return themeName + ' is peaceful as Ladybug finishes patrolling ' + plantName + '.';
    return 'Soft mist forms on the glass while ' + plantName + ' soaks in today\'s sun.';
  },

  applyDevRichMode() {
    if (!DEV_RICH_MODE || !this.state) return;
    if (this.state.dew < DEV_MIN_DEW) this.state.dew = DEV_MIN_DEW;
    if (this.state.crystal < DEV_MIN_CRYSTAL) this.state.crystal = DEV_MIN_CRYSTAL;
  },

  onShow() {
    const now = Date.now();
    advanceTime(this.state, now);
    this.syncUI();
    this.startTimers();
    this.startStepSensor();
    this.tryAutoOpenDiary();
  },

  tryAutoOpenDiary() {
    if (!this.saveLoaded || this.diaryAutoChecked) return;
    this.diaryAutoChecked = true;
    const diary = getDailyDiary(this.state, Date.now());
    if (diary.canClaim && !this.modalOpen && !this.breathOpen) {
      this.openDiary();
    }
  },

  onHide() {
    this.stopTimers();
    this.stopStepSensor();
    this.saveState();
  },

  onDestroy() {
    this.stopTimers();
    this.stopStepSensor();
    this.saveState();
  },

  startStepSensor() {
    if (this.sensorActive) return;
    try {
      if (sensor && typeof sensor.subscribeStepCounter === 'function') {
        this.sensorActive = true;
        sensor.subscribeStepCounter({
          success: (ret) => {
            if (!ret || ret.steps === undefined) return;
            const res = applyStepCount(this.state, ret.steps);
            if (res.convertedSteps > 0) {
              this.saveState();
              this.syncUI();
              this.showToast(
                this.tr('toast_steps_1', '行走') + res.convertedSteps +
                this.tr('toast_steps_2', '步 +') + res.dewGain +
                this.tr('toast_steps_3', '露 植物加速')
              );
            }
          },
          fail: () => {
            this.sensorActive = false;
          }
        });
      }
    } catch (e) {
      this.sensorActive = false;
    }
  },

  stopStepSensor() {
    if (!this.sensorActive) return;
    this.sensorActive = false;
    try {
      if (sensor && typeof sensor.unsubscribeStepCounter === 'function') {
        sensor.unsubscribeStepCounter();
      }
    } catch (e) {}
  },

  startTimers() {
    this.stopTimers();
    this.tickTimer = setInterval(() => {
      const now = Date.now();
      const adv = advanceTime(this.state, now);
      if (adv.shinySlots && adv.shinySlots.length > 0) {
        this.showToast(this.tr('toast_shiny', '✦ 植物触发星光盛放！产出+50%'));
      }
      // 随机自然微阵雨（极低概率，制造惊喜氛围）
      if (now > this.rainUntil && this.state.humidity < 85 && Math.random() < 0.04) {
        this.triggerRain(now, 5500);
        this.state.humidity = 100;
        this.showToast(this.tr('toast_rain_auto', '瓶中飘起清爽小雨，湿度已回满'));
      }
      this.syncUI();
      this.saveState();
    }, 5000);

    this.lastAnimMs = Date.now();
    this.animTimer = setInterval(() => {
      this.stepAnimations();
    }, 160);
  },

  stopTimers() {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.animTimer !== null) {
      clearInterval(this.animTimer);
      this.animTimer = null;
    }
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  },

  setVal(key, val) {
    if (this[key] !== val) {
      this[key] = val;
    }
  },

  loadSavedState() {
    const got = { a: '', b: '', c: '', done: 0 };
    const finish = () => {
      got.done += 1;
      if (got.done < 3) return;
      this.saveLoaded = true;
      if (got.a) {
        try {
          const now = Date.now();
          const restored = decodeSaveChunks(got.a, got.b, got.c, now);
          if (restored) {
            this.state = restored;
            advanceTime(this.state, now);
            this.applyDevRichMode();
            const snap = encodeSaveChunks(this.state);
            this.lastSavedA = snap.a;
            this.lastSavedB = snap.b;
            this.lastSavedC = snap.c;
            this.syncUI();
          }
        } catch (e) {}
      }
      this.tryAutoOpenDiary();
    };
    try {
      storage.get({ key: SAVE_KEY_A, default: '', success: (v) => { got.a = v || ''; finish(); }, fail: () => { finish(); } });
      storage.get({ key: SAVE_KEY_B, default: '', success: (v) => { got.b = v || ''; finish(); }, fail: () => { finish(); } });
      storage.get({ key: SAVE_KEY_C, default: '', success: (v) => { got.c = v || ''; finish(); }, fail: () => { finish(); } });
    } catch (e) {
      this.saveLoaded = true;
      this.tryAutoOpenDiary();
    }
  },

  saveState() {
    try {
      const chunks = encodeSaveChunks(this.state);
      if (chunks.a !== this.lastSavedA) {
        this.lastSavedA = chunks.a;
        storage.set({ key: SAVE_KEY_A, value: chunks.a, success: () => {}, fail: () => {} });
      }
      if (chunks.b !== this.lastSavedB) {
        this.lastSavedB = chunks.b;
        storage.set({ key: SAVE_KEY_B, value: chunks.b, success: () => {}, fail: () => {} });
      }
      if (chunks.c !== this.lastSavedC) {
        this.lastSavedC = chunks.c;
        storage.set({ key: SAVE_KEY_C, value: chunks.c, success: () => {}, fail: () => {} });
      }
    } catch (e) {}
  },

  showToast(msg) {
    this.setVal('toastText', msg);
    this.setVal('toastVisible', true);
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.setVal('toastVisible', false);
      this.toastTimer = null;
    }, 1800);
  },

  triggerRain(now, durationMs) {
    this.rainUntil = now + durationMs;
    this.setVal('rainVis', true);
    // 下雨时小树蛙开心跳一下
    if (this.frogVis) {
      const a = this.actors.frog;
      const next = pickNextSpot(FROG_SPOTS, a.x, a.y);
      a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
      a.facingLeft = a.toX <= a.fromX;
      a.mode = 'jump'; a.timer = 0; a.duration = 0.56;
    }
  },

  syncUI() {
    const now = Date.now();
    const phase = getTimePhase(now);
    this.setVal('bgSrc', getThemeBgSrc(this.state.themeId, phase === 'night'));
    this.setVal('levelText', String(this.state.level));
    this.setVal('dewText', String(Math.floor(this.state.dew)));
    this.setVal('crystalText', String(Math.floor(this.state.crystal)));

    const synergy = getActiveSynergy(this.state);
    const boosted = now < this.state.boostUntil;
    this.setVal('hasSynergy', Boolean(synergy));
    const humVal = Math.round(this.state.humidity);
    if (synergy) {
      this.setVal('statusText', '✦ ' + this.tr('s_' + synergy.id, synergy.name) + ' · ' + this.tr('status_breath_short', '呼吸'));
    } else if (boosted) {
      const sp = this.isEn() ? ' ' : '';
      this.setVal('statusText', this.tr('status_hum', '湿度') + sp + humVal + '% ' + this.tr('status_boost', '光合+') + ' · ' + this.tr('status_breath_short', '呼吸'));
    } else {
      this.setVal('statusText', this.tr('status_hum', '湿度') + ' ' + humVal + '% · ' + this.tr('status_tap_breath', '点我呼吸'));
    }

    const diary = getDailyDiary(this.state, now);
    this.setVal('diaryDot', diary.canClaim);

    this.setVal('fogVisible', this.state.fogLevel >= 25);

    const care = getRecommendedCareAction(this.state);
    this.setVal('careIcon', care === 'wipe' ? IMG_WIPE : IMG_SPRAY);
    this.setVal('careBadge', this.state.fogLevel >= 25 || this.state.humidity < 55);

    const decor = getDecorById(this.state.decorId);
    if (decor && decor.id !== 'none') {
      const sz = decor.size || 76;
      const dFrames = DECOR_FRAMES[decor.id];
      this.setVal('decorVisible', true);
      if (!this.decorVisible || !dFrames || dFrames.indexOf(this.decorSrc) < 0) {
        this.setVal('decorSrc', dFrames ? dFrames[0] : ('/common/img/decor_' + decor.id + '.png'));
      }
      this.setVal('decorSize', sz);
      this.setVal('decorX', Math.round(decor.x - sz / 2));
      this.setVal('decorY', Math.round(decor.y - sz * 0.88));
    } else {
      this.setVal('decorVisible', false);
    }

    for (let i = 0; i < 4; i += 1) {
      this.syncSlot(i, now);
    }

    const active = getActiveCritters(this.state, now, phase);
    let hasFrog = false;
    let hasLadybug = false;
    let hasFirefly = false;
    let hasBfly = false;
    let hasGecko = false;
    let hasSnail = false;
    for (let i = 0; i < active.length; i += 1) {
      const cid = active[i].id;
      if (cid === 'tree_frog') hasFrog = true;
      else if (cid === 'ladybug') hasLadybug = true;
      else if (cid === 'firefly') hasFirefly = true;
      else if (cid === 'sakura_butterfly') hasBfly = true;
      else if (cid === 'sand_gecko') hasGecko = true;
      else if (cid === 'crystal_snail') hasSnail = true;
    }
    this.setVal('frogVis', hasFrog);
    this.setVal('bugVis', hasLadybug);
    this.setVal('flyVis', hasFirefly);
    this.setVal('bflyVis', hasBfly);
    this.setVal('geckoVis', hasGecko);
    this.setVal('snailVis', hasSnail);

    if (this.modalOpen) {
      this.syncModalCard();
    }
  },

  syncSlot(idx, now) {
    const p = 's' + idx;
    const slot = this.state.slots[idx];
    const pos = SLOT_POSITIONS[idx];
    if (!slot || !slot.plantId) {
      this.setVal(p + 'Has', false);
      this.setVal(p + 'Bub', false);
      this.setVal(p + 'Shiny', false);
      return;
    }
    const plant = getPlantById(slot.plantId);
    const stage = getSlotStage(slot);
    const baseSize = stage === 1 ? 68 : (stage === 2 ? 92 : 114);
    const bouncing = now < this.bounceUntil[idx];
    const w = Math.round(baseSize * (bouncing ? 1.12 : 1.0));
    const h = Math.round(baseSize * (bouncing ? 0.90 : 1.0));

    const pendingDew = Math.floor(slot.pendingDew);
    const pendingCrystal = Math.floor(slot.pendingCrystal);
    const hasBubble = pendingDew >= 1 || pendingCrystal >= 1;

    const sx = Math.round(pos.x - w / 2);
    this.setVal(p + 'Has', true);
    this.setVal(p + 'Src', stage === 1 ? IMG_SPROUT : ('/common/img/plant_' + plant.id + '.png'));
    this.setVal(p + 'X', sx);
    this.setVal(p + 'Y', Math.round(pos.y - h * 0.85));
    this.setVal(p + 'W', w);
    this.setVal(p + 'H', h);
    this.setVal(p + 'Shiny', Boolean(slot.shiny));
    this.setVal(p + 'StarX', sx + w - 22);
    this.setVal(p + 'Bub', hasBubble);
    if (hasBubble) {
      this.setVal(p + 'BubIcon', pendingCrystal > 0 ? IMG_CRYSTAL : IMG_DEW);
      this.setVal(p + 'BubTxt', pendingCrystal > 0 ? ('+' + pendingCrystal) : ('+' + pendingDew));
    }
  },

  stepAnimations() {
    const now = Date.now();
    const dt = Math.min(0.2, (now - this.lastAnimMs) / 1000);
    this.lastAnimMs = now;

    // A. 静心呼吸浮层激活时只推进呼吸圆环（零额外定时器）
    if (this.breathOpen) {
      this.stepBreathing(now);
      return;
    }

    // B. 恢复植物点击 Q 弹状态
    for (let i = 0; i < 4; i += 1) {
      if (this.bounceUntil[i] > 0 && now >= this.bounceUntil[i]) {
        this.bounceUntil[i] = 0;
        this.syncSlot(i, now);
      }
    }

    // 弹窗/日记打开时暂停背景动画，节省 JS 堆与渲染开销
    if (this.modalOpen || this.diaryOpen) return;

    // C. 逗宠爱心飘起淡出
    if (this.heartUntil > 0) {
      if (now >= this.heartUntil) {
        this.heartUntil = 0;
        this.setVal('heartVis', false);
      } else {
        const leftRatio = (this.heartUntil - now) / 1200;
        this.setVal('heartY', Math.round(this.heartBaseY - (1 - leftRatio) * 26));
      }
    }

    // D. 限时彩虹露珠奇遇刷新与悬浮（4 帧虹彩星光闪烁）
    if (this.rainbowUntil > 0) {
      if (now >= this.rainbowUntil) {
        this.rainbowUntil = 0;
        this.setVal('rainbowVis', false);
        this.nextRainbowCheckAt = now + 45000;
      } else {
        this.rainbowPhase += dt * 3.8;
        this.setVal('rainbowY', Math.round(this.rainbowBaseY + Math.sin(this.rainbowPhase) * 6));
        this.setVal('rainbowSrc', RAINBOW_FRAMES[Math.floor(this.rainbowPhase * 1.4) % RAINBOW_FRAMES.length]);
      }
    } else if (now >= this.nextRainbowCheckAt) {
      this.nextRainbowCheckAt = now + 45000;
      // 首次或概率刷出限时彩虹露珠（持续 16 秒）
      if (now - (this.state.lastRainbowAt || 0) >= 30000) {
        const spot = RAINBOW_SPOTS[Math.floor(Math.random() * RAINBOW_SPOTS.length)];
        this.rainbowBaseY = spot.y;
        this.rainbowPhase = 0;
        this.rainbowUntil = now + 16000;
        this.setVal('rainbowSrc', RAINBOW_FRAMES[0]);
        this.setVal('rainbowX', spot.x);
        this.setVal('rainbowY', spot.y);
        this.setVal('rainbowVis', true);
      }
    }

    // D2. 动态摆件 4 帧序列动画（竹泉倾水 / 风车转动 / 帐篷摇灯 / 灯笼摇曳 / 小屋炊烟）
    if (this.decorVisible) {
      const did = this.state.decorId;
      const dFrames = DECOR_FRAMES[did];
      if (dFrames) {
        this.decorPhase += dt;
        let seq = DECOR_SEQ_DEFAULT;
        let stepSec = 0.24;
        if (did === 'bamboo_fountain') {
          seq = DECOR_SEQ_FOUNTAIN;
          stepSec = 0.26;
        } else if (did === 'windmill') {
          seq = DECOR_SEQ_DEFAULT;
          stepSec = 0.18;
        } else if (did === 'elf_tent') {
          seq = DECOR_SEQ_TENT;
          stepSec = 0.28;
        } else if (did === 'stone_lantern') {
          seq = DECOR_SEQ_LANTERN;
          stepSec = 0.26;
        } else if (did === 'moss_hut') {
          seq = DECOR_SEQ_HUT;
          stepSec = 0.32;
        }
        const dfIdx = seq[Math.floor(this.decorPhase / stepSec) % seq.length];
        this.setVal('decorSrc', dFrames[dfIdx]);
      }
    }

    // E. 微型阵雨飘落
    if (this.rainUntil > 0) {
      if (now >= this.rainUntil) {
        this.rainUntil = 0;
        this.setVal('rainVis', false);
      } else {
        this.rainPhase += dt * 210;
        this.setVal('rainY0', 76 + (Math.round(this.rainPhase) % 240));
        this.setVal('rainY1', 76 + (Math.round(this.rainPhase + 65) % 240));
        this.setVal('rainY2', 76 + (Math.round(this.rainPhase + 135) % 240));
        this.setVal('rainY3', 76 + (Math.round(this.rainPhase + 195) % 240));
      }
    }

    // 1. 青翠小树蛙：序列帧（坐姿 -> 鼓腮眨眼 -> 蓄力蹲姿 -> 跃起飞扑 -> 落地）
    if (this.frogVis) {
      const a = this.actors.frog;
      a.timer += dt;
      a.phase += dt;
      let jumpY = 0;
      let frameIdx = 0;

      if (a.mode === 'idle') {
        frameIdx = FROG_IDLE_SEQ[Math.floor(a.phase / 0.32) % FROG_IDLE_SEQ.length];
        if (a.timer >= a.duration) {
          if (Math.random() < 0.25) {
            a.facingLeft = !a.facingLeft;
            a.timer = 0;
            a.duration = 1.6 + Math.random() * 1.4;
          } else {
            const next = pickNextSpot(FROG_SPOTS, a.x, a.y);
            a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
            a.facingLeft = a.toX <= a.fromX;
            a.mode = 'crouch'; a.timer = 0; a.duration = 0.26;
          }
        }
      } else if (a.mode === 'crouch') {
        frameIdx = 2;
        if (a.timer >= a.duration) {
          a.mode = 'jump'; a.timer = 0; a.duration = 0.56;
        }
      } else if (a.mode === 'jump') {
        const t = Math.min(1, a.timer / a.duration);
        a.x = a.fromX + (a.toX - a.fromX) * t;
        a.y = a.fromY + (a.toY - a.fromY) * t;
        jumpY = -Math.sin(t * Math.PI) * 34;
        frameIdx = 3;
        if (t >= 1) {
          a.mode = 'land'; a.timer = 0; a.duration = 0.20;
        }
      } else if (a.mode === 'land') {
        frameIdx = 2;
        if (a.timer >= a.duration) {
          a.mode = 'idle'; a.timer = 0; a.duration = 2.8 + Math.random() * 2.4;
        }
      }

      const frames = a.facingLeft ? FROG_FRAMES_L : FROG_FRAMES_R;
      this.setVal('frogSrc', frames[frameIdx]);
      this.setVal('frogX', Math.round(a.x - 29));
      this.setVal('frogY', Math.round(a.y - 48 + jumpY));
      this.setVal('frogW', 58);
      this.setVal('frogH', 58);
    }

    // 2. 红点小瓢虫：序列帧（待机歪头眨眼/掀翅 -> 小碎步交替爬行）
    if (this.bugVis) {
      const a = this.actors.ladybug;
      a.timer += dt;
      a.phase += dt;
      let frameIdx = 0;

      if (a.mode === 'pause') {
        frameIdx = BUG_IDLE_SEQ[Math.floor(a.phase / 0.30) % BUG_IDLE_SEQ.length];
        if (a.timer >= a.duration) {
          const next = pickNextSpot(LADYBUG_SPOTS, a.x, a.y);
          a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
          a.facingLeft = a.toX <= a.fromX;
          const dx = a.toX - a.fromX;
          const dy = a.toY - a.fromY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          a.mode = 'walk'; a.timer = 0; a.duration = Math.max(1.4, dist / 26);
        }
      } else {
        const t = Math.min(1, a.timer / a.duration);
        a.x = a.fromX + (a.toX - a.fromX) * t;
        a.y = a.fromY + (a.toY - a.fromY) * t;
        frameIdx = BUG_WALK_SEQ[Math.floor(a.phase / 0.16) % BUG_WALK_SEQ.length];
        if (t >= 1) {
          a.mode = 'pause'; a.timer = 0; a.duration = 1.8 + Math.random() * 2.2;
        }
      }

      const frames = a.facingLeft ? BUG_FRAMES_L : BUG_FRAMES_R;
      this.setVal('bugSrc', frames[frameIdx]);
      this.setVal('bugX', Math.round(a.x - 22));
      this.setVal('bugY', Math.round(a.y - 26));
    }

    // 3. 夜晚微光萤火虫：4 帧真实挥翅与微笑眨眼
    if (this.flyVis) {
      const a = this.actors.firefly;
      a.phase += dt;
      const p = a.phase * 0.72;
      const prevX = a.x;
      a.x = 233 + Math.sin(p) * 92 + Math.cos(p * 1.7) * 20;
      a.y = 158 + Math.sin(p * 2.0) * 32 + Math.cos(p * 0.9) * 12;
      a.facingLeft = a.x <= prevX;

      const frameIdx = FLY_SEQ[Math.floor(a.phase / 0.16) % FLY_SEQ.length];
      const frames = a.facingLeft ? FLY_FRAMES_L : FLY_FRAMES_R;
      this.setVal('flySrc', frames[frameIdx]);
      this.setVal('flyX', Math.round(a.x - 24));
      this.setVal('flyY', Math.round(a.y - 24));
      this.setVal('flyW', 48);
      this.setVal('flyH', 48);
    }

    // 4. 樱花小蝶（樱花瓶专属）：4 帧真实振翅、抬头与微笑眨眼
    if (this.bflyVis) {
      const a = this.actors.butterfly;
      a.phase += dt;
      const p = a.phase * 0.85;
      const prevX = a.x;
      a.x = 233 + Math.cos(p) * 96 + Math.sin(p * 1.6) * 18;
      a.y = 154 + Math.sin(p * 1.8) * 34;
      a.facingLeft = a.x <= prevX;

      const frameIdx = BFLY_SEQ[Math.floor(a.phase / 0.16) % BFLY_SEQ.length];
      const frames = a.facingLeft ? BFLY_FRAMES_L : BFLY_FRAMES_R;
      this.setVal('bflySrc', frames[frameIdx]);
      this.setVal('bflyX', Math.round(a.x - 26));
      this.setVal('bflyY', Math.round(a.y - 26));
      this.setVal('bflyW', 52);
      this.setVal('bflyH', 52);
    }

    // 5. 迷你小壁虎（暖沙瓶专属）：序列帧（抬头张望/歪头眯眼/高翘尾巴/小步爬行）
    if (this.geckoVis) {
      const a = this.actors.gecko;
      a.timer += dt;
      a.phase += dt;
      let frameIdx = 0;

      if (a.mode === 'pause') {
        frameIdx = GECKO_IDLE_SEQ[Math.floor(a.phase / 0.28) % GECKO_IDLE_SEQ.length];
        if (a.timer >= a.duration) {
          if (Math.random() < 0.30) {
            a.facingLeft = !a.facingLeft;
            a.timer = 0;
            a.duration = 2.0 + Math.random() * 1.8;
          } else {
            const next = pickNextSpot(GECKO_SPOTS, a.x, a.y);
            a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
            a.facingLeft = a.toX <= a.fromX;
            a.mode = 'walk'; a.timer = 0; a.duration = 1.6;
          }
        }
      } else {
        const t = Math.min(1, a.timer / a.duration);
        a.x = a.fromX + (a.toX - a.fromX) * t;
        a.y = a.fromY + (a.toY - a.fromY) * t;
        frameIdx = GECKO_WALK_SEQ[Math.floor(a.phase / 0.16) % GECKO_WALK_SEQ.length];
        if (t >= 1) {
          a.mode = 'pause'; a.timer = 0; a.duration = 2.6 + Math.random() * 2.2;
        }
      }

      const frames = a.facingLeft ? GECKO_FRAMES_L : GECKO_FRAMES_R;
      this.setVal('geckoSrc', frames[frameIdx]);
      this.setVal('geckoX', Math.round(a.x - 29));
      this.setVal('geckoY', Math.round(a.y - 38));
    }

    // 6. 透明小蜗牛（稀有植物+高湿度专属）：伸颈滑行与抬头眯眼/害羞卷触角
    if (this.snailVis) {
      const a = this.actors.snail;
      a.phase += dt;
      const frameIdx = SNAIL_SEQ[Math.floor(a.phase / 0.34) % SNAIL_SEQ.length];
      // 仅在滑行帧 (0, 2) 前进，抬头/害羞帧停下来自然互动
      if (frameIdx === 0 || frameIdx === 2) {
        a.x += a.dir * dt * 13;
      }
      if (a.x > 256) {
        a.x = 256;
        a.dir = -1;
      } else if (a.x < 132) {
        a.x = 132;
        a.dir = 1;
      }
      const frames = a.dir < 0 ? SNAIL_FRAMES_L : SNAIL_FRAMES_R;
      this.setVal('snailSrc', frames[frameIdx]);
      this.setVal('snailX', Math.round(a.x - 24));
      this.setVal('snailY', Math.round(a.y - 28));
    }
  },

  // === 15 秒静心呼吸互动 ===
  openBreath() {
    this.breathStartAt = Date.now();
    this.setVal('breathTitle', this.tr('breath_title', '静心呼吸'));
    this.setVal('breathOpen', true);
    this.setVal('breathSize', 96);
    this.setVal('breathRadius', 48);
    this.setVal('breathSecText', '15s');
    this.setVal('breathCue', this.tr('breath_in', '慢慢吸气…'));
  },

  closeBreath() {
    this.setVal('breathOpen', false);
  },

  stepBreathing(now) {
    const elapsed = (now - this.breathStartAt) / 1000;
    const total = 15;
    if (elapsed >= total) {
      this.setVal('breathOpen', false);
      const res = completeBreathingSession(this.state, now);
      this.triggerRain(now, 4000);
      this.saveState();
      this.syncUI();
      this.showToast(
        this.tr('toast_breath_done', '呼吸完成 湿度100%') + ' +' + res.dew + this.tr('unit_dew', '露') +
        ' +' + res.crystal + this.tr('unit_crystal', '晶')
      );
      return;
    }
    const rem = Math.ceil(total - elapsed);
    this.setVal('breathSecText', rem + 's');

    // 7.5 秒一个完整呼吸周期（3.2s 吸气 -> 1.3s 屏息 -> 3.0s 呼气）
    const cycle = elapsed % 7.5;
    let ratio = 0;
    let cue = this.tr('breath_in', '慢慢吸气…');
    if (cycle < 3.2) {
      ratio = cycle / 3.2;
      cue = this.tr('breath_in', '慢慢吸气…');
    } else if (cycle < 4.5) {
      ratio = 1.0;
      cue = this.tr('breath_hold', '轻柔屏息…');
    } else {
      ratio = 1.0 - (cycle - 4.5) / 3.0;
      cue = this.tr('breath_out', '缓缓呼气…');
    }
    const sz = Math.round(92 + ratio * 88);
    this.setVal('breathSize', sz);
    this.setVal('breathRadius', Math.round(sz / 2));
    this.setVal('breathCue', cue);
  },

  // === 每日生态微日记 ===
  openDiary() {
    const diary = getDailyDiary(this.state, Date.now());
    this.setVal('diaryTitle', this.tr('diary_title', diary.title));
    this.setVal('diaryText', this.formatDiaryText(diary));
    this.setVal('diarySub', diary.canClaim
      ? (this.tr('diary_sub_claim', '今日补给：') + '+' + diary.rewardDew + this.tr('unit_dew_full', '露珠') +
         '  +' + diary.rewardCrystal + this.tr('unit_crystal_full', '晨露晶'))
      : (this.tr('diary_sub_done', '今日已签收 · 已同步步数 ') + (this.state.totalStepsSynced || 0) + this.tr('diary_steps_unit', ' 步')));
    this.setVal('diaryBtnText', diary.canClaim ? this.tr('diary_btn_claim', '收下晨露') : this.tr('diary_btn_done', '知道啦'));
    this.setVal('diaryOpen', true);
  },

  closeDiary() {
    this.setVal('diaryOpen', false);
  },

  claimDiary() {
    const res = claimDailyDiary(this.state, Date.now());
    this.setVal('diaryOpen', false);
    if (res.ok) {
      this.saveState();
      this.syncUI();
      this.showToast(
        this.tr('toast_diary_claimed', '收下晨露') + ' +' + res.dew + this.tr('unit_dew', '露') +
        ' +' + res.crystal + this.tr('unit_crystal', '晶')
      );
    }
  },

  // === 限时彩虹露珠 ===
  tapRainbowDew() {
    if (!this.rainbowVis) return;
    const now = Date.now();
    this.rainbowUntil = 0;
    this.setVal('rainbowVis', false);
    this.nextRainbowCheckAt = now + 50000;
    const res = claimRainbowDew(this.state, now);
    this.saveState();
    this.syncUI();
    this.showToast(
      this.tr('toast_rainbow', '✦ 捕获彩虹露珠') + ' +' + res.dew + this.tr('unit_dew', '露') +
      ' +' + res.crystal + this.tr('unit_crystal', '晶')
    );
  },

  // === 植物槽位交互 ===
  tapSlot(idx) {
    const slot = this.state.slots[idx];
    if (!slot || !slot.plantId) {
      this.openShopForSlot(idx);
      return;
    }
    const now = Date.now();
    this.bounceUntil[idx] = now + 260;
    const res = harvestSlot(this.state, idx);
    this.saveState();
    this.syncUI();

    if (res.dew > 0 || res.crystal > 0) {
      let txt = slot.shiny ? this.tr('toast_shiny_harvest', '✦星光丰收 ') : '';
      if (res.dew > 0) txt += '+' + res.dew + this.tr('unit_dew_full', '露珠') + ' ';
      if (res.crystal > 0) txt += '+' + res.crystal + this.tr('unit_crystal_full', '晨露晶');
      if (res.levelUp && res.levelUp.leveledUp) {
        txt = this.tr('toast_level_up', '升级 Lv.') + this.state.level + ' +' + res.levelUp.crystalBonus + this.tr('unit_crystal', '晶');
      }
      this.showToast(txt);
    } else {
      const plant = getPlantById(slot.plantId);
      const pct = Math.round(getSlotProgress(slot) * 100);
      const tag = slot.shiny ? this.tr('toast_shiny_tag', '✦星光 ') : '';
      const pName = this.tr('p_' + plant.id, plant.name);
      this.showToast(tag + pName + ' ' + (pct >= 100 ? this.tr('toast_bloomed', '已盛放') : pct + '%'));
    }
  },

  // === 小生物逗宠交互（含连点 3 次爱心彩蛋 & 访客图鉴收录） ===
  tapCritter(id) {
    const now = Date.now();
    let fxX = 220;
    let fxY = 260;

    if (id === 'tree_frog') {
      const a = this.actors.frog;
      const next = pickNextSpot(FROG_SPOTS, a.x, a.y);
      a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
      a.facingLeft = a.toX <= a.fromX;
      a.mode = 'jump'; a.timer = 0; a.duration = 0.54;
      fxX = Math.round(a.x - 15); fxY = Math.round(a.y - 68);
    } else if (id === 'ladybug') {
      const a = this.actors.ladybug;
      const next = pickNextSpot(LADYBUG_SPOTS, a.x, a.y);
      a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
      a.facingLeft = a.toX <= a.fromX;
      a.mode = 'walk'; a.timer = 0; a.duration = 0.85;
      fxX = Math.round(a.x - 15); fxY = Math.round(a.y - 54);
    } else if (id === 'sand_gecko') {
      const a = this.actors.gecko;
      const next = pickNextSpot(GECKO_SPOTS, a.x, a.y);
      a.fromX = a.x; a.fromY = a.y; a.toX = next.x; a.toY = next.y;
      a.facingLeft = a.toX <= a.fromX;
      a.mode = 'walk'; a.timer = 0; a.duration = 0.9;
      fxX = Math.round(a.x - 15); fxY = Math.round(a.y - 60);
    } else if (id === 'crystal_snail') {
      const a = this.actors.snail;
      a.dir = -a.dir;
      fxX = Math.round(a.x - 15); fxY = Math.round(a.y - 56);
    } else if (id === 'sakura_butterfly') {
      fxX = Math.round(this.actors.butterfly.x - 15);
      fxY = Math.round(this.actors.butterfly.y - 46);
    } else if (id === 'firefly') {
      fxX = Math.round(this.actors.firefly.x - 15);
      fxY = Math.round(this.actors.firefly.y - 46);
    }

    // 3 秒内连点同一只小生物 3 次触发爱心彩蛋
    if (this.tapComboId === id && now - this.tapComboTime <= 3000) {
      this.tapComboCount += 1;
    } else {
      this.tapComboId = id;
      this.tapComboCount = 1;
    }
    this.tapComboTime = now;

    let comboTriggered = false;
    if (this.tapComboCount >= 3) {
      this.tapComboCount = 0;
      comboTriggered = true;
      triggerCritterCombo(this.state);
      this.heartBaseY = fxY;
      this.heartUntil = now + 1200;
      this.setVal('heartX', fxX);
      this.setVal('heartY', fxY);
      this.setVal('heartVis', true);
    }

    const res = interactCritter(this.state, id, now);
    this.saveState();
    this.syncUI();

    if (res.bookCompleted) {
      this.showToast(this.tr('toast_book_done', '✦ 访客图鉴集齐！+200露 +10晶'));
    } else if (res.newlyDiscovered) {
      this.showToast(
        this.tr('toast_new_pet', '✦ 收录新访客！') + '+' + res.dew + this.tr('unit_dew', '露') +
        (res.crystal > 0 ? (' +' + res.crystal + this.tr('unit_crystal', '晶')) : '')
      );
    } else if (comboTriggered) {
      this.showToast(this.tr('toast_pet_combo', '♥ 小家伙超开心！+5露珠'));
    } else if (res.rewarded) {
      let msg = '+' + res.dew + this.tr('unit_dew_full', '露珠');
      if (res.crystal > 0) msg += ' +' + res.crystal + this.tr('unit_crystal_full', '晨露晶');
      this.showToast(msg);
    } else {
      this.showToast(this.tr('toast_pet_hop', '小家伙开心蹦了蹦'));
    }
  },

  tapCare() {
    const now = Date.now();
    const res = performSmartCare(this.state, now);
    if (res.action === 'spray') {
      this.triggerRain(now, 4500);
    }
    this.saveState();
    this.syncUI();
    if (res.action === 'wipe') {
      this.showToast(res.crystal > 0
        ? (this.tr('toast_wipe_ok', '擦净雾气 +') + res.crystal + this.tr('unit_crystal_full', '晨露晶'))
        : this.tr('toast_glass_clean', '玻璃亮晶晶'));
    } else {
      this.showToast(res.needed
        ? this.tr('toast_spray_ok', '细雨滋润 湿度100% 光合+50%')
        : this.tr('toast_spray_done', '清爽阵雨完成'));
    }
  },

  // === 商店 / 生态箱（摆件·瓶子·访客·羁绊）弹窗 ===
  openShop() {
    this.openShopForSlot(-1);
  },

  openShopForSlot(slotId) {
    this.setVal('modalMode', 'shop');
    this.pendingSlotId = slotId;
    this.modalIndex = 0;
    this.setVal('modalTitle', this.tr('modal_shop', '植物图鉴商店'));
    this.setVal('modalOpen', true);
    this.syncModalCard();
  },

  openDecor() {
    this.setVal('modalMode', 'decor');
    this.setVal('decorTab', 'decor');
    this.modalIndex = 0;
    this.setVal('modalTitle', this.tr('modal_decor', '生态瓶造景'));
    this.setVal('modalOpen', true);
    this.syncModalCard();
  },

  closeModal() {
    this.setVal('modalOpen', false);
  },

  switchDecorTab(tab) {
    this.setVal('decorTab', tab);
    this.modalIndex = 0;
    if (tab === 'critter') {
      const cnt = this.state.discoveredCritters ? this.state.discoveredCritters.length : 0;
      this.setVal('modalTitle', this.tr('modal_critter', '访客图鉴') + ' ' + cnt + '/' + CRITTERS.length);
    } else if (tab === 'synergy') {
      this.setVal('modalTitle', this.tr('modal_synergy', '生态主题羁绊'));
    } else {
      this.setVal('modalTitle', this.tr('modal_decor', '生态瓶造景'));
    }
    this.syncModalCard();
  },

  getModalList() {
    if (this.modalMode === 'shop') return PLANTS;
    if (this.decorTab === 'decor') return DECORS;
    if (this.decorTab === 'theme') return THEMES;
    if (this.decorTab === 'critter') return CRITTERS;
    return SYNERGIES;
  },

  prevCard() {
    const list = this.getModalList();
    this.modalIndex = (this.modalIndex - 1 + list.length) % list.length;
    this.syncModalCard();
  },

  nextCard() {
    const list = this.getModalList();
    this.modalIndex = (this.modalIndex + 1) % list.length;
    this.syncModalCard();
  },

  syncModalCard() {
    const list = this.getModalList();
    const item = list[this.modalIndex];
    this.setVal('cardDisabled', false);
    const uDew = this.tr('unit_dew', '露');
    const uCry = this.tr('unit_crystal', '晶');

    if (this.modalMode === 'shop') {
      const unlocked = this.state.unlockedPlants.indexOf(item.id) >= 0;
      this.setVal('cardImg', '/common/img/plant_' + item.id + '.png');
      this.setVal('cardName', this.tr('p_' + item.id, item.name));
      this.setVal('cardMeta', item.dewPerHour + ' ' + this.tr('unit_dew_hr', '露珠/时') + ' · ' + Math.round(item.growSec / 60) + this.tr('unit_min', '分熟'));
      if (unlocked) {
        this.setVal('cardBtnText', this.tr('btn_plant', '立即种植'));
      } else {
        const p = [];
        if (item.costDew > 0) p.push(item.costDew + uDew);
        if (item.costCrystal > 0) p.push(item.costCrystal + uCry);
        this.setVal('cardBtnText', this.tr('btn_unlock', '解锁') + '(' + p.join(' ') + ')');
        if (this.state.dew < item.costDew || this.state.crystal < item.costCrystal) {
          this.setVal('cardDisabled', true);
        }
      }
    } else if (this.decorTab === 'decor') {
      const unlocked = this.state.unlockedDecors.indexOf(item.id) >= 0;
      const equipped = this.state.decorId === item.id;
      this.setVal('cardImg', item.id === 'none' ? '/common/img/ui_decor.png' : ('/common/img/decor_' + item.id + '.png'));
      this.setVal('cardName', this.tr('d_' + item.id, item.name));
      this.setVal('cardMeta', item.bonusRate > 0 ? (this.tr('meta_bonus', '产出 +') + Math.round(item.bonusRate * 100) + '%') : this.tr('meta_blank', '自然留白'));
      if (equipped) {
        this.setVal('cardBtnText', this.tr('btn_equipped', '已摆放'));
        this.setVal('cardDisabled', true);
      } else if (unlocked) {
        this.setVal('cardBtnText', this.tr('btn_equip', '换上摆件'));
      } else {
        const p = [];
        if (item.costDew > 0) p.push(item.costDew + uDew);
        if (item.costCrystal > 0) p.push(item.costCrystal + uCry);
        this.setVal('cardBtnText', this.tr('btn_buy', '购买') + '(' + p.join(' ') + ')');
        if (this.state.dew < item.costDew || this.state.crystal < item.costCrystal) {
          this.setVal('cardDisabled', true);
        }
      }
    } else if (this.decorTab === 'theme') {
      const unlocked = this.state.unlockedThemes.indexOf(item.id) >= 0;
      const equipped = this.state.themeId === item.id;
      this.setVal('cardImg', '/common/img/thumb_' + item.id + '.png');
      this.setVal('cardName', this.tr('t_' + item.id, item.name));
      this.setVal('cardMeta', 'Lv.' + item.unlockLevel + (item.costCrystal > 0 ? (' / ' + item.costCrystal + uCry) : ''));
      if (equipped) {
        this.setVal('cardBtnText', this.tr('btn_in_use', '使用中'));
        this.setVal('cardDisabled', true);
      } else if (unlocked) {
        this.setVal('cardBtnText', this.tr('btn_switch', '切换地形'));
      } else {
        this.setVal('cardBtnText', this.tr('btn_unlock', '解锁') + '(' + item.costCrystal + uCry + ')');
        if (this.state.crystal < item.costCrystal) {
          this.setVal('cardDisabled', true);
        }
      }
    } else if (this.decorTab === 'critter') {
      const disc = this.state.discoveredCritters && this.state.discoveredCritters.indexOf(item.id) >= 0;
      const cName = this.tr('c_' + item.id, item.name);
      this.setVal('cardImg', '/common/img/critter_' + item.id + '_left.png');
      this.setVal('cardName', disc ? ('✦ ' + cName) : cName);
      this.setVal('cardMeta', this.tr('cc_' + item.id, item.conditionDesc));
      this.setVal('cardBtnText', disc ? this.tr('btn_found_back', '已收录 · 返回') : this.tr('btn_unfound_back', '待发现 · 返回'));
      this.setVal('cardDisabled', !disc);
    } else {
      const activeSyn = getActiveSynergy(this.state);
      const isOn = activeSyn && activeSyn.id === item.id;
      const sName = this.tr('s_' + item.id, item.name);
      this.setVal('cardImg', '/common/img/thumb_' + item.themeId + '.png');
      this.setVal('cardName', (isOn ? '✦ ' : '') + sName);
      this.setVal('cardMeta', this.tr('sm_' + item.id, item.recipeDesc + ' · ' + item.effectDesc));
      this.setVal('cardBtnText', isOn ? this.tr('btn_syn_on_back', '羁绊已激活 · 返回') : this.tr('btn_syn_off_back', '待搭配 · 返回'));
      this.setVal('cardDisabled', !isOn);
    }
  },

  confirmCard() {
    if (this.modalMode === 'decor' && (this.decorTab === 'critter' || this.decorTab === 'synergy')) {
      this.closeModal();
      return;
    }
    if (this.cardDisabled) {
      this.showToast(this.tr('toast_disabled', '资源不足或已使用'));
      return;
    }
    const list = this.getModalList();
    const item = list[this.modalIndex];

    if (this.modalMode === 'shop') {
      const res = plantInSlot(this.state, item.id, this.pendingSlotId, Date.now());
      if (res.ok) {
        this.saveState();
        this.closeModal();
        this.syncUI();
        this.showToast(this.tr('toast_planted', '种下 ') + this.tr('p_' + item.id, item.name));
      } else {
        this.showToast(res.reason === 'no_crystal' ? this.tr('toast_no_crystal', '晨露晶不足') : this.tr('toast_no_dew', '露珠不足'));
      }
    } else if (this.decorTab === 'decor') {
      const res = selectDecor(this.state, item.id);
      if (res.ok) {
        this.saveState();
        this.closeModal();
        this.syncUI();
        this.showToast(this.tr('toast_equipped', '已摆放 ') + this.tr('d_' + item.id, item.name));
      } else {
        this.showToast(res.reason === 'no_crystal' ? this.tr('toast_no_crystal', '晨露晶不足') : this.tr('toast_no_dew', '露珠不足'));
      }
    } else {
      const res = selectTheme(this.state, item.id);
      if (res.ok) {
        this.saveState();
        this.closeModal();
        this.syncUI();
        this.showToast(this.tr('toast_switched', '切换 ') + this.tr('t_' + item.id, item.name));
      } else {
        this.showToast(this.tr('toast_no_crystal', '晨露晶不足'));
      }
    }
  }
};
