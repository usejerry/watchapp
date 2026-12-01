import assert from 'node:assert/strict';
import {
  createInitialState,
  hydrateState,
  advanceTime,
  getSlotStage,
  harvestSlot,
  sprayWater,
  wipeFog,
  performSmartCare,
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
  claimRainbowDew,
  MAX_OFFLINE_SEC
} from '../engine.js';

const BASE_TIME = new Date('2026-11-30T10:00:00+08:00').getTime();

// 1. 初始状态检查
{
  const state = createInitialState(BASE_TIME);
  assert.equal(state.level, 1);
  assert.equal(state.dew, 100);
  assert.equal(state.crystal, 3);
  assert.equal(state.slots.length, 4);
  assert.equal(state.slots[1].plantId, 'bear_paw');
  assert.equal(getSlotStage(state.slots[1]), 2);
  assert.equal(state.slots[1].pendingDew, 12);
}

// 2. 收获露珠 + 经验增长
{
  const state = createInitialState(BASE_TIME);
  const res = harvestSlot(state, 1);
  assert.equal(res.ok, true);
  assert.equal(res.dew, 12);
  assert.equal(state.dew, 112);
  assert.equal(state.slots[1].pendingDew, 0);
  assert.ok(state.exp > 0);
}

// 3. 离线时间推进：成长到盛放 + 湿度下降 + 雾气增长 + 12小时封顶 + 防回拨
{
  const state = createInitialState(BASE_TIME);
  // 倒拨时钟不崩溃、不倒扣
  const backRes = advanceTime(state, BASE_TIME - 3600 * 1000);
  assert.equal(backRes.deltaSec, 0);
  assert.equal(state.humidity, 82);

  // 快进 24 小时，应被封顶在 MAX_OFFLINE_SEC (12 小时)
  const forwardRes = advanceTime(state, state.lastTick + 24 * 3600 * 1000);
  assert.equal(forwardRes.deltaSec, MAX_OFFLINE_SEC);
  assert.equal(getSlotStage(state.slots[1]), 3);
  assert.ok(state.slots[1].pendingDew > 12);
  assert.ok(state.humidity < 82);
  assert.ok(state.fogLevel > 25);
}

// 4. 智能照料：可见雾气(>=25，含开局默认25)先擦雾奖晨露晶，否则喷水满湿度
{
  const state = createInitialState(BASE_TIME);
  assert.equal(state.fogLevel, 25);
  const r1 = performSmartCare(state, BASE_TIME);
  assert.equal(r1.action, 'wipe');
  assert.equal(r1.crystal, 1);
  assert.equal(state.fogLevel, 0);

  state.humidity = 50;
  const r2 = performSmartCare(state, BASE_TIME);
  assert.equal(r2.action, 'spray');
  assert.equal(state.humidity, 100);
  assert.ok(state.boostUntil > BASE_TIME);
}

// 5. 购买种植、摆件与小生物昼夜互动
{
  const state = createInitialState(BASE_TIME);
  const plantRes = plantInSlot(state, 'maidenhair_fern', 0, BASE_TIME);
  assert.equal(plantRes.ok, true);
  assert.equal(state.slots[0].plantId, 'maidenhair_fern');
  assert.equal(state.dew, 60);

  state.dew = 200;
  const decorRes = selectDecor(state, 'moss_hut');
  assert.equal(decorRes.ok, true);
  assert.equal(state.decorId, 'moss_hut');

  // 白天应有瓢虫和树蛙
  const dayCritters = getActiveCritters(state, BASE_TIME, 'day').map((c) => c.id);
  assert.ok(dayCritters.includes('ladybug'));
  assert.ok(dayCritters.includes('tree_frog'));

  // 夜晚应有萤火虫
  const nightCritters = getActiveCritters(state, BASE_TIME, 'night').map((c) => c.id);
  assert.ok(nightCritters.includes('firefly'));

  // 互动冷却保护
  const tap1 = interactCritter(state, 'tree_frog', BASE_TIME);
  assert.equal(tap1.rewarded, true);
  const tap2 = interactCritter(state, 'tree_frog', BASE_TIME + 5000);
  assert.equal(tap2.rewarded, false);
}

// 6. 坏存档容错恢复
{
  const restored = hydrateState({ dew: -10, slots: [{ plantId: 'invalid_id' }] }, BASE_TIME);
  assert.equal(restored.dew, 0);
  assert.equal(restored.slots.length, 4);
  assert.equal(restored.slots[0].plantId, null);
}

// 7. 解锁主题
{
  const state = createInitialState(BASE_TIME);
  state.crystal = 15;
  state.level = 3;
  const res = selectTheme(state, 'succulent_desert');
  assert.equal(res.ok, true);
  assert.equal(state.themeId, 'succulent_desert');
}

