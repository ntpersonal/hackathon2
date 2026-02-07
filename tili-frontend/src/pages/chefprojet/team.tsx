import { CONFIG } from 'src/config-global';

import { TeamManagementView } from 'src/sections/chefprojet/team';

// ----------------------------------------------------------------------

export default function TeamManagementPage() {
  return (
    <>
      <title>{`Team Management - ${CONFIG.appName}`}</title>

      <TeamManagementView />
    </>
  );
}

