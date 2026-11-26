import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { RequireClub } from '@/components/layout/RequireClub';
import { ClubProvider } from '@/context/ClubContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ApiError } from '@/services/footballApi';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { MatchDetailsPage } from '@/pages/MatchDetails/MatchDetailsPage';
import { UpcomingPage } from '@/pages/Placeholder/UpcomingPage';
import { SettingsPage } from '@/pages/Settings/SettingsPage';
import { WelcomePage } from '@/pages/Welcome/WelcomePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Client errors (bad id, not found) will not fix themselves by retrying.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      refetchOnWindowFocus: true,
    },
  },
});

function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="font-display text-6xl font-bold">404</p>
      <p className="mt-2 text-muted">This page does not exist.</p>
      <Link to="/" className="mt-6 inline-block font-medium text-accent hover:underline">
        Go to the dashboard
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
          {
            path: 'season',
            element: (
              <UpcomingPage
                title="Season"
                features={['Every match of the season', 'Filters by competition and result', 'Upcoming and completed matches', 'Previous seasons']}
              />
            ),
          },
          {
            path: 'calendar',
            element: (
              <UpcomingPage title="Calendar" features={['Monthly match calendar', 'Competition colour coding', 'Match status at a glance', 'One tap to match details']} />
            ),
          },
          {
            path: 'statistics',
            element: (
              <UpcomingPage
                title="Statistics"
                features={['Goals scored and conceded', 'Results distribution', 'League points progression', 'Home and away comparison']}
              />
            ),
          },
          {
            path: 'squad',
            element: <UpcomingPage title="Squad" features={['Players by position', 'Shirt numbers and nationalities', 'Player profiles', 'Season statistics per player']} />,
          },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'match/:fixtureId', element: <MatchDetailsPage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ClubProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </ClubProvider>
    </QueryClientProvider>
  );
}
