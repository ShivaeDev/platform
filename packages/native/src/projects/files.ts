import { Effect } from "effect";
import type { Artwork } from "#artwork.ts";
import type { Installed } from "#installed.ts";
import type { NativeApp } from "#NativeApp.ts";
import { appBuildGradle, mainActivity } from "#projects/androidBuild.ts";
import { androidManifest } from "#projects/androidManifest.ts";
import { androidResources } from "#projects/androidResources.ts";
import { infoPlist } from "#projects/infoPlist.ts";
import { LAUNCH_IMAGE, launchScreen } from "#projects/launchScreen.ts";
import { type ProjectPart, partsOf } from "#projects/parts.ts";
import type { Platform } from "#projects/platform.ts";
import { type PlistDict, plist } from "#projects/plist.ts";
import { privacyManifest } from "#projects/privacyManifest.ts";
import { readTemplate } from "#projects/readTemplate.ts";
import { ANDROID_VARIABLES_EDITS, editTemplate, type TemplateEdit, xcodeProjectEdits } from "#projects/templateEdits.ts";

const XCODE_PROJECT = "App/App.xcodeproj/project.pbxproj";
const ANDROID_VARIABLES = "variables.gradle";
const CATALOG = "App/App/Assets.xcassets";

type Contents = Readonly<Record<string, Uint8Array | string>>;

function androidFiles(app: NativeApp, artwork: Artwork, parts: readonly ProjectPart[]): Contents {
	const resources = Object.entries(androidResources(app, parts)).map(([file, text]) => [`app/src/main/res/${file}`, text]);
	return {
		...Object.fromEntries(resources),
		"app/build.gradle": appBuildGradle(app.id),
		"app/src/main/AndroidManifest.xml": androidManifest(parts),
		[`app/src/main/java/${app.id.replaceAll(".", "/")}/MainActivity.java`]: mainActivity(app.id),
		"app/src/main/res/drawable-nodpi/app_mark.png": artwork.mark,
	};
}

function entitlementsOf(parts: readonly ProjectPart[]): PlistDict {
	return Object.assign({}, ...parts.map(({ ios }) => ios?.entitlements));
}

function iosFiles(app: NativeApp, artwork: Artwork, parts: readonly ProjectPart[]): Contents {
	const entitlements = entitlementsOf(parts);
	const launchImage = { images: [{ filename: "mark.png", idiom: "universal" }], info: { author: "xcode", version: 1 } };
	return {
		...(Object.keys(entitlements).length === 0 ? {} : { "App/App/App.entitlements": plist(entitlements) }),
		"App/App/Base.lproj/LaunchScreen.storyboard": launchScreen(app),
		"App/App/Info.plist": infoPlist(app, parts),
		"App/App/PrivacyInfo.xcprivacy": privacyManifest(app),
		// The file name Capacitor's icon set lists.
		[`${CATALOG}/AppIcon.appiconset/AppIcon-512@2x.png`]: artwork.icon,
		[`${CATALOG}/${LAUNCH_IMAGE}.imageset/Contents.json`]: `${JSON.stringify(launchImage, undefined, "\t")}\n`,
		[`${CATALOG}/${LAUNCH_IMAGE}.imageset/mark.png`]: artwork.mark,
	};
}

function editsOf(platform: Platform, app: NativeApp, parts: readonly ProjectPart[]): readonly [file: string, edits: readonly TemplateEdit[]] {
	return platform === "android"
		? [ANDROID_VARIABLES, ANDROID_VARIABLES_EDITS]
		: [XCODE_PROJECT, xcodeProjectEdits(app.id, Object.keys(entitlementsOf(parts)).length > 0)];
}

// Every file of the project that comes from the template and the declaration; `cap sync` adds the page and the plugins.
export const projectFiles = Effect.fn("Native.projectFiles")(function* (platform: Platform, app: NativeApp, artwork: Artwork, capacitor: Installed) {
	const parts = partsOf(app);
	const files = yield* readTemplate(platform, capacitor);
	const [edited, edits] = editsOf(platform, app, parts);
	const original = new TextDecoder().decode(files.get(edited));
	const encoder = new TextEncoder();
	files.set(edited, encoder.encode(yield* editTemplate(edited, original, edits, capacitor.version)));
	for (const [file, content] of Object.entries(platform === "android" ? androidFiles(app, artwork, parts) : iosFiles(app, artwork, parts))) {
		files.set(file, typeof content === "string" ? encoder.encode(content) : content);
	}
	return files;
});
