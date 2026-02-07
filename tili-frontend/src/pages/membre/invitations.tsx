import { CONFIG } from 'src/config-global';

import { InvitationsView } from 'src/sections/membre/invitations';

// ----------------------------------------------------------------------

export default function InvitationsPage() {
  return (
    <>
      <title>{`Team Invitations - ${CONFIG.appName}`}</title>

      <InvitationsView />
    </>
  );
}

