import { CONFIG } from 'src/config-global';

import { ChefProjetDashboardView } from 'src/sections/chefprojet/dashboard';

// ----------------------------------------------------------------------

export default function ChefProjetDashboardPage() {
  return (
    <>
      <title>{`Project Manager Dashboard - ${CONFIG.appName}`}</title>

      <ChefProjetDashboardView />
    </>
  );
}

