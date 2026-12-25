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

const INTERSTITIAL_LOAD_TIMEOUT_MS = 6000;
const REWARDED_LOAD_TIMEOUT_MS = 8000;

export const useAdIntersititial = () => {
    // #ifdef APP || MP-WEIXIN
    const userStore = useUserStore();
    const appStore = useAppStore();

    // 与 preview.uvue 对齐：仅当后台明确关闭 ad_enabled === false 或用户是 VIP 时才跳过广告
    const shouldBypassAd = () => userStore.isVip || appStore.versionConfig?.ad_enabled === false;
    const safeDownload = (url: string) => {
        if (url) downloadPic(url);
    };
    const adminToast = (options: any) => {
        if (!userStore.isAdmin) return;
        uni.showToast(options);
    };

    let interstitialAd: any = null;
    let initialized = false;
    let isLoaded = false;
    let loadSeq = 0;
    let loadingPromise: Promise<boolean> | null = null;
    let loadTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let loadResolvers: Array<(ok: boolean) => void> = [];
    let isShowing = false;
    let isDisplaying = false;
    let loadingShown = false;
    let pendingDestroy = false;
    let pendingPicurl = '';
    let pendingOnSuccess: ((url: string) => void) | null = null;
    let pendingOnFallback: ((url: string) => void) | null = null;

    const hideAdLoading = () => {
        if (!loadingShown) return;
        loadingShown = false;
        try {
            uni.hideLoading();
        } catch (e) {}
    };

    const finishLoad = (ok: boolean, seq?: number) => {
        if (seq !== undefined && seq !== loadSeq) return;
        if (loadTimeoutTimer) {
            clearTimeout(loadTimeoutTimer);
            loadTimeoutTimer = null;
        }
        isLoaded = ok;
        loadingPromise = null;
        const resolvers = loadResolvers.splice(0, loadResolvers.length);
        resolvers.forEach((resolve) => resolve(ok));
    };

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
        isDisplaying = false;
    };

    const tryDestroyIfNeeded = () => {
        if (!pendingDestroy) return;
        if (!interstitialAd) {
            // 实例尚未创建时立即复位标志，避免残留阻塞后续复用
            pendingDestroy = false;
            return;
        }
        if (isDisplaying) return;
        try {
            interstitialAd.destroy?.();
        } catch (e) {
            console.warn('Destroy interstitial ad error:', e);
        }
        interstitialAd = null;
        initialized = false;
        isLoaded = false;
        loadingPromise = null;
        pendingDestroy = false;
    };

    // 单次展示幂等结算：保证 onSuccess / onFallback 全局只触发一次，彻底杜绝双重回调与误下载
    const settle = (kind: 'success' | 'fallback') => {
        if (!isShowing) return;
        hideAdLoading();
        const url = pendingPicurl;
        const onSucc = pendingOnSuccess;
        const onFall = pendingOnFallback;
        clearPending();

        if (pendingDestroy) {
            tryDestroyIfNeeded();
            return;
        }

        if (kind === 'success') {
            if (onSucc) {
                onSucc(url);
            } else {
                safeDownload(url);
            }
        } else {
            if (onFall) {
                onFall(url);
            } else {
                safeDownload(url);
            }
        }

        // #ifdef MP-WEIXIN
        preloadInterstitial();
        // #endif
        tryDestroyIfNeeded();
    };

    const preloadInterstitial = (): Promise<boolean> => {
        if (!interstitialAd) return Promise.resolve(false);
        if (isLoaded) return Promise.resolve(true);
        if (loadingPromise) return loadingPromise;

        const currentSeq = ++loadSeq;
        loadingPromise = new Promise<boolean>((resolve) => {
            loadResolvers.push(resolve);
            loadTimeoutTimer = setTimeout(() => {
                if (currentSeq !== loadSeq || !loadingPromise) return;
                console.warn('Interstitial ad load timeout');
                finishLoad(false, currentSeq);
            }, INTERSTITIAL_LOAD_TIMEOUT_MS);

            try {
                const ret = interstitialAd.load?.();
                if (ret && typeof ret.then === 'function') {
                    ret.then(() => {
                        if (currentSeq !== loadSeq || !loadingPromise) return;
                        finishLoad(true, currentSeq);
                    }).catch((err: any) => {
                        if (currentSeq !== loadSeq || !loadingPromise) return;
                        console.warn('Preload interstitial ad rejected:', err);
                        finishLoad(false, currentSeq);
                    });
                }
            } catch (err) {
                if (currentSeq === loadSeq && loadingPromise) {
                    console.warn('Preload interstitial ad threw:', err);
                    finishLoad(false, currentSeq);
                }
            }
        });

        return loadingPromise;
    };

    const createInterstitialAd = () => {
        if (shouldBypassAd()) return;
        pendingDestroy = false;
        const ad = ensureInterstitialAd();
        if (!ad) return;

        if (initialized) {
            if (!isLoaded && !loadingPromise) {
                preloadInterstitial();
            }
            return;
        }

        initialized = true;
        ad.onLoad(() => {
            finishLoad(true);
        });
        ad.onClose(() => {
            isLoaded = false;
            if (pendingDestroy) {
                hideAdLoading();
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            if (isShowing) {
                settle('success');
            }
        });
        ad.onError((err: any) => {
            console.warn('Interstitial ad error:', err);
            finishLoad(false);
            if (pendingDestroy) {
                hideAdLoading();
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            // 仅在实际展示阶段报错时才由 onError 结算；加载阶段报错交由 preloadInterstitial 统一处理
            if (isDisplaying) {
                settle('fallback');
            }
        });

        preloadInterstitial();
    };

    const showInterstitialAd = async (inputPicurl: string, options: AdCallbacks = {}) => {
        const { onSuccess, onFallback } = options;

        if (shouldBypassAd()) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        if (isShowing) {
            adminToast({
                title: 'Ad is showing. Please wait.',
                icon: 'none',
            });
            return;
        }

        createInterstitialAd();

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
        isDisplaying = false;

        // 若尚未加载完成，先复用/等待 load() 完成（带超时保护），再执行 show()
        if (!isLoaded) {
            try {
                uni.showLoading({
                    title: t('common.loading') || '加载中...',
                    mask: true,
                });
                loadingShown = true;
            } catch (e) {}

            const ok = await preloadInterstitial();
            hideAdLoading();

            // 等待期间页面若已退出/销毁，直接中止，绝不在返回后误弹广告
            if (!isShowing || pendingDestroy || !interstitialAd) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }

            if (!ok) {
                settle('fallback');
                return;
            }
        }

        isLoaded = false;
        isDisplaying = true;

        try {
            const showRet = interstitialAd.show();
            if (showRet && typeof showRet.catch === 'function') {
                showRet.catch((err: any) => {
                    console.warn('Show interstitial ad failed:', err);
                    settle('fallback');
                });
            }
        } catch (err) {
            console.warn('Show interstitial ad threw:', err);
            settle('fallback');
        }
    };

    const destroyInterstitialAd = () => {
        loadSeq++;
        hideAdLoading();
        finishLoad(false);
        clearPending();
        if (!interstitialAd) {
            pendingDestroy = false;
            return;
        }
        pendingDestroy = true;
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

    const shouldBypassAd = () => userStore.isVip || appStore.versionConfig?.ad_enabled === false;
    const safeDownload = (url: string) => {
        if (url) downloadPic(url);
    };
    const adminToast = (options: any) => {
        if (!userStore.isAdmin) return;
        uni.showToast(options);
    };

    let rewardedVideoAd: any = null;
    let initialized = false;
    let isLoaded = false;
    let loadSeq = 0;
    let loadingPromise: Promise<boolean> | null = null;
    let loadTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let loadResolvers: Array<(ok: boolean) => void> = [];
    let isShowing = false;
    let isDisplaying = false;
    let loadingShown = false;
    let pendingDestroy = false;
    let pendingPicurl = '';
    let pendingOnSuccess: ((url: string) => void) | null = null;
    let pendingOnFallback: ((url: string) => void) | null = null;

    const hideAdLoading = () => {
        if (!loadingShown) return;
        loadingShown = false;
        try {
            uni.hideLoading();
        } catch (e) {}
    };

    const finishLoad = (ok: boolean, seq?: number) => {
        if (seq !== undefined && seq !== loadSeq) return;
        if (loadTimeoutTimer) {
            clearTimeout(loadTimeoutTimer);
            loadTimeoutTimer = null;
        }
        isLoaded = ok;
        loadingPromise = null;
        const resolvers = loadResolvers.splice(0, loadResolvers.length);
        resolvers.forEach((resolve) => resolve(ok));
    };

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
        isDisplaying = false;
    };

    const tryDestroyIfNeeded = () => {
        if (!pendingDestroy) return;
        if (!rewardedVideoAd) {
            pendingDestroy = false;
            return;
        }
        if (isDisplaying) return;
        try {
            rewardedVideoAd.destroy?.();
        } catch (e) {
            console.warn('Destroy rewarded video ad error:', e);
        }
        rewardedVideoAd = null;
        initialized = false;
        isLoaded = false;
        loadingPromise = null;
        pendingDestroy = false;
    };

    // 单次展示幂等结算：严格保证一次触发只执行一次回调，杜绝「先免费下载再弹广告」或重复下载
    const settle = (kind: 'success' | 'fallback' | 'cancel') => {
        if (!isShowing) return;
        hideAdLoading();
        const url = pendingPicurl;
        const onSucc = pendingOnSuccess;
        const onFall = pendingOnFallback;
        clearPending();

        if (pendingDestroy) {
            tryDestroyIfNeeded();
            return;
        }

        if (kind === 'success') {
            if (onSucc) {
                onSucc(url);
            } else {
                safeDownload(url);
            }
        } else if (kind === 'fallback') {
            adminToast({
                title: 'Ad loading failed. Download directly.',
                icon: 'none',
                duration: 2500,
            });
            if (onFall) {
                onFall(url);
            } else {
                safeDownload(url);
            }
        }
        // kind === 'cancel'：中途退出激励视频，不执行下载，仅清理状态

        tryDestroyIfNeeded();
    };

    const preloadRewarded = (): Promise<boolean> => {
        if (!rewardedVideoAd) return Promise.resolve(false);
        if (isLoaded) return Promise.resolve(true);
        if (loadingPromise) return loadingPromise;

        const currentSeq = ++loadSeq;
        loadingPromise = new Promise<boolean>((resolve) => {
            loadResolvers.push(resolve);
            loadTimeoutTimer = setTimeout(() => {
                if (currentSeq !== loadSeq || !loadingPromise) return;
                console.warn('Rewarded video ad load timeout');
                finishLoad(false, currentSeq);
            }, REWARDED_LOAD_TIMEOUT_MS);

            try {
                const ret = rewardedVideoAd.load?.();
                if (ret && typeof ret.then === 'function') {
                    ret.then(() => {
                        if (currentSeq !== loadSeq || !loadingPromise) return;
                        finishLoad(true, currentSeq);
                    }).catch((err: any) => {
                        if (currentSeq !== loadSeq || !loadingPromise) return;
                        console.warn('Preload rewarded video ad rejected:', err);
                        finishLoad(false, currentSeq);
                    });
                }
            } catch (err) {
                if (currentSeq === loadSeq && loadingPromise) {
                    console.warn('Preload rewarded video ad threw:', err);
                    finishLoad(false, currentSeq);
                }
            }
        });

        return loadingPromise;
    };

    const createRewardedVideoAd = () => {
        if (shouldBypassAd()) return;
        pendingDestroy = false;
        const ad = ensureRewardedAd();
        if (!ad) return;

        if (initialized) {
            if (!isLoaded && !loadingPromise) {
                preloadRewarded();
            }
            return;
        }

        initialized = true;
        ad.onLoad(() => {
            finishLoad(true);
        });
        ad.onClose((e: any) => {
            isLoaded = false;
            if (pendingDestroy) {
                hideAdLoading();
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            if (!isShowing) return;

            if (e?.isEnded) {
                settle('success');
            } else {
                uni.showToast({
                    title: t('ad.incompleteWarning'),
                    icon: 'none',
                    duration: 3000,
                });
                settle('cancel');
            }
        });
        ad.onError((err: any) => {
            console.warn('Rewarded video ad error:', err);
            finishLoad(false);
            if (pendingDestroy) {
                hideAdLoading();
                clearPending();
                tryDestroyIfNeeded();
                return;
            }
            // 仅在实际展示阶段报错时才由 onError 结算；加载阶段报错交由 preloadRewarded 统一处理
            if (isDisplaying) {
                settle('fallback');
            }
        });

        preloadRewarded();
    };

    const showRewardedVideoAd = async (inputPicurl: string, options: AdCallbacks = {}) => {
        const { onSuccess, onFallback } = options;

        if (shouldBypassAd()) {
            if (onFallback) {
                onFallback(inputPicurl);
            } else {
                safeDownload(inputPicurl);
            }
            return;
        }

        if (isShowing) {
            adminToast({
                title: 'Ad is showing. Please wait.',
                icon: 'none',
            });
            return;
        }

        createRewardedVideoAd();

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
        isDisplaying = false;

        // 若尚未加载完成，复用进行中的 loadingPromise（绝不并发第二次 load()），加载完成后再 show()
        if (!isLoaded) {
            try {
                uni.showLoading({
                    title: t('common.loading') || '加载中...',
                    mask: true,
                });
                loadingShown = true;
            } catch (e) {}

            const ok = await preloadRewarded();
            hideAdLoading();

            if (!isShowing || pendingDestroy || !rewardedVideoAd) {
                clearPending();
                tryDestroyIfNeeded();
                return;
            }

            if (!ok) {
                settle('fallback');
                return;
            }
        }

        isLoaded = false;
        isDisplaying = true;

        try {
            const showRet = rewardedVideoAd.show();
            if (showRet && typeof showRet.catch === 'function') {
                showRet.catch((err: any) => {
                    console.warn('Show rewarded video ad failed:', err);
                    settle('fallback');
                });
            }
        } catch (err) {
            console.warn('Show rewarded video ad threw:', err);
            settle('fallback');
        }
    };

    const destroyRewardedVideoAd = () => {
        loadSeq++;
        hideAdLoading();
        finishLoad(false);
        clearPending();
        if (!rewardedVideoAd) {
            pendingDestroy = false;
            return;
        }
        pendingDestroy = true;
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
