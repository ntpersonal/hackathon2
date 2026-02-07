import { CONFIG } from 'src/config-global';

import { AdminProfileView } from 'src/sections/admin/profile';

// ----------------------------------------------------------------------

export default function AdminProfilePage() {
  return (
    <>
      <title>{`My Profile - ${CONFIG.appName}`}</title>

      <AdminProfileView />
    </>
  );
}

