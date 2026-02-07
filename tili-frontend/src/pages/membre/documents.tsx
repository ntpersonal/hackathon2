import { CONFIG } from 'src/config-global';

import { DocumentsManagementView } from 'src/sections/membre/documents';

// ----------------------------------------------------------------------

export default function DocumentsManagementPage() {
  return (
    <>
      <title>{`Documents - ${CONFIG.appName}`}</title>

      <DocumentsManagementView />
    </>
  );
}
