// utils/storage.ts —— 存储封装（异步 Promise 风格）

export const getStorage = <T = unknown>(key: string, defaultValue: T | null = null): Promise<T | null> => {
    return new Promise((resolve) => {
        uni.getStorage({
            key,
            success: (res) => resolve((res.data ?? defaultValue) as T),
            fail: () => resolve(defaultValue),
        });
    });
};

export const setStorage = <T = unknown>(key: string, data: T): Promise<void> => {
    return new Promise((resolve, reject) => {
        uni.setStorage({
            key,
            data,
            success: () => resolve(),
            fail: (err) => reject(err),
        });
    });
};

export const removeStorage = (key: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        uni.removeStorage({
            key,
            success: () => resolve(),
            fail: (err) => reject(err),
        });
    });
};
