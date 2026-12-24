/**
 * utils/canvas.ts —— uni-app x W3C Canvas 适配层
 * 统一封装：获取 2D 上下文、加载图片、导出图片、保存相册
 * 以及创作页使用的像素级调色/滤镜工具。
 */

export interface CanvasBundle {
    /** CanvasContext（提供 createImage） */
    context: any;
    /** CanvasRenderingContext2D（提供 drawImage/getImageData 等） */
    ctx: any;
    /** UniCanvasElement（提供 toDataURL） */
    canvas: any;
}

export interface ImageInfoResult {
    path: string;
    width: number;
    height: number;
}

export interface AdjustOptions {
    brightness: number;
    contrast: number;
    saturation: number;
    warmth: number;
    vignette: number;
}

/**
 * 获取画布上下文（跨端写法：uni.createCanvasContextAsync）
 * 增加超时保护，避免离屏 TextureView 未就绪时 Promise 永久挂起
 */
export function getCanvasBundle(canvasId: string, component: any, timeoutMs: number = 5000): Promise<CanvasBundle> {
    return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
            if (!settled) {
                settled = true;
                reject(new Error(`画布上下文获取超时(${canvasId})`));
            }
        }, timeoutMs);

        const done = (fn: () => void) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn();
        };

        try {
            const createAsync = (uni as any).createCanvasContextAsync;
            if (typeof createAsync !== 'function') {
                done(() => reject(new Error('createCanvasContextAsync 不可用')));
                return;
            }
            createAsync({
                id: canvasId,
                component,
                success: (context: any) => {
                    const ctx = context?.getContext?.('2d');
                    if (!ctx) {
                        done(() => reject(new Error('获取 2D 上下文失败')));
                        return;
                    }
                    done(() => resolve({ context, ctx, canvas: ctx.canvas }));
                },
                fail: (err: any) => done(() => reject(err || new Error(`获取画布失败(${canvasId})`))),
            });
        } catch (e) {
            done(() => reject(e));
        }
    });
}

/**
 * 读取画布实际像素尺寸（App 端 width/height 只读，可能与预期不同）
 */
export function getCanvasPixelSize(
    bundle: CanvasBundle,
    fallbackWidth: number,
    fallbackHeight: number,
): { width: number; height: number } {
    const width = Number(bundle?.canvas?.width) || fallbackWidth;
    const height = Number(bundle?.canvas?.height) || fallbackHeight;
    return {
        width: Math.max(1, Math.round(width)),
        height: Math.max(1, Math.round(height)),
    };
}

/**
 * 加载图片到画布（跨平台：CanvasContext.createImage）
 * 增加超时保护与备用地址降级（本地缓存路径加载失败时回退原 URL）
 */
export function loadCanvasImage(bundle: CanvasBundle, src: string, fallbackSrc?: string, timeoutMs: number = 8000): Promise<any> {
    const loadOnce = (url: string): Promise<any> =>
        new Promise((resolve, reject) => {
            if (!url) {
                reject(new Error('图片地址为空'));
                return;
            }
            let settled = false;
            const timer = setTimeout(() => {
                if (!settled) {
                    settled = true;
                    reject(new Error('图片加载超时'));
                }
            }, timeoutMs);
            const done = (fn: () => void) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                fn();
            };
            try {
                const img = bundle.context.createImage();
                img.onload = () => done(() => resolve(img));
                img.onerror = () => done(() => reject(new Error('图片加载失败: ' + url)));
                img.src = url;
            } catch (e) {
                done(() => reject(e));
            }
        });

    return loadOnce(src).catch((err) => {
        if (fallbackSrc && fallbackSrc !== src) {
            return loadOnce(fallbackSrc);
        }
        throw err;
    });
}

/**
 * 将目标导出物理像素换算为画布 CSS 尺寸：
 * App 端 TextureView 物理表面 = round(cssSize * pixelRatio)，除以 dpr 可确保
 * 物理表面与 canvas.width/height 完全一致，导出尺寸精确等于原图 1:1 像素。
 */
export function getCanvasCssSizeForPixels(
    pixelW: number,
    pixelH: number,
): { cssW: number; cssH: number } {
    const safeW = Math.max(1, Math.round(pixelW));
    const safeH = Math.max(1, Math.round(pixelH));
    // #ifdef APP
    const winInfo = uni.getWindowInfo ? uni.getWindowInfo() : ({} as any);
    const dpr = Number(winInfo?.pixelRatio) || 1;
    return {
        cssW: Number((safeW / dpr).toFixed(4)),
        cssH: Number((safeH / dpr).toFixed(4)),
    };
    // #endif
    // #ifndef APP
    return { cssW: safeW, cssH: safeH };
    // #endif
}

