import { APP_THEME } from "#projects/androidResources.ts";
import { escapeXml } from "#projects/escapeXml.ts";
import type { LinkData, LinkFilter, ProjectPart } from "#projects/Part.ts";

function dataElement(data: LinkData): string {
	const attributes = Object.entries(data).map(([name, value]) => `android:${name}="${escapeXml(value)}"`);
	return `                <data ${attributes.join(" ")} />`;
}

function linkFilter({ data, verified }: LinkFilter): string {
	return `
            <intent-filter${verified ? ' android:autoVerify="true"' : ""}>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
${data.map(dataElement).join("\n")}
            </intent-filter>
`;
}

function metaData(name: string): string {
	return `
        <meta-data android:name="${name}" android:resource="@string/${name}" />
`;
}

// Android 11 hides the phone's camera app from an app that does not say it looks for one, and Capacitor then opens the file picker
// where the page asked for the camera. Neither entry asks for a permission.
const CAMERA_APPS = `
    <queries>
        <intent>
            <action android:name="android.media.action.IMAGE_CAPTURE" />
        </intent>
        <intent>
            <action android:name="android.media.action.VIDEO_CAPTURE" />
        </intent>
    </queries>`;

export function androidManifest(parts: readonly ProjectPart[]): string {
	const links = parts.flatMap(({ android }) => android?.links ?? []);
	const names = parts.flatMap(({ android }) => Object.keys(android?.metaData ?? {}));
	const components = parts.map(({ android }) => android?.components ?? "");
	const permissions = ["android.permission.INTERNET", ...parts.flatMap(({ android }) => android?.permissions ?? [])];
	const features = parts.flatMap(({ android }) => android?.features ?? []);
	return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">

    <application
        android:allowBackup="false"
        android:dataExtractionRules="@xml/data_extraction_rules"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/${APP_THEME}"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation|density"
            android:exported="true"
            android:launchMode="singleTask"
            android:theme="@style/AppTheme.Launch">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
${links.map(linkFilter).join("")}
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" />
        </provider>
${names.map(metaData).join("")}${components.join("")}
    </application>

${permissions.map((name) => `    <uses-permission android:name="${name}" />`).join("\n")}${features.map((name) => `\n    <uses-feature android:name="${name}" android:required="false" />`).join("")}
${CAMERA_APPS}
</manifest>
`;
}
