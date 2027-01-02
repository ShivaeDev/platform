import { Effect } from "effect";
import type { Artwork } from "#artwork.ts";
import type { Installed } from "#installed.ts";
import type { NativeApp } from "#NativeApp.ts";
import { androidManifest } from "#projects/androidManifest.ts";
import { androidResources } from "#projects/androidResources.ts";
import { appBuildGradle } from "#projects/appBuildGradle.ts";
import { developmentPart } from "#projects/developmentPart.ts";
import { extensionFiles } from "#projects/extensionFiles.ts";
import { infoPlist } from "#projects/infoPlist.ts";
import { entitlementsOf, extensionsOf } from "#projects/inIosApp.ts";
import { LAUNCH_IMAGE, launchScreen } from "#projects/launchScreen.ts";
import { mainActivity } from "#projects/mainActivity.ts";
import type { ProjectPart } from "#projects/Part.ts";
import { pageViewController } from "#projects/pageViewController.ts";
import { partsOf } from "#projects/partsOf.ts";
import { photoChooser } from "#projects/photoChooser.ts";
import type { Platform } from "#projects/platform.ts";
import { type PlistDict, plist } from "#projects/plist.ts";
import { privacyManifest } from "#projects/privacyManifest.ts";
import { lookIcon, lookPicture } from "#projects/push/lookFile.ts";
import { soundFile } from "#projects/push/soundFile.ts";
import { readTemplate } from "#projects/readTemplate.ts";
import { requireWidgets } from "#projects/requireWidgets.ts";
import { SHRINKER_RULES } from "#projects/shrinkerRules.ts";
import { supplied } from "#projects/supplied.ts";
import { APP_SWIFT, SCENE_DELEGATE_SWIFT } from "#projects/swift.ts";
import { editTemplate, type TemplateEdit } from "#projects/templateEdits.ts";
import { appEdits } from "#projects/xcode/appEdits.ts";
import { extensionEdits } from "#projects/xcode/extensionEdits.ts";
import type { SyncedApp } from "#SyncedApp.ts";

const CATALOG = "App/App/Assets.xcassets";

type Contents = Readonly<Record<string, Uint8Array | string>>;

function pictures({ looks }: Artwork): readonly (readonly [string, Uint8Array])[] {
	return Object.entries(looks).flatMap(([look, { pictures: drawn }]) =>
		Object.entries(drawn).map(([name, content]) => [`${lookPicture(look, name)}.png`, content] as const),
	);
}

function androidFiles(app: NativeApp, artwork: Artwork, parts: readonly ProjectPart[]): Contents {
	const resources = Object.entries(androidResources(app, parts)).map(([file, text]) => [`app/src/main/res/${file}`, text]);
	const debug = parts.flatMap(({ android }) => Object.entries(android?.debugFiles ?? {})).map(([file, text]) => [`app/src/debug/${file}`, text]);
	const folder = `app/src/main/java/${app.id.replaceAll(".", "/")}`;
	const code = parts.flatMap(({ android }) => Object.entries(android?.code ?? {})).map(([name, text]) => [`${folder}/${name}.java`, text]);
	const sounds = Object.entries(artwork.sounds).map(([name, content]) => [`app/src/main/res/raw/${soundFile(name)}`, content]);
	const icons = Object.entries(artwork.looks).map(([name, { icon }]) => [`${lookIcon(name)}.png`, icon] as const);
	const looks = [...icons, ...pictures(artwork)].map(([file, content]) => [`app/src/main/res/drawable-nodpi/${file}`, content]);
	return {
		...Object.fromEntries([...resources, ...debug, ...code, ...sounds, ...looks]),
		"app/build.gradle": appBuildGradle(app.id, parts),
		"app/proguard-rules.pro": SHRINKER_RULES,
		"app/src/main/AndroidManifest.xml": androidManifest(parts),
		[`${folder}/MainActivity.java`]: mainActivity(app.id, parts),
		[`${folder}/PhotoChooser.java`]: photoChooser(app.id),
		"app/src/main/res/drawable-nodpi/app_mark.png": artwork.mark,
	};
}

