// utils/layout.ts —— 布局测量工具（由 utils/layout.js 迁移，剥离 plus 与 getSystemInfoSync 回退）
// uni-app x：App 端统一用 uni.getWindowInfo()

export const getStatusBarHeight = (): number => {
    try {
        const winInfo = uni.getWindowInfo();
        if (winInfo && typeof winInfo.statusBarHeight === 'number' && winInfo.statusBarHeight > 0) {
            return winInfo.statusBarHeight;
        }
        if (winInfo?.safeAreaInsets?.top && winInfo.safeAreaInsets.top > 0) {
            return winInfo.safeAreaInsets.top;
        }
    } catch (e) {}
    return 0;
};

export const getTitleBarHeight = (): number => {
    // #ifdef MP
    try {
        if (uni.getMenuButtonBoundingClientRect) {
            const res = uni.getMenuButtonBoundingClientRect();
            if (res && res.top && res.height) {
                const { top, height } = res;
                return height + (top - getStatusBarHeight()) * 2;
            }
        }
    } catch (e) {}
    // #endif
    return 44;
};

// 获取顶部导航栏高度（状态栏 + 标题栏）
export const getNavBarHeight = (): number => getStatusBarHeight() + getTitleBarHeight();

// 获取底部安全区域高度
export const getSafeAreaBottom = (): number => {
    try {
        const info = uni.getWindowInfo();
        if (info && info.safeAreaInsets && info.safeAreaInsets.bottom > 0) {
            return info.safeAreaInsets.bottom;
        }
        const screenHeight = info?.screenHeight || 0;
        const screenWidth = info?.screenWidth || 1;
        if (screenHeight / screenWidth > 1.86) {
            return 34;
        }
    } catch (e) {}
    return 0;
};

// 获取页面最小高度：
// - App 端（全屏沉浸式 navigationStyle: custom）：Android 15/16 的 windowHeight 可能扣除底部手势条（约 24px），
//   直接用 windowHeight 会露底，而 windowHeight + 34px 又会超出真实屏高导致短页面出现滚动条；
//   因此 App 端直接使用精确的 screenHeight，既 100% 沉浸铺满底部安全区，又不会多出 1px 触发多余滚动。
// - H5 / 小程序端：使用 windowHeight（视口高度）。
export const getPageMinHeightPx = (): number => {
    const info = uni.getWindowInfo();
    const windowHeight = Number(info?.windowHeight || 0);
    // #ifdef APP
    const screenHeight = Number(info?.screenHeight || 0);
    if (screenHeight > 0) return screenHeight;
    // #endif
    return windowHeight > 0 ? windowHeight : 800;
};

// 获取 CSS 可用的页面最小高度
export const getPageMinHeight = (): string => `${getPageMinHeightPx()}px`;

// 获取底部 TabBar 高度（悬浮胶囊 / 经典贴底两种模式）
export const getTabBarHeight = (): number => {
    let isFloating = true;
    try {
        const savedSettings = uni.getStorageSync('settings');
        if (savedSettings) {
            const parsed = typeof savedSettings === 'string' ? JSON.parse(savedSettings) : savedSettings;
            if (typeof parsed.options?.customTabBar === 'boolean') {
                isFloating = parsed.options.customTabBar;
            }
        }
    } catch (e) {}

    const safeBottom = getSafeAreaBottom() || 0;

    if (!isFloating) {
        return 50 + safeBottom;
    }

    const floatingBarHeight = 60;
    const floatingBottomGap = Math.max(34, safeBottom);
    return floatingBarHeight + floatingBottomGap + 16;
};

// 头条左上角图标宽度
export const getLeftIconWidth = (): number => {
    // #ifdef MP-TOUTIAO
    const { left, width } = tt.getCustomButtonBoundingClientRect().leftIcon;
    return left + parseInt(String(width));
    // #endif
    // #ifndef MP-TOUTIAO
    return 0;
    // #endif
};

// 微信右上角胶囊宽度
export const getRightIconWidth = (): number => {
    // #ifdef MP-WEIXIN
    const { width } = uni.getMenuButtonBoundingClientRect();
    return parseInt(String(width));
    // #endif
    // #ifndef MP-WEIXIN
    return 0;
    // #endif
};
