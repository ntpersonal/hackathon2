import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { Outlet, RouterProvider, createBrowserRouter } from 'react-router';

import App from './app';
import { routesSection } from './routes/sections';
import { ErrorBoundary } from './routes/components';
import { AuthProvider, TeamProvider, NotificationProvider } from './contexts';

// ----------------------------------------------------------------------

const router = createBrowserRouter([
  {
    Component: () => (
      <HelmetProvider>
        <AuthProvider>
          <NotificationProvider>
            <TeamProvider>
              <App>
                <Outlet />
              </App>
            </TeamProvider>
          </NotificationProvider>
        </AuthProvider>
      </HelmetProvider>
    ),
    errorElement: <ErrorBoundary />,
    children: routesSection,
  },
]);

const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