/**
 * 获取图片本地可用路径与真实尺寸
 * 网络图在微信小程序/App 下优先通过 getImageInfo 或 downloadFile 本地化并读取真实物理宽高
 */
export function resolveLocalImagePath(url: string): Promise<ImageInfoResult> {
    if (!url) return Promise.resolve({ path: '', width: 0, height: 0 });

    return new Promise((resolve) => {
        uni.getImageInfo({
            src: url,
            success: (res: any) => {
                resolve({
                    path: res?.path || url,
                    width: Number(res?.width) || 0,
                    height: Number(res?.height) || 0,
                });
            },
            fail: () => {
                // #ifdef APP || MP
                uni.downloadFile({
                    url,
                    success: (dl: any) => {
                        const localPath = dl?.tempFilePath || '';
                        if (!localPath) {
                            resolve({ path: url, width: 0, height: 0 });
                            return;
                        }
                        uni.getImageInfo({
                            src: localPath,
                            success: (info: any) => {
                                resolve({
                                    path: info?.path || localPath,
                                    width: Number(info?.width) || 0,
                                    height: Number(info?.height) || 0,
                                });
                            },
                            fail: () => resolve({ path: localPath, width: 0, height: 0 }),
                        });
                    },
                    fail: () => resolve({ path: url, width: 0, height: 0 }),
                });
                // #endif
                // #ifndef APP || MP
                resolve({ path: url, width: 0, height: 0 });
                // #endif
            },
        });
    });
}

/** 删除临时文件（失败静默） */
export function removeTempFile(filePath: string): void {
    if (!filePath || filePath.startsWith('data:')) return;
    try {
        (uni as any).getFileSystemManager().unlinkSync(filePath);
    } catch (e) {}
}

/** dataURL 落盘为本地临时文件（App / 小程序） */
export function dataUrlToTempFile(dataUrl: string, fileNameKey?: string): string {
    const commaIndex = dataUrl.indexOf(',');
    const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
    const ext = dataUrl.indexOf('image/png') >= 0 ? 'png' : 'jpg';
    const fs = (uni as any).getFileSystemManager();
    const env = (uni as any).env || {};
    const rawDir = String(env.USER_DATA_PATH || env.CACHE_PATH || '').replace(/\/+$/, '');
    const name = fileNameKey ? String(fileNameKey).replace(/[^a-zA-Z0-9_-]/g, '_') : `canvas_${Date.now()}`;
    const filePath = `${rawDir}/ego_canvas_${name}.${ext}`;
    fs.writeFileSync(filePath, base64, 'base64');
    return filePath;
}

export interface ExportCanvasOptions {
    canvasId: string;
    component?: any;
    /** 复用已渲染好的画布上下文，避免 App 端二次创建上下文导致画面为空 */
    bundle?: CanvasBundle;
    fileType?: string;
    quality?: number;
    /** 稳定文件名标识；同一画布反复导出时覆盖同一个文件 */
    fileNameKey?: string;
    /** 小程序端导出目标物理像素尺寸（实现 1:1 原图尺寸导出） */
    destWidth?: number;
    destHeight?: number;
}

/**
 * 从 CanvasContext / Canvas 读取 dataURL（uni-app x App 端 toDataURL 挂载在 context 上，原生导出 PNG）
 */
export function readCanvasDataUrl(bundle: CanvasBundle, fileType: string = 'jpg', quality: number = 0.95): string {
    const mime = fileType === 'png' ? 'image/png' : 'image/jpeg';
    const tryCall = (owner: any): string => {
        if (!owner || typeof owner.toDataURL !== 'function') return '';
        // #ifdef APP
        try {
            const res = owner.toDataURL();
            if (typeof res === 'string' && res.startsWith('data:image/')) return res;
        } catch (e) {}
        // #endif
        try {
            const res = owner.toDataURL(mime, quality);
            if (typeof res === 'string' && res.startsWith('data:image/')) return res;
        } catch (e) {}
        try {
            const res = owner.toDataURL();
            if (typeof res === 'string' && res.startsWith('data:image/')) return res;
        } catch (e) {}
        return '';
    };
    return tryCall(bundle.context) || tryCall(bundle.canvas);
}

/**
 * 将画布直接导出为 dataURL（用于预览图直显，无需写磁盘临时文件）
 */
export async function exportCanvasDataUrl(options: ExportCanvasOptions): Promise<string> {
    const { canvasId, component, fileType = 'jpg', quality = 0.9 } = options;
    const bundle = options.bundle || (await getCanvasBundle(canvasId, component));
    const dataUrl = readCanvasDataUrl(bundle, fileType, quality);
    if (!dataUrl || dataUrl === 'data:,') {
        throw new Error('画布导出为空，请重试');
    }
    return dataUrl;
}

/**
 * 将画布导出为本地可用图片路径（H5 返回 dataURL）
 */
