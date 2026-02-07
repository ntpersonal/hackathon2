import { CONFIG } from 'src/config-global';

import { MyTasksView } from 'src/sections/membre/tasks';

// ----------------------------------------------------------------------

export default function MyTasksPage() {
  return (
    <>
      <title>{`My Tasks - ${CONFIG.appName}`}</title>

      <MyTasksView />
    </>
  );
}

