// stores/app.ts —— 应用级共享数据（由 stores/app.js 迁移）
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiGetVersionConfig } from '@/api/wallpaper';
import { CHANNEL } from '@/constants';

export const useAppStore = defineStore('app', () => {
    // App 端须等待隐私政策同意后再渲染广告与读取设备标识
    let initialPrivacyAgreed = true;
    // #ifdef APP
    initialPrivacyAgreed = false;
    // #endif
    const privacyAgreed = ref<boolean>(initialPrivacyAgreed);

    // 跨页面共享的壁纸列表
    const wallList = ref<unknown[]>([]);

    // 跨页面共享的分类列表
    const classifyList = ref<unknown[]>([]);

    // 版本与渠道功能配置（广告/支付/AI 开关）
    const versionConfig = ref<any>(
        uni.getStorageSync('version_config') || {
            ai_enabled: true,
            ad_enabled: true,
            pay_enabled: true,
            set_wallpaper_enabled: false,
        },
    );

    // 拉取版本配置
    const fetchVersionConfig = async () => {
        try {
            let platform = uni.getDeviceInfo().platform;
            if (platform === 'devtools') {
                platform = 'wechat';
            }
            const res = await apiGetVersionConfig({ channel: CHANNEL });
            versionConfig.value = res.data;
            uni.setStorageSync('version_config', versionConfig.value);
            // console.log('version config', versionConfig.value);
        } catch (e) {
            console.warn('Fetch version config failed, keep cached/default config:', e);
        }
    };

    return {
        privacyAgreed,
        wallList,
        classifyList,
        versionConfig,
        fetchVersionConfig,
    };
});