export async function exportCanvasFile(options: ExportCanvasOptions): Promise<string> {
    const { canvasId, component, fileType = 'jpg', quality = 0.95, fileNameKey } = options;
    const bundle = options.bundle || (await getCanvasBundle(canvasId, component));

    // #ifdef H5
    const h5DataUrl = readCanvasDataUrl(bundle, fileType, quality);
    if (!h5DataUrl || h5DataUrl === 'data:,') {
        throw new Error('画布导出为空，请重试');
    }
    return h5DataUrl;
    // #endif

    // #ifdef APP
    const dataUrl = readCanvasDataUrl(bundle, fileType, quality);
    if (!dataUrl || dataUrl === 'data:,') {
        throw new Error('画布导出为空，请重试');
    }
    return dataUrlToTempFile(dataUrl, fileNameKey);
    // #endif

    // #ifdef MP
    return new Promise<string>((resolve, reject) => {
        const exportParams: any = {
            canvasId,
            canvas: bundle.canvas,
            fileType,
            quality,
            success: (res: any) => {
                if (res?.tempFilePath) {
                    resolve(res.tempFilePath);
                } else {
                    reject(new Error('画布导出路径为空'));
                }
            },
            fail: (err: any) => reject(err),
        };
        if (options.destWidth && options.destWidth > 0) exportParams.destWidth = Math.round(options.destWidth);
        if (options.destHeight && options.destHeight > 0) exportParams.destHeight = Math.round(options.destHeight);
        uni.canvasToTempFilePath(exportParams);
    });
    // #endif
}

/**
 * 保存图片到系统相册（带授权引导）
 */
export function saveImageToAlbum(filePath: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
        if (!filePath) {
            reject(new Error('图片路径为空'));
            return;
        }

        // #ifdef H5
        try {
            const a = document.createElement('a');
            a.href = filePath;
            a.download = `ego_wallpaper_${Date.now()}.jpg`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            resolve(true);
        } catch (e) {
            reject(e);
        }
        return;
        // #endif

        // #ifndef H5
        uni.saveImageToPhotosAlbum({
            filePath,
            success: () => resolve(true),
            fail: (err: any) => {
                const message = String(err?.errMsg || '');
                if (message.includes('cancel')) {
                    resolve(false);
                    return;
                }
                // 权限被拒时引导用户前往设置
                uni.showModal({
                    title: '相册授权提示',
                    content: '保存壁纸需要访问您的系统相册权限，请前往设置开启。',
                    confirmText: '去开启',
                    success: (modalRes) => {
                        if (!modalRes.confirm) {
                            resolve(false);
                            return;
                        }
                        const openSetting = (uni as any).openSetting;
                        if (typeof openSetting !== 'function') {
                            reject(err);
                            return;
                        }
                        openSetting({
                            success: (setting: any) => {
                                if (setting?.authSetting?.['scope.writePhotosAlbum']) {
                                    uni.saveImageToPhotosAlbum({
                                        filePath,
                                        success: () => resolve(true),
                                        fail: reject,
                                    });
                                } else {
                                    reject(new Error('相册权限被拒绝'));
                                }
                            },
                            fail: reject,
                        });
                    },
                });
            },
        });
        // #endif
    });
}

/** 按 aspectFill（cover）计算源图裁剪区域 */
export function calcCoverCrop(
    srcW: number,
    srcH: number,
    destW: number,
    destH: number,
): { sx: number; sy: number; sw: number; sh: number } {
    const safeW = srcW > 0 ? srcW : 800;
    const safeH = srcH > 0 ? srcH : 1000;
    const srcAspect = safeW / safeH;
    const destAspect = destW > 0 && destH > 0 ? destW / destH : srcAspect;

    if (srcAspect > destAspect) {
        const sw = Math.round(safeH * destAspect);
        return { sx: Math.round((safeW - sw) / 2), sy: 0, sw, sh: safeH };
    }
    const sh = Math.round(safeW / destAspect);
    return { sx: 0, sy: Math.round((safeH - sh) / 2), sw: safeW, sh };
}

/** 滤镜预设键 */
export type FilterKey = 'none' | 'film' | 'warm' | 'cyber' | 'noir' | 'vivid' | 'fresh' | 'retro';

interface FilterParams {
    sepia: number;
    hue: number;
    grayscale: number;
    saturation: number;
    contrast: number;
    brightness: number;
}

