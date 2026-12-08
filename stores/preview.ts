// stores/preview.ts —— 全局共享元素无缝预览状态
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface PreviewSourceRect {
    left: number;
    top: number;
    width: number;
    height: number;
    borderRadius: number;
}

export type PreviewAnimStage = 'idle' | 'entering' | 'entered' | 'closing';

function getActivePageRoute(): string {
    try {
        const pages = getCurrentPages();
        const top = pages[pages.length - 1];
        return String(top?.route || '');
    } catch (e) {
        return '';
    }
}

export const usePreviewStore = defineStore('preview', () => {
    const visible = ref(false);
    const list = ref<any[]>([]);
    const currentIndex = ref(0);
    const sourceRect = ref<PreviewSourceRect | null>(null);
    const animStage = ref<PreviewAnimStage>('idle');
    const ownerRoute = ref('');

    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    let enterTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
        if (enterTimer) {
            clearTimeout(enterTimer);
            enterTimer = null;
        }
    };

    const currentItem = computed(() => {
        if (!list.value.length) return null;
        return list.value[currentIndex.value] || list.value[0] || null;
    });

    function openPreview(options: {
        id: number | string;
        list: any[];
        sourceRect?: PreviewSourceRect | null;
    }) {
        clearTimers();

        const targetList = Array.isArray(options.list) ? options.list.filter((i) => i && !i.is_ad) : [];
        if (!targetList.length) return;

        const idx = targetList.findIndex((i) => String(i.id) === String(options.id));
        list.value = targetList;
        currentIndex.value = idx >= 0 ? idx : 0;
        sourceRect.value = options.sourceRect || null;
        ownerRoute.value = getActivePageRoute();
        animStage.value = 'entering';
        visible.value = true;

        // 等首帧渲染完成后再切到稳定态
        enterTimer = setTimeout(() => {
            animStage.value = 'entered';
        }, 60);
    }

    function setCurrentIndex(index: number) {
        if (index >= 0 && index < list.value.length) {
            currentIndex.value = index;
        }
    }

    function closePreview() {
        if (!visible.value || animStage.value === 'closing') return;
        if (enterTimer) {
            clearTimeout(enterTimer);
            enterTimer = null;
        }
        animStage.value = 'closing';
        closeTimer = setTimeout(() => {
            resetPreview();
        }, 420);
    }

    function resetPreview() {
        clearTimers();
        visible.value = false;
        animStage.value = 'idle';
        list.value = [];
        currentIndex.value = 0;
        sourceRect.value = null;
        ownerRoute.value = '';
    }

    return {
        visible,
        list,
        currentIndex,
        currentItem,
        sourceRect,
        animStage,
        ownerRoute,
        openPreview,
        setCurrentIndex,
        closePreview,
        resetPreview,
    };
});
