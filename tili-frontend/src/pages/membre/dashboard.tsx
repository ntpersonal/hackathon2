import { CONFIG } from 'src/config-global';

import { MembreDashboardView } from 'src/sections/membre/dashboard';

// ----------------------------------------------------------------------

export default function MembreDashboardPage() {
  return (
    <>
      <title>{`Dashboard - ${CONFIG.appName}`}</title>

      <MembreDashboardView />
    </>
  );
}

