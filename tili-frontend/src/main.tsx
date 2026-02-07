import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Outlet, RouterProvider, createBrowserRouter } from 'react-router';

import App from './app';
import { routesSection } from './routes/sections';
import { ErrorBoundary } from './routes/components';
import { AuthProvider, TeamProvider } from './contexts';

// ----------------------------------------------------------------------

const router = createBrowserRouter([
  {
    Component: () => (
      <AuthProvider>
        <TeamProvider>
          <App>
            <Outlet />
          </App>
        </TeamProvider>
      </AuthProvider>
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
