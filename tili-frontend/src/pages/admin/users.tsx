import { CONFIG } from 'src/config-global';

import { UsersManagementView } from 'src/sections/admin/users';

// ----------------------------------------------------------------------

export default function UsersManagementPage() {
  return (
    <>
      <title>{`Users Management - ${CONFIG.appName}`}</title>

      <UsersManagementView />
    </>
  );
}

