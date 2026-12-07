// api/payment.ts —— 支付/兑换相关接口（由 api/payment.js 迁移）
import { request } from '@/api/request';

/** 获取商品列表（无需登录） */
export const apiGetPaymentProducts = () => {
    return request({ url: '/payment/products/', method: 'GET' });
};

/**
 * 支付宝 App 支付下单
 * @returns {{ order_no, order_string }} order_string 直接传给 uni.requestPayment()
 */
export const apiAlipayOrder = (data: Record<string, unknown> = {}) => {
    return request({ url: '/payment/alipay/', method: 'POST', data, isAuth: true });
};

/**
 * 华为应用内支付下单
 * @returns {{ order_no, order_string, purchase_params }}
 */
export const apiHuaweiOrder = (data: Record<string, unknown> = {}) => {
    return request({ url: '/payment/huawei_pay/', method: 'POST', data, isAuth: true });
};

/**
 * 微信小程序虚拟支付下单
 * @returns {{ order_no, mode, signData, paySig, signature }}
 */
export const apiWechatVirtualOrder = (data: Record<string, unknown> = {}) => {
    return request({ url: '/payment/wechat_virtual_pay/', method: 'POST', data, isAuth: true });
};

/**
 * 查询订单状态
 * @returns {{ order_no, status }} status: pending / paid / failed / refunded
 */
export const apiGetOrderStatus = (orderNo: string) => {
    return request({ url: `/payment/status/${orderNo}/`, method: 'GET', isAuth: true });
};

/** [测试专用] 一键模拟付款成功 */
export const apiMockPay = (orderNo: string) => {
    return request({ url: `/payment/mock_pay/${orderNo}/`, method: 'POST', isAuth: true });
};

/** 体验码兑换 */
export const apiPostRedeemCode = (data: { code: string }) => {
    return request({ url: '/redeem/exchange/', method: 'POST', data, isAuth: true });
};
