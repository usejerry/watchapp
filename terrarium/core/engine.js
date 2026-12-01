// 《掌心生态瓶》纯离线核心养成引擎
// 不依赖 DOM / 浏览器 / 鸿蒙 API，手表原生与网页预览共用同一份逻辑

import {
  SLOT_POSITIONS,
  PLANTS,
  THEMES,
  DECORS,
  CRITTERS,
  SYNERGIES,
  getPlantById,
  getThemeById,
  getDecorById,
  getCritterById
} from './catalog.js';

export const SAVE_VERSION = 1;
export const MAX_OFFLINE_SEC = 12 * 3600; // 单次离线最多结算 12 小时
export const HUMIDITY_DECAY_PER_HOUR = 8; // 每小时湿度下降 8%
export const FOG_GROW_PER_HOUR = 12;      // 每小时玻璃雾气增加 12%
export const BOOST_DURATION_MS = 2 * 3600 * 1000; // 喷水光合加速 2 小时 (+50%)
export const CRITTER_COOLDOWN_MS = 30 * 1000;     // 小生物互动奖励冷却 30 秒

export function expRequiredForLevel(level) {
  return 40 + (level - 1) * 35;
}

/**
 * 根据本地小时判断昼夜阶段：day / dusk / night
 */
export function getTimePhase(dateOrMs) {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  const h = d.getHours();
  if (h >= 19 || h < 6) return 'night';
  if (h >= 17 && h < 19) return 'dusk';
  return 'day';
}

/**
 * 创建初始新存档（默认在中央主位种好一株进入成长期的熊童子，开局即有视觉与露珠可点）
 */
export function createInitialState(nowMs = Date.now()) {
  const slots = SLOT_POSITIONS.map((pos) => ({
    slotId: pos.id,
    plantId: null,
    plantedAt: 0,
    growthSec: 0,
    pendingDew: 0,
    pendingCrystal: 0,
    shiny: false
  }));

  // 初始赠送 1 株熊童子在中央主位，且已成长 60% 并带有 12 颗待收露珠，打开即可体验收割
  slots[1] = {
    slotId: 1,
    plantId: 'bear_paw',
    plantedAt: nowMs - 600 * 1000,
    growthSec: 540,
    pendingDew: 12,
    pendingCrystal: 0,
    shiny: false
  };

  return {
    ver: SAVE_VERSION,
    lastTick: nowMs,
    level: 1,
    exp: 0,
    dew: 100,
    crystal: 3,
    humidity: 82,
    fogLevel: 25, // 轻微雾气，方便新手体验擦拭
    boostUntil: 0,
    themeId: 'moss_forest',
    decorId: 'none',
    slots,
    unlockedPlants: ['bear_paw'],
    unlockedThemes: ['moss_forest'],
    unlockedDecors: ['none'],
    critterLastTap: {},
    discoveredCritters: [],
    critterBookClaimed: false,
    lastDiaryDate: '',
    stepCredit: 0,
    totalStepsSynced: 0,
    lastRainbowAt: 0,
    stats: {
      totalDewHarvested: 0,
      totalSprays: 0,
      totalWipes: 0
    }
  };
}

/**
 * 校验并修复外部反序列化的存档，避免版本迭代或坏数据崩溃
 */
