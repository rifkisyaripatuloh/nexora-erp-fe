import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers';
import { router } from './router';
import { NexoraPreloader } from '@/components/shared/NexoraPreloader';
import { RouteLoader } from '@/components/shared/RouteLoader';

export default function App() {
  return (
    <AppProviders>
      <NexoraPreloader />
      <Suspense fallback={<RouteLoader fullScreen />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  );
}
