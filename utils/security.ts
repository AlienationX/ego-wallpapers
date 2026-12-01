// utils/security.ts —— 内容安全检测（由 utils/security.js 迁移）
import { apiCheckText, apiCheckImage } from '@/api/security';

/** 文本内容安全检测（微信小程序专有前置过滤） */
export async function validateTextSecurity(text: string, showModal = true): Promise<boolean> {
    // #ifdef MP-WEIXIN
    if (!text || !String(text).trim()) return true;

    try {
        const res: any = await apiCheckText({ content: String(text).trim() });
        if (res && res.code === 200 && res.data?.pass) {
            return true;
        }
        const tip = res?.message || '内容包含敏感或违规信息，请修改后重试';
        if (showModal) {
            uni.showModal({
                title: '内容合规提示',
                content: tip,
                showCancel: false,
                confirmText: '我知道了',
            });
        }
        return false;
    } catch (e) {
        console.warn('[Security] 文本安全校验接口异常:', e);
        return true;
    }
    // #endif

    return true;
}

/** 单张图片内容安全检测（微信小程序专有前置过滤） */
export async function validateImageSecurity(filePath: string, showModal = true): Promise<boolean> {
    // #ifdef MP-WEIXIN
    if (!filePath) return true;

    if (filePath.startsWith('https://') || filePath.startsWith('http://')) {
        if (!filePath.includes('/tmp/') && !filePath.includes('tmp_')) {
            return true;
        }
    }

    try {
        const res: any = await apiCheckImage(filePath);
        if (res && res.code === 200 && res.data?.pass) {
            return true;
        }
        const tip = res?.message || '所选图片包含违规信息，请重新选择';
        if (showModal) {
            uni.showModal({
                title: '图片合规提示',
                content: tip,
                showCancel: false,
                confirmText: '我知道了',
            });
        }
        return false;
    } catch (e) {
        console.warn('[Security] 图片安全检测接口异常:', e);
        return true;
    }
    // #endif

    return true;
}

/** 批量图片内容安全检测 */
export async function validateImagesSecurityBatch(filePaths: string[] = []): Promise<{ pass: boolean; safePaths: string[] }> {
    // #ifdef MP-WEIXIN
    if (!filePaths || !filePaths.length) {
        return { pass: true, safePaths: [] };
    }

    uni.showLoading({ title: '安全校验中...', mask: true });
    const safePaths: string[] = [];

    for (let i = 0; i < filePaths.length; i++) {
        const path = filePaths[i];
        const isSafe = await validateImageSecurity(path, false);
        if (!isSafe) {
            uni.hideLoading();
            uni.showModal({
                title: '图片合规提示',
                content: '所选图片包含违规信息，请重新选择',
                showCancel: false,
                confirmText: '我知道了',
            });
            return { pass: false, safePaths };
        }
        safePaths.push(path);
    }

    uni.hideLoading();
    return { pass: true, safePaths };
    // #endif

    return { pass: true, safePaths: filePaths };
}
