// types/index.ts —— 全局类型定义

/** 后端统一返回格式：{ code, data, message }，code === 200 表示成功 */
export interface ApiResponse<T = unknown> {
    code: number;
    data: T;
    message: string;
}

/** 分页查询结果（字段待与后端对齐后确认） */
export interface PageResult<T = unknown> {
    list: T[];
    total: number;
    hasMore: boolean;
}

/** 通用查询参数 */
export interface PageQuery {
    page?: number;
    pageSize?: number;
    [key: string]: unknown;
}
