// utils/preview.ts —— 统一打开壁纸预览页
// 迁移说明：旧实现用 previewStore + wallpaper-preview-modal 组件做共享元素模态预览；
// 按新约定不再使用该组件，改为把列表写入 appStore.wallList 后跳转独立预览页。
import { useAppStore } from '@/stores/app';

export interface PreviewOpenOptions {
    id: number | string;
    list: any[];
    selector?: string;
    instance?: any;
    borderRadius?: number;
    mode?: string;
    classifyType?: number;
}

export function openWallpaperPreview(options: PreviewOpenOptions) {
    const appStore = useAppStore();
    const targetList = Array.isArray(options.list) ? options.list : [];
    appStore.wallList = targetList;

    let url = `/pages/wallpaper/preview?id=${encodeURIComponent(String(options.id))}`;
    if (options.mode) {
        url += `&mode=${encodeURIComponent(options.mode)}`;
    }
    if (options.classifyType !== undefined && options.classifyType !== null) {
        url += `&classify_type=${encodeURIComponent(String(options.classifyType))}`;
    }

    uni.navigateTo({ url });
}
