// constants/index.ts —— 全局常量（由 common/config.js 迁移）

export const API_DOMAIN = 'https://api.egofish.cn';

export const API_BASE_URL = `${API_DOMAIN}/wallpaper/api`;
export const API_SECRET_KEY = 'secret-insecure-88hefbf6c!mrv5x(xa4swy-h3y41f()(8xh6syj(xi&m!!h$#b';

export const MAX_PAGE_SIZE = 12;

// 图片地址
export const PICS_BASE_URL = 'https://api.egofish.cn/media/wallpaper';

// 备案信息
export const RIGHT_ICP = '京ICP备2025123451号-7A';

// 客服邮箱
export const SERVICE_EMAIL = 'le7yi_ss@163.com';

// 即时客服微信与服务时间
export const SERVICE_WECHAT = 'xinfeifushu';
export const SERVICE_HOURS = '工作日 09:00-18:00';
export const SERVICE_HOURS_EN = 'Mon–Fri 09:00–18:00';

// ─────────────────────────────────────────────────────────────
// 应用商店评分与分享配置（上架后替换为真实 ID / 链接）
// ─────────────────────────────────────────────────────────────
export const APP_STORE_CONFIG = {
    // iOS App Store 数字 ID（如 '6740000000'，留空时评分将展示提示）
    iosAppId: '',
    // Android 应用包名（如 'cn.egofish.wallpapers'，留空时评分将展示提示）
    androidPackageName: 'com.wallpaper.app.ego',
    // 应用分享落地页 / 下载链接（留空时仅分享纯文案）
    shareUrl: '',
};

// 看一次视频广告奖励的能量点数
export const VIDEO_REWARD_ENERGY = 3;

// ─────────────────────────────────────────────────────────────
// 渠道标识（uni-app x Android 通过 uni.getAppBaseInfo().channel 获取渠道包标识）
let _channel = 'unknown';
// #ifdef APP
_channel = uni.getAppBaseInfo().channel || 'app';
// #endif
// #ifdef APP-HARMONY
_channel = 'huawei';
// #endif
// #ifdef MP-WEIXIN
_channel = 'wechat';
// #endif
export const CHANNEL = _channel;

/**
 * 国际版/海外版标识（目前主要指 Google Play 渠道包）
 */
export const IS_INTERNATIONAL = _channel.toLowerCase() === 'google';
// export const IS_INTERNATIONAL = true;
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// 广告位配置（微信小程序广告主 & App 端 uni-AD 统一管理）
// 注：adpid 绑定 appid（__UNI__098B24F），迁移后不变
// ─────────────────────────────────────────────────────────────
export const AD_CONFIG = {
    // 微信小程序广告位
    weixin: {
        rewardedVideoUnitId: 'adunit-5bc8686f391d8f66', // 激励视频
        interstitialUnitId: 'adunit-3ac8c1de4df22d9e', // 插屏广告
        bannerUnitId: 'adunit-73a2b212e6dbda91', // Banner 广告
        customHorizontalUnitId: 'adunit-f3aa3a1ce4b9dc32', // 横版卡片广告（网格通栏）
        customVerticalUnitId: 'adunit-a5e6555b54bcb492', // 竖屏卡片广告（瀑布流单列）
    },
    // App 端 uni-AD 广告位
    app: {
        rewardedVideoAdpid: '1892019135',
        interstitialAdpid: '1134172243',
        bannerAdpid: '1067572093',
        customHorizontalAdpid: '1325478186', // 横版卡片广告（网格通栏）
        customVerticalAdpid: '1131945572', // 竖屏卡片广告（瀑布流单列）
    },
};
