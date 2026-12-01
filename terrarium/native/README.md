# 掌心生态瓶 · WATCH GT 5 原生工程

HarmonyOS 5.0.0（API 12）Lite Wearable JS FA 工程，适配 466 × 466 圆屏（41 mm / 46 mm）。纯离线单机，无需网络与传感器权限，通过 `@system.storage` 本地持久化存档。

## 在 DevEco Studio 中运行

用 DevEco Studio 26 打开本目录（`terrarium/native`），选择 **Lite Wearable 466 × 466** 预览设备运行 `entry` 即可。

## 命令行构建 Release HAP / APP

```sh
DEVECO_TOOLS=/Applications/DevEco-Studio.app/Contents
export DEVECO_SDK_HOME="$DEVECO_TOOLS/sdk"
export JAVA_HOME="$DEVECO_TOOLS/jbr/Contents/Home"
export PATH="$DEVECO_TOOLS/tools/node/bin:$DEVECO_TOOLS/tools/ohpm/bin:$PATH"
"$DEVECO_TOOLS/tools/hvigor/bin/hvigorw" assembleApp -p product=default -p buildMode=release
```

产物位置：
- HAP：`entry/build/default/outputs/default/entry-default-unsigned.hap`
- APP：`build/outputs/default/native-default-unsigned.app`

## 同步美术与共享逻辑

在修改 `terrarium/art/` 或 `terrarium/core/` 后，运行下方命令即可同步到手表工程（含昼夜 JPG 压缩、小生物左右镜像图与 114×114 桌面图标）：

```sh
../art/.venv/bin/python sync_assets.py
```
