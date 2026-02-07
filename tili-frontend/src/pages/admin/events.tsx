import { CONFIG } from 'src/config-global';

import { AdminEventsView } from 'src/sections/admin/events';

// ----------------------------------------------------------------------

export default function AdminEventsPage() {
  return (
    <>
      <title>{`Events Management - ${CONFIG.appName}`}</title>

      <AdminEventsView />
    </>
  );
}