export function hydrateState(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== 'object') {
    return createInitialState(nowMs);
  }
  const base = createInitialState(nowMs);
  const slots = SLOT_POSITIONS.map((pos, idx) => {
    const src = Array.isArray(raw.slots) && raw.slots[idx] ? raw.slots[idx] : null;
    if (!src || !src.plantId || !getPlantById(src.plantId)) {
      return {
        slotId: pos.id,
        plantId: null,
        plantedAt: 0,
        growthSec: 0,
        pendingDew: 0,
        pendingCrystal: 0,
        shiny: false
      };
    }
    return {
      slotId: pos.id,
      plantId: src.plantId,
      plantedAt: Number(src.plantedAt) || nowMs,
      growthSec: Math.max(0, Number(src.growthSec) || 0),
      pendingDew: Math.max(0, Number(src.pendingDew) || 0),
      pendingCrystal: Math.max(0, Number(src.pendingCrystal) || 0),
      shiny: Boolean(src.shiny)
    };
  });

  return {
    ver: SAVE_VERSION,
    lastTick: Number(raw.lastTick) || nowMs,
    level: Math.max(1, Math.floor(Number(raw.level) || 1)),
    exp: Math.max(0, Number(raw.exp) || 0),
    dew: Math.max(0, Number(raw.dew) || 0),
    crystal: Math.max(0, Number(raw.crystal) || 0),
    humidity: clamp(Number(raw.humidity !== undefined && raw.humidity !== null ? raw.humidity : base.humidity), 0, 100),
    fogLevel: clamp(Number(raw.fogLevel !== undefined && raw.fogLevel !== null ? raw.fogLevel : base.fogLevel), 0, 100),
    boostUntil: Math.max(0, Number(raw.boostUntil) || 0),
    themeId: getThemeById(raw.themeId).id,
    decorId: getDecorById(raw.decorId).id,
    slots,
    unlockedPlants: Array.isArray(raw.unlockedPlants) && raw.unlockedPlants.length
      ? uniqueList(raw.unlockedPlants)
      : ['bear_paw'],
    unlockedThemes: Array.isArray(raw.unlockedThemes) && raw.unlockedThemes.length
      ? uniqueList(raw.unlockedThemes)
      : ['moss_forest'],
    unlockedDecors: Array.isArray(raw.unlockedDecors) && raw.unlockedDecors.length
      ? uniqueList(raw.unlockedDecors)
      : ['none'],
    critterLastTap: raw.critterLastTap && typeof raw.critterLastTap === 'object'
      ? shallowCopy(raw.critterLastTap)
      : {},
    discoveredCritters: Array.isArray(raw.discoveredCritters)
      ? uniqueList(raw.discoveredCritters)
      : [],
    critterBookClaimed: Boolean(raw.critterBookClaimed),
    lastDiaryDate: typeof raw.lastDiaryDate === 'string' ? raw.lastDiaryDate : '',
    stepCredit: Math.max(0, Number(raw.stepCredit) || 0),
    totalStepsSynced: Math.max(0, Number(raw.totalStepsSynced) || 0),
    lastRainbowAt: Math.max(0, Number(raw.lastRainbowAt) || 0),
    stats: {
      totalDewHarvested: Number(raw.stats && raw.stats.totalDewHarvested) || 0,
      totalSprays: Number(raw.stats && raw.stats.totalSprays) || 0,
      totalWipes: Number(raw.stats && raw.stats.totalWipes) || 0
    }
  };
}

/**
 * 计算植物当前成长阶段：0=空, 1=幼芽, 2=成长, 3=盛放
 */
export function getSlotStage(slot) {
  if (!slot || !slot.plantId) return 0;
  const plant = getPlantById(slot.plantId);
  if (!plant) return 0;
  const ratio = slot.growthSec / plant.growSec;
  if (ratio >= 1) return 3;
  if (ratio >= 0.35) return 2;
  return 1;
}

export function getSlotProgress(slot) {
  if (!slot || !slot.plantId) return 0;
  const plant = getPlantById(slot.plantId);
  if (!plant || plant.growSec <= 0) return 1;
  return clamp(slot.growthSec / plant.growSec, 0, 1);
}

/**
 * 检测当前是否激活了主题生态羁绊
 */
export function getActiveSynergy(state) {
  for (let i = 0; i < SYNERGIES.length; i += 1) {
    const syn = SYNERGIES[i];
    if (syn.themeId && state.themeId !== syn.themeId) continue;
    if (syn.decorId && state.decorId !== syn.decorId) continue;
    let allPlantsOk = true;
    for (let j = 0; j < syn.requiredPlants.length; j += 1) {
      const reqId = syn.requiredPlants[j];
      let found = false;
      for (let s = 0; s < state.slots.length; s += 1) {
        if (state.slots[s] && state.slots[s].plantId === reqId) {
          found = true;
          break;
        }
      }
      if (!found) {
        allPlantsOk = false;
        break;
      }
    }
    if (allPlantsOk) return syn;
  }
  return null;
}

