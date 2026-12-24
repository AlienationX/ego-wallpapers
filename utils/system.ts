// utils/system.ts —— 系统级工具（由 utils/system.js 迁移，剥离 plus 依赖）
import { apiPostAccess } from '@/api/wallpaper';
import { CHANNEL } from '@/constants';

// 开发环境判定：开发环境不统计访问日志
const isDevelopment = (): boolean => {
    const app: any = uni.getAppBaseInfo();
    const device: any = uni.getDeviceInfo();
    if (app.uniPlatform === 'web') return true;
    if (app.uniPlatform === 'mp-weixin' && device.deviceBrand === 'devtools') return true;
    if (device.deviceModel?.startsWith('sdk')) return true;
    if (import.meta.env.DEV) return true;
    return false;
};

/**
 * 判定当前是否运行在微信小程序 PC 桌面客户端（Windows 或 Mac）
 * 排除微信开发者工具环境（devtools）
 */
export const isPCWechat = (): boolean => {
    // #ifdef MP-WEIXIN
    try {
        const device: any = uni.getDeviceInfo();
        const platform = String(device.platform || '').toLowerCase();
        const deviceType = device.deviceType;
        if (platform === 'windows' || platform === 'mac' || deviceType === 'pc') {
            return true;
        }
    } catch (e) {
        console.warn('isPCWechat check error:', e);
    }
    // #endif
    return false;
};

/**
 * 写入启动访问日志（开发环境跳过）
 */
export const writeAccessLog = async (): Promise<void> => {
    const app: any = uni.getAppBaseInfo();
    const device: any = uni.getDeviceInfo();
    
    if (isDevelopment()) {
        console.log(app, 'app_info');
        console.log(device, 'device_info');
        console.log(uni.getWindowInfo(), 'window_info');
        console.log(uni.getSystemInfoSync(), 'system_info');
        return;
    };

    const data = {
        platform: device.platform,
        channel: CHANNEL,
        app_version: app.appVersion,
        device_id: device.deviceId,
        device_brand: device.deviceBrand,
        device_model: device.deviceModel,
        language: app.language,
        os_theme: device.osTheme || app.hostTheme || app.theme || 'unknown',
        app_theme: app.theme,
        remark: JSON.stringify({ device, app }),
    };

    try {
        await apiPostAccess(data);
    } catch (e) {
        console.warn('writeAccessLog failed:', e);
    }
};
