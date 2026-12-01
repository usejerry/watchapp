// 《掌心生态瓶》静态配置图鉴（手表端与网页端共用）
// 纯数据，零外部依赖，兼容 HarmonyOS Lite Wearable JS FA

export const SLOT_POSITIONS = [
  { id: 0, name: '左前苔坡', x: 136, y: 278, scale: 0.92, zIndex: 12 },
  { id: 1, name: '中央主位', x: 218, y: 258, scale: 1.08, zIndex: 11 },
  { id: 2, name: '右前溪石', x: 330, y: 278, scale: 0.92, zIndex: 12 },
  { id: 3, name: '右后高台', x: 296, y: 206, scale: 0.80, zIndex: 9 }
];

export const THEMES = [
  {
    id: 'moss_forest',
    name: '苔藓森林瓶',
    desc: '翠绿苔藓与清澈鹅卵石，夜晚有萤火虫',
    unlockLevel: 1,
    costCrystal: 0,
    dayTint: 'rgba(255, 250, 235, 0.0)',
    duskTint: 'rgba(255, 148, 72, 0.22)',
    nightTint: 'rgba(12, 26, 62, 0.48)'
  },
  {
    id: 'succulent_desert',
    name: '多肉暖沙瓶',
    desc: '暖色细沙与红陶碎石，自带大漠落日余晖',
    unlockLevel: 3,
    costCrystal: 10,
    dayTint: 'rgba(255, 212, 145, 0.20)',
    duskTint: 'rgba(255, 118, 56, 0.30)',
    nightTint: 'rgba(34, 24, 58, 0.50)'
  },
  {
    id: 'sakura_zen',
    name: '樱花微景瓶',
    desc: '淡粉落樱与白沙枯山水，静谧治愈',
    unlockLevel: 5,
    costCrystal: 20,
    dayTint: 'rgba(255, 196, 214, 0.20)',
    duskTint: 'rgba(246, 138, 168, 0.26)',
    nightTint: 'rgba(36, 20, 56, 0.48)'
  },
  {
    id: 'coral_cove',
    name: '珊瑚海湾瓶',
    desc: '薄荷海湾白沙与珍珠贝石，夜晚泛微光',
    unlockLevel: 6,
    costCrystal: 25,
    dayTint: 'rgba(130, 235, 230, 0.18)',
    duskTint: 'rgba(110, 195, 235, 0.25)',
    nightTint: 'rgba(10, 32, 68, 0.48)'
  },
  {
    id: 'aurora_snow',
    name: '极光雪境瓶',
    desc: '纯净粉雪与冰川卵石，夜空极光流转',
    unlockLevel: 8,
    costCrystal: 30,
    dayTint: 'rgba(205, 228, 255, 0.18)',
    duskTint: 'rgba(165, 190, 245, 0.25)',
    nightTint: 'rgba(14, 24, 58, 0.48)'
  }
];

