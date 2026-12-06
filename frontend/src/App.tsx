import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Link, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { RequireClub } from '@/components/layout/RequireClub';
import { ClubProvider } from '@/context/ClubContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { I18nProvider, useI18n } from '@/i18n';
import { ApiError } from '@/services/footballApi';
import { CalendarPage } from '@/pages/Calendar/CalendarPage';
import { ChampionsPage } from '@/pages/Champions/ChampionsPage';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { MatchDetailsPage } from '@/pages/MatchDetails/MatchDetailsPage';
import { TeamPage } from '@/pages/Team/TeamPage';
import { StandingsPage } from '@/pages/Standings/StandingsPage';
import { SettingsPage } from '@/pages/Settings/SettingsPage';
import { SquadPage } from '@/pages/Squad/SquadPage';
import { WelcomePage } from '@/pages/Welcome/WelcomePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Une erreur client (identifiant invalide, introuvable) ne se corrigera pas en réessayant.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      refetchOnWindowFocus: true,
    },
  },
});

// Retour au premier plan (app rouverte sur iPhone) : on relance les données périmées de l'écran en annulant
// les requêtes restées en suspens pendant la mise en veille. Le rafraîchissement au focus de TanStack Query,
// lui, attendrait ces requêtes et laisserait un score figé.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void queryClient.refetchQueries({ type: 'active', stale: true }, { cancelRefetch: true });
});

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="figure text-6xl">404</p>
      <p className="mt-2 text-muted">{t.notFound}</p>
      <Link to="/" className="mt-6 inline-block font-medium text-accent hover:underline">
        {t.common.backToDashboard}
      </Link>
    </div>
  );
}

const router = createBrowserRouter([
  { path: '/welcome', element: <WelcomePage /> },
  {
    element: <RequireClub />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'standings', element: <StandingsPage /> },
          // L'ancien onglet Saison (favoris, écrans d'accueil) mène au classement.
          { path: 'season', element: <Navigate to="/standings" replace /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'champions-league', element: <ChampionsPage /> },
          // L'ancien onglet Stats (favoris, écrans d'accueil) mène à son remplaçant.
          { path: 'statistics', element: <Navigate to="/champions-league" replace /> },
          { path: 'squad', element: <SquadPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'match/:fixtureId', element: <MatchDetailsPage /> },
          { path: 'team/:teamId', element: <TeamPage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <ClubProvider>
          <ThemeProvider>
            <RouterProvider router={router} />
          </ThemeProvider>
        </ClubProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}