// 8. 新增玩法全链路：生态羁绊、隐藏访客收录与集齐、步数转化、每日微日记、静心呼吸、彩虹露珠、连点彩蛋
{
  const state = createInitialState(BASE_TIME);
  state.dew = 2000;
  state.crystal = 100;

  // 8.1 森林秘境羁绊：苔藓瓶 + 小木屋 + 卷叶铁线蕨
  assert.equal(getActiveSynergy(state), null);
  selectDecor(state, 'moss_hut');
  plantInSlot(state, 'maidenhair_fern', 0, BASE_TIME);
  const syn = getActiveSynergy(state);
  assert.ok(syn && syn.id === 'forest_haven');

  // 8.2 隐藏访客触发：稀有植物吸引小蜗牛，樱花瓶吸引樱花蝶，暖沙瓶吸引小壁虎
  plantInSlot(state, 'glow_mushroom', 2, BASE_TIME);
  state.humidity = 80;
  const mossCritters = getActiveCritters(state, BASE_TIME, 'day').map((c) => c.id);
  assert.ok(mossCritters.indexOf('crystal_snail') >= 0);

  selectTheme(state, 'sakura_zen');
  const sakuraCritters = getActiveCritters(state, BASE_TIME, 'day').map((c) => c.id);
  assert.ok(sakuraCritters.indexOf('sakura_butterfly') >= 0);

  selectTheme(state, 'succulent_desert');
  const desertCritters = getActiveCritters(state, BASE_TIME, 'day').map((c) => c.id);
  assert.ok(desertCritters.indexOf('sand_gecko') >= 0);

  // 8.3 集齐全部 6 种访客触发一次性图鉴大奖
  const allIds = ['ladybug', 'tree_frog', 'firefly', 'sakura_butterfly', 'sand_gecko', 'crystal_snail'];
  let lastRes = null;
  for (const id of allIds) {
    lastRes = interactCritter(state, id, BASE_TIME);
  }
  assert.equal(state.discoveredCritters.length, 6);
  assert.equal(lastRes.bookCompleted, true);
  assert.equal(state.critterBookClaimed, true);

  // 8.4 连点逗宠彩蛋
  const dewBeforeCombo = state.dew;
  triggerCritterCombo(state);
  assert.equal(state.dew, dewBeforeCombo + 5);

  // 8.5 计步转化露珠与成长加速 + 跨天清零保护
  const stepRes = applyStepCount(state, 450);
  assert.equal(stepRes.convertedSteps, 400);
  assert.equal(stepRes.dewGain, 20);
  assert.equal(stepRes.growthBoostSec, 120);
  const resetRes = applyStepCount(state, 50);
  assert.equal(resetRes.convertedSteps, 0);

  // 8.6 每日微日记领取（当天不可重复领）
  const diary1 = getDailyDiary(state, BASE_TIME);
  assert.equal(diary1.canClaim, true);
  const claim1 = claimDailyDiary(state, BASE_TIME);
  assert.equal(claim1.ok, true);
  const claim2 = claimDailyDiary(state, BASE_TIME);
  assert.equal(claim2.ok, false);

  // 8.7 静心呼吸与限时彩虹露珠
  state.humidity = 40;
  const breath = completeBreathingSession(state, BASE_TIME);
  assert.equal(breath.ok, true);
  assert.equal(state.humidity, 100);

  const rainbow = claimRainbowDew(state, BASE_TIME);
  assert.equal(rainbow.ok, true);
  assert.equal(rainbow.crystal, 2);

  // 8.8 新增 2 款主题瓶 + 3 款摆件 + 2 组羁绊 + 海湾雪境隐藏小蜗牛
  state.dew = 2000;
  state.crystal = 200;
  state.level = 10;
  selectTheme(state, 'coral_cove');
  selectDecor(state, 'bamboo_fountain');
  plantInSlot(state, 'pennywort', 1, BASE_TIME);
  assert.equal(getActiveSynergy(state).id, 'coral_tide');
  const coralCritters = getActiveCritters(state, BASE_TIME, 'day').map((c) => c.id);
  assert.ok(coralCritters.indexOf('crystal_snail') >= 0);

  selectTheme(state, 'aurora_snow');
  selectDecor(state, 'windmill');
  plantInSlot(state, 'snow_succulent', 2, BASE_TIME);
  assert.equal(getActiveSynergy(state).id, 'aurora_breeze');

  const tentRes = selectDecor(state, 'elf_tent');
  assert.equal(tentRes.ok, true);
}

console.log('ALL TERRARIUM ENGINE TESTS PASSED');