/**
 * 推进离线/在线时间（带防时钟回拨与 12 小时封顶保护）
 */
export function advanceTime(state, nowMs = Date.now()) {
  const rawDeltaSec = (nowMs - state.lastTick) / 1000;
  if (rawDeltaSec <= 0) {
    // 时钟被回调，重置锚点但不倒扣数据
    state.lastTick = nowMs;
    return { deltaSec: 0, grewSlots: [], dewAdded: 0, shinySlots: [] };
  }

  const deltaSec = Math.min(rawDeltaSec, MAX_OFFLINE_SEC);
  const deltaHours = deltaSec / 3600;
  const synergy = getActiveSynergy(state);
  const humidityDecayRate = HUMIDITY_DECAY_PER_HOUR * (synergy ? synergy.humidityDecayMult : 1.0);

  // 1. 湿度衰减与雾气累积（植物永不枯死，湿度为 0 仅暂停成长与降低产出）
  const avgHumidity = Math.max(0, state.humidity - (humidityDecayRate * deltaHours) / 2);
  state.humidity = clamp(state.humidity - humidityDecayRate * deltaHours, 0, 100);
  state.fogLevel = clamp(state.fogLevel + FOG_GROW_PER_HOUR * deltaHours, 0, 100);

  // 2. 光合加速系数 + 摆件加成 + 生态羁绊加成
  const isBoosted = nowMs < state.boostUntil || state.lastTick < state.boostUntil;
  const boostMult = isBoosted ? 1.5 : 1.0;
  const decor = getDecorById(state.decorId);
  const decorMult = 1 + (decor ? decor.bonusRate : 0) + (synergy ? synergy.dewBonus : 0);
  const crystalSynergyMult = synergy ? synergy.crystalMult : 1.0;
  const humidityMult = avgHumidity > 15 ? 1.0 : 0.25; // 缺水时慢速休眠，永不枯死

  let dewAdded = 0;
  const grewSlots = [];
  const shinySlots = [];

  for (let i = 0; i < state.slots.length; i += 1) {
    const slot = state.slots[i];
    if (!slot.plantId) continue;
    const plant = getPlantById(slot.plantId);
    if (!plant) continue;

    const prevStage = getSlotStage(slot);
    if (avgHumidity > 10 && slot.growthSec < plant.growSec) {
      slot.growthSec = Math.min(plant.growSec, slot.growthSec + deltaSec * boostMult);
    }
    const newStage = getSlotStage(slot);
    if (newStage > prevStage) {
      grewSlots.push({ slotId: slot.slotId, plantId: slot.plantId, stage: newStage });
      // 刚步入盛放期时，高湿度/光合加速有机会触发星光稀有变异（产出 +50%）
      if (newStage === 3 && !slot.shiny && (avgHumidity >= 75 || isBoosted)) {
        const shinyProb = isBoosted ? 0.35 : 0.18;
        if (deterministicRoll(nowMs + i * 313 + slot.plantedAt, shinyProb)) {
          slot.shiny = true;
          shinySlots.push(slot.slotId);
        }
      }
    }

    // 阶段 2 和 3 开始稳定产露珠，星光变异植物额外 +50%
    const stageMult = newStage === 3 ? 1.25 : newStage === 2 ? 0.85 : 0.35;
    const shinyMult = slot.shiny ? 1.5 : 1.0;
    const maxPending = Math.round(plant.dewPerHour * 10 * shinyMult);
    const produced = plant.dewPerHour * deltaHours * stageMult * boostMult * decorMult * humidityMult * shinyMult;
    const before = slot.pendingDew;
    slot.pendingDew = Math.min(maxPending, slot.pendingDew + produced);
    dewAdded += Math.max(0, slot.pendingDew - before);

    // 盛放期每满 2 小时有保底/概率凝结一颗晨露晶（最多暂存 3 颗）
    if (newStage === 3 && slot.pendingCrystal < 3 && deltaHours >= 0.5) {
      const expected = deltaHours * plant.crystalChance * 0.6 * crystalSynergyMult * (slot.shiny ? 1.3 : 1.0);
      const whole = Math.floor(expected);
      const frac = expected - whole;
      const extra = deterministicRoll(nowMs + i * 97, frac) ? 1 : 0;
      slot.pendingCrystal = Math.min(3, slot.pendingCrystal + whole + extra);
    }
  }

  state.lastTick = nowMs;
  return { deltaSec, grewSlots, dewAdded, shinySlots };
}

