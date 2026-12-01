// stores/theme.ts —— 主题色 store
import { defineStore } from 'pinia';
import { reactive } from 'vue';

export const useThemeStore = defineStore(
    'theme',
    () => {
        const color = reactive({
            primary: '',
        });

        return { color };
    },
    {
        persist: {
            paths: ['color'],
        },
    },
);
