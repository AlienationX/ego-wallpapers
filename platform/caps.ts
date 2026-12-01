// platform/caps.ts —— 平台能力探测与 mock 开关

export interface Caps {
    wallpaper: boolean; // 设置系统壁纸
    widget: boolean; // 桌面小组件
    deepLink: boolean; // 深链/唤起
    autoRotate: boolean; // 自动更换壁纸
}

export const CAPS: Caps = {
    wallpaper: true,
    widget: true,
    deepLink: true,
    autoRotate: true,
};

/** 当前平台是否具备某能力（小程序等平台自动降级） */
export function hasCap(cap: keyof Caps): boolean {
    // #ifdef APP
    return CAPS[cap];
    // #endif
    // #ifndef APP
    return false;
    // #endif
}
