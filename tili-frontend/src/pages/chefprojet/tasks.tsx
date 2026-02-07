import { CONFIG } from 'src/config-global';

import { TasksManagementView } from 'src/sections/chefprojet/tasks';

// ----------------------------------------------------------------------

export default function TasksManagementPage() {
  return (
    <>
      <title>{`Tasks Management - ${CONFIG.appName}`}</title>

      <TasksManagementView />
    </>
  );
}

