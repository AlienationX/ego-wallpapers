// utils/preview.ts —— 测量源卡片坐标并拉起共享元素平滑预览
import { usePreviewStore, type PreviewSourceRect } from '@/stores/preview';
import { useAppStore } from '@/stores/app';

export function openWallpaperPreview(options: {
    id: number | string;
    list: any[];
    selector?: string;
    instance?: any;
    borderRadius?: number;
}) {
    const previewStore = usePreviewStore();
    const appStore = useAppStore();
    const targetList = Array.isArray(options.list) ? options.list : [];
    appStore.wallList = targetList;

    const radius = options.borderRadius ?? 14;

    if (options.selector) {
        try {
            const query = options.instance
                ? uni.createSelectorQuery().in(options.instance)
                : uni.createSelectorQuery();
            query
                .select(options.selector)
                .boundingClientRect((rect: any) => {
                    const r = Array.isArray(rect) ? rect[0] : rect;
                    if (r && r.width > 0 && r.height > 0) {
                        const sourceRect: PreviewSourceRect = {
                            left: Number(r.left || 0),
                            top: Number(r.top || 0),
                            width: Number(r.width),
                            height: Number(r.height),
                            borderRadius: radius,
                        };
                        previewStore.openPreview({
                            id: options.id,
                            list: targetList,
                            sourceRect,
                        });
                    } else {
                        previewStore.openPreview({
                            id: options.id,
                            list: targetList,
                            sourceRect: null,
                        });
                    }
                })
                .exec();
            return;
        } catch (e) {}
    }

    previewStore.openPreview({
        id: options.id,
        list: targetList,
        sourceRect: null,
    });
}
