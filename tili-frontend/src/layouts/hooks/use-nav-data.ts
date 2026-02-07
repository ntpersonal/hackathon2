import type { UserRole } from 'src/contexts';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { adminNavData, membreNavData, chefProjetNavData } from '../nav-config-dashboard';

import type { NavItem } from '../nav-config-dashboard';

export function useNavData(role?: UserRole): NavItem[] {
  const { t } = useTranslation();

  return useMemo(() => {
    let baseNavData: NavItem[];

    switch (role) {
      case 'admin':
        baseNavData = adminNavData;
        break;
      case 'project_manager':
        baseNavData = chefProjetNavData;
        break;
      case 'consultant':
        baseNavData = membreNavData;
        break;
      default:
        baseNavData = membreNavData;
    }

    // Translate nav items
    return baseNavData.map((item) => ({
      ...item,
      title: translateNavTitle(item.title, t),
    }));
  }, [role, t]);
}

function translateNavTitle(title: string, t: any): string {
  const titleMap: Record<string, string> = {
    Dashboard: t('nav.dashboard'),
    'Users Management': t('nav.users'),
    Documents: t('nav.documents'),
    Scrumboard: t('nav.scrumboard'),
    Calendar: t('nav.calendar'),
    Events: t('nav.events'),
    Team: t('nav.team'),
    Projects: t('nav.projects'),
    Tasks: t('nav.tasks'),
    Meetings: t('nav.meetings'),
    Milestones: t('nav.milestones'),
    'My Tasks': t('tasks.myTasks'),
    Invitations: t('nav.invitations'),
  };

  return titleMap[title] || title;
}
