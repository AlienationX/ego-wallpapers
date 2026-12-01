// utils/common.ts —— 通用工具（由 utils/common.js 迁移）
import { PICS_BASE_URL } from '@/constants';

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

    // 1. 处理主图片
    if (newItem.picurl) {
        const prefixedUrl = `${prefix}/${newItem.picurl}`;
        newItem.picurl = prefixedUrl;
        // 将原图路径中的 /pics/ 映射为 /thumbs/ 目录
        const thumbBaseUrl = prefixedUrl.replace(/(\/?)pics\//, '$1thumbs/');
        newItem.smallPicurl = thumbBaseUrl.replace(/\.[^/.]+$/, '_small.webp');
        newItem.mediumPicurl = thumbBaseUrl.replace(/\.[^/.]+$/, '_medium.webp');
        newItem.largePicurl = thumbBaseUrl.replace(/\.[^/.]+$/, '_large.webp');
    }

    // 2. 处理专题封面图
    if (newItem.cover_url) {
        const prefixedCover = `${prefix}/${newItem.cover_url}`;
        newItem.cover_url = prefixedCover;
        const thumbBaseCover = prefixedCover.replace(/(\/?)pics\//, '$1thumbs/');
        newItem.cover_small = thumbBaseCover.replace(/\.[^/.]+$/, '_small.webp');
        newItem.cover_medium = thumbBaseCover.replace(/\.[^/.]+$/, '_medium.webp');
    }

    // 3. 处理专题预览壁纸数组
    if (newItem.preview_walls && Array.isArray(newItem.preview_walls)) {
        newItem.preview_walls = newItem.preview_walls.map((url) => `${prefix}/${url}`);
    }

    return newItem;
}

export function gotoHome(): void {
    uni.showModal({
        title: '提示',
        content: '页面有误将返回首页',
        showCancel: false,
        success: (res) => {
            if (res.confirm) {
                uni.reLaunch({
                    url: '/pages/app/index',
                });
            }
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
        url: `/pages/webview/webview?url=${encodeURIComponent(type)}`,
    });
}
