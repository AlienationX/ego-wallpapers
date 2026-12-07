// stores/library.ts —— 个人图书馆 store（由 stores/library.js 迁移）
// 管理：最近浏览、稍后查看、订阅（分类/标签/专题）、隐藏/偏好标签
import { ref, computed } from 'vue';
import { defineStore } from 'pinia';

const MAX_RECENT_ITEMS = 60;
const MAX_TAG_ITEMS = 24;

/** 壁纸基础结构（归一化后的最小字段集） */
export interface LibraryWall {
    id: number | string;
    picurl: string;
    smallPicurl: string;
    mediumPicurl: string;
    largePicurl: string;
    description: string;
    description_en: string;
    classify_name: string;
    classify_name_en: string;
    tags: string;
    tags_list: string[];
    tags_en: string;
    tags_en_list: string[];
    score: number;
    publisher: string;
    created_at: string;
    updated_at: string;
    is_locked: boolean;
    is_favorited: boolean;
    views: number;
    downloads: number;
    viewed_at: number;
}

/** 订阅结构（分类 id / 标签 / 专题） */
interface Subscriptions {
    classifyIds: Array<number | string>;
    tags: string[];
    topics: string[];
}

type RawWall = Record<string, unknown> & { id?: number | string };

const normalizeWall = (wall: RawWall | null | undefined): LibraryWall | null => {
    if (!wall || !wall.id) return null;

    const tagsList: string[] = Array.isArray(wall.tags_list)
        ? (wall.tags_list as string[])
        : typeof wall.tags === 'string'
          ? (wall.tags as string)
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
          : [];

    const tagsEnList: string[] = Array.isArray(wall.tags_en_list)
        ? (wall.tags_en_list as string[])
        : typeof wall.tags_en === 'string'
          ? (wall.tags_en as string)
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
          : [];

    return {
        id: wall.id as number | string,
        picurl: (wall.picurl as string) || '',
        smallPicurl: (wall.smallPicurl as string) || '',
        mediumPicurl: (wall.mediumPicurl as string) || '',
        largePicurl: (wall.largePicurl as string) || '',
        description: (wall.description as string) || '',
        description_en: (wall.description_en as string) || '',
        classify_name: (wall.classify_name as string) || '',
        classify_name_en: (wall.classify_name_en as string) || '',
        tags: (wall.tags as string) || tagsList.join(','),
        tags_list: tagsList,
        tags_en: (wall.tags_en as string) || tagsEnList.join(','),
        tags_en_list: tagsEnList,
        score: (wall.score as number) || 0,
        publisher: (wall.publisher as string) || '',
        created_at: (wall.created_at as string) || '',
        updated_at: (wall.updated_at as string) || '',
        is_locked: !!wall.is_locked,
        is_favorited: !!wall.is_favorited,
        views: (wall.views as number) || 0,
        downloads: (wall.downloads as number) || 0,
        viewed_at: (wall.viewed_at as number) || Date.now(),
    };
};

