import { CONFIG } from 'src/config-global';

import { ScrumboardView } from 'src/sections/scrumboard';

// ----------------------------------------------------------------------

export default function ScrumboardPage() {
  return (
    <>
      <title>{`Scrumboard - ${CONFIG.appName}`}</title>

      <ScrumboardView />
    </>
  );
}
