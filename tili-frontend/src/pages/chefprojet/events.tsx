import { CONFIG } from 'src/config-global';

import { ChefProjetEventsView } from 'src/sections/chefprojet/events';

// ----------------------------------------------------------------------

export default function ChefProjetEventsPage() {
  return (
    <>
      <title>{`Events - ${CONFIG.appName}`}</title>

      <ChefProjetEventsView />
    </>
  );
}
