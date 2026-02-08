import type { UserRole } from 'src/contexts';

import { Iconify } from 'src/components/iconify';

import type { AccountPopoverProps } from './components/account-popover';

// ----------------------------------------------------------------------

export const getAccountNavigation = (userRole: UserRole): AccountPopoverProps['data'] => {
  const roleBasePath =
    userRole === 'admin'
      ? '/admin'
      : userRole === 'project_manager'
        ? '/chefprojet'
        : '/membre';

  return [
    {
      label: 'Home',
      href: roleBasePath,
      icon: <Iconify width={22} icon="solar:home-angle-bold-duotone" />,
    },
    {
      label: 'Profile',
      href: `${roleBasePath}/profile`,
      icon: <Iconify width={22} icon="solar:shield-keyhole-bold-duotone" />,
    },
    {
      label: 'Settings',
      href: `${roleBasePath}/settings`,
      icon: <Iconify width={22} icon="solar:settings-bold-duotone" />,
    },
  ];
};

// Legacy export for backward compatibility
export const _account: AccountPopoverProps['data'] = [
  {
    label: 'Home',
    href: '/',
    icon: <Iconify width={22} icon="solar:home-angle-bold-duotone" />,
  },
  {
    label: 'Profile',
    href: '#',
    icon: <Iconify width={22} icon="solar:shield-keyhole-bold-duotone" />,
  },
  {
    label: 'Settings',
    href: '#',
    icon: <Iconify width={22} icon="solar:settings-bold-duotone" />,
  },
];
