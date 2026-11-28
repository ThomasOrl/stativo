import clsx from 'clsx';
import { Outlet, useLocation } from 'react-router';
import { Attribution } from '@/components/common/Attribution';
import { useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  const { pathname, state } = useLocation();
  // En sortant de l'écran de configuration du club, l'app apparaît en fondu plutôt que d'un coup.
  const fromSetup = Boolean((state as { fromSetup?: boolean } | null)?.fromSetup);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={clsx('flex min-h-dvh', fromSetup && 'setup-reveal')}>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
          <Outlet />
          <Attribution className="mt-10 px-1 text-center lg:text-left" />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
