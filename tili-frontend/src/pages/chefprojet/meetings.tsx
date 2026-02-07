import { CONFIG } from 'src/config-global';

import { MeetingsManagementView } from 'src/sections/chefprojet/meetings';

// ----------------------------------------------------------------------

export default function MeetingsManagementPage() {
  return (
    <>
      <title>{`Meetings Management - ${CONFIG.appName}`}</title>

      <MeetingsManagementView />
    </>
  );
}

