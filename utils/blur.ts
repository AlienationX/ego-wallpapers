/**
 * utils/blur.ts —— StackBlur 高斯模糊与磨砂壁纸渲染（W3C Canvas 版）
 * 由旧项目 utils/blur.js 迁移，移除了 uni.createCanvasContext / canvasGetImageData 等废弃 API。
 */
import {
    getCanvasBundle,
    loadCanvasImage,
    calcCoverCrop,
    exportCanvasFile,
    readCanvasDataUrl,
    getCanvasPixelSize,
} from '@/utils/canvas';
import type { CanvasBundle } from '@/utils/canvas';

const mulTable: number[] = [
    512, 512, 456, 512, 328, 456, 335, 512, 405, 328, 271, 456, 388, 335, 292, 512,
    454, 405, 364, 328, 298, 271, 496, 456, 420, 388, 360, 335, 312, 292, 273, 512,
    482, 454, 428, 405, 383, 364, 345, 328, 312, 298, 284, 271, 259, 496, 475, 456,
    437, 420, 404, 388, 374, 360, 347, 335, 323, 312, 302, 292, 282, 273, 265, 512,
    497, 482, 468, 454, 441, 428, 417, 405, 394, 383, 373, 364, 354, 345, 337, 328,
    320, 312, 305, 298, 291, 284, 278, 271, 265, 259, 507, 496, 485, 475, 465, 456,
    446, 437, 428, 420, 412, 404, 396, 388, 381, 374, 367, 360, 354, 347, 341, 335,
    329, 323, 318, 312, 307, 302, 297, 292, 287, 282, 278, 273, 269, 265, 261, 512,
    505, 497, 489, 482, 475, 468, 461, 454, 447, 441, 435, 428, 422, 417, 411, 405,
    400, 394, 389, 383, 378, 373, 368, 364, 359, 354, 350, 345, 341, 337, 332, 328,
    324, 320, 316, 312, 309, 305, 301, 298, 294, 291, 287, 284, 281, 278, 274, 271,
    268, 265, 262, 259, 257, 507, 501, 496, 491, 485, 480, 475, 470, 465, 460, 456,
    451, 446, 442, 437, 433, 428, 424, 420, 416, 412, 408, 404, 400, 396, 392, 388,
    385, 381, 377, 374, 370, 367, 363, 360, 357, 354, 350, 347, 344, 341, 338, 335,
    332, 329, 326, 323, 320, 318, 315, 312, 310, 307, 304, 302, 299, 297, 294, 292,
    289, 287, 285, 282, 280, 278, 275, 273, 271, 269, 267, 265, 263, 261, 259,
];

const shgTable: number[] = [
    9, 11, 12, 13, 13, 14, 14, 15, 15, 15, 15, 16, 16, 16, 16, 17,
    17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 19,
    19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 20, 20, 20,
    20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 21,
    21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21,
    21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22,
    22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22,
    22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 23,
    23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23,
    23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23,
    23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23, 23,
    23, 23, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
    24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
    24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
    24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
    24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24,
];

interface BlurStack {
    r: number;
    g: number;
    b: number;
    a: number;
    next: BlurStack | null;
}

function createBlurStack(): BlurStack {
    return { r: 0, g: 0, b: 0, a: 0, next: null };
}

// App-uvue 下 getImageData().data 可能是 Uint8Array 而非 Uint8ClampedArray，
// 手动钳位可避免位运算产生的负值/溢出值被按 256 取模而出现花屏、失去模糊效果
function clampByte(value: number): number {
    return value < 0 ? 0 : (value > 255 ? 255 : value);
}

/**
 * 对 ImageData 执行像素级 StackBlur 高斯模糊
 */