export const PLANTS = [
  {
    id: 'bear_paw',
    name: '熊童子多肉',
    rarity: 'common',
    rarityLabel: '普通',
    costDew: 0,
    costCrystal: 0,
    growSec: 900,        // 15 分钟完全成熟（分 3 阶段）
    dewPerHour: 18,
    crystalChance: 0.08,
    glowsAtNight: false,
    desc: '胖乎乎的小熊爪，点一下会 Q 弹晃动'
  },
  {
    id: 'maidenhair_fern',
    name: '卷叶铁线蕨',
    rarity: 'common',
    rarityLabel: '普通',
    costDew: 40,
    costCrystal: 0,
    growSec: 1200,       // 20 分钟
    dewPerHour: 26,
    crystalChance: 0.10,
    glowsAtNight: false,
    desc: '轻盈柔嫩的羽状蕨叶，最爱湿润水雾'
  },
  {
    id: 'snow_succulent',
    name: '白雪姬多肉',
    rarity: 'common',
    rarityLabel: '普通',
    costDew: 90,
    costCrystal: 0,
    growSec: 1800,       // 30 分钟
    dewPerHour: 36,
    crystalChance: 0.12,
    glowsAtNight: false,
    desc: '披着银白细绒毛，盛放时开出粉红小花'
  },
  {
    id: 'pennywort',
    name: '迷你铜钱草',
    rarity: 'common',
    rarityLabel: '普通',
    costDew: 160,
    costCrystal: 0,
    growSec: 2400,       // 40 分钟
    dewPerHour: 48,
    crystalChance: 0.14,
    glowsAtNight: false,
    desc: '圆润翠绿小伞叶，寓意招财与好运'
  },
  {
    id: 'glow_mushroom',
    name: '蓝光小蘑菇',
    rarity: 'rare',
    rarityLabel: '稀有',
    costDew: 240,
    costCrystal: 3,
    growSec: 3600,       // 60 分钟
    dewPerHour: 72,
    crystalChance: 0.22,
    glowsAtNight: true,
    desc: '夜晚会散发梦幻幽蓝微光，吸引萤火虫'
  },
  {
    id: 'haworthia',
    name: '冰晶玉露',
    rarity: 'rare',
    rarityLabel: '稀有',
    costDew: 360,
    costCrystal: 6,
    growSec: 5400,       // 90 分钟
    dewPerHour: 98,
    crystalChance: 0.28,
    glowsAtNight: true,
    desc: '剔透如翡翠果冻，在阳光与月光下皆闪耀'
  }
];

export const DECORS = [
  {
    id: 'none',
    name: '原生态留白',
    desc: '纯粹的苔藓与鹅卵石自然景观',
    costDew: 0,
    costCrystal: 0,
    bonusRate: 0,
    x: 0,
    y: 0
  },
  {
    id: 'moss_hut',
    name: '苔藓小木屋',
    desc: '森林精灵的秘密小屋，全体产出 +10%',
    costDew: 120,
    costCrystal: 0,
    bonusRate: 0.10,
    x: 78,
    y: 294,
    size: 76
  },
  {
    id: 'stone_lantern',
    name: '日式石灯笼',
    desc: '夜晚点亮暖黄微光，全体产出 +15%',
    costDew: 200,
    costCrystal: 4,
    bonusRate: 0.15,
    x: 388,
    y: 286,
    size: 72
  },
  {
    id: 'bamboo_fountain',
    name: '鹿威竹泉',
    desc: '竹筒接水清脆敲石，全体产出 +18%',
    costDew: 180,
    costCrystal: 2,
    bonusRate: 0.18,
    x: 82,
    y: 294,
    size: 78
  },
  {
    id: 'windmill',
    name: '微风小风车',
    desc: '山坡木屋风车悠悠转动，全体产出 +22%',
    costDew: 260,
    costCrystal: 5,
    bonusRate: 0.22,
    x: 382,
    y: 284,
    size: 80
  },
  {
    id: 'elf_tent',
    name: '精灵小帐篷',
    desc: '暖光提灯随微风轻晃，全体产出 +25%',
    costDew: 320,
    costCrystal: 6,
    bonusRate: 0.25,
    x: 80,
    y: 294,
    size: 78
  }
];

