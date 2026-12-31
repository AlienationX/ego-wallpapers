// stores/settings.ts —— 应用设置 store（由 stores/settings.js 迁移）
import { defineStore } from 'pinia';
import { ref, reactive, computed } from 'vue';

/**
 * 跨平台安全获取当前宿主环境/操作系统的实际主题 ('light' | 'dark')
 * uni-app x：App 端用 getDeviceInfo().osTheme，Web/小程序用 getAppBaseInfo().hostTheme
 */
export function getSystemTheme(allowDeviceInfo = false): 'light' | 'dark' {
    if (allowDeviceInfo) {
        try {
            const dev = uni.getDeviceInfo();
            if (dev.osTheme === 'dark' || dev.osTheme === 'light') return dev.osTheme;
        } catch (e) {}
    }

    try {
        const app = uni.getAppBaseInfo();
        if (app.hostTheme === 'dark' || app.hostTheme === 'light') return app.hostTheme;
        if (app.theme === 'dark' || app.theme === 'light') return app.theme;
    } catch (e) {}

    return 'light';
}

export const useSettingsStore = defineStore(
    'settings',
    () => {
        const installBanner = ref(true); // PWA 安装提示条

        const options = reactive({
            view: 'window', // window / waterfall
            column: 2,
            width: 100,

            theme: 'auto',
            language: 'auto',
            previewType: 'classic',
            clockStyle: 'ios-classic',
            showWatermark: false,
            customTabBar: true,
            avatarRadius: 374,
            // 桌面壁纸预览模式：standard（标准画幅）/ immersive（横屏沉浸），全局持久化
            desktopWallpaperMode: 'standard',

            navBarFlat: false,
            navBarBehavior: [] as unknown[],
            sideBarOrder: 0,
            sideBarOverlay: false,
            sideBarExpand: false,
            showLayoutMsg: false,
            showSideBar: false,
            showNavBarSetting: false,
            showSideBarSetting: false,
            refresh: false,
            firstLogin: false,
        });

        // 跨平台统一获取系统/宿主当前主题（初始阶段不调用 uni.getDeviceInfo，避免隐私同意前读取 AndroidID）
        const osTheme = ref<'light' | 'dark'>(getSystemTheme(false));
        const osLanguage = ref(uni.getAppBaseInfo().language || uni.getAppBaseInfo().hostLanguage || 'en');

        const switchViewIcon = computed(() => (options.view === 'window' ? 'map-filled' : 'list'));
        const switchIcon = computed(() => (options.theme === 'light' ? 'mdi-weather-night' : 'mdi-weather-sunny'));

        // 全局深色模式判定
        const isDark = computed(() => {
            if (options.theme === 'auto') {
                return osTheme.value === 'dark';
            }
            return options.theme === 'dark';
        });

        /** 统一切换并应用主题（驱动 Pinia + 本地存储 + uni.setAppTheme） */
        const applyTheme = (theme?: 'auto' | 'light' | 'dark') => {
            const raw = theme || options.theme || 'auto';
            const target: 'auto' | 'light' | 'dark' = raw === 'auto' ? 'auto' : raw === 'dark' ? 'dark' : 'light';
            options.theme = target;
            try {
                uni.setStorageSync('theme', target);
            } catch (e) {}
            try {
                uni.setAppTheme({ theme: target });
            } catch (e) {}
        };

        return { options, switchViewIcon, switchIcon, installBanner, isDark, osTheme, osLanguage, applyTheme };
    },
    {
        persist: {
            paths: ['options'],
        },
    },
);
