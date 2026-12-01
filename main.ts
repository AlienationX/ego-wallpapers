import App from './App.uvue';
import { createSSRApp } from 'vue';
import * as Pinia from 'pinia';
import { createPersistedState } from 'pinia-plugin-persistedstate';
import MdiIcon from '@/components/mdi-icon/mdi-icon.uvue';
import { i18n } from '@/utils/i18n';

export function createApp() {
    const app = createSSRApp(App);

    const pinia = Pinia.createPinia();
    // 持久化插件：将浏览器 localStorage 适配为 uni.storage
    pinia.use(
        createPersistedState({
            storage: {
                getItem(key: string): string | null {
                    return (uni.getStorageSync(key) as string) ?? null;
                },
                setItem(key: string, value: string): void {
                    uni.setStorageSync(key, value);
                },
                removeItem(key: string): void {
                    uni.removeStorageSync(key);
                },
            },
        }),
    );

    app.use(i18n);
    app.use(pinia);
    app.component('mdi-icon', MdiIcon);

    return {
        app,
        Pinia, // 此处必须将 Pinia 返回
    };
}
