# 水豚泡汤

双击 [水豚泡汤.html](水豚泡汤.html) 即可离线体验。可以直接点表盘，也可以用网页下方的按钮或键盘。

- 点脸颊，水豚会朝你的手蹭一蹭，头上的橘子也跟着晃。
- 点水面，小黄鸭会游来。再点另一处水面，它就从当前位置转向。它游动时也可以摸水豚。
- 点头顶的橘子，它会沿额头滚进温泉。水豚慢半拍睁眼，用鼻尖把它拱回来。

## 在手表开发环境里运行

用 DevEco Studio 打开 [native](native)，选择 Lite Wearable 的 466 × 466 预览设备，运行 entry。工程以 WATCH GT 5 的 API 12 为目标，适配 41 mm 和 46 mm 两款圆屏。图像随包提供，应用无需网络和传感器权限。

本机使用 DevEco Studio 26 构建。真表试装需要用自己的华为开发者调试证书和设备 Profile 签名，工程未附带个人签名材料。[原生构建说明](native/README.md) · [华为轻量级智能穿戴开发指南](https://developer.huawei.com/consumer/cn/doc/lite-wearable-guides/lite-wearable-bpta-guide/)

## 调整动作

橘子和摸脸动作在 [art/render.py](art/render.py)。点按区域、小鸭游动路线及摸脸动作的播放顺序在 [pond.js](native/entry/src/main/js/MainAbility/common/pond.js)，手表和网页共用这份逻辑。[温泉图集](art/onsen-atlas.png) 与[小黄鸭](art/duckling.png) 由内置 ImageGen 生成，[生成提示词](art/prompt.txt) 随工程保存。

在项目根目录依次运行以下命令即可更新手表和网页。渲染脚本使用 Python、Pillow 和 NumPy，网页打包及交互检查使用 Node.js。

```sh
python3 art/render.py
python3 native/pack_frames.py
node preview/build.mjs
node native/test/interaction.mjs
node native/test/pond.mjs
```

母版按每秒 16 帧生成。手表端常驻一张待机图，每帧只覆盖发生变化的矩形区域。网页端内嵌整幅画面。直接体验或在 DevEco 中构建时，使用仓库内已有素材即可。
