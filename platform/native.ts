// platform/native.ts —— 原生能力统一出口（platform 层）
//
// 约定：页面/组件只依赖本文件，不直接碰 uts 插件。
// 底层为标准模式 uts 插件 ego-wallpaper-manager（已复制到 uni_modules）。

import {
    setWallpaper as _setWallpaper,
    startAutoRotate as _startAutoRotate,
    stopAutoRotate as _stopAutoRotate,
    initAutoRotate as _initAutoRotate,
    isWallpaperSupported as _isWallpaperSupported,
} from '@/uni_modules/ego-wallpaper-manager';

export type WallpaperTarget = 'both' | 'lock' | 'home';

export interface SetWallpaperOptions {
    target?: WallpaperTarget;
}

/** 设置系统壁纸（url 为远程或本地图片地址） */
export function setWallpaper(url: string, options?: SetWallpaperOptions): Promise<boolean> {
    return new Promise((resolve) => {
        _setWallpaper({
            url,
            target: options?.target ?? 'both',
            success: () => resolve(true),
            fail: () => resolve(false),
        });
    });
}

export interface AutoRotateOptions {
    feedUrl: string;
    frequency?: string;
    target?: WallpaperTarget;
    wifiOnly?: boolean;
    mode?: string;
    lightWallpaperUrl?: string;
    darkWallpaperUrl?: string;
}

/** 启动自动更换壁纸定时任务 */
export function startAutoRotate(options: AutoRotateOptions): Promise<boolean> {
    return new Promise((resolve) => {
        _startAutoRotate({
            ...options,
            success: () => resolve(true),
            fail: () => resolve(false),
        });
    });
}

/** 停止自动更换壁纸定时任务 */
export function stopAutoRotate(): void {
    _stopAutoRotate();
}

/** 初始化自动更换壁纸（App 启动时调用，恢复后台任务） */
export function initAutoRotate(): void {
    _initAutoRotate();
}

/** 当前平台是否支持设置壁纸 */
export function isWallpaperSupported(): boolean {
    return _isWallpaperSupported();
}
