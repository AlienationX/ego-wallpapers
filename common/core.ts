// common/core.ts —— 通用核心函数（由 common/core.js 迁移）
import { t } from '@/utils/i18n';
import { showNavigationDialog } from '@/utils/navigation-dialog';

/** 下载图片到相册（纯 uni API，跨端可用） */
export const downloadPic = (picurl: string, customSuccessTip = ''): void => {
    uni.showLoading({
        title: t('common.downloading'),
        mask: true,
    });

    uni.getImageInfo({
        src: picurl,
        success: (res) => {
            uni.saveImageToPhotosAlbum({
                filePath: res.path,
                success: () => {
                    uni.showToast({
                        title: typeof customSuccessTip === 'string' && customSuccessTip ? customSuccessTip : t('common.saveSuccessful'),
                        icon: 'none',
                        duration: 2500,
                    });
                },
                fail: (err: any) => {
                    if (err.errMsg === 'saveImageToPhotosAlbum:fail cancel') {
                        uni.showToast({
                            title: t('common.saveFailed'),
                            icon: 'none',
                        });
                        return;
                    }
                    showNavigationDialog({
                        title: t('common.authTip'),
                        description: t('common.authContent'),
                        onConfirm: () => {
                            // #ifdef MP
                            uni.openSetting({
                                success: (setting) => {
                                    if (setting.authSetting['scope.writePhotosAlbum']) {
                                        uni.showToast({
                                            title: t('common.authSuccess'),
                                            icon: 'none',
                                        });
                                    } else {
                                        uni.showToast({
                                            title: t('common.authFailed'),
                                            icon: 'none',
                                        });
                                    }
                                },
                            });
                            // #endif
                            // #ifndef MP
                            uni.openAppAuthorizeSetting({});
                            // #endif
                        },
                    });
                },
            });
        },
        complete: () => {
            uni.hideLoading();
        },
    });
};

// ─────────────────────────────────────────────────────────────
// 设置系统壁纸（Android 原生）
//
// 老项目 core.js 的 setAndroidWallpaper 依赖 plus.android 反射（Native.js），
// uni-app x 下不可用，已改用标准模式 uts 插件 ego-wallpaper-manager：
//   import { setWallpaper } from '@/uni_modules/ego-wallpaper-manager';
//   setWallpaper({ url, target: 'both' | 'lock' | 'home', success, fail });
//
// 差异：插件接受远程 url（内部自行下载解码），不再需要先 plus.io 转本地路径。
// rotate.vue 迁移时直接调插件接口即可。
// ─────────────────────────────────────────────────────────────
