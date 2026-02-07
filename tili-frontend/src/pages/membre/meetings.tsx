import { CONFIG } from 'src/config-global';

import { MeetingsView } from 'src/sections/membre/meetings';

// ----------------------------------------------------------------------

export default function MemberMeetingsPage() {
  return (
    <>
      <title>{`Meetings - ${CONFIG.appName}`}</title>

      <MeetingsView />
    </>
  );
}

