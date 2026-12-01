# 《掌心生态瓶 / Pocket Terrarium》华为手表应用市场上架物料与操作指南

> **应用包名（Bundle Name）**：`com.klaus.pocketterrarium`  
> **版本号**：`1.0.0`（`versionCode: 1000000`）  
> **支持设备**：HarmonyOS Lite Wearable（466×466 圆屏，如 HUAWEI WATCH GT 4 / GT 5 等）  
> **支持语言**：简体中文 (`zh-CN`) + 英文 (`en-US`，默认回退语言)  
> **网络与付费**：纯离线单机、无内购、无广告

---

## 一、AGC 后台创建应用与申请发布证书（你需要操作的步骤）

1. 登录 [AppGallery Connect (AGC)](https://developer.huawei.com/consumer/cn/service/up/agc/index.html)
2. **创建应用**：
   - 进入 **我的应用** → **新建应用**
   - 平台选择：**HarmonyOS 应用**
   - 支持设备勾选：**运动手表（Lite Wearable）**
   - 应用名称：`掌心生态瓶`（默认语言选简体中文，后续在「应用信息」添加 `en-US` 英文）
   - 软件包名（Bundle Name）：**务必严格填写** `com.klaus.pocketterrarium`
   - 应用分类建议：**非游戏 → 运动健康 / 生活实用 / 个性主题**（中国大陆上架千万不要选“游戏”类目，否则会要求提供游戏版号）
3. **申请发布数字证书（`.cer`）**：
   - 进入 **用户与访问** → **证书管理** → **新增证书**
   - 证书类型选择：**发布证书**
   - 上传本地已为你生成好的 CSR 文件：
     `terrarium/native/signing/pocket_terrarium_release.csr`
   - 提交后下载生成的 `.cer` 文件，重命名为 `pocket_terrarium_release.cer` 并放入 `terrarium/native/signing/`
4. **申请发布 Profile（`.p7b`）**：
   - 进入 **证书、App ID 和 Profile** → **Profile 管理** → **添加**
   - 应用选择刚创建的 `com.klaus.pocketterrarium`
   - 类型选择：**发布（Release）**
   - 证书勾选刚刚创建的发布证书
   - 提交后下载 `.p7b` 文件，重命名为 `pocket_terrarium_release.p7b` 并放入 `terrarium/native/signing/`
5. **回来告诉我“证书放好了”**：
   - 我会立即将签名配置写入 `terrarium/native/build-profile.json5`，并帮你编译出**已签名的正式上架 `.app` / `.hap` 包**！

---

## 二、中文商店详情文案（中国大陆）

### 应用名称
`掌心生态瓶`

### 一句话简介（≤ 30 字）
`腕上昼夜微景观，集静心呼吸与步数陪伴于一体的治愈生态瓶`

### 详细应用介绍
```text
把一片会呼吸的迷你自然装进手腕。

《掌心生态瓶》是一款专为华为圆形智能手表打造的纯离线治愈系微景观陪伴应用，将自然昼夜光影、15 秒静心呼吸练习与日常步行激励融为一体，陪你度过每一个专注与放松的片刻。

【核心特色】
• 真实昼夜光影变化
  自动同步设备现实时间，从清晨阳光到夜晚星光柔和切换。白天有红点小瓢虫巡逻，入夜后微光萤火虫悄然飞舞。

• 15 秒腕上静心呼吸
  点击顶部状态栏即可开启 15 秒呼吸引导（吸气—屏息—呼气），配合柔和光环律动放松身心；完成后瓶中还会飘起一阵清爽微雨，滋润整座生态瓶。

• 步行步数转化为自然生机
  支持本地读取手表计步数据，每行走 200 步即可化作清澈露珠并加速植物舒展，让日常每一步都看得见成长。

• 五大微景观生态瓶与丰富绿植
  包含苔藓森林、多肉暖沙、樱花微景、珊瑚海湾、极光雪境 5 套日夜双景生态瓶，搭配 6 种清新绿植、5 款动态微缩摆件（竹泉、风车、石灯笼等）与 6 位自然小访客。

• 零打扰、纯离线、零广告
  无需登录账号、无需网络连接、无广告无弹窗，全部数据仅保存在手表本地，抬腕即享片刻宁静。
```

### 权限使用说明（AGC 后台权限栏填写）
- `ohos.permission.ACTIVITY_MOTION`：仅在手表本地读取当日步数，用于将用户日常步行转化为生态瓶中的露珠与植物成长进度，绝不联网上传。

### 版本更新说明（1.0.0）
`首个正式版本发布：支持 5 套昼夜双景微景观生态瓶、15 秒静心呼吸引导、本地步数成长联动、6 种绿植与动态微缩摆件，支持中英双语自动适配。`

---

## 三、英文商店详情文案（海外地区 `en-US`）

### App Name
`Pocket Terrarium`

### Short Introduction
`A calming wrist terrarium with real-time day-night light, 15s calm breathing & step care.`

### Full Description
```text
Carry a tiny living world of calm right on your wrist.

Pocket Terrarium is a 100% offline mindfulness companion crafted for circular Huawei smartwatches. It blends real-time day-night scenery, guided 15-second breathing exercises, and gentle daily step rewards into a serene miniature glass garden.

KEY FEATURES
• Real-Time Day & Night Atmosphere
  Automatically follows your local time from sunlit mornings to glowing starlit nights. Spot ladybugs by day and glowing fireflies after dusk.

• 15-Second Calm Breathing on Your Wrist
  Tap the status pill anytime to start a soothing 15-second guided breath (inhale, hold, exhale). Completing a session brings a refreshing mini rain shower to your terrarium.

• Walk to Grow
  Reads your on-device step count locally—every 200 steps transforms into fresh dew and accelerates plant growth, turning daily movement into gentle vitality.

• 5 Handcrafted Day/Night Terrariums & Living Details
  Explore Moss Forest, Warm Desert, Sakura Zen, Coral Cove, and Aurora Snow jars, with 6 plants, 5 animated mini decors, and 6 charming tiny visitors.

• Private, Offline & Ad-Free
  No login, no internet required, no ads, and no tracking. All data stays strictly on your watch.
```

### Permission Justification (English)
- `ohos.permission.ACTIVITY_MOTION`: Used strictly on-device to read daily step counts and convert walking activity into dew and plant growth. No data is collected or transmitted off the watch.

### What's New (1.0.0)
`Initial release featuring 5 day/night terrarium themes, 15-second guided calm breathing, on-device step rewards, animated mini decors, and full English & Chinese localization.`

---

## 四、上架素材清单（已生成位置）

- 商店高清图标（512×512 PNG）：`terrarium/release/icon_512.png`
- 备用图标（216×216 PNG / 512 圆形透明）：`terrarium/release/icon_216.png`、`terrarium/release/icon_512_round.png`
- 中文隐私政策网页：`terrarium/release/privacy-zh.html`（请先替换底部联系邮箱后部署到 GitHub Pages / Gitee Pages 获取 URL）
- 英文隐私政策网页：`terrarium/release/privacy-en.html`（同上）
- **应用截图建议**：在 DevEco Studio 预览器中分别切换中/英文系统语言，截取 4 张 `466×466` 圆屏画面：
  1. 主界面白天全景（如苔藓森林 / 珊瑚海湾）
  2. 主界面夜景（将系统时间调到 19:00 后，展示夜景与萤火虫）
  3. 15 秒静心呼吸界面
  4. 生态瓶造景 / 植物图鉴卡片界面