export function stackBlurRGBA(imageData: any, width: number, height: number, radius: number): any {
    if (!imageData || isNaN(radius) || radius < 1) return imageData;
    let r = Math.floor(radius);
    if (r > 254) r = 254;

    const pixels: Uint8ClampedArray = imageData.data;
    const div = r + r + 1;
    const widthMinus1 = width - 1;
    const heightMinus1 = height - 1;
    const radiusPlus1 = r + 1;
    const sumFactor = (radiusPlus1 * (radiusPlus1 + 1)) / 2;

    const stackStart = createBlurStack();
    let stack: BlurStack = stackStart;
    let stackEnd: BlurStack = stackStart;
    for (let i = 1; i < div; i++) {
        const nextStack = createBlurStack();
        stack.next = nextStack;
        stack = nextStack;
        if (i === radiusPlus1) stackEnd = stack;
    }
    stack.next = stackStart;

    let stackIn: BlurStack = stackStart;
    let stackOut: BlurStack = stackStart;
    let yw = 0;
    let yi = 0;

    const mulSum = mulTable[r];
    const shgSum = shgTable[r];

    let p = 0;
    let yp = 0;
    let pr = 0;
    let pg = 0;
    let pb = 0;
    let rbs = 0;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let rOutSum = 0;
    let gOutSum = 0;
    let bOutSum = 0;
    let rInSum = 0;
    let gInSum = 0;
    let bInSum = 0;

    for (let y = 0; y < height; y++) {
        rInSum = gInSum = bInSum = rSum = gSum = bSum = 0;
        rOutSum = radiusPlus1 * (pr = pixels[yi]);
        gOutSum = radiusPlus1 * (pg = pixels[yi + 1]);
        bOutSum = radiusPlus1 * (pb = pixels[yi + 2]);

        rSum += sumFactor * pr;
        gSum += sumFactor * pg;
        bSum += sumFactor * pb;

        stack = stackStart;
        for (let i = 0; i < radiusPlus1; i++) {
            stack.r = pr;
            stack.g = pg;
            stack.b = pb;
            stack = stack.next as BlurStack;
        }

        for (let i = 1; i < radiusPlus1; i++) {
            p = yi + ((widthMinus1 < i ? widthMinus1 : i) << 2);
            rbs = radiusPlus1 - i;
            rSum += (stack.r = pr = pixels[p]) * rbs;
            gSum += (stack.g = pg = pixels[p + 1]) * rbs;
            bSum += (stack.b = pb = pixels[p + 2]) * rbs;

            rInSum += pr;
            gInSum += pg;
            bInSum += pb;

            stack = stack.next as BlurStack;
        }

        stackIn = stackStart;
        stackOut = stackEnd;

        for (let x = 0; x < width; x++) {
            pixels[yi] = clampByte((rSum * mulSum) >> shgSum);
            pixels[yi + 1] = clampByte((gSum * mulSum) >> shgSum);
            pixels[yi + 2] = clampByte((bSum * mulSum) >> shgSum);

            rSum -= rOutSum;
            gSum -= gOutSum;
            bSum -= bOutSum;

            rOutSum -= stackIn.r;
            gOutSum -= stackIn.g;
            bOutSum -= stackIn.b;

            p = x + r + 1;
            p = (yw + (p < widthMinus1 ? p : widthMinus1)) << 2;

            rInSum += stackIn.r = pixels[p];
            gInSum += stackIn.g = pixels[p + 1];
            bInSum += stackIn.b = pixels[p + 2];

            rSum += rInSum;
            gSum += gInSum;
            bSum += bInSum;

            stackIn = stackIn.next as BlurStack;

            rOutSum += pr = stackOut.r;
            gOutSum += pg = stackOut.g;
            bOutSum += pb = stackOut.b;

            rInSum -= pr;
            gInSum -= pg;
            bInSum -= pb;

            stackOut = stackOut.next as BlurStack;

            yi += 4;
        }
        yw += width;
    }

    for (let x = 0; x < width; x++) {
        gInSum = bInSum = rInSum = gSum = bSum = rSum = 0;

        yi = x << 2;
        rOutSum = radiusPlus1 * (pr = pixels[yi]);
        gOutSum = radiusPlus1 * (pg = pixels[yi + 1]);
        bOutSum = radiusPlus1 * (pb = pixels[yi + 2]);

        rSum += sumFactor * pr;
        gSum += sumFactor * pg;
        bSum += sumFactor * pb;

        stack = stackStart;
        for (let i = 0; i < radiusPlus1; i++) {
            stack.r = pr;
            stack.g = pg;
            stack.b = pb;
            stack = stack.next as BlurStack;
        }

        yp = width;
        for (let i = 1; i <= r; i++) {
            yi = (yp + x) << 2;
            rbs = radiusPlus1 - i;
            rSum += (stack.r = pr = pixels[yi]) * rbs;
            gSum += (stack.g = pg = pixels[yi + 1]) * rbs;
            bSum += (stack.b = pb = pixels[yi + 2]) * rbs;

            rInSum += pr;
            gInSum += pg;
            bInSum += pb;

            stack = stack.next as BlurStack;
            if (i < heightMinus1) yp += width;
        }

        yi = x;
        stackIn = stackStart;
        stackOut = stackEnd;

        for (let y = 0; y < height; y++) {
            p = yi << 2;
            pixels[p] = clampByte((rSum * mulSum) >> shgSum);
            pixels[p + 1] = clampByte((gSum * mulSum) >> shgSum);
            pixels[p + 2] = clampByte((bSum * mulSum) >> shgSum);

            rSum -= rOutSum;
            gSum -= gOutSum;
            bSum -= bOutSum;

            rOutSum -= stackIn.r;
            gOutSum -= stackIn.g;
            bOutSum -= stackIn.b;

            p = y + r + 1;
            p = (x + ((p < heightMinus1 ? p : heightMinus1) * width)) << 2;

            rInSum += stackIn.r = pixels[p];
            gInSum += stackIn.g = pixels[p + 1];
            bInSum += stackIn.b = pixels[p + 2];

            rSum += rInSum;
            gSum += gInSum;
            bSum += bInSum;

            stackIn = stackIn.next as BlurStack;

            rOutSum += pr = stackOut.r;
            gOutSum += pg = stackOut.g;
            bOutSum += pb = stackOut.b;

            rInSum -= pr;
            gInSum -= pg;
            bInSum -= pb;

            stackOut = stackOut.next as BlurStack;

            yi += width;
        }
    }

    return imageData;
}

