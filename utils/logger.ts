// utils/logger.ts —— 开发环境日志工具

const isDev = () => {
    // #ifdef H5 || APP || MP
    try {
        if (import.meta.env.DEV) return true;
    } catch (e) {}
    // #endif
    const app = uni.getAppBaseInfo();
    const device = uni.getDeviceInfo();
    if (app.uniPlatform === 'web') return true;
    if (app.uniPlatform === 'mp-weixin' && device.deviceBrand === 'devtools') return true;
    if (device.deviceModel?.startsWith('sdk')) return true;
    return false;
};

const createLogger = (level: 'log' | 'warn' | 'error' | 'info') => {
    return (...args: unknown[]) => {
        if (!isDev()) return;
        console[level](...args);
    };
};

export const logger = {
    log: createLogger('log'),
    warn: createLogger('warn'),
    error: createLogger('error'),
    info: createLogger('info'),
};
