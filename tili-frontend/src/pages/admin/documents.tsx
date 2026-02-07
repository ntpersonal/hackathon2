import { CONFIG } from 'src/config-global';

import { AdminDocumentsView } from 'src/sections/admin/documents';

// ----------------------------------------------------------------------

export default function AdminDocumentsPage() {
  return (
    <>
      <title>{`Documents Management - ${CONFIG.appName}`}</title>

      <AdminDocumentsView />
    </>
  );
}
