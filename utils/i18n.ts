// utils/i18n.ts —— 多语言工具（由 utils/i18n.js 迁移）
// i18n 实例在此创建并导出，避免 main.ts 与 i18n.ts 的循环依赖
import { createI18n, useI18n } from 'vue-i18n';
import en from '@/locale/en.json';
import zhHans from '@/locale/zh-Hans.json';

export const LANGUAGE_PREF_AUTO = 'auto';
export const LANGUAGE_PREF_EN = 'en';
export const LANGUAGE_PREF_ZH = 'zh-Hans';

type LangPref = 'auto' | 'en' | 'zh-Hans';

const messages = {
    en,
    'zh-Hans': zhHans,
};

function normalizeLanguagePreference(pref: string | null | undefined): LangPref {
    if (!pref || pref === LANGUAGE_PREF_AUTO) return LANGUAGE_PREF_AUTO;
    if (pref === LANGUAGE_PREF_ZH || pref === 'zh-CN' || pref === 'zh') return LANGUAGE_PREF_ZH;
    if (pref === LANGUAGE_PREF_EN || pref === 'en-US') return LANGUAGE_PREF_EN;
    return LANGUAGE_PREF_AUTO;
}

/** 根据语言偏好解析实际使用的 locale */
export function resolveAppLocale(pref: string | null | undefined): string {
    const normalized = normalizeLanguagePreference(pref);
    if (normalized === LANGUAGE_PREF_AUTO) {
        let sys = '';
        try {
            // 模块启动阶段避免调用 uni.getDeviceInfo() 触发读取 AndroidID，改用 uni.getAppBaseInfo()
            const baseInfo = uni.getAppBaseInfo ? uni.getAppBaseInfo() : null;
            sys = baseInfo?.language || baseInfo?.hostLanguage || '';
        } catch (e) {}
        // uni-app x 无 uni.getLocale，仅在可用时兜底（旧版 API 兼容）
        if (!sys) {
            try {
                const getLocaleFn = (uni as any).getLocale;
                sys = typeof getLocaleFn === 'function' ? getLocaleFn() : '';
            } catch (e) {}
        }
        if (!sys) sys = 'en';
        return String(sys).toLowerCase().startsWith('zh') ? LANGUAGE_PREF_ZH : LANGUAGE_PREF_EN;
    }
    return normalized;
}

export const i18n = createI18n({
    locale: resolveAppLocale(uni.getStorageSync('lang') || 'auto'),
    globalInjection: true,
    messages,
});

/** 获取当前语言偏好（auto / en / zh-Hans） */
export const getLanguagePreference = (): LangPref => normalizeLanguagePreference(uni.getStorageSync('lang'));

/** 获取当前生效的语言 locale */
export const getCurrentLocale = (): string => resolveAppLocale(getLanguagePreference());

/** 切换语言偏好 */
export const applyLanguagePreference = (pref: string, localeRef?: { value: string }): void => {
    const normalized = normalizeLanguagePreference(pref);
    const effective = resolveAppLocale(normalized);

    uni.setStorageSync('lang', normalized);

    // uni-app x 不提供 uni.setLocale，仅在可用时同步（旧版 API 兼容）
    const setLocaleFn = (uni as any).setLocale;
    if (typeof setLocaleFn === 'function') {
        try {
            setLocaleFn(effective);
        } catch (e) {}
    }

    if (localeRef) {
        localeRef.value = effective;
    }

    if (i18n && i18n.global) {
        // @ts-ignore vue-i18n 的 locale 在部分版本是 ref
        if (typeof i18n.global.locale === 'object' && i18n.global.locale?.value) {
            i18n.global.locale.value = effective;
        } else {
            i18n.global.locale = effective;
        }
    }

    uni.$emit('localeChanged', { preference: normalized, locale: effective });
};

/** 格式化数字（不同语言数字格式） */
export const formatNumber = (number: number, options: Intl.NumberFormatOptions = {}): string => {
    const locale = getCurrentLocale();
    return new Intl.NumberFormat(locale, options).format(number);
};

/** 格式化日期 */
export const formatDate = (date: Date | string | number, options: Intl.DateTimeFormatOptions = {}): string => {
    const locale = getCurrentLocale();
    return new Intl.DateTimeFormat(locale, options).format(new Date(date));
};

/** 格式化相对时间 */
export const formatRelativeTime = (date: Date | string | number, _options: Record<string, unknown> = {}): string => {
    const now = new Date();
    const targetDate = new Date(date);
    const diff = now.getTime() - targetDate.getTime();
    const seconds = Math.floor(diff / 1000);

    const gt = i18n.global.t;

    if (seconds < 0) return gt('rating.justNow');
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
        return `${days}${gt('rating.daysAgo')}`;
    } else if (hours > 0) {
        return `${hours}${gt('rating.hoursAgo')}`;
    } else if (minutes > 0) {
        return `${minutes}${gt('rating.minutesAgo')}`;
    } else {
        return gt('rating.justNow');
    }
};

/** 翻译函数（组件外使用） */
export const t = (key: string, params?: Record<string, unknown>): string => i18n.global.t(key, params);

/** 跨平台兼容的参数插值翻译 */
export const useTranslateParams = () => {
    const { t: _t } = useI18n();
    const tp = (key: string, params: Record<string, unknown> = {}): string => {
        let result = _t(key, params);
        if (typeof result === 'string' && params) {
            for (const [k, v] of Object.entries(params)) {
                result = result.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? ''));
            }
        }
        return result;
    };
    return { t: _t, tp };
};

/** 获取支持的语言列表 */
export const getSupportedLanguages = (): { value: string; label: string }[] => {
    return [
        { value: LANGUAGE_PREF_EN, label: 'English' },
        { value: LANGUAGE_PREF_ZH, label: '简体中文' },
    ];
};

/** 检查语言是否支持 */
export const isLanguageSupported = (lang: string): boolean => {
    return getSupportedLanguages().some((l) => l.value === lang);
};

/** 获取语言的显示名称 */
export const getLanguageDisplayName = (lang: string): string => {
    const language = getSupportedLanguages().find((l) => l.value === lang);
    return language ? language.label : lang;
};
