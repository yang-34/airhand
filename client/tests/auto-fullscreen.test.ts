// 连接后自动全屏：启动注入默认值读取与触发条件判定。
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  initialAutoFullscreen,
  initialNativeFullscreen,
  isNearToolbar,
  shouldAutoFullscreen,
  shouldKeepNativeBarAvoid,
  shouldTriggerNativeBarAvoid,
  toolbarLeaveThreshold,
} from "../src/lib/auto-fullscreen.ts";

test("initialAutoFullscreen：未注入或非布尔 true 时默认关闭，为 true 时开启", () => {
  assert.equal(initialAutoFullscreen(undefined), false);
  assert.equal(initialAutoFullscreen(false), false);
  assert.equal(initialAutoFullscreen("true"), false);
  assert.equal(initialAutoFullscreen(1), false);
  assert.equal(initialAutoFullscreen(true), true);

  const g = globalThis as { __AIRHAND_AUTO_FULLSCREEN__?: unknown };
  const prevDesc = Object.getOwnPropertyDescriptor(g, "__AIRHAND_AUTO_FULLSCREEN__");
  try {
    g.__AIRHAND_AUTO_FULLSCREEN__ = true;
    assert.equal(initialAutoFullscreen(), true);
    g.__AIRHAND_AUTO_FULLSCREEN__ = false;
    assert.equal(initialAutoFullscreen(), false);
  } finally {
    if (prevDesc) Object.defineProperty(g, "__AIRHAND_AUTO_FULLSCREEN__", prevDesc);
    else delete g.__AIRHAND_AUTO_FULLSCREEN__;
  }
});

test("initialNativeFullscreen：未注入或非布尔 true 时默认关闭，为 true 时开启", () => {
  assert.equal(initialNativeFullscreen(undefined), false);
  assert.equal(initialNativeFullscreen(false), false);
  assert.equal(initialNativeFullscreen("true"), false);
  assert.equal(initialNativeFullscreen(true), true);

  const g = globalThis as { __AIRHAND_NATIVE_FULLSCREEN__?: unknown };
  const prevDesc = Object.getOwnPropertyDescriptor(g, "__AIRHAND_NATIVE_FULLSCREEN__");
  try {
    g.__AIRHAND_NATIVE_FULLSCREEN__ = true;
    assert.equal(initialNativeFullscreen(), true);
    g.__AIRHAND_NATIVE_FULLSCREEN__ = false;
    assert.equal(initialNativeFullscreen(), false);
  } finally {
    if (prevDesc) Object.defineProperty(g, "__AIRHAND_NATIVE_FULLSCREEN__", prevDesc);
    else delete g.__AIRHAND_NATIVE_FULLSCREEN__;
  }
});

test("shouldAutoFullscreen：仅桌面端、开启选项、首次连接且正在查看该会话时返回 true", () => {
  const base = { isDesktop: true, enabled: true, alreadyTriggered: false, isActiveView: true };
  assert.equal(shouldAutoFullscreen(base), true);
  assert.equal(shouldAutoFullscreen({ ...base, isDesktop: false }), false);
  assert.equal(shouldAutoFullscreen({ ...base, enabled: false }), false);
  assert.equal(shouldAutoFullscreen({ ...base, alreadyTriggered: true }), false);
  assert.equal(shouldAutoFullscreen({ ...base, isActiveView: false }), false);
});

test("toolbarLeaveThreshold 与 isNearToolbar：原生全屏下放行顶部滑栏通道且下移阈值", () => {
  const rect = { left: 200, right: 1000, top: 68, bottom: 114 };

  assert.equal(toolbarLeaveThreshold(false, rect), 48);
  assert.equal(toolbarLeaveThreshold(true, rect), 84);
  assert.equal(toolbarLeaveThreshold(true, { top: 48 }), 64);

  // 非原生全屏：水平远离工具栏就算移出
  assert.equal(isNearToolbar(50, 20, rect, 32, false), false);
  assert.equal(isNearToolbar(200, 120, rect, 32, false), true);
  assert.equal(isNearToolbar(200, 160, rect, 32, false), false);

  // 原生全屏：指针位于顶部系统菜单/标题栏高度范围内时保持显示，移到远端桌面后收起
  assert.equal(isNearToolbar(50, 60, rect, 32, true), true);
  assert.equal(isNearToolbar(500, 100, rect, 32, true), true);
  assert.equal(isNearToolbar(500, 160, rect, 32, true), false);
});

test("shouldTriggerNativeBarAvoid 与 shouldKeepNativeBarAvoid：非沉浸原生全屏下触发与收回避让", () => {
  assert.equal(shouldTriggerNativeBarAvoid(4, 0, false), true);
  assert.equal(shouldTriggerNativeBarAvoid(6, 1, true), true);
  // 按着鼠标拖东西路过顶边不误触发
  assert.equal(shouldTriggerNativeBarAvoid(3, 1, false), false);
  assert.equal(shouldTriggerNativeBarAvoid(20, 0, false), false);

  // 下移后总高度约 68 + 40 + 46 = 154px，留在顶部双栏或打开弹出层时保持避让，回到远程桌面后收回
  assert.equal(shouldKeepNativeBarAvoid(120, 154, 32, false), true);
  assert.equal(shouldKeepNativeBarAvoid(186, 154, 32, false), true);
  assert.equal(shouldKeepNativeBarAvoid(187, 154, 32, false), false);
  assert.equal(shouldKeepNativeBarAvoid(400, 154, 32, true), true);
  // 弹出层通过 Esc 或点击空白关闭后（hasPopover -> false），即使指针未移动也会立即允许收回
  assert.equal(shouldKeepNativeBarAvoid(400, 154, 32, false), false);
});
