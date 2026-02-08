import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';

import { ProtectedRoute } from './components';

// ----------------------------------------------------------------------

// Auth pages
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const SignUpPage = lazy(() => import('src/pages/sign-up'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));

// Admin pages
export const AdminDashboardPage = lazy(() => import('src/pages/admin/dashboard'));
export const AdminUsersPage = lazy(() => import('src/pages/admin/users'));
export const AdminDocumentsPage = lazy(() => import('src/pages/admin/documents'));
export const AdminScrumboardPage = lazy(() => import('src/pages/admin/scrumboard'));
export const AdminCalendarPage = lazy(() => import('src/pages/admin/calendar'));
export const AdminEventsPage = lazy(() => import('src/pages/admin/events'));
export const AdminProfilePage = lazy(() => import('src/pages/admin/profile'));
export const AdminSettingsPage = lazy(() => import('src/pages/admin/settings'));

// Chef de projet pages
export const ChefProjetDashboardPage = lazy(() => import('src/pages/chefprojet/dashboard'));
export const ChefProjetTeamPage = lazy(() => import('src/pages/chefprojet/team'));
export const ChefProjetProjectsPage = lazy(() => import('src/pages/chefprojet/projects'));
export const ChefProjetTasksPage = lazy(() => import('src/pages/chefprojet/tasks'));
export const ChefProjetDocumentsPage = lazy(() => import('src/pages/chefprojet/documents'));
export const ChefProjetMeetingsPage = lazy(() => import('src/pages/chefprojet/meetings'));
export const ChefProjetScrumboardPage = lazy(() => import('src/pages/chefprojet/scrumboard'));
export const ChefProjetCalendarPage = lazy(() => import('src/pages/chefprojet/calendar'));
export const ChefProjetEventsPage = lazy(() => import('src/pages/chefprojet/events'));
export const ChefProjetMilestonesPage = lazy(() => import('src/pages/chefprojet/milestones'));
export const ChefProjetProfilePage = lazy(() => import('src/pages/chefprojet/profile'));
export const ChefProjetSettingsPage = lazy(() => import('src/pages/chefprojet/settings'));

// Membre pages
export const MembreDashboardPage = lazy(() => import('src/pages/membre/dashboard'));
export const MembreMeetingsPage = lazy(() => import('src/pages/membre/meetings'));
export const MembreTasksPage = lazy(() => import('src/pages/membre/tasks'));
export const MembreDocumentsPage = lazy(() => import('src/pages/membre/documents'));
export const MembreInvitationsPage = lazy(() => import('src/pages/membre/invitations'));
export const MembreCalendarPage = lazy(() => import('src/pages/membre/calendar'));
export const MembreProfilePage = lazy(() => import('src/pages/membre/profile'));
export const MembreScrumboardPage = lazy(() => import('src/pages/membre/scrumboard'));
export const MembreSettingsPage = lazy(() => import('src/pages/membre/settings'));

// Shared pages (accessible to all authenticated users)
export const MeetingsPage = lazy(() => import('src/pages/meetings'));
export const MeetingRoomPage = lazy(() => import('src/pages/meeting-room'));

const renderFallback = () => (
  <Box
    sx={{
      display: 'flex',
      flex: '1 1 auto',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

export const routesSection: RouteObject[] = [
  // Admin routes
  {
    path: 'admin',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'users', element: <AdminUsersPage /> },
      { path: 'documents', element: <AdminDocumentsPage /> },
      { path: 'scrumboard', element: <AdminScrumboardPage /> },
      { path: 'calendar', element: <AdminCalendarPage /> },
      { path: 'events', element: <AdminEventsPage /> },
      { path: 'profile', element: <AdminProfilePage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
    ],
  },
  // Chef de projet routes
  {
    path: 'chefprojet',
    element: (
      <ProtectedRoute allowedRoles={['admin', 'project_manager']}>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ChefProjetDashboardPage /> },
      { path: 'team', element: <ChefProjetTeamPage /> },
      { path: 'projects', element: <ChefProjetProjectsPage /> },
      { path: 'tasks', element: <ChefProjetTasksPage /> },
      { path: 'documents', element: <ChefProjetDocumentsPage /> },
      { path: 'meetings', element: <ChefProjetMeetingsPage /> },
      { path: 'scrumboard', element: <ChefProjetScrumboardPage /> },
      { path: 'calendar', element: <ChefProjetCalendarPage /> },
      { path: 'events', element: <ChefProjetEventsPage /> },
      { path: 'milestones', element: <ChefProjetMilestonesPage /> },
      { path: 'profile', element: <ChefProjetProfilePage /> },
      { path: 'settings', element: <ChefProjetSettingsPage /> },
    ],
  },
  // Membre routes
  {
    path: 'membre',
    element: (
      <ProtectedRoute allowedRoles={['admin', 'project_manager', 'consultant']}>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <MembreDashboardPage /> },
      { path: 'meetings', element: <MembreMeetingsPage /> },
      { path: 'tasks', element: <MembreTasksPage /> },
      { path: 'documents', element: <MembreDocumentsPage /> },
      { path: 'invitations', element: <MembreInvitationsPage /> },
      { path: 'calendar', element: <MembreCalendarPage /> },
      { path: 'profile', element: <MembreProfilePage /> },
      { path: 'scrumboard', element: <MembreScrumboardPage /> },
      { path: 'settings', element: <MembreSettingsPage /> },
    ],
  },
  // Shared meetings routes (accessible to all authenticated users with roles)
  {
    path: 'meetings',
    element: (
      <ProtectedRoute allowedRoles={['admin', 'project_manager', 'consultant']}>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <MeetingsPage /> },
      { path: ':id/room', element: <MeetingRoomPage /> },
    ],
  },
  // Default redirect based on role (handled in ProtectedRoute)
  {
    index: true,
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  // Auth routes
  {
    path: 'sign-in',
    element: (
      <AuthLayout>
        <SignInPage />
      </AuthLayout>
    ),
  },
  {
    path: 'sign-up',
    element: (
      <AuthLayout>
        <SignUpPage />
      </AuthLayout>
    ),
  },
  {
    path: '404',
    element: <Page404 />,
  },
  { path: '*', element: <Page404 /> },
];
