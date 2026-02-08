import { CONFIG } from 'src/config-global';

import { MembreProfileView } from 'src/sections/membre/profile';

// ----------------------------------------------------------------------

export default function MembreProfilePage() {
  return (
    <>
      <title>{`My Profile - ${CONFIG.appName}`}</title>

      <MembreProfileView />
    </>
  );
}

