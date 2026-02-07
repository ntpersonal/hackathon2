import { CONFIG } from 'src/config-global';

import { MembreEventsView } from 'src/sections/membre/events';

// ----------------------------------------------------------------------

export default function MembreEventsPage() {
  return (
    <>
      <title>{`Events - ${CONFIG.appName}`}</title>

      <MembreEventsView />
    </>
  );
}

