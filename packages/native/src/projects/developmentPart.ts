import type { ProjectPart } from "#projects/Part.ts";

// Android lets no build reach a host without encryption, and this makes the one exception: localhost, in the debug build.
const MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <application android:networkSecurityConfig="@xml/development_host" />

</manifest>
`;

const NETWORK_SECURITY = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false" />
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">localhost</domain>
    </domain-config>
</network-security-config>
`;

const LOCALHOST = { "NSAppTransportSecurity": { "NSExceptionDomains": { localhost: { "NSExceptionAllowsInsecureHTTPLoads": true } } } };

// What a project for a host on this computer gets beside what the declaration asks for.
export function developmentPart(host: string): ProjectPart {
	return {
		android: { debugFiles: { "AndroidManifest.xml": MANIFEST, "res/xml/development_host.xml": NETWORK_SECURITY } },
		ios: { extensionInfo: LOCALHOST, info: LOCALHOST },
		noRelease: `This project was generated for ${host} and is for development only. Run shivaedev-native sync without --host before you build a release.`,
	};
}
