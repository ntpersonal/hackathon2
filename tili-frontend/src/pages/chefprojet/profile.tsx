import { CONFIG } from 'src/config-global';

import { ChefProjetProfileView } from 'src/sections/chefprojet/profile';

// ----------------------------------------------------------------------

export default function ChefProjetProfilePage() {
  return (
    <>
      <title>{`My Profile - ${CONFIG.appName}`}</title>

      <ChefProjetProfileView />
    </>
  );
}