export interface FrostedRenderOptions {
    canvasId: string;
    component?: any;
    imagePath: string;
    /** 本地路径加载失败时的备用原图 URL */
    fallbackImagePath?: string;
    /** 画布渲染尺寸（像素） */
    width: number;
    height: number;
    /** 原图尺寸，用于 aspectFill 裁剪 */
    originalWidth?: number;
    originalHeight?: number;
    blurRadius?: number;
    darkness?: number;
    /** 模糊半径相对比例（导出用 0.75，预览可用更小值） */
    radiusScale?: number;
}

/**
 * 将磨砂效果渲染到指定 canvas（并返回已渲染的 bundle，供后续直接导出）
 */
export async function renderFrostedToCanvas(options: FrostedRenderOptions): Promise<CanvasBundle> {
    const {
        canvasId,
        component,
        imagePath,
        fallbackImagePath,
        width,
        height,
        originalWidth,
        originalHeight,
        blurRadius = 35,
        darkness = 0.12,
        radiusScale = 0.75,
    } = options;

    if (!imagePath) throw new Error('缺少图片地址');
    if (!width || !height) throw new Error('画布尺寸无效');

    const bundle = await getCanvasBundle(canvasId, component);
    const { ctx, canvas } = bundle;

    // 显式设定像素尺寸，避免高 DPR 下像素数暴涨阻塞 JS 线程
    try {
        canvas.width = width;
        canvas.height = height;
    } catch (e) {}

    const pixel = getCanvasPixelSize(bundle, width, height);
    const renderW = pixel.width;
    const renderH = pixel.height;

    const img = await loadCanvasImage(bundle, imagePath, fallbackImagePath);
    const srcW = originalWidth || img.width || renderW;
    const srcH = originalHeight || img.height || renderH;
    const crop = calcCoverCrop(srcW, srcH, renderW, renderH);

    try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    } catch (e) {}
    ctx.clearRect(0, 0, renderW, renderH);
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, renderW, renderH);

    const imageData = ctx.getImageData(0, 0, renderW, renderH);
    if (!imageData || !imageData.data) {
        throw new Error('画布像素读取失败，无法生成磨砂效果');
    }

    const dataW = Number(imageData.width) || renderW;
    const dataH = Number(imageData.height) || renderH;

    if (blurRadius > 0 && imageData.data.length >= dataW * dataH * 4) {
        // 半径由调用方按画布尺寸通过 radiusScale 给出
        const actualRadius = Math.max(1, Math.min(120, Math.round(blurRadius * radiusScale)));
        stackBlurRGBA(imageData, dataW, dataH, actualRadius);
    }

    const dim = Math.max(0, Math.min(1, darkness));
    if (dim > 0) {
        const factor = 1 - dim;
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = clampByte(data[i] * factor);
            data[i + 1] = clampByte(data[i + 1] * factor);
            data[i + 2] = clampByte(data[i + 2] * factor);
        }
    }
    ctx.putImageData(imageData, 0, 0);
    return bundle;
}

/**
 * 渲染磨砂预览并直接返回可用于 <image :src> 的路径/dataURL
 * App/H5 直接使用 context.toDataURL()（免写磁盘、免缓存冲突），小程序走临时文件导出
 */
export async function renderFrostedPreviewSrc(options: FrostedRenderOptions): Promise<string> {
    const bundle = await renderFrostedToCanvas(options);
    // #ifdef APP || H5
    const dataUrl = readCanvasDataUrl(bundle, 'jpg', 0.85);
    if (dataUrl) return dataUrl;
    // #endif
    return exportCanvasFile({
        canvasId: options.canvasId,
        component: options.component,
        fileType: 'jpg',
        quality: 0.85,
    });
}

/**
 * 渲染磨砂壁纸并导出本地临时图片路径（用于保存到系统相册）
 */
export async function renderFrostedWallpaperToCanvas(options: FrostedRenderOptions & { fileNameKey?: string }): Promise<string> {
    const { canvasId, component, fileNameKey } = options;
    await renderFrostedToCanvas(options);
    return exportCanvasFile({
        canvasId,
        component,
        fileType: 'jpg',
        quality: 0.95,
        fileNameKey,
    });
}
