#!/usr/bin/env node
/**
 * 《掌心生态瓶》单文件离线圆屏预览版构建脚本
 * 将 core/catalog.js + core/engine.js + art/dist/*.png 打包为双击可玩的 terrarium/掌心生态瓶.html
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'art', 'dist');
const CORE_DIR = path.join(ROOT, 'core');
const OUT_HTML = path.join(ROOT, '掌心生态瓶.html');

function readAssetsAsBase64() {
  const map = {};
  const files = fs.readdirSync(DIST_DIR).filter((f) => f.endsWith('.png')).sort();
  let totalBytes = 0;
  for (const file of files) {
    const full = path.join(DIST_DIR, file);
    const buf = fs.readFileSync(full);
    totalBytes += buf.length;
    const key = file.replace(/\.png$/, '');
    map[key] = `data:image/png;base64,${buf.toString('base64')}`;
  }
  return { map, totalBytes, count: files.length };
}

function stripExportsForInline(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
    .replace(/^\s*export\s+\{[\s\S]*?\};\s*$/gm, '')
    .replace(/\bexport\s+(?=(?:const|let|var|function)\b)/g, '');
}

function build() {
  const { map: assets, totalBytes, count } = readAssetsAsBase64();
  const catalogSrc = stripExportsForInline(fs.readFileSync(path.join(CORE_DIR, 'catalog.js'), 'utf8'));
  const engineSrc = stripExportsForInline(fs.readFileSync(path.join(CORE_DIR, 'engine.js'), 'utf8'));

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>掌心生态瓶 · 466×466 圆屏离线预览</title>
  <style>
    :root {
      --watch-size: 466px;
    }
    * { box-sizing: border-box; user-select: none; -webkit-user-select: none; }
    body {
      margin: 0;
      min-height: 100vh;
      background: radial-gradient(circle at 50% 25%, #1d2b2a 0%, #0e1416 70%, #090c0e 100%);
      color: #eef6f4;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      gap: 18px;
    }
    .header-meta {
      text-align: center;
      opacity: 0.9;
    }
    .header-meta h1 {
      margin: 0 0 4px;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: 0.5px;
    }
    .header-meta p {
      margin: 0;
      font-size: 13px;
      color: #9cb5b0;
    }

    /* 手表金属表壳 */
    .watch-shell {
      position: relative;
      width: 506px;
      height: 506px;
      border-radius: 50%;
      background: linear-gradient(145deg, #3c464b 0%, #1a2023 48%, #2e373c 100%);
      box-shadow:
        0 28px 64px rgba(0, 0, 0, 0.65),
        inset 0 2px 3px rgba(255, 255, 255, 0.25),
        inset 0 -3px 6px rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .watch-crown {
      position: absolute;
      right: -13px;
      top: 158px;
      width: 15px;
      height: 46px;
      border-radius: 4px 8px 8px 4px;
      background: linear-gradient(180deg, #566268, #283034, #4c575d);
      box-shadow: 2px 3px 8px rgba(0, 0, 0, 0.5);
    }
    .watch-btn-lower {
      position: absolute;
      right: -10px;
      top: 300px;
      width: 12px;
      height: 36px;
      border-radius: 3px 6px 6px 3px;
      background: linear-gradient(180deg, #4b565c, #242b2f);
      box-shadow: 2px 3px 8px rgba(0, 0, 0, 0.5);
    }

    /* 466x466 圆屏画布 */
    .watch-screen {
      position: relative;
      width: var(--watch-size);
      height: var(--watch-size);
      border-radius: 50%;
      overflow: hidden;
      background: #081214;
      box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.08);
      cursor: pointer;
    }
    .layer-full {
      position: absolute;
      inset: 0;
      width: 466px;
      height: 466px;
      pointer-events: none;
    }
    #bg-day, #bg-night {
      transition: opacity 0.8s ease;
    }
    #theme-tint {
      border-radius: 50%;
      transition: background 0.6s ease;
      mix-blend-mode: soft-light;
    }
    #fog-layer {
      transition: opacity 0.45s ease;
    }

    /* 顶部弧形状态胶囊（对标图1风格） */
    .top-hud {
      position: absolute;
      top: 24px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 30;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 14px 4px 4px;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(255,255,255,0.68), rgba(212,245,242,0.52));
      border: 1.5px solid rgba(255, 255, 255, 0.75);
      box-shadow: 0 6px 16px rgba(10, 46, 52, 0.22), inset 0 1px 2px rgba(255,255,255,0.9);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      cursor: pointer;
    }
    .watch-screen.is-night .top-hud {
      background: linear-gradient(180deg, rgba(35,62,98,0.72), rgba(18,34,62,0.62));
      border-color: rgba(155, 210, 255, 0.45);
      color: #edf7ff;
    }
    .level-orb {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 25%, #ffffff 0%, #86ecff 45%, #3bb6df 100%);
      border: 2px solid rgba(255, 255, 255, 0.9);
      box-shadow: 0 3px 10px rgba(34, 152, 196, 0.45), inset 0 -4px 6px rgba(21, 102, 134, 0.35);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      text-shadow: 0 1px 3px rgba(10, 68, 92, 0.55);
      font-weight: 800;
      font-size: 20px;
      line-height: 1;
    }
    .level-orb small {
      font-size: 9px;
      font-weight: 700;
      opacity: 0.9;
      margin-bottom: -1px;
    }
    .currency-stack {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 72px;
    }
    .currency-row {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 14px;
      font-weight: 700;
      color: #173a42;
      line-height: 1.15;
    }
    .watch-screen.is-night .currency-row {
      color: #e9f6ff;
    }
    .currency-row img {
      width: 17px;
      height: 17px;
      object-fit: contain;
    }

    /* 湿度与状态小胶囊（点击顶部 HUD 可切换显示，缺水时自动提示） */
    .status-pill {
      position: absolute;
      top: 84px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 29;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      color: #ffffff;
      background: rgba(16, 46, 52, 0.58);
      backdrop-filter: blur(6px);
      display: flex;
      gap: 8px;
      white-space: nowrap;
      transition: opacity 0.25s ease;
    }

    /* 摆件 */
    .decor-item {
      position: absolute;
      width: 96px;
      height: 96px;
      transform: translate(-50%, -78%);
      z-index: 10;
      pointer-events: none;
      filter: drop-shadow(0 6px 6px rgba(10, 32, 16, 0.32));
    }
    .watch-screen.is-night .decor-item.has-glow {
      filter: drop-shadow(0 0 14px rgba(255, 206, 98, 0.85));
    }

    /* 4 个种植槽位 */
    .plant-slot {
      position: absolute;
      width: 120px;
      height: 120px;
      transform: translate(-50%, -82%);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      cursor: pointer;
    }
    .empty-spot {
      width: 44px;
      height: 26px;
      margin-bottom: 12px;
      border-radius: 50%;
      border: 1.8px dashed rgba(255, 255, 255, 0.72);
      background: rgba(255, 255, 255, 0.16);
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgba(255, 255, 255, 0.92);
      font-size: 18px;
      font-weight: 700;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
      transition: transform 0.2s ease, background 0.2s ease;
    }
    .empty-spot:hover {
      transform: scale(1.1);
      background: rgba(255, 255, 255, 0.32);
    }
    .plant-img {
      width: 118px;
      height: 118px;
      object-fit: contain;
      transform-origin: center bottom;
      filter: drop-shadow(0 6px 6px rgba(10, 34, 18, 0.34));
      transition: filter 0.4s ease;
      animation: plantSway var(--sway-dur, 4.2s) ease-in-out var(--sway-delay, 0s) infinite;
    }
    .plant-img.stage-1 { --base-s: 0.56; }
    .plant-img.stage-2 { --base-s: 0.78; }
    .plant-img.stage-3 { --base-s: 1.0; }
    .plant-img.dry { filter: saturate(0.68) brightness(0.92) drop-shadow(0 5px 5px rgba(10, 34, 18, 0.28)); }
    .watch-screen.is-night .plant-img.night-glow {
      filter: drop-shadow(0 0 14px rgba(102, 232, 255, 0.9)) drop-shadow(0 0 24px rgba(84, 198, 255, 0.55));
    }
    .plant-img.bounce {
      animation: plantBounce 0.48s cubic-bezier(0.28, 1.55, 0.55, 1) !important;
    }
    @keyframes plantSway {
      0%, 100% { transform: scale(var(--base-s, 1)) rotate(-1.4deg); }
      50% { transform: scale(var(--base-s, 1)) rotate(1.6deg); }
    }
    @keyframes plantBounce {
      0% { transform: scale(var(--base-s, 1)) scaleY(1); }
      30% { transform: scale(calc(var(--base-s, 1) * 1.12), calc(var(--base-s, 1) * 0.86)); }
      65% { transform: scale(calc(var(--base-s, 1) * 0.94), calc(var(--base-s, 1) * 1.1)); }
      100% { transform: scale(var(--base-s, 1)); }
    }

    /* 待收露珠泡泡 */
    .dew-bubble {
      position: absolute;
      top: 4px;
      right: 10px;
      padding: 3px 7px 3px 5px;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(255,255,255,0.92), rgba(186,238,255,0.82));
      border: 1.5px solid rgba(255, 255, 255, 0.95);
      box-shadow: 0 4px 10px rgba(24, 118, 160, 0.35);
      display: flex;
      align-items: center;
      gap: 2px;
      color: #0e4a66;
      font-size: 11px;
      font-weight: 800;
      animation: floatBob 2.2s ease-in-out infinite;
    }
    .dew-bubble img {
      width: 14px;
      height: 14px;
    }
    @keyframes floatBob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }

    /* 小生物（由独立自主行为引擎驱动位置、朝向、跳跃抛物线与呼吸形变） */
    .critter-wrap {
      position: absolute;
      left: 0;
      top: 0;
      z-index: 16;
      cursor: pointer;
      will-change: transform;
      pointer-events: auto;
    }
    .critter-shadow {
      position: absolute;
      left: 50%;
      bottom: 4px;
      width: 34px;
      height: 10px;
      transform: translateX(-50%);
      border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(8, 28, 14, 0.42) 0%, rgba(8, 28, 14, 0) 75%);
      pointer-events: none;
    }
    .critter-sprite {
      display: block;
      width: 58px;
      height: 58px;
      object-fit: contain;
      transform-origin: center 82%;
      pointer-events: none;
    }
    .critter-wrap.ladybug .critter-sprite {
      width: 44px;
      height: 44px;
    }
    .critter-wrap.ladybug .critter-shadow {
      width: 26px;
      height: 8px;
      bottom: 3px;
    }
    .critter-wrap.firefly .critter-sprite {
      width: 50px;
      height: 50px;
      filter: drop-shadow(0 0 12px rgba(255, 224, 102, 0.95));
    }
    .critter-wrap.firefly .critter-shadow {
      display: none;
    }
    .firefly-spark {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: radial-gradient(circle, #fffbe0 0%, #ffd55a 65%, rgba(255, 213, 90, 0) 100%);
      pointer-events: none;
      animation: sparkFade 0.95s ease-out forwards;
    }
    @keyframes sparkFade {
      0% { opacity: 0.95; transform: translate(-50%, -50%) scale(1); }
      100% { opacity: 0; transform: translate(-50%, -50%) translateY(10px) scale(0.2); }
    }
    .hop-dust {
      position: absolute;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: rgba(235, 255, 240, 0.85);
      pointer-events: none;
      animation: dustPop 0.45s ease-out forwards;
    }
    @keyframes dustPop {
      0% { opacity: 0.9; transform: translate(-50%, -50%) scale(0.5); }
      100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.1); }
    }

    /* 底部弧形 3 颗玻璃泡泡按钮（严格对标图1弧度排版） */
    .bubble-btn {
      position: absolute;
      width: 74px;
      height: 74px;
      border-radius: 50%;
      z-index: 30;
      border: 2px solid rgba(255, 255, 255, 0.78);
      background: radial-gradient(circle at 30% 25%, rgba(255,255,255,0.68) 0%, rgba(218,248,255,0.34) 55%, rgba(168,225,240,0.22) 100%);
      box-shadow:
        0 8px 18px rgba(10, 38, 44, 0.34),
        inset 0 2px 6px rgba(255, 255, 255, 0.85),
        inset 0 -4px 8px rgba(110, 192, 212, 0.35);
      backdrop-filter: blur(5px);
      -webkit-backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1);
      padding: 0;
    }
    .bubble-btn:active {
      transform: scale(0.9);
    }
    .bubble-btn img {
      width: 48px;
      height: 48px;
      object-fit: contain;
      pointer-events: none;
    }
    .bubble-btn.left  { left: 74px;  top: 338px; }
    .bubble-btn.mid   { left: 196px; top: 374px; }
    .bubble-btn.right { left: 318px; top: 338px; }

    .bubble-btn .badge-dot {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #ff6b6b;
      border: 2px solid #ffffff;
      box-shadow: 0 2px 6px rgba(255, 70, 70, 0.55);
      animation: pulseDot 1.6s ease-in-out infinite;
    }
    @keyframes pulseDot {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.22); }
    }

    /* 飘字与水雾粒子 */
    .fx-layer {
      position: absolute;
      inset: 0;
      z-index: 35;
      pointer-events: none;
      overflow: hidden;
      border-radius: 50%;
    }
    .float-toast {
      position: absolute;
      transform: translate(-50%, -50%);
      font-size: 14px;
      font-weight: 800;
      color: #ffffff;
      text-shadow: 0 2px 6px rgba(8, 36, 48, 0.72);
      white-space: nowrap;
      animation: toastUp 1.05s ease-out forwards;
    }
    @keyframes toastUp {
      0% { opacity: 0; transform: translate(-50%, -20%) scale(0.8); }
      20% { opacity: 1; transform: translate(-50%, -55%) scale(1.06); }
      100% { opacity: 0; transform: translate(-50%, -140%) scale(1); }
    }
    .spray-drop {
      position: absolute;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffffff, #88e6ff);
      box-shadow: 0 0 6px rgba(154, 236, 255, 0.8);
      animation: dropFall 0.75s ease-in forwards;
    }
    @keyframes dropFall {
      0% { opacity: 0; transform: translateY(-20px) scale(0.6); }
      20% { opacity: 0.95; }
      100% { opacity: 0; transform: translateY(150px) scale(1.1); }
    }

    /* 圆屏二级浮层（图鉴商店 / 造景） */
    .modal-overlay {
      position: absolute;
      inset: 0;
      z-index: 40;
      border-radius: 50%;
      background: rgba(12, 28, 34, 0.84);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 26px 28px 30px;
      color: #f3fbfa;
    }
    .modal-overlay.open { display: flex; }
    .modal-top {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .modal-title {
      font-size: 16px;
      font-weight: 700;
    }
    .modal-tabs {
      display: flex;
      gap: 8px;
      margin-top: 6px;
    }
    .tab-chip {
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.28);
      background: rgba(255,255,255,0.1);
      color: #d6ece8;
      font-size: 12px;
      cursor: pointer;
    }
    .tab-chip.active {
      background: #47c79f;
      border-color: #8cf2d0;
      color: #09261e;
      font-weight: 700;
    }
    .card-stage {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .nav-arrow {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid rgba(255,255,255,0.3);
      background: rgba(255,255,255,0.12);
      color: #ffffff;
      font-size: 20px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .card-body {
      flex: 1;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .card-preview {
      width: 122px;
      height: 122px;
      border-radius: 26px;
      background: radial-gradient(circle, rgba(255,255,255,0.2), rgba(255,255,255,0.04));
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card-preview img {
      width: 104px;
      height: 104px;
      object-fit: contain;
    }
    .card-name {
      font-size: 17px;
      font-weight: 700;
    }
    .card-sub {
      font-size: 12px;
      color: #b4d2cd;
      line-height: 1.35;
      max-width: 240px;
    }
    .card-meta {
      font-size: 12px;
      color: #7ee8c6;
      font-weight: 600;
    }
    .modal-actions {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    .primary-btn {
      padding: 10px 24px;
      border-radius: 999px;
      border: none;
      background: linear-gradient(135deg, #5ce0b5, #2fb895);
      color: #07261d;
      font-size: 14px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 6px 14px rgba(47, 184, 149, 0.35);
    }
    .primary-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .close-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(255,255,255,0.32);
      background: rgba(255,255,255,0.12);
      color: #ffffff;
      font-size: 18px;
      cursor: pointer;
    }

    /* 表盘下方的开发者调试栏 */
    .debug-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      max-width: 560px;
    }
    .dbg-btn {
      padding: 7px 13px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: #e6f4f1;
      font-size: 12px;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .dbg-btn:hover { background: rgba(255, 255, 255, 0.18); }
    .dbg-btn.active {
      background: #3bc099;
      color: #062118;
      border-color: #79f2cc;
      font-weight: 700;
    }
    .stats-foot {
      font-size: 12px;
      color: #84a09b;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header-meta">
    <h1>掌心生态瓶 · 466×466 圆屏离线原型</h1>
    <p>点击露珠收获 · 点空苔坡种新植物 · 点底部泡泡喷水/擦雾/造景 · 点小生物触发互动</p>
  </div>

  <div class="watch-shell">
    <div class="watch-crown"></div>
    <div class="watch-btn-lower"></div>

    <div class="watch-screen" id="watch-screen">
      <img id="bg-day" class="layer-full" alt="day" />
      <img id="bg-night" class="layer-full" alt="night" style="opacity:0;" />
      <div id="theme-tint" class="layer-full"></div>

      <img id="decor-layer" class="decor-item" style="display:none;" alt="decor" />
      <div id="slots-layer"></div>
      <div id="critters-layer"></div>

      <img id="fog-layer" class="layer-full" style="z-index:22;opacity:0;" alt="fog" />

      <div class="top-hud" id="top-hud" title="点击显示/隐藏湿度状态">
        <div class="level-orb">
          <small>Lv</small>
          <span id="hud-level">1</span>
        </div>
        <div class="currency-stack">
          <div class="currency-row">
            <img id="icon-dew" alt="dew" />
            <span id="hud-dew">100</span>
          </div>
          <div class="currency-row">
            <img id="icon-crystal" alt="crystal" />
            <span id="hud-crystal">3</span>
          </div>
        </div>
      </div>

      <div class="status-pill" id="status-pill">
        <span id="pill-humidity">湿度 82%</span>
        <span id="pill-boost"></span>
      </div>

      <button class="bubble-btn left" id="btn-shop" title="植物图鉴商店">
        <img id="icon-shop" alt="shop" />
      </button>
      <button class="bubble-btn mid" id="btn-decor" title="生态瓶造景">
        <img id="icon-decor" alt="decor" />
      </button>
      <button class="bubble-btn right" id="btn-care" title="喷水 / 擦雾照料">
        <img id="icon-care" alt="care" />
        <span class="badge-dot" id="care-badge" style="display:none;"></span>
      </button>

      <div class="fx-layer" id="fx-layer"></div>

      <div class="modal-overlay" id="modal-overlay">
        <div style="text-align:center;">
          <div class="modal-title" id="modal-title">植物图鉴</div>
          <div class="modal-tabs" id="modal-tabs" style="display:none;">
            <button class="tab-chip active" data-tab="decor">微摆件</button>
            <button class="tab-chip" data-tab="theme">地形瓶</button>
          </div>
        </div>

        <div class="card-stage">
          <button class="nav-arrow" id="card-prev">‹</button>
          <div class="card-body">
            <div class="card-preview">
              <img id="card-img" alt="preview" />
            </div>
            <div class="card-name" id="card-name"></div>
            <div class="card-meta" id="card-meta"></div>
            <div class="card-sub" id="card-sub"></div>
          </div>
          <button class="nav-arrow" id="card-next">›</button>
        </div>

        <div class="modal-actions">
          <button class="primary-btn" id="card-action">种植</button>
          <button class="close-btn" id="modal-close">×</button>
        </div>
      </div>
    </div>
  </div>

  <div class="debug-bar">
    <button class="dbg-btn" id="dbg-fast1h">⏩ 离线快进 +1小时</button>
    <button class="dbg-btn active" data-phase="auto">🕒 跟随本机昼夜</button>
    <button class="dbg-btn" data-phase="day">☀️ 白天</button>
    <button class="dbg-btn" data-phase="dusk">🌅 傍晚</button>
    <button class="dbg-btn" data-phase="night">🌙 夜晚</button>
    <button class="dbg-btn" id="dbg-fog">🌫️ 模拟起雾</button>
    <button class="dbg-btn" id="dbg-reset">🔄 重置存档</button>
  </div>

  <div class="stats-foot">
    已内联 ${count} 张分层 PNG 资产（总包体 ${(totalBytes / 1024).toFixed(1)} KB）· 纯本地 <code>localStorage</code> 离线存档
  </div>

  <script>
    const ASSETS = ${JSON.stringify(assets)};
    ${catalogSrc}
    ${engineSrc}

    const STORAGE_KEY = 'pocket_terrarium_save_v1';
    let forcedPhase = null; // null = auto
    let simTimeOffsetMs = 0;
    let showStatusPill = true;

    let modalMode = null; // 'shop' | 'decor'
    let decorSubTab = 'decor'; // 'decor' | 'theme'
    let modalIndex = 0;
    let pendingSlotId = -1;

    function nowMs() {
      return Date.now() + simTimeOffsetMs;
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const st = hydrateState(JSON.parse(raw), nowMs());
          advanceTime(st, nowMs());
          return st;
        }
      } catch (e) {}
      return createInitialState(nowMs());
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
    }

    let state = loadState();
    saveState();

    const $ = (id) => document.getElementById(id);
    const screenEl = $('watch-screen');
    const fxLayer = $('fx-layer');

    // 初始化静态图标与背景
    $('bg-day').src = ASSETS.bg_moss_day;
    $('bg-night').src = ASSETS.bg_moss_night;
    $('fog-layer').src = ASSETS.fog_overlay;
    $('icon-dew').src = ASSETS.ui_dew;
    $('icon-crystal').src = ASSETS.ui_crystal;
    $('icon-shop').src = ASSETS.ui_shop;
    $('icon-decor').src = ASSETS.ui_decor;

    function spawnToast(text, x, y) {
      const el = document.createElement('div');
      el.className = 'float-toast';
      el.textContent = text;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }

    function spawnSprayParticles() {
      for (let i = 0; i < 16; i += 1) {
        const drop = document.createElement('div');
        drop.className = 'spray-drop';
        drop.style.left = (75 + Math.random() * 316) + 'px';
        drop.style.top = (80 + Math.random() * 110) + 'px';
        drop.style.animationDelay = (Math.random() * 0.25) + 's';
        fxLayer.appendChild(drop);
        setTimeout(() => drop.remove(), 1050);
      }
    }

    function getCurrentPhase() {
      return forcedPhase || getTimePhase(nowMs());
    }

    function render() {
      const phase = getCurrentPhase();
      const isNight = phase === 'night';
      screenEl.classList.toggle('is-night', isNight);

      $('bg-night').style.opacity = isNight ? '1' : '0';
      const theme = getThemeById(state.themeId);
      $('theme-tint').style.background =
        phase === 'night' ? theme.nightTint : phase === 'dusk' ? theme.duskTint : theme.dayTint;

      // 雾气层
      $('fog-layer').style.opacity = (state.fogLevel / 100 * 0.88).toFixed(2);

      // 顶部 HUD
      $('hud-level').textContent = state.level;
      $('hud-dew').textContent = Math.floor(state.dew);
      $('hud-crystal').textContent = Math.floor(state.crystal);

      // 状态胶囊
      const boosted = nowMs() < state.boostUntil;
      $('pill-humidity').textContent = '湿度 ' + Math.round(state.humidity) + '%';
      $('pill-boost').textContent = boosted ? '⚡光合+50%' : (state.fogLevel >= 30 ? '🌫️需擦雾' : '');
      $('status-pill').style.opacity = (showStatusPill || state.humidity < 30 || state.fogLevel >= 30) ? '1' : '0';

      // 右侧智能照料按钮图标与提示点
      const careAction = getRecommendedCareAction(state);
      $('icon-care').src = careAction === 'wipe' ? ASSETS.ui_wipe : ASSETS.ui_spray;
      const needCare = state.fogLevel >= 30 || state.humidity < 55;
      $('care-badge').style.display = needCare ? 'block' : 'none';

      // 摆件层
      const decor = getDecorById(state.decorId);
      const decorEl = $('decor-layer');
      if (decor && decor.id !== 'none' && ASSETS['decor_' + decor.id]) {
        decorEl.style.display = 'block';
        decorEl.src = ASSETS['decor_' + decor.id];
        decorEl.style.left = decor.x + 'px';
        decorEl.style.top = decor.y + 'px';
        decorEl.classList.toggle('has-glow', decor.id === 'stone_lantern');
      } else {
        decorEl.style.display = 'none';
      }

      // 4 个植物槽位
      const slotsLayer = $('slots-layer');
      slotsLayer.innerHTML = '';
      SLOT_POSITIONS.forEach((pos, idx) => {
        const slot = state.slots[idx];
        const wrap = document.createElement('div');
        wrap.className = 'plant-slot';
        wrap.style.left = pos.x + 'px';
        wrap.style.top = pos.y + 'px';
        wrap.style.zIndex = String(pos.zIndex);

        if (!slot.plantId) {
          const empty = document.createElement('div');
          empty.className = 'empty-spot';
          empty.textContent = '+';
          empty.title = '点击在 ' + pos.name + ' 种植植物';
          empty.onclick = (e) => {
            e.stopPropagation();
            openModal('shop', idx);
          };
          wrap.appendChild(empty);
        } else {
          const plant = getPlantById(slot.plantId);
          const stage = getSlotStage(slot);
          const img = document.createElement('img');
          img.className = 'plant-img stage-' + stage;
          img.style.setProperty('--base-s', String(stage === 1 ? 0.56 : stage === 2 ? 0.78 : 1.0));
          img.style.setProperty('--sway-dur', (3.6 + idx * 0.55) + 's');
          img.style.setProperty('--sway-delay', (-idx * 0.9) + 's');
          img.src = stage === 1 ? ASSETS.plant_sprout : ASSETS['plant_' + plant.id];
          if (state.humidity < 20) img.classList.add('dry');
          if (plant.glowsAtNight && stage >= 2) img.classList.add('night-glow');

          wrap.onclick = (e) => {
            e.stopPropagation();
            const res = harvestSlot(state, idx);
            saveState();
            img.classList.remove('bounce');
            void img.offsetWidth;
            img.classList.add('bounce');
            if (res.dew > 0 || res.crystal > 0) {
              const parts = [];
              if (res.dew > 0) parts.push('+' + res.dew + ' 💧');
              if (res.crystal > 0) parts.push('+' + res.crystal + ' ✨');
              spawnToast(parts.join(' '), pos.x, pos.y - 68);
              if (res.levelUp && res.levelUp.leveledUp) {
                setTimeout(() => spawnToast('🎉 升级 Lv.' + state.level + ' (+' + res.levelUp.crystalBonus + '✨)', 233, 125), 260);
              }
            } else {
              const pct = Math.round(getSlotProgress(slot) * 100);
              spawnToast(plant.name + ' · ' + (stage === 3 ? '已盛放' : '成长 ' + pct + '%'), pos.x, pos.y - 68);
            }
            render();
          };
          wrap.appendChild(img);

          const pendingDew = Math.floor(slot.pendingDew);
          const pendingCrystal = Math.floor(slot.pendingCrystal);
          if (pendingDew >= 1 || pendingCrystal >= 1) {
            const bubble = document.createElement('div');
            bubble.className = 'dew-bubble';
            bubble.innerHTML = '<img src="' + (pendingCrystal > 0 ? ASSETS.ui_crystal : ASSETS.ui_dew) + '" />' +
              '<span>' + (pendingCrystal > 0 ? '+' + pendingCrystal : '+' + pendingDew) + '</span>';
            wrap.appendChild(bubble);
          }
        }
        slotsLayer.appendChild(wrap);
      });

      // 小生物层：按 ID 持久化节点，交由独立自主动画引擎驱动，绝不打断正在进行的跳跃/爬行
      syncCritterActors(getActiveCritters(state, nowMs(), phase));

      if (modalMode) renderModal();
    }

    /* ================= 动物自主行为与微动画引擎 ================= */
    const FROG_SPOTS = [
      { x: 298, y: 314 },
      { x: 238, y: 330 },
      { x: 342, y: 292 },
      { x: 266, y: 288 },
      { x: 196, y: 322 }
    ];
    const LADYBUG_SPOTS = [
      { x: 170, y: 312 },
      { x: 120, y: 296 },
      { x: 152, y: 274 },
      { x: 214, y: 318 },
      { x: 248, y: 332 },
      { x: 196, y: 288 }
    ];

    const critterActors = new Map();

    function spawnHopDust(x, y) {
      for (let i = 0; i < 4; i += 1) {
        const d = document.createElement('div');
        d.className = 'hop-dust';
        d.style.left = x + 'px';
        d.style.top = (y + 16) + 'px';
        const angle = (Math.PI * 0.15) + (i / 3) * (Math.PI * 0.7);
        const dist = 12 + Math.random() * 10;
        d.style.setProperty('--dx', (Math.cos(angle) * dist * (i < 2 ? -1 : 1)).toFixed(1) + 'px');
        d.style.setProperty('--dy', (-Math.sin(angle) * 8).toFixed(1) + 'px');
        fxLayer.appendChild(d);
        setTimeout(() => d.remove(), 480);
      }
    }

    function spawnFireflySpark(x, y) {
      const s = document.createElement('div');
      s.className = 'firefly-spark';
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      fxLayer.appendChild(s);
      setTimeout(() => s.remove(), 980);
    }

    function pickNextSpot(spots, curX, curY) {
      const candidates = spots.filter((p) => Math.hypot(p.x - curX, p.y - curY) > 28);
      return candidates[Math.floor(Math.random() * candidates.length)] || spots[0];
    }

    function createCritterActor(c) {
      const wrap = document.createElement('div');
      wrap.className = 'critter-wrap ' + c.id;
      wrap.title = c.name;

      const shadow = document.createElement('div');
      shadow.className = 'critter-shadow';
      const sprite = document.createElement('img');
      sprite.className = 'critter-sprite';
      sprite.src = ASSETS['critter_' + c.id];

      wrap.appendChild(shadow);
      wrap.appendChild(sprite);

      const actor = {
        meta: c,
        wrap,
        shadow,
        sprite,
        x: c.x,
        y: c.y,
        fromX: c.x,
        fromY: c.y,
        toX: c.x,
        toY: c.y,
        facing: 1, // 1=默认朝左(原图朝向), -1=水平翻转朝右
        mode: c.id === 'firefly' ? 'fly' : (c.id === 'ladybug' ? 'pause' : 'idle'),
        timer: 0,
        duration: c.id === 'tree_frog' ? 2.0 : 1.2,
        phase: Math.random() * Math.PI * 2,
        sparkTimer: 0
      };

      wrap.onclick = (e) => {
        e.stopPropagation();
        const res = interactCritter(state, c.id, nowMs());
        saveState();

        // 点击立刻触发活泼动作
        if (c.id === 'tree_frog') {
          const next = pickNextSpot(FROG_SPOTS, actor.x, actor.y);
          actor.fromX = actor.x;
          actor.fromY = actor.y;
          actor.toX = next.x;
          actor.toY = next.y;
          actor.facing = actor.toX > actor.fromX ? -1 : 1;
          actor.mode = 'jump';
          actor.timer = 0;
          actor.duration = 0.56;
        } else if (c.id === 'ladybug') {
          const next = pickNextSpot(LADYBUG_SPOTS, actor.x, actor.y);
          actor.fromX = actor.x;
          actor.fromY = actor.y;
          actor.toX = next.x;
          actor.toY = next.y;
          actor.facing = actor.toX > actor.fromX ? -1 : 1;
          actor.mode = 'scurry';
          actor.timer = 0;
          actor.duration = 0.85;
        } else if (c.id === 'firefly') {
          for (let i = 0; i < 5; i += 1) {
            setTimeout(() => spawnFireflySpark(actor.x + (Math.random() - 0.5) * 26, actor.y + (Math.random() - 0.5) * 26), i * 65);
          }
        }

        if (res.rewarded) {
          const txt = '+' + res.dew + '💧' + (res.crystal > 0 ? ' +' + res.crystal + '✨' : '');
          spawnToast(c.name + ' ' + txt, actor.x, actor.y - 34);
          render();
        } else {
          spawnToast(c.name + ' 开心蹦了蹦', actor.x, actor.y - 34);
        }
      };

      $('critters-layer').appendChild(wrap);
      return actor;
    }

    function syncCritterActors(activeList) {
      const keepIds = new Set(activeList.map((c) => c.id));
      for (const [id, actor] of critterActors.entries()) {
        if (!keepIds.has(id)) {
          actor.wrap.remove();
          critterActors.delete(id);
        }
      }
      for (const c of activeList) {
        if (!critterActors.has(c.id)) {
          critterActors.set(c.id, createCritterActor(c));
        }
      }
    }

    let lastAnimTs = performance.now();
    function tickCritters(ts) {
      const dt = Math.min(0.05, (ts - lastAnimTs) / 1000);
      lastAnimTs = ts;

      for (const actor of critterActors.values()) {
        actor.timer += dt;
        actor.phase += dt;
        const id = actor.meta.id;

        if (id === 'tree_frog') {
          let jumpY = 0;
          let sx = 1;
          let sy = 1;
          let rot = 0;

          if (actor.mode === 'idle') {
            // 明显鼓腮呼吸 + 偶尔转头张望
            const breathe = Math.sin(actor.phase * 3.2);
            sx = 1 + breathe * 0.06;
            sy = 1 - breathe * 0.05;
            if (actor.timer >= actor.duration) {
              if (Math.random() < 0.28) {
                // 偶尔只是原地转头张望
                actor.facing = -actor.facing;
                actor.timer = 0;
                actor.duration = 1.4 + Math.random() * 1.4;
              } else {
                const next = pickNextSpot(FROG_SPOTS, actor.x, actor.y);
                actor.fromX = actor.x;
                actor.fromY = actor.y;
                actor.toX = next.x;
                actor.toY = next.y;
                actor.facing = actor.toX > actor.fromX ? -1 : 1;
                actor.mode = 'crouch';
                actor.timer = 0;
                actor.duration = 0.26;
              }
            }
          } else if (actor.mode === 'crouch') {
            // 起跳蓄力压扁
            const t = Math.min(1, actor.timer / actor.duration);
            sx = 1 + t * 0.22;
            sy = 1 - t * 0.24;
            if (t >= 1) {
              actor.mode = 'jump';
              actor.timer = 0;
              actor.duration = 0.56;
            }
          } else if (actor.mode === 'jump') {
            // 抛物线跳跃
            const t = Math.min(1, actor.timer / actor.duration);
            actor.x = actor.fromX + (actor.toX - actor.fromX) * t;
            actor.y = actor.fromY + (actor.toY - actor.fromY) * t;
            jumpY = -Math.sin(t * Math.PI) * 38;
            const stretch = Math.sin(t * Math.PI);
            sx = 1 - stretch * 0.14;
            sy = 1 + stretch * 0.18;
            rot = (t - 0.5) * -18 * actor.facing;
            if (t >= 1) {
              actor.mode = 'land';
              actor.timer = 0;
              actor.duration = 0.24;
              spawnHopDust(actor.x, actor.y);
            }
          } else if (actor.mode === 'land') {
            // 落地 Q 弹缓冲
            const t = Math.min(1, actor.timer / actor.duration);
            const squash = Math.sin(t * Math.PI);
            sx = 1 + squash * 0.2;
            sy = 1 - squash * 0.2;
            if (t >= 1) {
              actor.mode = 'idle';
              actor.timer = 0;
              actor.duration = 2.6 + Math.random() * 2.6;
            }
          }

          actor.wrap.style.transform =
            'translate(' + (actor.x - 29).toFixed(1) + 'px,' + (actor.y - 34).toFixed(1) + 'px)';
          actor.sprite.style.transform =
            'translateY(' + jumpY.toFixed(1) + 'px) scaleX(' + (actor.facing * sx).toFixed(3) + ') scaleY(' + sy.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
          const shadowScale = Math.max(0.45, 1 + jumpY / 65);
          actor.shadow.style.transform = 'translateX(-50%) scale(' + shadowScale.toFixed(2) + ')';
          actor.shadow.style.opacity = shadowScale.toFixed(2);
        } else if (id === 'ladybug') {
          let waddleRot = 0;
          let bobY = 0;

          if (actor.mode === 'pause') {
            // 停下来微微歪头抖动触角
            waddleRot = Math.sin(actor.phase * 4.5) * 4;
            if (actor.timer >= actor.duration) {
              const next = pickNextSpot(LADYBUG_SPOTS, actor.x, actor.y);
              actor.fromX = actor.x;
              actor.fromY = actor.y;
              actor.toX = next.x;
              actor.toY = next.y;
              actor.facing = actor.toX > actor.fromX ? -1 : 1;
              const dist = Math.hypot(actor.toX - actor.fromX, actor.toY - actor.fromY);
              actor.mode = 'walk';
              actor.timer = 0;
              actor.duration = Math.max(1.4, dist / 26); // 每秒爬 26px，悠闲自然
            }
          } else if (actor.mode === 'walk' || actor.mode === 'scurry') {
            const t = Math.min(1, actor.timer / actor.duration);
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            actor.x = actor.fromX + (actor.toX - actor.fromX) * ease;
            actor.y = actor.fromY + (actor.toY - actor.fromY) * ease;
            const freq = actor.mode === 'scurry' ? 24 : 15;
            waddleRot = Math.sin(actor.phase * freq) * (actor.mode === 'scurry' ? 11 : 7);
            bobY = -Math.abs(Math.sin(actor.phase * freq)) * (actor.mode === 'scurry' ? 5 : 2.5);
            if (t >= 1) {
              actor.mode = 'pause';
              actor.timer = 0;
              actor.duration = 1.6 + Math.random() * 2.2;
            }
          }

          actor.wrap.style.transform =
            'translate(' + (actor.x - 22).toFixed(1) + 'px,' + (actor.y - 26).toFixed(1) + 'px)';
          actor.sprite.style.transform =
            'translateY(' + bobY.toFixed(1) + 'px) scaleX(' + actor.facing + ') rotate(' + waddleRot.toFixed(1) + 'deg)';
        } else if (id === 'firefly') {
          // 夜晚优雅 8 字双频巡游 + 呼吸微光 + 星尘拖尾
          const p = actor.phase * 0.72;
          const prevX = actor.x;
          actor.x = 233 + Math.sin(p) * 96 + Math.cos(p * 1.7) * 24;
          actor.y = 158 + Math.sin(p * 2.0) * 34 + Math.cos(p * 0.9) * 14;
          actor.facing = actor.x > prevX ? -1 : 1;

          const glow = 0.78 + Math.sin(actor.phase * 4.2) * 0.22;
          const tilt = Math.sin(actor.phase * 9) * 6;
          actor.wrap.style.transform =
            'translate(' + (actor.x - 25).toFixed(1) + 'px,' + (actor.y - 25).toFixed(1) + 'px)';
          actor.sprite.style.transform =
            'scaleX(' + actor.facing + ') rotate(' + tilt.toFixed(1) + 'deg) scale(' + (0.94 + glow * 0.1).toFixed(3) + ')';
          actor.sprite.style.opacity = glow.toFixed(2);

          actor.sparkTimer += dt;
          if (actor.sparkTimer >= 0.42) {
            actor.sparkTimer = 0;
            spawnFireflySpark(actor.x, actor.y + 4);
          }
        }
      }

      requestAnimationFrame(tickCritters);
    }
    requestAnimationFrame(tickCritters);

    function openModal(mode, slotId = -1) {
      modalMode = mode;
      pendingSlotId = slotId;
      modalIndex = 0;
      $('modal-overlay').classList.add('open');
      $('modal-tabs').style.display = mode === 'decor' ? 'flex' : 'none';
      $('modal-title').textContent = mode === 'shop'
        ? (slotId >= 0 ? '选择植物种到 ' + SLOT_POSITIONS[slotId].name : '植物图鉴商店')
        : '生态瓶造景';
      renderModal();
    }

    function closeModal() {
      modalMode = null;
      $('modal-overlay').classList.remove('open');
    }

    function getModalList() {
      if (modalMode === 'shop') return PLANTS;
      return decorSubTab === 'decor' ? DECORS : THEMES;
    }

    function renderModal() {
      const list = getModalList();
      modalIndex = (modalIndex + list.length) % list.length;
      const item = list[modalIndex];
      const actionBtn = $('card-action');
      actionBtn.disabled = false;

      if (modalMode === 'shop') {
        const unlocked = state.unlockedPlants.includes(item.id);
        $('card-img').src = ASSETS['plant_' + item.id];
        $('card-name').textContent = item.name + ' · ' + item.rarityLabel;
        $('card-meta').textContent = '产出 ' + item.dewPerHour + '💧/时 · 成熟 ' + Math.round(item.growSec / 60) + '分';
        $('card-sub').textContent = item.desc;

        if (unlocked) {
          actionBtn.textContent = pendingSlotId >= 0 ? '种在此处' : '立即种植';
        } else {
          const price = [];
          if (item.costDew > 0) price.push(item.costDew + '💧');
          if (item.costCrystal > 0) price.push(item.costCrystal + '✨');
          actionBtn.textContent = '解锁并种植 (' + price.join(' ') + ')';
          if (state.dew < item.costDew || state.crystal < item.costCrystal) {
            actionBtn.disabled = true;
          }
        }
      } else if (decorSubTab === 'decor') {
        const unlocked = state.unlockedDecors.includes(item.id);
        const equipped = state.decorId === item.id;
        $('card-img').src = item.id === 'none' ? ASSETS.ui_decor : ASSETS['decor_' + item.id];
        $('card-name').textContent = item.name;
        $('card-meta').textContent = item.bonusRate > 0 ? '全体露珠产出 +' + Math.round(item.bonusRate * 100) + '%' : '纯净自然景观';
        $('card-sub').textContent = item.desc;

        if (equipped) {
          actionBtn.textContent = '已摆放';
          actionBtn.disabled = true;
        } else if (unlocked) {
          actionBtn.textContent = '换上摆件';
        } else {
          const price = [];
          if (item.costDew > 0) price.push(item.costDew + '💧');
          if (item.costCrystal > 0) price.push(item.costCrystal + '✨');
          actionBtn.textContent = '购买 (' + price.join(' ') + ')';
          if (state.dew < item.costDew || state.crystal < item.costCrystal) actionBtn.disabled = true;
        }
      } else {
        const unlocked = state.unlockedThemes.includes(item.id);
        const equipped = state.themeId === item.id;
        $('card-img').src = ASSETS.bg_moss_day;
        $('card-name').textContent = item.name;
        $('card-meta').textContent = '解锁条件：Lv.' + item.unlockLevel + (item.costCrystal > 0 ? ' 或 ' + item.costCrystal + '✨' : '');
        $('card-sub').textContent = item.desc;

        if (equipped) {
          actionBtn.textContent = '使用中';
          actionBtn.disabled = true;
        } else if (unlocked) {
          actionBtn.textContent = '切换地形';
        } else {
          actionBtn.textContent = '解锁 (' + item.costCrystal + '✨)';
          if (state.crystal < item.costCrystal) actionBtn.disabled = true;
        }
      }
    }

    // 主按钮绑定
    $('top-hud').onclick = () => {
      showStatusPill = !showStatusPill;
      render();
    };
    $('btn-shop').onclick = () => openModal('shop', -1);
    $('btn-decor').onclick = () => openModal('decor', -1);
    $('btn-care').onclick = () => {
      const res = performSmartCare(state, nowMs());
      saveState();
      if (res.action === 'wipe') {
        spawnToast(res.crystal > 0 ? '✨ 擦净水雾 +' + res.crystal + ' 晨露晶' : '玻璃亮晶晶！', 233, 210);
      } else {
        spawnSprayParticles();
        spawnToast(res.needed ? '💧 湿度100% · 光合+50%' : '💧 清爽喷雾！', 233, 210);
      }
      if (res.levelUp && res.levelUp.leveledUp) {
        setTimeout(() => spawnToast('🎉 升级 Lv.' + state.level + ' (+' + res.levelUp.crystalBonus + '✨)', 233, 130), 280);
      }
      render();
    };

    $('card-prev').onclick = () => { modalIndex -= 1; renderModal(); };
    $('card-next').onclick = () => { modalIndex += 1; renderModal(); };
    $('modal-close').onclick = closeModal;

    document.querySelectorAll('.tab-chip').forEach((btn) => {
      btn.onclick = () => {
        decorSubTab = btn.dataset.tab;
        modalIndex = 0;
        document.querySelectorAll('.tab-chip').forEach((b) => b.classList.toggle('active', b === btn));
        renderModal();
      };
    });

    $('card-action').onclick = () => {
      const list = getModalList();
      const item = list[modalIndex];
      if (modalMode === 'shop') {
        const res = plantInSlot(state, item.id, pendingSlotId, nowMs());
        if (res.ok) {
          saveState();
          closeModal();
          const pos = SLOT_POSITIONS[res.slotId];
          spawnToast('🌱 种下 ' + item.name, pos.x, pos.y - 52);
          render();
        }
      } else if (decorSubTab === 'decor') {
        const res = selectDecor(state, item.id);
        if (res.ok) {
          saveState();
          closeModal();
          spawnToast('🏡 已摆放 ' + item.name, 233, 180);
          render();
        }
      } else {
        const res = selectTheme(state, item.id);
        if (res.ok) {
          saveState();
          closeModal();
          spawnToast('✨ 切换至 ' + item.name, 233, 180);
          render();
        }
      }
    };

    // 开发者调试栏
    $('dbg-fast1h').onclick = () => {
      simTimeOffsetMs += 3600 * 1000;
      const res = advanceTime(state, nowMs());
      saveState();
      spawnToast('⏩ 离线 1 小时 · 产露珠 +' + Math.round(res.dewAdded), 233, 160);
      render();
    };

    document.querySelectorAll('[data-phase]').forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.phase;
        forcedPhase = p === 'auto' ? null : p;
        document.querySelectorAll('[data-phase]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      };
    });

    $('dbg-fog').onclick = () => {
      state.fogLevel = 72;
      saveState();
      spawnToast('🌫️ 玻璃起雾了，点右下角擦拭', 233, 210);
      render();
    };

    $('dbg-reset').onclick = () => {
      localStorage.removeItem(STORAGE_KEY);
      simTimeOffsetMs = 0;
      state = createInitialState(nowMs());
      saveState();
      closeModal();
      spawnToast('🔄 已重置生态瓶', 233, 190);
      render();
    };

    // 每 5 秒轻量推进一次实时时间
    setInterval(() => {
      advanceTime(state, nowMs());
      saveState();
      render();
    }, 5000);

    render();
  </script>
</body>
</html>
`;

  fs.writeFileSync(OUT_HTML, html, 'utf8');
  console.log(`Built ${OUT_HTML} (${(fs.statSync(OUT_HTML).size / 1024).toFixed(1)} KB, ${count} PNGs = ${(totalBytes / 1024).toFixed(1)} KB)`);
}

build();
