// api/payment.ts —— 支付/兑换相关接口（由 api/payment.js 迁移）
import { request } from '@/api/request';

/** 体验码兑换 */
export const apiPostRedeemCode = (data: { code: string }) => {
    return request({
        url: '/redeem/exchange/',
        method: 'POST',
        data,
        isAuth: true,
    });
};
