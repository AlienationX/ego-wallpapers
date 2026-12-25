// hooks/useAd.ts —— 插屏广告 / 激励视频广告统一封装（由 hooks/useAd.js 迁移）
import { downloadPic } from '@/common/core';
import { t } from '@/utils/i18n';
import { useUserStore } from '@/stores/user';
import { useAppStore } from '@/stores/app';
import { AD_CONFIG } from '@/constants';

interface AdCallbacks {
    onSuccess?: (url: string) => void;
    onFallback?: (url: string) => void;
}

export const useAdIntersititial = () => {
    // #ifdef APP || MP-WEIXIN
    const userStore = useUserStore();
    const appStore = useAppStore();

    const shouldBypassAd = () => userStore.isVip || !appStore.versionConfig?.ad_enabled;
    const safeDownload = (url: string) => {
        if (url) downloadPic(url);
    };
    const adminToast = (options: any) => {
        if (!userStore.isAdmin) return;
        uni.showToast(options);
    };

    let interstitialAd: any = null;
    let initialized = false;
    let loadingPromise: Promise<void> | null = null;
    let isShowing = false;
    let pendingDestroy = false;
    let pendingPicurl = '';
    let pendingOnSuccess: ((url: string) => void) | null = null;
    let pendingOnFallback: ((url: string) => void) | null = null;

    const ensureInterstitialAd = () => {
        if (interstitialAd) return interstitialAd;

        // #ifdef MP-WEIXIN
        if (typeof wx !== 'undefined' && wx.createInterstitialAd) {
            interstitialAd = wx.createInterstitialAd({
                adUnitId: AD_CONFIG.weixin.interstitialUnitId,
            });
        }
        // #endif

        // #ifdef APP
        interstitialAd = uni.createInterstitialAd({
            adpid: AD_CONFIG.app.interstitialAdpid,
        });
        // #endif

        return interstitialAd;
    };

    const clearPending = () => {
        pendingPicurl = '';
        pendingOnSuccess = null;
        pendingOnFallback = null;
        isShowing = false;
    };

    const tryDestroyIfNeeded = () => {
        if (!pendingDestroy || isShowing || !interstitialAd) return;
        try {
            interstitialAd.destroy?.();
        } catch (e) {
            console.warn('Destroy interstitial ad error:', e);
        }
        interstitialAd = null;
        initialized = false;
        loadingPromise = null;
        pendingDestroy = false;
    };

    const preloadInterstitial = () => {
        if (!interstitialAd || loadingPromise) return loadingPromise;
        loadingPromise = interstitialAd
            .load()
            .catch(() => {})
            .finally(() => {
                loadingPromise = null;
            });
        return loadingPromise;
    };

    const createInterstitialAd = () => {
        if (shouldBypassAd()) return;
        const ad = ensureInterstitialAd();
        if (!ad) return;

        if (initialized) {
            preloadInterstitial();
            return;
        }

        initialized = true;
        ad.onLoad(() => {
            // 广告加载成功
        });
        ad.onClose(() => {
            if (pendingDestroy) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            if (pendingOnSuccess) {
                pendingOnSuccess(pendingPicurl);
            } else {
                safeDownload(pendingPicurl);
            }
            clearPending();
            preloadInterstitial();
            tryDestroyIfNeeded();
        });
        ad.onError((err: any) => {
            console.warn('Interstitial ad error:', err);
            if (pendingDestroy) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            if (pendingOnFallback) {
                pendingOnFallback(pendingPicurl);
            } else {
                safeDownload(pendingPicurl);
            }
            clearPending();
            preloadInterstitial();
            tryDestroyIfNeeded();
        });

        preloadInterstitial();
    };

    const showInterstitialAd = (inputPicurl: string, options: AdCallbacks = {}) => {
        const { onSuccess, onFallback } = options;

        if (shouldBypassAd()) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        createInterstitialAd();
        if (isShowing) {
            adminToast({
                title: 'Ad is showing. Please wait.',
                icon: 'none',
            });
            return;
        }

        if (!interstitialAd) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        pendingPicurl = inputPicurl || '';
        pendingOnSuccess = onSuccess || null;
        pendingOnFallback = onFallback || null;
        isShowing = true;

        interstitialAd.show().catch((err: any) => {
            console.warn('Show interstitial ad failed:', err);
            if (pendingOnFallback) {
                pendingOnFallback(pendingPicurl);
            } else {
                safeDownload(pendingPicurl);
            }
            clearPending();
            tryDestroyIfNeeded();
        });
    };

    const destroyInterstitialAd = () => {
        pendingDestroy = true;
        pendingPicurl = '';
        pendingOnSuccess = null;
        pendingOnFallback = null;
        tryDestroyIfNeeded();
    };

    return {
        createInterstitialAd,
        showInterstitialAd,
        destroyInterstitialAd,
    };
    // #endif

    // #ifndef APP || MP-WEIXIN
    return {
        createInterstitialAd: function () {},
        showInterstitialAd: function (inputPicurl: string, options: AdCallbacks = {}) {
            const cb = options.onFallback || options.onSuccess;
            if (cb) {
                cb(inputPicurl);
            } else {
                downloadPic(inputPicurl);
            }
        },
        destroyInterstitialAd: function () {},
    };
    // #endif
};