/**
 * 增加经验并处理升级（每次升级赠送 2 颗晨露晶）
 */
export function addExp(state, amount) {
  if (amount <= 0) return { leveledUp: false, levelsGained: 0, crystalBonus: 0 };
  state.exp += amount;
  let levelsGained = 0;
  let crystalBonus = 0;
  while (state.exp >= expRequiredForLevel(state.level)) {
    state.exp -= expRequiredForLevel(state.level);
    state.level += 1;
    levelsGained += 1;
    crystalBonus += 2;
  }
  if (crystalBonus > 0) {
    state.crystal += crystalBonus;
  }
  return { leveledUp: levelsGained > 0, levelsGained, crystalBonus };
}

/**
 * 收获指定槽位的露珠与晨露晶
 */
export function harvestSlot(state, slotId) {
  const slot = state.slots[slotId];
  if (!slot || !slot.plantId) {
    return { ok: false, dew: 0, crystal: 0, levelUp: null };
  }
  const dew = Math.floor(slot.pendingDew);
  const crystal = Math.floor(slot.pendingCrystal);
  if (dew <= 0 && crystal <= 0) {
    return { ok: true, dew: 0, crystal: 0, poked: true, levelUp: null };
  }
  slot.pendingDew -= dew;
  slot.pendingCrystal -= crystal;
  state.dew += dew;
  state.crystal += crystal;
  state.stats.totalDewHarvested += dew;

  const expGain = Math.max(2, Math.round(dew * 0.4) + crystal * 8);
  const levelUp = addExp(state, expGain);
  return { ok: true, dew, crystal, poked: true, levelUp };
}

/**
 * 喷水保湿：恢复 100% 湿度，开启 2 小时光合加速，给予少量经验
 */
export function sprayWater(state, nowMs = Date.now()) {
  const needed = state.humidity < 95;
  state.humidity = 100;
  state.boostUntil = Math.max(state.boostUntil, nowMs + BOOST_DURATION_MS);
  state.stats.totalSprays += 1;
  const expGain = needed ? 8 : 1;
  const levelUp = addExp(state, expGain);
  return { ok: true, needed, expGain, levelUp };
}

/**
 * 擦拭玻璃雾气：清除雾气，雾气 >= 20 时奖励 1 颗晨露晶与经验
 */
export function wipeFog(state) {
  const hadFog = state.fogLevel >= 20;
  state.fogLevel = 0;
  state.stats.totalWipes += 1;
  let crystal = 0;
  let expGain = 0;
  if (hadFog) {
    crystal = 1;
    expGain = 10;
    state.crystal += crystal;
  }
  const levelUp = addExp(state, expGain);
  return { ok: true, hadFog, crystal, expGain, levelUp };
}

/**
 * 智能照料按钮：有可见雾气(>=25%)优先擦雾，否则喷水
 */
export function getRecommendedCareAction(state) {
  if (state.fogLevel >= 25) return 'wipe';
  return 'spray';
}

export function performSmartCare(state, nowMs = Date.now()) {
  const action = getRecommendedCareAction(state);
  if (action === 'wipe') {
    const r = wipeFog(state);
    r.action = 'wipe';
    return r;
  }
  const r = sprayWater(state, nowMs);
  r.action = 'spray';
  return r;
}

