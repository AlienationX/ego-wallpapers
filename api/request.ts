// api/request.ts —— 网络请求核心（由 api/request.js 迁移，剥离 plus）
import { API_DOMAIN, API_BASE_URL, API_SECRET_KEY, CHANNEL } from '@/constants';
import { useUserStore } from '@/stores/user';
import { decrypt } from '@/utils/encryption';
import { t } from '@/utils/i18n';
import { showNoticeDialog } from '@/utils/navigation-dialog';
import type { ApiResponse } from '@/types';

export interface RequestConfig {
    url: string;
    data?: Record<string, unknown>;
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
    timeout?: number;
    header?: Record<string, string>;
    isAuth?: boolean;
    isRedirect?: boolean;
    silent?: boolean;
    errorMode?: 'toast' | 'modal';
}

export interface StreamConfig extends RequestConfig {
    debug?: boolean;
    onLog?: (...args: unknown[]) => void;
    onMessage?: (chunk: string, fullText: string) => void;
    onDone?: (fullText: string) => void;
}

let refreshPromise: Promise<boolean> | null = null;

// ── Token 内存缓存，避免每次请求都解密 ──
let _cachedToken = '';
let _cachedRaw = '';

const getRawToken = (): string => {
    const userStore = useUserStore();
    const encrypted = userStore.accessToken || '';
    if (encrypted !== _cachedToken) {
        _cachedToken = encrypted;
        const raw = encrypted ? decrypt(encrypted) : '';
        _cachedRaw = typeof raw === 'string' ? raw : String(raw || '');
    }
    return _cachedRaw;
};

// 获取或生成设备ID（首次写入后用内存缓存）
let _deviceId: string | null = null;

export const getDeviceId = (): string => {
    if (_deviceId) return _deviceId;

    let deviceId: string = uni.getStorageSync('deviceId');
    if (!deviceId) {
        // #ifdef APP
        // 隐私政策未同意前禁止调用 uni.getDeviceInfo() 读取 AndroidID
        if (uni.getStorageSync('ego_privacy_agreed') !== '1') {
            return 'pending_consent';
        }
        // #endif
        try {
            deviceId = uni.getDeviceInfo().deviceId || '';
            if (!deviceId) {
                deviceId = 'dev_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
            }
            uni.setStorageSync('deviceId', deviceId);
        } catch (e) {
            deviceId = 'dev_unknown';
        }
    }
    _deviceId = deviceId;
    return _deviceId;
};

let _platform: string | null = null;
const getPlatform = (): string => {
    if (_platform) return _platform;
    // #ifdef APP-ANDROID
    _platform = 'android';
    // #endif
    // #ifdef APP-IOS
    _platform = 'ios';
    // #endif
    // #ifdef APP-HARMONY
    _platform = 'harmonyos';
    // #endif
    // #ifdef MP-WEIXIN
    _platform = 'mp-weixin';
    // #endif
    if (!_platform) {
        try {
            _platform = uni.getAppBaseInfo()?.uniPlatform || 'unknown';
        } catch (e) {
            _platform = 'unknown';
        }
    }
    return _platform;
};

// 发送 request，token 过期自动刷新重试
export const request = (config: RequestConfig = { url: '' }): Promise<ApiResponse> => {
    return new Promise(async (resolve, reject) => {
        try {
            resolve(await sendRequest(config));
        } catch (err1: any) {
            const userStore = useUserStore();
            if (userStore.refreshToken && (err1.code === 401 || err1.code === 'token_not_valid')) {
                try {
                    await refreshToken();
                    resolve(await sendRequest(config));
                } catch (err2: any) {
                    userStore.clearUserData();
                    if (config.isRedirect) {
                        uni.navigateTo({ url: '/pages/auth/signin' });
                    }
                    showRequestFeedback(err2, config);
                    reject(err2);
                }
            } else {
                showRequestFeedback(err1, config);
                reject(err1);
            }
        }
    });
};

const setHeader = (isAuth: boolean): Record<string, string> => {
    const rawToken = getRawToken();
    const hasValidToken = rawToken && String(rawToken).trim().length > 0;

    const header: Record<string, string> = {
        'Access-Key': API_SECRET_KEY,
        'Device-Id': getDeviceId(),
        Platform: getPlatform(),
        Channel: CHANNEL || 'unknown',
    };
    if (isAuth && hasValidToken) {
        header.Authorization = `Bearer ${String(rawToken).trim()}`;
    }
    return header;
};

