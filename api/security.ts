// api/security.ts —— 内容安全检测接口（由 api/security.js 迁移）
import { request, uploadRequest } from '@/api/request';

/** 文本内容安全检测 */
export const apiCheckText = (data = {}) => request({ url: '/security/check_text/', method: 'POST', data });

/** 图片内容安全检测 */
export const apiCheckImage = (filePath: string) => {
    return uploadRequest({
        url: '/security/check_image/',
        filePath,
        name: 'media',
    }).then((res: any) => {
        if (typeof res === 'string') {
            try {
                return JSON.parse(res);
            } catch (e) {
                return { code: 500, message: '解析响应失败' };
            }
        }
        return res;
    });
};
