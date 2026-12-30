import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { queryClient } from '@/lib/queryClient';
import { bindAxiosStores } from '@/lib/axios';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useUiStore } from '@/stores/uiStore';

bindAxiosStores({
  authStore: useAuthStore,
  uiStore: useUiStore,
});

export function AppProviders({ children }) {
  const language = useUiStore((state) => state.language);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
