import { request } from '@/api/request';

export const apiGetRotateConfig = (data = {}) =>
    request({ url: '/rotate/config/', data, method: 'GET', isAuth: true });

export const apiSaveRotateConfig = (data = {}) =>
    request({ url: '/rotate/save_config/', data, method: 'POST', isAuth: true });

export const apiGetRotateFeed = (data = {}) =>
    request({ url: '/rotate/feed/', data, method: 'GET', isAuth: false });