export const useAdRewardedVideo = () => {
    // #ifdef APP || MP-WEIXIN
    const userStore = useUserStore();
    const appStore = useAppStore();

    const shouldBypassAd = () => userStore.isVip || !appStore.versionConfig?.ad_enabled;
    const safeDownload = (url: string) => {
        if (url) downloadPic(url);
    };
    const adminToast = (options: any) => {
        if (!userStore.isAdmin) return;
        uni.showToast(options);
    };

    let rewardedVideoAd: any = null;
    let initialized = false;
    let loadingPromise: Promise<void> | null = null;
    let isShowing = false;
    let pendingDestroy = false;
    let pendingPicurl = '';
    let pendingOnSuccess: ((url: string) => void) | null = null;
    let pendingOnFallback: ((url: string) => void) | null = null;

    const ensureRewardedAd = () => {
        if (rewardedVideoAd) return rewardedVideoAd;

        // #ifdef MP-WEIXIN
        if (typeof wx !== 'undefined' && wx.createRewardedVideoAd) {
            rewardedVideoAd = wx.createRewardedVideoAd({
                adUnitId: AD_CONFIG.weixin.rewardedVideoUnitId,
            });
        }
        // #endif

        // #ifdef APP
        rewardedVideoAd = uni.createRewardedVideoAd({
            adpid: AD_CONFIG.app.rewardedVideoAdpid,
            urlCallback: {
                // App-uvue 原生 UTS 要求 urlCallback 字段为 String；userinfo.id 是 number，
                // 直接传入会触发 java.lang.Double cannot be cast to String 崩溃，故显式转字符串。
                userId: userStore.userinfo?.id != null ? String(userStore.userinfo.id) : 'anonymous',
                extra: 'wallpaper_reward',
            },
        });
        // #endif

        return rewardedVideoAd;
    };

    const clearPending = () => {
        pendingPicurl = '';
        pendingOnSuccess = null;
        pendingOnFallback = null;
        isShowing = false;
    };

    const tryDestroyIfNeeded = () => {
        if (!pendingDestroy || isShowing || !rewardedVideoAd) return;
        try {
            rewardedVideoAd.destroy?.();
        } catch (e) {
            console.warn('Destroy rewarded video ad error:', e);
        }
        rewardedVideoAd = null;
        initialized = false;
        loadingPromise = null;
        pendingDestroy = false;
    };

    const preloadRewarded = () => {
        if (!rewardedVideoAd || loadingPromise) return loadingPromise;
        loadingPromise = rewardedVideoAd
            .load()
            .catch(() => {})
            .finally(() => {
                loadingPromise = null;
            });
        return loadingPromise;
    };

    const createRewardedVideoAd = () => {
        if (shouldBypassAd()) return;
        const ad = ensureRewardedAd();
        if (!ad) return;

        if (initialized) {
            preloadRewarded();
            return;
        }

        initialized = true;
        ad.onLoad(() => {
            // 广告加载成功
        });
        ad.onClose((e: any) => {
            if (pendingDestroy) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            if (e?.isEnded) {
                if (pendingOnSuccess) {
                    pendingOnSuccess(pendingPicurl);
                } else {
                    safeDownload(pendingPicurl);
                }
            } else {
                uni.showToast({
                    title: t('ad.incompleteWarning'),
                    icon: 'none',
                    duration: 3000,
                });
            }
            clearPending();
            tryDestroyIfNeeded();
        });
        ad.onError((err: any) => {
            console.warn('Rewarded video ad error:', err);
            if (pendingDestroy) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            adminToast({
                title: 'Ad loading failed. Download directly.',
                icon: 'none',
                duration: 2500,
            });
            if (pendingOnFallback) {
                pendingOnFallback(pendingPicurl);
            } else {
                safeDownload(pendingPicurl);
            }
            clearPending();
            tryDestroyIfNeeded();
        });

        preloadRewarded();
    };

    const showRewardedVideoAd = (inputPicurl: string, options: AdCallbacks = {}) => {
        const { onSuccess, onFallback } = options;

        if (shouldBypassAd()) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        createRewardedVideoAd();
        if (isShowing) {
            adminToast({
                title: 'Ad is showing. Please wait.',
                icon: 'none',
            });
            return;
        }

        if (!rewardedVideoAd) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        pendingPicurl = inputPicurl || '';
        pendingOnSuccess = onSuccess || null;
        pendingOnFallback = onFallback || null;
        isShowing = true;

        rewardedVideoAd.show().catch((err: any) => {
            console.warn('Show rewarded video ad failed:', err);
            rewardedVideoAd
                .load()
                .then(() => rewardedVideoAd.show())
                .catch((retryErr: any) => {
                    console.warn('Retry show rewarded video ad failed:', retryErr);
                    if (pendingOnFallback) {
                        pendingOnFallback(pendingPicurl);
                    } else {
                        safeDownload(pendingPicurl);
                    }
                    clearPending();
                    tryDestroyIfNeeded();
                });
        });
    };

    const destroyRewardedVideoAd = () => {
        pendingDestroy = true;
        pendingPicurl = '';
        pendingOnSuccess = null;
        pendingOnFallback = null;
        tryDestroyIfNeeded();
    };

    return {
        createRewardedVideoAd,
        showRewardedVideoAd,
        destroyRewardedVideoAd,
    };
    // #endif

    // #ifndef APP || MP-WEIXIN
    return {
        createRewardedVideoAd: function () {},
        showRewardedVideoAd: function (inputPicurl: string, options: AdCallbacks = {}) {
            if (options.onFallback) {
                options.onFallback(inputPicurl);
            } else {
                downloadPic(inputPicurl);
            }
        },
        destroyRewardedVideoAd: function () {},
    };
    // #endif
};
