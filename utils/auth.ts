/**
 * 认证与账户模块共享工具函数
 */

/**
 * 校验邮箱格式是否合法
 */
export function isValidEmail(val: unknown): boolean {
    if (typeof val !== 'string') return false;
    const trimmed = val.trim();
    return Boolean(trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed));
}

/**
 * 校验密码复杂度（至少 6 位且同时包含字母和数字）
 */
export function isValidPasswordRule(password: string): boolean {
    return /^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(password);
}

/**
 * 返回上一页，若无历史栈则重定向到指定兜底页
 */
export function navigateBackOr(fallbackUrl: string): void {
    uni.navigateBack({
        fail: () => {
            uni.reLaunch({ url: fallbackUrl });
        },
    });
}

/**
 * 登录/注册成功后智能退出所有 Auth 页面并回到起点业务页
 */
export function finishAuthSuccess(): void {
    const pages = getCurrentPages();
    let delta = 0;
    for (let i = pages.length - 1; i >= 0; i--) {
        const route = pages[i]?.route || '';
        if (route.includes('pages/auth/signin') || route.includes('pages/auth/signup')) {
            delta++;
        } else {
            break;
        }
    }

    if (delta > 0 && delta < pages.length) {
        uni.navigateBack({ delta });
    } else {
        uni.switchTab({ url: '/pages/index/index' });
    }
}

/**
 * 触发轻量震动反馈
 */
export function triggerLightHaptic(): void {
    // #ifdef APP || MP-WEIXIN
    try {
        uni.vibrateShort({ type: 'light' });
    } catch (e) {}
    // #endif
}
