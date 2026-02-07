import { CONFIG } from 'src/config-global';

import { ProjectMilestonesView } from 'src/sections/chefprojet/milestones';

// ----------------------------------------------------------------------

export default function ProjectMilestonesPage() {
  return (
    <>
      <title>{`Project Milestones - ${CONFIG.appName}`}</title>

      <ProjectMilestonesView />
    </>
  );
}