const getErrorPayload = (error: any = {}) => {
    if (typeof error === 'string') {
        return { title: t('common.request.errorTitle'), message: error };
    }
    if (error.errMsg) {
        return { title: t('common.request.networkErrorTitle'), message: t('common.request.networkErrorMsg') };
    }
    if (error.code === 401 || error.code === 'token_not_valid') {
        return { title: t('common.request.authErrorTitle'), message: t('common.request.authErrorMsg') };
    }
    if (error.code >= 500) {
        return { title: t('common.request.serverErrorTitle'), message: error.message || t('common.request.serverErrorMsg') };
    }
    return {
        title: error.title || t('common.request.failTitle'),
        message: error.message || error.detail || t('common.request.retryMsg'),
    };
};

const showRequestFeedback = (error: any, config: RequestConfig) => {
    if (config.silent) return;

    const payload = getErrorPayload(error);
    if (config.errorMode === 'modal') {
        showNoticeDialog({
            title: payload.title,
            description: payload.message,
        });
        return;
    }
    uni.showToast({
        title: payload.message,
        icon: 'none',
    });
};

const sendRequest = (config: RequestConfig): Promise<ApiResponse> => {
    return new Promise((resolve, reject) => {
        uni.request({
            url: config.url.startsWith('http') ? config.url : API_BASE_URL + config.url,
            data: config.data || {},
            method: config.method || 'GET',
            timeout: config.timeout || 60000,
            header: { ...setHeader(config.isAuth || false), ...config.header },
            success: (res: any) => {
                if (res.data.code === 200 || res.data.code === 201 || res.data.code === 0) {
                    resolve(res.data);
                } else if (res.data.code === 401 || res.data.code === 'token_not_valid') {
                    reject(res.data);
                } else {
                    reject({
                        ...res.data,
                        title: res.data.code ? t('common.request.serverCodeError', { code: res.data.code }) : t('common.request.unknownError'),
                        message: res.data.message || t('common.request.serverUnavailable'),
                    });
                }
            },
            fail: (err) => {
                reject(err);
            },
        });
    });
};

const handleRefreshToken = (title: string) => {
    const userStore = useUserStore();
    userStore.clearUserData();
    uni.showToast({
        title,
        icon: 'none',
    });
};

