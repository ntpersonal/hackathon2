import { Helmet } from 'react-helmet-async';

import { CONFIG } from 'src/config-global';

import { SettingsView } from 'src/sections/settings';

// ----------------------------------------------------------------------

export default function ChefProjetSettingsPage() {
    return (
        <>
            <Helmet>
                <title>{`Settings - ${CONFIG.appName}`}</title>
            </Helmet>

            <SettingsView />
        </>
    );
}