/**
 * 购买/解锁植物
 */
export function unlockPlant(state, plantId) {
  const plant = getPlantById(plantId);
  if (!plant) return { ok: false, reason: 'not_found' };
  if (state.unlockedPlants.indexOf(plantId) >= 0) return { ok: true, already: true };
  if (state.dew < plant.costDew) return { ok: false, reason: 'no_dew' };
  if (state.crystal < plant.costCrystal) return { ok: false, reason: 'no_crystal' };

  state.dew -= plant.costDew;
  state.crystal -= plant.costCrystal;
  state.unlockedPlants.push(plantId);
  const levelUp = addExp(state, 18);
  return { ok: true, levelUp };
}

/**
 * 在指定槽位种植已解锁的植物（如果该槽位未传，自动找第一个空位）
 */
export function plantInSlot(state, plantId, slotId = -1, nowMs = Date.now()) {
  const plant = getPlantById(plantId);
  if (!plant) return { ok: false, reason: 'not_found' };
  if (state.unlockedPlants.indexOf(plantId) < 0) {
    const buy = unlockPlant(state, plantId);
    if (!buy.ok) return buy;
  }

  let targetIdx = slotId;
  if (targetIdx < 0 || targetIdx >= state.slots.length) {
    targetIdx = -1;
    for (let i = 0; i < state.slots.length; i += 1) {
      if (!state.slots[i].plantId) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) targetIdx = 0; // 满槽时默认替换 0 号位
  }

  state.slots[targetIdx] = {
    slotId: targetIdx,
    plantId,
    plantedAt: nowMs,
    growthSec: 0,
    pendingDew: 0,
    pendingCrystal: 0,
    shiny: false
  };
  const levelUp = addExp(state, 6);
  return { ok: true, slotId: targetIdx, levelUp };
}

/**
 * 解锁并切换生态瓶地形主题
 */
export function selectTheme(state, themeId) {
  const theme = getThemeById(themeId);
  if (!theme) return { ok: false, reason: 'not_found' };
  if (state.unlockedThemes.indexOf(theme.id) < 0) {
    if (state.level < theme.unlockLevel && state.crystal < theme.costCrystal) {
      return { ok: false, reason: 'locked', needLevel: theme.unlockLevel, needCrystal: theme.costCrystal };
    }
    if (state.crystal < theme.costCrystal) {
      return { ok: false, reason: 'no_crystal' };
    }
    state.crystal -= theme.costCrystal;
    state.unlockedThemes.push(theme.id);
    addExp(state, 20);
  }
  state.themeId = theme.id;
  return { ok: true, themeId: theme.id };
}

/**
 * 解锁并切换微景观摆件
 */
export function selectDecor(state, decorId) {
  const decor = getDecorById(decorId);
  if (!decor) return { ok: false, reason: 'not_found' };
  if (state.unlockedDecors.indexOf(decor.id) < 0) {
    if (state.dew < decor.costDew) return { ok: false, reason: 'no_dew' };
    if (state.crystal < decor.costCrystal) return { ok: false, reason: 'no_crystal' };
    state.dew -= decor.costDew;
    state.crystal -= decor.costCrystal;
    state.unlockedDecors.push(decor.id);
    addExp(state, 15);
  }
  state.decorId = decor.id;
  return { ok: true, decorId: decor.id };
}

/**
 * 计算当前生态瓶里活跃的小生物列表（含 3 只主题/稀有隐藏访客）
 */
