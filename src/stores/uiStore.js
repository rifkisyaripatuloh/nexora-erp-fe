import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ENV } from '@/config/env';

const DEFAULT_LANG = ENV.DEFAULT_LOCALE === 'en' ? 'en' : 'id';

export const useUiStore = create(
  persist(
    (set, get) => ({
      language: DEFAULT_LANG,
      sidebarCollapsed: false,
      mobileSidebarOpen: false,

      setLanguage: (language) => {
        const nextLang = language === 'en' ? 'en' : 'id';
        if (typeof document !== 'undefined') {
          document.documentElement.lang = nextLang;
        }
        set({ language: nextLang });
      },

      toggleLanguage: () => {
        const nextLang = get().language === 'id' ? 'en' : 'id';
        if (typeof document !== 'undefined') {
          document.documentElement.lang = nextLang;
        }
        set({ language: nextLang });
      },

      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: Boolean(open) }),
    }),
    {
      name: 'nexora-ui-storage',
      partialize: (state) => ({
        language: state.language,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
