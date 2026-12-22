import type { NativeApp } from "#NativeApp.ts";
import { isLight } from "#projects/color.ts";
import { dataExtractionRules } from "#projects/dataExtractionRules.ts";
import { escapeXml } from "#projects/escapeXml.ts";
import type { ProjectPart } from "#projects/Part.ts";

// Android reads quotes, backslashes and a leading @ or ? in a string resource as syntax, also once the XML is parsed.
function androidString(text: string): string {
	return escapeXml(text.replace(/["'\\]|^[?@]/gu, String.raw`\$&`));
}

function resources(entries: readonly string[]): string {
	return `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${entries.join("\n")}\n</resources>\n`;
}

function strings({ name }: NativeApp, parts: readonly ProjectPart[]): string {
	const texts = { "app_name": name, ...Object.assign({}, ...parts.map(({ android }) => android?.metaData)) };
	return resources(
		Object.entries<string>(texts).map(([key, text]) => `    <string name="${key}" translatable="false">${androidString(text)}</string>`),
	);
}

// Capacitor gives its activity the theme of this name once the launch screen is gone.
export const APP_THEME = "AppTheme.NoActionBar";

function styles({ background }: NativeApp): string {
	const light = isLight(background);
	const bars = `<item name="android:statusBarColor">@color/app_background</item>
        <item name="android:navigationBarColor">@color/app_background</item>
        <item name="android:windowLightStatusBar">${light}</item>
        <item name="android:windowLightNavigationBar" tools:targetApi="27">${light}</item>`;
	return resources([
		`    <style name="${APP_THEME}" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:windowBackground">@color/app_background</item>
        ${bars}
    </style>`,
		`    <style name="AppTheme.Launch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/app_background</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/app_mark</item>
        <item name="postSplashScreenTheme">@style/${APP_THEME}</item>
        ${bars}
    </style>`,
	]).replace("<resources>", '<resources xmlns:tools="http://schemas.android.com/tools">');
}

const LAUNCHER_ICON = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/app_background" />
    <foreground android:drawable="@drawable/app_mark" />
    <monochrome android:drawable="@drawable/app_mark" />
</adaptive-icon>
`;

export function androidResources(app: NativeApp, parts: readonly ProjectPart[]): Readonly<Record<string, string>> {
	return {
		"mipmap-anydpi-v26/ic_launcher.xml": LAUNCHER_ICON,
		"values/colors.xml": resources([`    <color name="app_background">${app.background}</color>`]),
		"values/strings.xml": strings(app, parts),
		"values/styles.xml": styles(app),
		"xml/data_extraction_rules.xml": dataExtractionRules(),
		...Object.assign({}, ...parts.map(({ android }) => android?.resources)),
	};
}