export function getActiveCritters(state, nowMs = Date.now(), forcedPhase = null) {
  const phase = forcedPhase || getTimePhase(nowMs);
  let plantedCount = 0;
  let hasRarePlant = false;
  for (let i = 0; i < state.slots.length; i += 1) {
    const pid = state.slots[i] && state.slots[i].plantId;
    if (pid) {
      plantedCount += 1;
      if (pid === 'glow_mushroom' || pid === 'haworthia') {
        hasRarePlant = true;
      }
    }
  }
  const active = [];

  if (phase === 'night') {
    active.push(getCritterById('firefly'));
  } else if (plantedCount >= 1) {
    active.push(getCritterById('ladybug'));
  }

  if (state.humidity >= 60 && plantedCount >= 1) {
    active.push(getCritterById('tree_frog'));
  }

  // 主题与稀有植物专属隐藏访客
  if (state.themeId === 'sakura_zen') {
    active.push(getCritterById('sakura_butterfly'));
  }
  if (state.themeId === 'succulent_desert') {
    active.push(getCritterById('sand_gecko'));
  }
  if ((hasRarePlant || state.themeId === 'coral_cove' || state.themeId === 'aurora_snow') && state.humidity >= 70) {
    active.push(getCritterById('crystal_snail'));
  }

  const out = [];
  for (let i = 0; i < active.length; i += 1) {
    if (active[i]) out.push(active[i]);
  }
  return out;
}

/**
 * 点击逗小生物获得惊喜奖励（带 30 秒冷却 + 访客图鉴收录）
 */
export function interactCritter(state, critterId, nowMs = Date.now()) {
  const critter = getCritterById(critterId);
  if (!critter) return { ok: false };

  if (!Array.isArray(state.discoveredCritters)) {
    state.discoveredCritters = [];
  }
  let newlyDiscovered = false;
  let bookCompleted = false;
  if (state.discoveredCritters.indexOf(critterId) < 0) {
    state.discoveredCritters.push(critterId);
    newlyDiscovered = true;
    if (!state.critterBookClaimed && state.discoveredCritters.length >= CRITTERS.length) {
      state.critterBookClaimed = true;
      bookCompleted = true;
      state.dew += 200;
      state.crystal += 10;
      addExp(state, 50);
    }
  }

  const last = state.critterLastTap[critterId] || 0;
  const ready = nowMs - last >= CRITTER_COOLDOWN_MS;
  if (!ready) {
    return {
      ok: true,
      rewarded: false,
      dew: 0,
      crystal: 0,
      newlyDiscovered,
      bookCompleted
    };
  }
  state.critterLastTap[critterId] = nowMs;
  state.dew += critter.rewardDew;
  state.crystal += critter.rewardCrystal;
  const levelUp = addExp(state, 5);
  return {
    ok: true,
    rewarded: true,
    dew: critter.rewardDew,
    crystal: critter.rewardCrystal,
    levelUp,
    newlyDiscovered,
    bookCompleted
  };
}

/**
 * 连点逗宠 3 次彩蛋奖励
 */
export function triggerCritterCombo(state) {
  state.dew += 5;
  const levelUp = addExp(state, 3);
  return { ok: true, dew: 5, levelUp };
}

/**
 * 手表计步器同步：每新增 200 步转化为 +10 露珠并加速植物成长 60 秒
 */
export function applyStepCount(state, currentSteps) {
  const steps = Math.max(0, Math.floor(Number(currentSteps) || 0));
  if (state.stepCredit === undefined || state.stepCredit === null) {
    state.stepCredit = 0;
  }
  if (steps < state.stepCredit) {
    // 跨天清零保护
    state.stepCredit = steps;
    return { ok: true, convertedSteps: 0, dewGain: 0, growthBoostSec: 0 };
  }
  const delta = steps - state.stepCredit;
  const chunks = Math.floor(delta / 200);
  if (chunks <= 0) {
    return { ok: true, convertedSteps: 0, dewGain: 0, growthBoostSec: 0 };
  }
  const convertedSteps = chunks * 200;
  state.stepCredit += convertedSteps;
  state.totalStepsSynced = (state.totalStepsSynced || 0) + convertedSteps;

  const dewGain = chunks * 10;
  const growthBoostSec = chunks * 60;
  state.dew += dewGain;
  for (let i = 0; i < state.slots.length; i += 1) {
    const slot = state.slots[i];
    if (!slot || !slot.plantId) continue;
    const plant = getPlantById(slot.plantId);
    if (plant && slot.growthSec < plant.growSec) {
      slot.growthSec = Math.min(plant.growSec, slot.growthSec + growthBoostSec);
    }
  }
  addExp(state, chunks * 3);
  return { ok: true, convertedSteps, dewGain, growthBoostSec };
}