function getFilterParams(key: FilterKey, intensity: number): FilterParams {
    const f = Math.max(0, Math.min(100, intensity)) / 100;
    const params: FilterParams = {
        sepia: 0,
        hue: 0,
        grayscale: 0,
        saturation: 0,
        contrast: 0,
        brightness: 0,
    };
    if (key === 'film') params.sepia = 0.35 * f;
    else if (key === 'warm') params.sepia = 0.45 * f;
    else if (key === 'cyber') params.hue = 180 * f;
    else if (key === 'noir') params.grayscale = f;
    else if (key === 'vivid') {
        params.saturation = 0.6 * f;
        params.contrast = 0.15 * f;
    } else if (key === 'fresh') {
        params.brightness = 0.1 * f;
        params.saturation = 0.1 * f;
    } else if (key === 'retro') {
        params.sepia = 0.5 * f;
        params.hue = -20 * f;
    }
    return params;
}

function clampChannel(value: number): number {
    if (value < 0) return 0;
    if (value > 255) return 255;
    return value;
}

/**
 * 对整张 ImageData 应用画面调节 + 滤镜 + 暗角
 * 注意：为控制耗时，模糊由调用方在低分辨率阶段提前完成
 */
export function applyImageEffects(
    imageData: any,
    width: number,
    height: number,
    adjust: AdjustOptions,
    filterKey: FilterKey = 'none',
    filterIntensity: number = 100,
): void {
    const data = imageData?.data;
    if (!data) return;

    const filter = getFilterParams(filterKey, filterIntensity);

    // 亮度
    const brightness = (1 + adjust.brightness / 100) * (1 + filter.brightness);
    // 对比度
    const contrast = (1 + adjust.contrast / 100) * (1 + filter.contrast);
    // 饱和度
    const saturation = (1 + adjust.saturation / 100) * (1 + filter.saturation);
    // 暖色
    const warmth = adjust.warmth / 100;
    const warmR = 1 + 0.25 * warmth;
    const warmB = 1 - 0.25 * warmth;
    // 暗角
    const vignette = Math.max(0, Math.min(100, adjust.vignette)) / 100;

    // 色相旋转矩阵系数
    const rad = (filter.hue * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const hasHue = Math.abs(filter.hue) > 0.01;
    const hueR0 = 0.213 + cos * 0.787 - sin * 0.213;
    const hueR1 = 0.715 - cos * 0.715 - sin * 0.715;
    const hueR2 = 0.072 - cos * 0.072 + sin * 0.928;
    const hueG0 = 0.213 - cos * 0.213 + sin * 0.143;
    const hueG1 = 0.715 + cos * 0.285 + sin * 0.14;
    const hueG2 = 0.072 - cos * 0.072 - sin * 0.283;
    const hueB0 = 0.213 - cos * 0.213 - sin * 0.787;
    const hueB1 = 0.715 - cos * 0.715 + sin * 0.715;
    const hueB2 = 0.072 + cos * 0.928 + sin * 0.072;

    const sepia = filter.sepia;
    const grayscale = filter.grayscale;

    const centerX = width / 2;
    const centerY = height / 2;
    const maxDist = Math.sqrt(centerX * centerX + centerY * centerY) || 1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) << 2;
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            // 1. 棕褐色
            if (sepia > 0) {
                const sr = 0.393 * r + 0.769 * g + 0.189 * b;
                const sg = 0.349 * r + 0.686 * g + 0.168 * b;
                const sb = 0.272 * r + 0.534 * g + 0.131 * b;
                r = r + (sr - r) * sepia;
                g = g + (sg - g) * sepia;
                b = b + (sb - b) * sepia;
            }

            // 2. 色相旋转
            if (hasHue) {
                const nr = r * hueR0 + g * hueR1 + b * hueR2;
                const ng = r * hueG0 + g * hueG1 + b * hueG2;
                const nb = r * hueB0 + g * hueB1 + b * hueB2;
                r = nr;
                g = ng;
                b = nb;
            }

            // 3. 灰度
            if (grayscale > 0) {
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                r = r + (lum - r) * grayscale;
                g = g + (lum - g) * grayscale;
                b = b + (lum - b) * grayscale;
            }

            // 4. 亮度 / 对比度
            r = (r - 128) * contrast + 128;
            g = (g - 128) * contrast + 128;
            b = (b - 128) * contrast + 128;
            r *= brightness;
            g *= brightness;
            b *= brightness;

            // 5. 饱和度
            if (saturation !== 1) {
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                r = lum + (r - lum) * saturation;
                g = lum + (g - lum) * saturation;
                b = lum + (b - lum) * saturation;
            }

            // 6. 暖色
            if (warmth !== 0) {
                r *= warmR;
                b *= warmB;
            }

            // 7. 暗角
            if (vignette > 0) {
                const dx = x - centerX;
                const dy = y - centerY;
                const dist = Math.sqrt(dx * dx + dy * dy) / maxDist;
                const factor = 1 - vignette * dist * dist * 0.9;
                r *= factor;
                g *= factor;
                b *= factor;
            }

            data[i] = clampChannel(r);
            data[i + 1] = clampChannel(g);
            data[i + 2] = clampChannel(b);
        }
    }
}