export const CRITTERS = [
  {
    id: 'ladybug',
    name: '红点小瓢虫',
    conditionDesc: '白天或傍晚随机来访',
    x: 170,
    y: 312,
    rewardDew: 6,
    rewardCrystal: 0
  },
  {
    id: 'tree_frog',
    name: '青翠小树蛙',
    conditionDesc: '湿度 ≥ 60% 时趴在苔藓上休息',
    x: 298,
    y: 314,
    rewardDew: 10,
    rewardCrystal: 1
  },
  {
    id: 'firefly',
    name: '微光萤火虫',
    conditionDesc: '夜晚（19:00–05:59）自动现身',
    x: 235,
    y: 146,
    rewardDew: 12,
    rewardCrystal: 1
  },
  {
    id: 'sakura_butterfly',
    name: '樱花小蝶',
    conditionDesc: '切换「樱花微景瓶」时翩翩来访',
    x: 228,
    y: 152,
    rewardDew: 15,
    rewardCrystal: 1
  },
  {
    id: 'sand_gecko',
    name: '迷你小壁虎',
    conditionDesc: '切换「多肉暖沙瓶」时在暖沙探头',
    x: 288,
    y: 316,
    rewardDew: 15,
    rewardCrystal: 1
  },
  {
    id: 'crystal_snail',
    name: '透明小蜗牛',
    conditionDesc: '海湾/雪境或稀有植物且湿度≥70%来访',
    x: 162,
    y: 326,
    rewardDew: 18,
    rewardCrystal: 2
  }
];

export const SYNERGIES = [
  {
    id: 'forest_haven',
    name: '森林秘境',
    themeId: 'moss_forest',
    decorId: 'moss_hut',
    requiredPlants: ['maidenhair_fern'],
    dewBonus: 0.25,
    crystalMult: 1.0,
    humidityDecayMult: 1.0,
    effectDesc: '露珠产出 +25%',
    recipeDesc: '苔藓瓶 + 小木屋 + 卷叶铁线蕨'
  },
  {
    id: 'sakura_zen_set',
    name: '枯山禅意',
    themeId: 'sakura_zen',
    decorId: 'stone_lantern',
    requiredPlants: ['snow_succulent'],
    dewBonus: 0.15,
    crystalMult: 2.0,
    humidityDecayMult: 1.0,
    effectDesc: '晨露晶概率 2x',
    recipeDesc: '樱花瓶 + 石灯笼 + 白雪姬多肉'
  },
  {
    id: 'desert_oasis',
    name: '大漠绿洲',
    themeId: 'succulent_desert',
    decorId: null,
    requiredPlants: ['bear_paw', 'haworthia'],
    dewBonus: 0.20,
    crystalMult: 1.0,
    humidityDecayMult: 0.5,
    effectDesc: '保湿加倍 露珠+20%',
    recipeDesc: '暖沙瓶 + 熊童子 + 冰晶玉露'
  },
  {
    id: 'coral_tide',
    name: '潮汐涌泉',
    themeId: 'coral_cove',
    decorId: 'bamboo_fountain',
    requiredPlants: ['pennywort'],
    dewBonus: 0.30,
    crystalMult: 1.3,
    humidityDecayMult: 0.7,
    effectDesc: '保湿且产出 +30%',
    recipeDesc: '珊瑚海湾瓶 + 鹿威竹泉 + 铜钱草'
  },
  {
    id: 'aurora_breeze',
    name: '极光风吟',
    themeId: 'aurora_snow',
    decorId: 'windmill',
    requiredPlants: ['snow_succulent'],
    dewBonus: 0.25,
    crystalMult: 2.0,
    humidityDecayMult: 1.0,
    effectDesc: '产出+25% 晶2x',
    recipeDesc: '极光雪境瓶 + 小风车 + 白雪姬'
  }
];

export function getPlantById(id) {
  for (let i = 0; i < PLANTS.length; i += 1) {
    if (PLANTS[i].id === id) return PLANTS[i];
  }
  return null;
}

export function getThemeById(id) {
  for (let i = 0; i < THEMES.length; i += 1) {
    if (THEMES[i].id === id) return THEMES[i];
  }
  return THEMES[0];
}

export function getDecorById(id) {
  for (let i = 0; i < DECORS.length; i += 1) {
    if (DECORS[i].id === id) return DECORS[i];
  }
  return DECORS[0];
}

export function getCritterById(id) {
  for (let i = 0; i < CRITTERS.length; i += 1) {
    if (CRITTERS[i].id === id) return CRITTERS[i];
  }
  return null;
}