const refreshToken = async (): Promise<boolean> => {
    if (refreshPromise) return refreshPromise;

    const userStore = useUserStore();
    refreshPromise = (async () => {
        try {
            const res: any = await new Promise((resolve, reject) => {
                uni.request({
                    url: `${API_DOMAIN}/api/token/refresh/`,
                    method: 'POST',
                    data: { refresh: decrypt(userStore.refreshToken) },
                    success: resolve,
                    fail: reject,
                });
            });

            if (res.statusCode === 200) {
                const { access, refresh } = res.data;
                userStore.setToken(access, refresh);
                return true;
            }
            if (userStore.refreshToken) {
                handleRefreshToken(t('common.request.tokenExpired'));
            }
            throw { code: 401, message: t('common.request.tokenExpired') };
        } catch (error) {
            handleRefreshToken(t('common.request.refreshFailed'));
            throw error;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
};

export const uploadRequest = (config: RequestConfig & { files?: unknown[]; filePath?: string; name?: string }): Promise<any> => {
    return new Promise((resolve, reject) => {
        uni.uploadFile({
            url: config.url.startsWith('http') ? config.url : API_BASE_URL + config.url,
            files: config.files as any,
            filePath: config.filePath,
            name: config.name,
            header: { ...setHeader(config.isAuth || false), ...config.header },
            formData: config.data || {},
            success: (res: any) => {
                let data = res.data;
                if (typeof data === 'string') {
                    try {
                        data = JSON.parse(data);
                    } catch (e) {
                        if (res.statusCode < 200 || res.statusCode >= 300) {
                            const err = { code: res.statusCode, message: data || '上传失败' };
                            showRequestFeedback(err, config);
                            reject(err);
                            return;
                        }
                    }
                }

                if (res.statusCode < 200 || res.statusCode >= 300) {
                    const err = data && typeof data === 'object' ? data : { code: res.statusCode, message: '服务器异常' };
                    showRequestFeedback(err, config);
                    reject(err);
                    return;
                }

                if (data && typeof data === 'object' && 'code' in data) {
                    const code = Number(data.code);
                    if (code !== 200 && code !== 201 && code !== 0) {
                        showRequestFeedback(data, config);
                        reject(data);
                        return;
                    }
                }

                resolve(data);
            },
            fail: (err) => {
                showRequestFeedback(err, config);
                reject(err);
            },
        });
    });
};

export const streamRequest = (config: StreamConfig): Promise<any> => {
    return new Promise((resolve, reject) => {
        const state = { buffer: '', fullText: '', done: false };
        let settled = false;
        const debug = !!config.debug;
        const log = (...args: unknown[]) => {
            if (debug) console.log('[streamRequest]', ...args);
            if (typeof config.onLog === 'function') config.onLog(...args);
        };

        const decodeChunkData = (data: unknown): string => {
            if (!data) return '';
            if (typeof data === 'string') return data;
            try {
                if (typeof TextDecoder !== 'undefined') {
                    return new TextDecoder('utf-8').decode(data as ArrayBuffer);
                }
                const buffer = new Uint8Array(data as ArrayBuffer);
                let str = '';
                for (let i = 0; i < buffer.length; i++) {
                    str += String.fromCharCode(buffer[i]);
                }
                return decodeURIComponent(escape(str));
            } catch (e) {
                return String(data);
            }
        };

        const safeResolve = (payload: unknown) => {
            if (settled) return;
            settled = true;
            resolve(payload);
        };

        const safeReject = (error: unknown) => {
            if (settled) return;
            settled = true;
            reject(error);
        };

        const normalizeJson = (text: string): string => {
            return String(text).replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
        };

        const handlePayload = (payloadText = '') => {
            let data: any = null;
            try {
                data = JSON.parse(payloadText);
            } catch (error) {
                try {
                    data = JSON.parse(normalizeJson(payloadText));
                } catch (error2) {
                    return false;
                }
            }

            if (!data || typeof data !== 'object') return false;
            if (data.done === true || data.DONE === true) {
                state.done = true;
                if (typeof config.onDone === 'function') config.onDone(state.fullText);
                return true;
            }
            if (typeof data.content === 'string' && data.content) {
                state.fullText += data.content;
                if (typeof config.onMessage === 'function') config.onMessage(data.content, state.fullText);
            }
            return true;
        };

        const parseChunk = (chunkText = '') => {
            if (!chunkText) return;
            const chunkString = String(chunkText);
            state.buffer += chunkString;
            const lines = state.buffer.split(/\r?\n/);
            state.buffer = lines.pop() || '';

            let currentEventData = '';
            for (const line of lines) {
                const trimmedLine = line.trim();
                if (!trimmedLine) {
                    if (currentEventData) {
                        handlePayload(currentEventData);
                        currentEventData = '';
                    }
                } else if (trimmedLine.startsWith('data:')) {
                    currentEventData += trimmedLine.slice(5).trim();
                }
            }

            if (currentEventData) handlePayload(currentEventData);
        };

        const requestUrl = config.url.startsWith('http') ? config.url : API_BASE_URL + config.url;
        const requestData = config.data || {};
        const requestMethod = config.method || 'POST';
        const requestHeader = {
            'Content-Type': 'application/json',
            ...setHeader(config.isAuth || false),
            ...config.header,
        };

        const finalize = (res: any = {}) => {
            if (state.buffer.trim()) {
                parseChunk(state.buffer);
                state.buffer = '';
            }
            if (!state.done && typeof res.data === 'string' && res.data.trim()) {
                parseChunk(res.data);
            }
            safeResolve({
                text: state.fullText,
                data: res.data,
                statusCode: res.statusCode,
                done: state.done,
            });
        };

        // #ifdef H5
        (async () => {
            try {
                const response = await fetch(requestUrl, {
                    method: requestMethod,
                    headers: requestHeader,
                    body: JSON.stringify(requestData),
                });
                if (!response.ok) {
                    safeReject(response);
                    return;
                }
                const reader = response.body?.getReader();
                if (!reader) {
                    safeReject(new Error('ReadableStream not supported'));
                    return;
                }
                const decoder = new TextDecoder('utf-8');
                while (true) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    parseChunk(decoder.decode(value, { stream: true }));
                    if (state.done) break;
                }
                finalize({ statusCode: response.status, data: null });
            } catch (err) {
                safeReject(err);
            }
        })();
        // #endif

        // #ifdef APP || MP
        // TODO(S3): 验证 uni-app x App 端 enableChunked + onChunkReceived 流式是否可用（老项目 App 用 plus.net）
        const appTask: any = uni.request({
            url: requestUrl,
            data: requestData,
            method: requestMethod,
            timeout: config.timeout || 180000,
            enableChunked: true,
            responseType: 'text',
            header: requestHeader,
            success: (res: any) => {
                if (res.statusCode < 200 || res.statusCode >= 300) {
                    safeReject(res.data || res);
                    return;
                }
                finalize(res);
            },
            fail: (err) => safeReject(err),
        });
        if (appTask && typeof appTask.onChunkReceived === 'function') {
            appTask.onChunkReceived((res: any) => {
                parseChunk(decodeChunkData(res?.data));
            });
        }
        // #endif
    });
};