/**
 * 格式化本地日期字符串 YYYY-MM-DD
 */
export function getDateKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}

/**
 * 生成今日生态微日记内容
 */
export function getDailyDiary(state, nowMs = Date.now()) {
  const dateKey = getDateKey(nowMs);
  const canClaim = state.lastDiaryDate !== dateKey;
  const theme = getThemeById(state.themeId);
  let plantId = '';
  let plantName = '苔藓嫩芽';
  for (let i = 0; i < state.slots.length; i += 1) {
    if (state.slots[i] && state.slots[i].plantId) {
      const p = getPlantById(state.slots[i].plantId);
      if (p) {
        plantId = p.id;
        plantName = p.name;
        break;
      }
    }
  }
  const synergy = getActiveSynergy(state);
  const templates = [
    '晨光照进' + theme.name + '，小树蛙正守着你的' + plantName + '打盹。',
    '昨夜微风轻拂，萤火虫在' + plantName + '旁绕了三圈留下晨露。',
    theme.name + '里一片宁静，红点小瓢虫刚巡逻完你的' + plantName + '。',
    '玻璃壁凝起温柔水雾，' + plantName + '正悄悄吸收着今天的阳光。'
  ];
  const daySeed = new Date(nowMs).getDate();
  const templateIdx = daySeed % templates.length;
  let text = templates[templateIdx];
  if (synergy) {
    text = '✦ ' + synergy.name + '共鸣中！' + plantName + '散发着格外清新的生机。';
  }
  return {
    dateKey,
    canClaim,
    title: '今日生态日记',
    text,
    templateIdx,
    themeId: theme.id,
    plantId,
    synergyId: synergy ? synergy.id : '',
    rewardDew: 30,
    rewardCrystal: 1
  };
}

/**
 * 领取今日生态微日记补给
 */
export function claimDailyDiary(state, nowMs = Date.now()) {
  const diary = getDailyDiary(state, nowMs);
  if (!diary.canClaim) {
    return { ok: false, already: true };
  }
  state.lastDiaryDate = diary.dateKey;
  state.dew += diary.rewardDew;
  state.crystal += diary.rewardCrystal;
  const levelUp = addExp(state, 12);
  return {
    ok: true,
    dew: diary.rewardDew,
    crystal: diary.rewardCrystal,
    levelUp
  };
}

/**
 * 完成 15 秒静心呼吸互动奖励
 */
export function completeBreathingSession(state, nowMs = Date.now()) {
  state.humidity = 100;
  state.boostUntil = Math.max(state.boostUntil, nowMs + 3600 * 1000);
  state.dew += 15;
  state.crystal += 1;
  const levelUp = addExp(state, 10);
  return { ok: true, dew: 15, crystal: 1, levelUp };
}

/**
 * 领取消失前的限时彩虹露珠奇遇
 */
export function claimRainbowDew(state, nowMs = Date.now()) {
  state.lastRainbowAt = nowMs;
  state.dew += 30;
  state.crystal += 2;
  const levelUp = addExp(state, 15);
  return { ok: true, dew: 30, crystal: 2, levelUp };
}

function shallowCopy(obj) {
  const out = {};
  for (const k in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      out[k] = obj[k];
    }
  }
  return out;
}

function uniqueList(arr) {
  const out = [];
  for (let i = 0; i < arr.length; i += 1) {
    if (out.indexOf(arr[i]) < 0) out.push(arr[i]);
  }
  return out;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function deterministicRoll(seed, prob) {
  if (prob <= 0) return false;
  if (prob >= 1) return true;
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) < prob;
}

export { SLOT_POSITIONS, PLANTS, THEMES, DECORS, CRITTERS, SYNERGIES };
