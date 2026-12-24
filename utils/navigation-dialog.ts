import { reactive } from 'vue';

export interface NavigationDialogOptions {
    title?: string;
    description?: string;
    content?: string;
    confirmText?: string;
    cancelText?: string;
    showCancel?: boolean;
    maskClick?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
}

interface NavigationDialogState {
    visible: boolean;
    targetRoute: string;
    title: string;
    description: string;
    confirmText: string;
    cancelText: string;
    showCancel: boolean;
    maskClick: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
}

export const getCurrentPageRoute = (): string => {
    try {
        const pages = getCurrentPages();
        if (pages && pages.length > 0) {
            const top = pages[pages.length - 1] as any;
            return String(top?.route || top?.$page?.fullPath || '');
        }
    } catch {
        // ignore
    }
    return '';
};

export const navigationDialogState = reactive<NavigationDialogState>({
    visible: false,
    targetRoute: '',
    title: '提示',
    description: '',
    confirmText: '',
    cancelText: '',
    showCancel: true,
    maskClick: true,
    onConfirm: undefined,
    onCancel: undefined,
});

export const showNavigationDialog = (options: NavigationDialogOptions = {}) => {
    navigationDialogState.targetRoute = getCurrentPageRoute();
    navigationDialogState.title = options.title || '提示';
    navigationDialogState.description = options.description || options.content || '';
    navigationDialogState.confirmText = options.confirmText || '';
    navigationDialogState.cancelText = options.cancelText || '';
    navigationDialogState.showCancel = options.showCancel !== false;
    navigationDialogState.maskClick = options.maskClick !== false;
    navigationDialogState.onConfirm = options.onConfirm;
    navigationDialogState.onCancel = options.onCancel;
    navigationDialogState.visible = true;
};

export const showNoticeDialog = (options: NavigationDialogOptions = {}) => {
    showNavigationDialog({
        ...options,
        showCancel: false,
        maskClick: false,
    });
};

export const showConfirmDialog = (options: NavigationDialogOptions = {}): Promise<boolean> => {
    return new Promise((resolve) => {
        showNavigationDialog({
            ...options,
            onConfirm: () => {
                options.onConfirm?.();
                resolve(true);
            },
            onCancel: () => {
                options.onCancel?.();
                resolve(false);
            },
        });
    });
};

export const closeNavigationDialog = () => {
    navigationDialogState.visible = false;
    navigationDialogState.targetRoute = '';
    navigationDialogState.onConfirm = undefined;
    navigationDialogState.onCancel = undefined;
};

export const confirmNavigationDialog = () => {
    const onConfirm = navigationDialogState.onConfirm;
    closeNavigationDialog();
    onConfirm?.();
};

export const cancelNavigationDialog = () => {
    const onCancel = navigationDialogState.onCancel;
    closeNavigationDialog();
    onCancel?.();
};

export const handleNavigationDialogMaskClick = () => {
    if (!navigationDialogState.maskClick) return;
    if (navigationDialogState.showCancel) {
        cancelNavigationDialog();
        return;
    }
    closeNavigationDialog();
};
