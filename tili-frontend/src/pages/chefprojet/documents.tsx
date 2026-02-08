import { CONFIG } from 'src/config-global';

import { ChefProjetDocumentsView } from 'src/sections/chefprojet/documents';

// ----------------------------------------------------------------------

export default function ChefProjetDocumentsPage() {
  return (
    <>
      <title>{`Mes Documents - ${CONFIG.appName}`}</title>

      <ChefProjetDocumentsView />
    </>
  );
}
