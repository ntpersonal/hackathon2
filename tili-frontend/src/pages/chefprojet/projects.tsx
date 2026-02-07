import { CONFIG } from 'src/config-global';

import { ProjectsManagementView } from 'src/sections/chefprojet/projects';

// ----------------------------------------------------------------------

export default function ProjectsManagementPage() {
  return (
    <>
      <title>{`Projects - ${CONFIG.appName}`}</title>

      <ProjectsManagementView />
    </>
  );
}

