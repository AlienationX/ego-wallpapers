// utils/auth-action.ts —— 统一权限检查与动作执行器（由 utils/auth-action.js 迁移）
import { useUserStore } from '../stores/user';
import { useAppStore } from '../stores/app';

declare const uni: any;

export interface ExecuteWithAuthConfig {
    title?: string;
    desc?: string;
    adBtnText?: string;
    vipBtnText?: string;
    vipSuccessTip?: string;
    energySuccessTip?: string;
    adSuccessTip?: string;
}

export interface ExecuteWithAuthOptions {
    adPopup?: any;
    wallId?: number;
    actionType?: string;
    costEnergy?: number;
    onSuccess?: (result: { type: string; message: string }) => void;
    customConfig?: ExecuteWithAuthConfig;
}

/**
 * 统一权限检查与动作执行器（VIP极速放行 -> 扣能量 -> 广告与VIP 4矩阵判定）
 */
export async function executeWithAuth(options: ExecuteWithAuthOptions = {}) {
    const {
        adPopup,
        wallId = 0,
        actionType = 'consume_feature',
        costEnergy = 1,
        onSuccess,
        customConfig = {},
    } = options;

    const userStore = useUserStore();
    const appStore = useAppStore();

    // 0. 最高优先级：VIP 用户无视广告与点数，直接极速通过
    if (userStore.isVip) {
        onSuccess?.({
            type: 'vip',
            message: customConfig.vipSuccessTip || 'VIP 专属极速畅享',
        });
        return;
    }

    // 1. 点数扣除：已登录且能量充足 (energy >= costEnergy)，优先扣除能量
    if (userStore.isLoggedIn && (userStore.energy || 0) >= costEnergy) {
        uni.showLoading({ title: '正在处理...', mask: true });
        try {
            const res = await userStore.consumeEnergy(wallId, actionType);
            uni.hideLoading();
            if (res?.data?.error) {
                uni.showToast({ title: res.data.error, icon: 'none' });
            } else {
                onSuccess?.({
                    type: 'energy',
                    message: customConfig.energySuccessTip || `已消耗 ${costEnergy} 点能量`,
                });
                return;
            }
        } catch (e) {
            uni.hideLoading();
            console.error('扣除能量异常:', e);
        }
    }

    // 2. 能量不足或未登录：广告与支付 4 矩阵判定
    const adEnabled = appStore.versionConfig?.ad_enabled !== false;
    const payEnabled = appStore.versionConfig?.pay_enabled !== false;

    // 2.1 【有广告 + 有支付】 -> 弹出看广告主按钮 + VIP 次要选项
    if (adEnabled && payEnabled) {
        if (adPopup) {
            adPopup.open({
                title: customConfig.title || (userStore.isLoggedIn ? '能量不足' : '解锁功能'),
                desc:
                    customConfig.desc ||
                    (userStore.isLoggedIn
                        ? '您的能量不足，观看一段视频广告即可免费体验，或开通 VIP 享受无限制极速畅享。'
                        : '观看一段视频广告即可免费体验，或开通 VIP 享受无限制极速畅享。'),
                showAdBtn: true,
                adBtnText: customConfig.adBtnText || '看广告免费解锁',
                showVipBtn: true,
                vipBtnText: customConfig.vipBtnText || '开通 VIP 畅享',
                onAdSuccess: async () => {
                    onSuccess?.({
                        type: 'ad',
                        message: customConfig.adSuccessTip || '广告解锁成功',
                    });
                },
            });
        }
        return;
    }

    // 2.2 【有广告 + 无支付】 -> 仅弹出看广告免费解锁按钮
    if (adEnabled && !payEnabled) {
        if (adPopup) {
            adPopup.open({
                title: customConfig.title || '观看广告解锁',
                desc: customConfig.desc || '观看一段视频广告即可免费体验该功能。',
                showAdBtn: true,
                adBtnText: customConfig.adBtnText || '看广告免费解锁',
                showVipBtn: false,
                onAdSuccess: async () => {
                    onSuccess?.({
                        type: 'ad',
                        message: customConfig.adSuccessTip || '广告解锁成功',
                    });
                },
            });
        }
        return;
    }

    // 2.3 【无广告 + 有支付】 -> 仅弹出开通 VIP 按钮
    if (!adEnabled && payEnabled) {
        if (adPopup) {
            adPopup.open({
                title: customConfig.title || '开通会员解锁',
                desc: customConfig.desc || '当前需开通 VIP 会员即可解锁体验该功能。',
                showAdBtn: false,
                showVipBtn: true,
                vipBtnText: customConfig.vipBtnText || '立即开通 VIP',
            });
        }
        return;
    }

    // 2.4 【无广告且无支付】 -> 兜底直接放行
    onSuccess?.({
        type: 'direct',
        message: '',
    });
}
