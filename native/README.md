# 水豚泡汤 · WATCH GT 5

用 DevEco Studio 打开本目录，选择 Lite Wearable 的 466 × 466 圆屏预览。点橘子，看它落水又回到头顶。点脸颊，水豚会回应抚摸。点水面引导小鸭，游动中再点一处即可改向。工程使用 JS FA 模型，目标与最低兼容版本均为 HarmonyOS 5.0.0（API 12）。

在 macOS 上，可使用 DevEco Studio 自带的工具构建。在本目录执行以下命令。

```sh
DEVECO_TOOLS=/Applications/DevEco-Studio.app/Contents
export DEVECO_SDK_HOME="$DEVECO_TOOLS/sdk"
export JAVA_HOME="$DEVECO_TOOLS/jbr/Contents/Home"
export PATH="$DEVECO_TOOLS/tools/node/bin:$DEVECO_TOOLS/tools/ohpm/bin:$PATH"
"$DEVECO_TOOLS/tools/hvigor/bin/hvigorw" assembleApp -p product=default -p buildMode=release
node test/interaction.mjs
```

模块产物位于 `entry/build/default/outputs/default/`，应用产物位于 `build/outputs/default/`。真机调试需要为本项目的包名和手表设备配置调试签名，使用配对手机的应用调测助手安装签名后的 HAP。上架需配置开发者自己的发布签名。[华为穿戴调试说明](https://developer.huawei.com/consumer/cn/doc/harmonyos-faqs/app-debugging-faq-0005/)

原生帧保存在工程里，可直接构建。更新美术时，先在仓库根目录运行 `python3 art/render.py` 生成 466 像素母版，再运行 `python3 native/pack_frames.py` 生成原生资源。打包脚本使用 Pillow，将每一帧相对待机图发生变化的区域存成无损图块，保留逐像素的位置和分辨率。
