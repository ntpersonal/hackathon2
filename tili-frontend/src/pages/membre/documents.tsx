import { CONFIG } from 'src/config-global';

import { MembreDocumentsView } from 'src/sections/membre/documents';

// ----------------------------------------------------------------------

export default function MembreDocumentsPage() {
  return (
    <>
      <title>{`Bibliothèque de Documents - ${CONFIG.appName}`}</title>

      <MembreDocumentsView />
    </>
  );
}