function iosFiles(app: NativeApp, artwork: Artwork, parts: readonly ProjectPart[]): Contents {
	const entitlements = entitlementsOf(parts);
	const inExtensions: PlistDict = Object.assign({}, ...parts.map(({ ios }) => ios?.extensionInfo));
	const launchImage = { images: [{ filename: "mark.png", idiom: "universal" }], info: { author: "xcode", version: 1 } };
	// Each extension draws from its own bundle.
	const looks = ["Push", "Standing"].flatMap((extension) =>
		pictures(artwork).map(([file, content]) => [`App/${extension}/Code/${file}`, content] as const),
	);
	return {
		...Object.fromEntries(looks),
		...Object.fromEntries(Object.entries(artwork.sounds).map(([name, content]) => [`App/App/${soundFile(name)}`, content])),
		...Object.assign(
			{},
			...parts.map(({ ios }) => ios?.files),
			...extensionsOf(parts).map((extension) => extensionFiles(app.name, extension, inExtensions)),
		),
		...(Object.keys(entitlements).length === 0 ? {} : { "App/App/App.entitlements": plist(entitlements) }),
		"App/App/App.swift": APP_SWIFT,
		"App/App/Base.lproj/LaunchScreen.storyboard": launchScreen(app),
		"App/App/CapacitorView.swift": pageViewController(parts),
		"App/App/Info.plist": infoPlist(app, parts),
		"App/App/PrivacyInfo.xcprivacy": privacyManifest(app),
		"App/App/SceneDelegate.swift": SCENE_DELEGATE_SWIFT,
		[`${CATALOG}/AppIcon.appiconset/AppIcon-512@2x.png`]: artwork.icon,
		[`${CATALOG}/${LAUNCH_IMAGE}.imageset/Contents.json`]: `${JSON.stringify(launchImage, undefined, "\t")}\n`,
		[`${CATALOG}/${LAUNCH_IMAGE}.imageset/mark.png`]: artwork.mark,
	};
}

function editsOf(platform: Platform, app: NativeApp, parts: readonly ProjectPart[]): readonly (readonly [string, readonly TemplateEdit[]])[] {
	return platform === "android"
		? []
		: [
				["App/App.xcodeproj/project.pbxproj", appEdits(app.id, Object.keys(entitlementsOf(parts)).length > 0)],
				["App/App.xcodeproj/project.pbxproj", extensionEdits(extensionsOf(parts))],
				...parts.flatMap(({ ios }) => Object.entries(ios?.edits ?? {})),
			];
}

// Every file of the project that comes from the template and the declaration; `cap sync` adds the page and the plugins.
export const projectFiles = Effect.fn("Native.projectFiles")(function* (
	root: string,
	platform: Platform,
	{ app, host }: SyncedApp,
	artwork: Artwork,
	capacitor: Installed,
) {
	const parts = [...partsOf(app, host), ...(host === undefined ? [] : [developmentPart(host)])];
	yield* platform === "ios" ? requireWidgets(root, app) : Effect.void;
	const files = yield* readTemplate(platform, capacitor);
	const encoder = new TextEncoder();
	for (const [file, edits] of editsOf(platform, app, parts)) {
		const text = new TextDecoder().decode(files.get(file));
		files.set(file, encoder.encode(yield* Effect.fromResult(editTemplate(file, text, edits, capacitor.version))));
	}
	for (const [file, content] of platform === "android" ? Object.entries((yield* supplied(root, parts)).files) : []) {
		files.set(file, content);
	}
	for (const [file, content] of Object.entries(platform === "android" ? androidFiles(app, artwork, parts) : iosFiles(app, artwork, parts))) {
		files.set(file, typeof content === "string" ? encoder.encode(content) : content);
	}
	return files;
});
