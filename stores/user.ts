// stores/user.ts —— 用户状态（由 stores/user.js 迁移）
import { ref, reactive, computed } from 'vue';
import { defineStore } from 'pinia';
import { apiGetProfile, apiPostConsumeEnergy } from '@/api/wallpaper';
import { encrypt } from '@/utils/encryption';
import { PICS_BASE_URL } from '@/constants';

interface UserInfo {
    id?: number;
    username?: string;
    is_superuser?: boolean;
    is_staff?: boolean;
    profile?: {
        avatar?: string;
        energy?: number;
        is_vip?: boolean;
        is_dev?: boolean;
    };
    [key: string]: unknown;
}

export const useUserStore = defineStore(
    'user',
    () => {
        const accessToken = ref('');
        const refreshToken = ref('');
        const userinfo = ref<UserInfo>({});
        const lastFetchTime = ref(0);
        const preferences = reactive({
            language: 'zh-CN',
            fontSize: 14,
        });

        const isLoggedIn = computed(() => Boolean(userinfo.value.id) || false);
        const isVip = computed(() => userinfo.value.profile?.is_vip || false);
        const isDeveloper = computed(
            () => userinfo.value.profile?.is_dev || ['le7yi_ss@163.com', 'dev@123.com'].includes(userinfo.value.username || '') || false,
        );
        const isAdmin = computed(
            () =>
                userinfo.value.is_superuser ||
                userinfo.value.is_staff ||
                ['le7yi_ss@163.com', 'dev@123.com'].includes(userinfo.value.username || '') ||
                false,
        );
        const energy = computed(() => userinfo.value.profile?.energy || 0);

        const setToken = (access: string, refresh: string) => {
            accessToken.value = encrypt(access);
            refreshToken.value = encrypt(refresh);
        };

        const setUserInfo = async () => {
            lastFetchTime.value = Date.now();
            const res = await apiGetProfile();
            userinfo.value = res.data as UserInfo;

            if (userinfo.value.profile?.avatar) {
                userinfo.value.profile.avatar = `${PICS_BASE_URL}/${userinfo.value.profile.avatar}`;
            } else if (userinfo.value.profile) {
                userinfo.value.profile.avatar = `https://api.dicebear.com/9.x/bottts/svg?seed=${userinfo.value.id}`;
            }
        };

        const clearUserData = () => {
            accessToken.value = '';
            refreshToken.value = '';
            userinfo.value = {};
        };

        const downloadCnt = ref(0);
        const downloadCntAdd = () => {
            downloadCnt.value++;
        };

        const isFetchedRecently = (ms = 10000) => Date.now() - lastFetchTime.value < ms;

        const updateEnergy = (newEnergy: number) => {
            if (userinfo.value.profile) {
                userinfo.value.profile.energy = newEnergy;
            }
        };

        const consumeEnergy = async (wallId: number, actionType = 'consume_download') => {
            const res = await apiPostConsumeEnergy({ wall_id: wallId, action_type: actionType });
            if (res.data?.energy !== undefined) {
                updateEnergy(res.data.energy);
            }
            return res;
        };

        return {
            accessToken,
            refreshToken,
            userinfo,
            isVip,
            isLoggedIn,
            isDeveloper,
            isAdmin,
            energy,
            setToken,
            setUserInfo,
            isFetchedRecently,
            clearUserData,
            downloadCnt,
            downloadCntAdd,
            updateEnergy,
            consumeEnergy,
        };
    },
    {
        persist: {
            paths: ['accessToken', 'refreshToken'],
        },
    },
);
