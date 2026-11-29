// 连接后自动全屏与 macOS 原生全屏控制：桌面版偏好读取、自动全屏判定与工具栏避让边界。

/** 读取桌面端启动脚本注入的自动全屏开关（未注入或非布尔 true 时默认关闭） */
export function initialAutoFullscreen(
  injected: unknown = (globalThis as { __AIRHAND_AUTO_FULLSCREEN__?: unknown }).__AIRHAND_AUTO_FULLSCREEN__,
): boolean {
  return injected === true;
}

/** 读取桌面端启动脚本注入的 macOS 原生全屏空间开关（未注入或非布尔 true 时默认关闭） */
export function initialNativeFullscreen(
  injected: unknown = (globalThis as { __AIRHAND_NATIVE_FULLSCREEN__?: unknown }).__AIRHAND_NATIVE_FULLSCREEN__,
): boolean {
  return injected === true;
}

export interface AutoFullscreenCheck {
  isDesktop: boolean;
  enabled: boolean;
  alreadyTriggered: boolean;
  isActiveView: boolean;
}

/** 仅桌面端、开启偏好、本次连接尚未触发且当前标签正显示该会话时自动进入全屏 */
export function shouldAutoFullscreen(check: AutoFullscreenCheck): boolean {
  return check.isDesktop && check.enabled && !check.alreadyTriggered && check.isActiveView;
}

export interface ToolbarBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** macOS 原生全屏下滑出菜单栏和标题栏，鼠标经由顶部滑栏离开网页时要放宽顶部保留高度 */
export function toolbarLeaveThreshold(
  nativeFullscreen: boolean,
  rect: Pick<ToolbarBounds, "top"> | null,
  defaultLeaveTop = 48,
): number {
  return nativeFullscreen ? Math.max(defaultLeaveTop, (rect?.top ?? 68) + 16) : defaultLeaveTop;
}

/** 判断指针是否仍在悬浮工具栏附近；原生全屏下放行顶部滑栏到工具栏之间的过渡区域 */
export function isNearToolbar(
  x: number,
  y: number,
  rect: ToolbarBounds | null,
  keepNear: number,
  nativeFullscreen: boolean,
): boolean {
  if (!rect) return false;
  if (nativeFullscreen && y <= rect.top + 8) return true;
  return x >= rect.left - keepNear && x <= rect.right + keepNear && y <= rect.bottom + keepNear;
}

/** 非沉浸原生全屏下：指针悬停或点按顶边热区时触发顶部双栏下移避让（拖动手势不触发） */
export function shouldTriggerNativeBarAvoid(
  clientY: number,
  buttons: number,
  isPointerDown: boolean,
  hotEdge = 6,
): boolean {
  return clientY <= hotEdge && (buttons === 0 || isPointerDown);
}

/** 非沉浸原生全屏下：指针仍在下移后的标签栏/工具栏区域内，或正打开弹出菜单时保持避让 */
export function shouldKeepNativeBarAvoid(
  clientY: number,
  chromeBottom: number,
  keepNear = 32,
  hasPopover = false,
): boolean {
  return hasPopover || clientY <= chromeBottom + keepNear;
}
