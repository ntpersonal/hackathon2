import type { UserRole } from 'src/contexts';

import { SvgColor } from 'src/components/svg-color';

// ----------------------------------------------------------------------

const icon = (name: string) => <SvgColor src={`/assets/icons/navbar/${name}.svg`} />;

export type NavItem = {
  title: string;
  path: string;
  icon: React.ReactNode;
  info?: React.ReactNode;
};

// Navigation pour Admin
export const adminNavData: NavItem[] = [
  {
    title: 'Dashboard',
    path: '/admin',
    icon: icon('ic-analytics'),
  },
  {
    title: 'Users Management',
    path: '/admin/users',
    icon: icon('ic-user'),
  },
  {
    title: 'Documents',
    path: '/admin/documents',
    icon: icon('ic-document'),
  },
  {
    title: 'Scrumboard',
    path: '/admin/scrumboard',
    icon: icon('ic-board'),
  },
  {
    title: 'Calendar',
    path: '/admin/calendar',
    icon: icon('ic-calendar'),
  },
  {
    title: 'Events',
    path: '/admin/events',
    icon: icon('ic-event'),
  },
];

// Navigation pour Chef de Projet
export const chefProjetNavData: NavItem[] = [
  {
    title: 'Dashboard',
    path: '/chefprojet',
    icon: icon('ic-analytics'),
  },
  {
    title: 'Team',
    path: '/chefprojet/team',
    icon: icon('ic-user'),
  },
  {
    title: 'Projects',
    path: '/chefprojet/projects',
    icon: icon('ic-folder'),
  },
  {
    title: 'Tasks',
    path: '/chefprojet/tasks',
    icon: icon('ic-task'),
  },
  {
    title: 'Documents',
    path: '/chefprojet/documents',
    icon: icon('ic-document'),
  },
  {
    title: 'Meetings',
    path: '/chefprojet/meetings',
    icon: icon('ic-meeting'),
  },
  {
    title: 'Scrumboard',
    path: '/chefprojet/scrumboard',
    icon: icon('ic-board'),
  },
  {
    title: 'Milestones',
    path: '/chefprojet/milestones',
    icon: icon('ic-milestone'),
  },
  {
    title: 'Calendar',
    path: '/chefprojet/calendar',
    icon: icon('ic-calendar'),
  },
  {
    title: 'Events',
    path: '/chefprojet/events',
    icon: icon('ic-event'),
  },
];

// Navigation pour Membre (Consultant)
export const membreNavData: NavItem[] = [
  {
    title: 'Dashboard',
    path: '/membre',
    icon: icon('ic-analytics'),
  },
  {
    title: 'My Tasks',
    path: '/membre/tasks',
    icon: icon('ic-task'),
  },
  {
    title: 'Documents',
    path: '/membre/documents',
    icon: icon('ic-document'),
  },
  {
    title: 'Scrumboard',
    path: '/membre/scrumboard',
    icon: icon('ic-board'),
  },
  {
    title: 'Meetings',
    path: '/membre/meetings',
    icon: icon('ic-meeting'),
  },
  {
    title: 'Invitations',
    path: '/membre/invitations',
    icon: icon('ic-mail'),
  },
  {
    title: 'Calendar',
    path: '/membre/calendar',
    icon: icon('ic-calendar'),
  },
];

// Fonction pour obtenir la navigation selon le rôle
export function getNavDataByRole(role?: UserRole): NavItem[] {
  switch (role) {
    case 'admin':
      return adminNavData;
    case 'project_manager':
      return chefProjetNavData;
    case 'consultant':
      return membreNavData;
    default:
      return membreNavData;
  }
}

// Export par défaut pour compatibilité
export const navData = membreNavData;
