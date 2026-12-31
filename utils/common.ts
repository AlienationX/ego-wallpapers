// utils/common.ts —— 通用工具（由 utils/common.js 迁移）
import { PICS_BASE_URL, SERVICE_HOURS, SERVICE_HOURS_EN, SERVICE_WECHAT } from '@/constants';
import { getCurrentLocale } from '@/utils/i18n';
import { showNavigationDialog, showNoticeDialog } from '@/utils/navigation-dialog';

export function compareTimestamp(timestamp: number, isEn = false): string | null {
    const currentTime = new Date().getTime();
    const timeDiff = currentTime - timestamp;

    if (timeDiff < 60000) {
        return isEn ? 'Just now' : '1分钟内';
    } else if (timeDiff < 3600000) {
        const mins = Math.floor(timeDiff / 60000);
        return isEn ? `${mins} min` : `${mins}分钟`;
    } else if (timeDiff < 86400000) {
        const hours = Math.floor(timeDiff / 3600000);
        return isEn ? `${hours} hr` : `${hours}小时`;
    } else if (timeDiff < 2592000000) {
        const days = Math.floor(timeDiff / 86400000);
        return isEn ? `${days} day${days > 1 ? 's' : ''}` : `${days}天`;
    } else if (timeDiff < 7776000000) {
        const months = Math.floor(timeDiff / 2592000000);
        return isEn ? `${months} mo` : `${months}月`;
    } else {
        return null;
    }
}

export function formatFileSize(bytes: unknown): string {
    if (bytes === null || bytes === undefined || bytes === '' || isNaN(Number(bytes)) || Number(bytes) <= 0) {
        return '--';
    }
    const numBytes = Number(bytes);
    if (numBytes < 1024) {
        return `${numBytes} B`;
    } else if (numBytes < 1024 * 1024) {
        return `${(numBytes / 1024).toFixed(1)} KB`;
    } else if (numBytes < 1024 * 1024 * 1024) {
        return `${(numBytes / (1024 * 1024)).toFixed(1)} MB`;
    } else {
        return `${(numBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    }
}

export interface PicItem {
    picurl?: string;
    cover_url?: string;
    preview_walls?: string[];
    preview_walls_small?: string[];
    smallPicurl?: string;
    mediumPicurl?: string;
    largePicurl?: string;
    cover_small?: string;
    cover_medium?: string;
    [key: string]: unknown;
}

export function handlePicUrl<T extends PicItem>(item: T, prefix: string = PICS_BASE_URL): T {
    if (!item) return item;
    const newItem: T = { ...item };

    const normalizeUrl = (url: string) =>
        url.startsWith('http://') || url.startsWith('https://') ? url : `${prefix}/${url.replace(/^\/+/, '')}`;
    const toThumb = (fullUrl: string, suffix: string) =>
        fullUrl.replace(/(\/?)pics\//, '$1thumbs/').replace(/\.[^/.]+$/, suffix);

    // 1. 处理主图片
    if (newItem.picurl) {
        const prefixedUrl = normalizeUrl(newItem.picurl);
        newItem.picurl = prefixedUrl;
        newItem.smallPicurl = toThumb(prefixedUrl, '_small.webp');
        newItem.mediumPicurl = toThumb(prefixedUrl, '_medium.webp');
        newItem.largePicurl = toThumb(prefixedUrl, '_large.webp');
    }

    // 2. 处理专题封面图
    if (newItem.cover_url) {
        const prefixedCover = normalizeUrl(newItem.cover_url);
        newItem.cover_url = prefixedCover;
        newItem.cover_small = toThumb(prefixedCover, '_small.webp');
        newItem.cover_medium = toThumb(prefixedCover, '_medium.webp');
    }

    // 3. 处理专题预览壁纸数组（保留原图数组，同时统一生成 _small.webp 缩略图数组）
    if (newItem.preview_walls && Array.isArray(newItem.preview_walls)) {
        const normalized = newItem.preview_walls.map((url) => normalizeUrl(String(url || '')));
        newItem.preview_walls = normalized;
        newItem.preview_walls_small = normalized.map((fullUrl) => toThumb(fullUrl, '_small.webp'));
    }

    return newItem;
}

export function gotoHome(): void {
    showNoticeDialog({
        title: '提示',
        description: '页面有误将返回首页',
        onConfirm: () => {
            uni.switchTab({ url: '/pages/index/index' });
        },
    });
}

// 统一的日期时间常量和格式化工具函数
export const WEEK_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEK_NAMES_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
export const MONTH_NAMES_EN = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
export const MONTH_NAMES_UPPER_EN = MONTH_NAMES_EN.map((m) => m.toUpperCase());

/** 格式化星期和月份标识 */
export function getDayLabel(date: Date, isZh: boolean): string {
    if (isZh) {
        return `${WEEK_NAMES_ZH[date.getDay()]} ${date.getMonth() + 1}月`;
    }
    return `${WEEK_NAMES_EN[date.getDay()]} / ${MONTH_NAMES_EN[date.getMonth()].slice(0, 3).toUpperCase()}`;
}

/** 格式化为 YYYY-MM-DD 键 */
export function formatDateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 历史记录页分组日期标签双语转换 */
export function formatHistoryDayLabel(dateStr: string, isZh: boolean): string {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const month = parseInt(parts[1]);
        const day = parseInt(parts[2]);
        if (isZh) {
            return `${month}月${day}日`;
        } else {
            const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return `${monthsShort[month - 1]} ${day}`;
        }
    }
    return dateStr;
}

/** 锁屏预览日期双语格式化 */
export function formatPreviewDate(date: Date, isZh: boolean): string {
    const week = isZh ? WEEK_NAMES_ZH[date.getDay()] : WEEK_NAMES_EN[date.getDay()];
    if (isZh) {
        return `${week} ${date.getMonth() + 1}月${date.getDate()}日`;
    }
    return `${week}, ${MONTH_NAMES_EN[date.getMonth()]} ${date.getDate()}`;
}

/** 打开法律协议页面（自动根据语言环境加载对应中英文页面） */
export function openLegalAgreement(type = 'privacy'): void {
    uni.navigateTo({
        url: `/pages/webview/index?url=${encodeURIComponent(type)}`,
    });
}

/** 一键复制官方客服微信号 */
export function copyServiceWechat(): void {
    const isEn = String(getCurrentLocale() || '').toLowerCase().startsWith('en');
    uni.setClipboardData({
        data: SERVICE_WECHAT,
        success: () => {
            uni.showToast({
                title: isEn ? 'WeChat ID copied. Open WeChat to add us.' : '已复制客服微信号，请打开微信添加',
                icon: 'none',
            });
        },
    });
}

/** 弹出即时客服信息弹窗（支持一键复制微信号） */
export function openCustomerServiceDialog(): void {
    const isEn = String(getCurrentLocale() || '').toLowerCase().startsWith('en');
    const hours = isEn ? SERVICE_HOURS_EN : SERVICE_HOURS;
    showNavigationDialog({
        title: isEn ? 'Customer Service' : '联系客服',
        description: isEn
            ? `For VIP after-sales or assistance, please add our official WeChat:\nWeChat ID: ${SERVICE_WECHAT}\nHours: ${hours}`
            : `如需会员售后或使用咨询，请添加官方客服微信：\n微信号：${SERVICE_WECHAT}\n服务时间：${hours}`,
        confirmText: isEn ? 'Copy WeChat ID' : '复制微信号',
        cancelText: isEn ? 'Close' : '关闭',
        onConfirm: () => {
            copyServiceWechat();
        },
    });
}