const getWallTags = (wall: RawWall | null | undefined): string[] => {
    if (!wall) return [];
    if (Array.isArray(wall.tags_list)) return (wall.tags_list as string[]).filter(Boolean);
    if (typeof wall.tags === 'string') {
        return (wall.tags as string)
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return [];
};

export const useLibraryStore = defineStore(
    'library',
    () => {
        const recentViewed = ref<LibraryWall[]>([]);
        const watchLater = ref<LibraryWall[]>([]);
        const subscriptions = ref<Subscriptions>({
            classifyIds: [],
            tags: [],
            topics: [],
        });
        const hiddenTags = ref<string[]>([]);
        const preferredTags = ref<string[]>([]);

        const watchLaterIds = computed(() => new Set(watchLater.value.map((item) => item.id)));

        const recordRecentView = (wall: RawWall) => {
            const normalized = normalizeWall(wall);
            if (!normalized) return;

            normalized.viewed_at = Date.now();

            const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
            recentViewed.value = [
                normalized,
                ...recentViewed.value.filter(
                    (item) => item.id !== normalized.id && (item.viewed_at || Date.now()) >= thirtyDaysAgo,
                ),
            ].slice(0, 400);

            const nextTags = normalized.tags_list.filter((tag) => !hiddenTags.value.includes(tag));
            preferredTags.value = [...new Set([...nextTags, ...preferredTags.value])].slice(0, MAX_TAG_ITEMS);
        };

        const toggleWatchLater = (wall: RawWall): boolean => {
            const normalized = normalizeWall(wall);
            if (!normalized) return false;

            const exists = watchLater.value.some((item) => item.id === normalized.id);
            watchLater.value = exists
                ? watchLater.value.filter((item) => item.id !== normalized.id)
                : [normalized, ...watchLater.value].slice(0, MAX_RECENT_ITEMS);
            return !exists;
        };

        const isInWatchLater = (id: number | string): boolean => watchLaterIds.value.has(id);

        const isWallHidden = (wall: RawWall | null | undefined): boolean =>
            getWallTags(wall).some((tag) => hiddenTags.value.includes(tag));

        const bumpPreferredTag = (tag: string) => {
            const normalized = String(tag || '').trim();
            if (!normalized || hiddenTags.value.includes(normalized)) return;
            preferredTags.value = [normalized, ...preferredTags.value.filter((item) => item !== normalized)].slice(
                0,
                MAX_TAG_ITEMS,
            );
        };

        const removePreferredTag = (tag: string) => {
            const normalized = String(tag || '').trim();
            if (!normalized) return;
            preferredTags.value = preferredTags.value.filter((item) => item !== normalized);
            subscriptions.value.tags = subscriptions.value.tags.filter((item) => item !== normalized);
        };

        const hideTag = (tag: string) => {
            const normalized = String(tag || '').trim();
            if (!normalized) return;
            hiddenTags.value = [...new Set([normalized, ...hiddenTags.value])];
            preferredTags.value = preferredTags.value.filter((item) => item !== normalized);
            subscriptions.value.tags = subscriptions.value.tags.filter((item) => item !== normalized);
        };

        const restoreHiddenTag = (tag: string) => {
            const normalized = String(tag || '').trim();
            if (!normalized) return;
            hiddenTags.value = hiddenTags.value.filter((item) => item !== normalized);
            bumpPreferredTag(normalized);
        };

        const clearSubscriptions = () => {
            subscriptions.value = {
                classifyIds: [],
                tags: [],
                topics: [],
            };
        };

        const removeRecentViewed = (id: number | string) => {
            recentViewed.value = recentViewed.value.filter((item) => item.id !== id);
        };

        const clearRecentViewed = () => {
            recentViewed.value = [];
        };

        const clearWatchLater = () => {
            watchLater.value = [];
        };

        const toggleSubscription = (type: keyof Subscriptions, value: string | number): boolean => {
            const bucket = subscriptions.value[type];
            if (!Array.isArray(bucket) || !value) return false;
            const exists = bucket.includes(value as never);
            subscriptions.value[type] = exists
                ? bucket.filter((item) => item !== value)
                : [...bucket, value as never];
            return !exists;
        };

        return {
            recentViewed,
            watchLater,
            subscriptions,
            hiddenTags,
            preferredTags,
            recordRecentView,
            toggleWatchLater,
            isInWatchLater,
            isWallHidden,
            bumpPreferredTag,
            removePreferredTag,
            hideTag,
            restoreHiddenTag,
            clearRecentViewed,
            removeRecentViewed,
            clearWatchLater,
            toggleSubscription,
            clearSubscriptions,
        };
    },
    {
        persist: {
            paths: ['recentViewed', 'watchLater', 'subscriptions', 'hiddenTags', 'preferredTags'],
        },
    },
);
