import { Effect, FileSystem, Path } from "effect";
import { isPurposeName } from "#isPurposeName.ts";
import { safeAreaClaim, signInClaim, tabBarThemeClaim, tabPlacementClaim } from "#test/pagePluginClaims.ts";
import { attributes, plistEntries, textOf } from "#test/projectText.ts";

function excluded(rules: string, section: string): readonly string[] {
	const [body = ""] = attributes(rules, new RegExp(`<${section}>(?<value>[\\s\\S]*)</${section}>`, "gu"));
	return attributes(body, /<exclude domain="(?<value>\w+)" path="\." \/>/gu);
}

// The color of the window under the theme Capacitor's own activity asks for by name.
export const androidWindowColor = Effect.fn("NativeStory.androidWindowColor")(function* (root: string) {
	const activity = yield* textOf(root, "node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeActivity.java");
	const [theme = ""] = attributes(activity ?? "", /^\s*setTheme\(R\.style\.(?<value>\w+)\)/gmu);
	const styles = (yield* textOf(root, "android/app/src/main/res/values/styles.xml"))?.split("<style ") ?? [];
	const style = styles.find((each) => each.startsWith(`name="${theme.replaceAll("_", ".")}"`)) ?? "";
	const [color = ""] = attributes(style, /"android:windowBackground">@color\/(?<value>\w+)</gu);
	const colors = (yield* textOf(root, "android/app/src/main/res/values/colors.xml"))?.split("<color ") ?? [];
	return attributes(colors.find((each) => each.startsWith(`name="${color}"`)) ?? "", />(?<value>#\w+)</gu).join("");
});

const sameFile = Effect.fn("NativeStory.sameFile")(function* (root: string, left: string, right: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return Buffer.from(yield* fs.readFile(path.join(root, left))).equals(yield* fs.readFile(path.join(root, right)));
});

export const launchPictures = Effect.fn("NativeStory.launchPictures")(function* (root: string) {
	const resources = "android/app/src/main/res";
	const styles = (yield* textOf(root, `${resources}/values/styles.xml`)) ?? "";
	const [drawable = ""] = attributes(styles, /"windowSplashScreenAnimatedIcon">@drawable\/(?<value>\w+)</gu);
	const storyboard = (yield* textOf(root, "ios/App/App/Base.lproj/LaunchScreen.storyboard")) ?? "";
	const [image = ""] = attributes(storyboard, /<imageView [^>]*image="(?<value>\w+)"/gu);
	const imageSet = `ios/App/App/Assets.xcassets/${image}.imageset`;
	const [file = ""] = attributes((yield* textOf(root, `${imageSet}/Contents.json`)) ?? "", /"filename": "(?<value>[^"]+)"/gu);
	return {
		android: (yield* sameFile(root, `${resources}/drawable-nodpi/${drawable}.png`, "native/mark.png")) ? "the mark" : "another picture",
		ios: (yield* sameFile(root, `${imageSet}/${file}`, "native/mark.png")) ? "the mark" : "another picture",
	};
});

export const androidClaims = Effect.fn("NativeStory.androidClaims")(function* (root: string) {
	const manifest = (yield* textOf(root, "android/app/src/main/AndroidManifest.xml")) ?? "";
	const strings = (yield* textOf(root, "android/app/src/main/res/values/strings.xml")) ?? "";
	const plugins = (yield* textOf(root, "android/app/src/main/assets/capacitor.plugins.json")) ?? "";
	const filters = attributes(manifest, /<intent-filter(?<value>[\s\S]*?)<\/intent-filter>/gu).filter((filter) =>
		filter.includes("android.intent.action.VIEW"),
	);
	const gradle = (yield* textOf(root, "android/app/build.gradle")) ?? "";
	const [rulesFile = ""] = attributes(manifest, /android:dataExtractionRules="@(?<value>[^"]+)"/gu);
	const rules = (yield* textOf(root, `android/app/src/main/res/${rulesFile}.xml`)) ?? "";
	const config = (yield* textOf(root, "android/app/src/main/assets/capacitor.config.json")) ?? "";
	const linked = attributes(plugins, /"pkg": "(?<value>[^"]+)"/gu);
	const pluginManifests = yield* Effect.forEach(linked, (name) => textOf(root, `node_modules/${name}/android/src/main/AndroidManifest.xml`));
	const [providedPaths = ""] = attributes(manifest, /FILE_PROVIDER_PATHS" android:resource="@(?<value>[^"]+)"/gu);
	const named = [manifest, ...pluginManifests.map((text) => text ?? "")].join("\n").matchAll(/<(?:service|receiver)\s(?<value>[^>]*)>/gu);
	const components = [...named].map(({ groups }) => groups?.value ?? "");
	const [id = ""] = attributes(gradle, /applicationId "(?<value>[^"]+)"/gu);
	const removed = new Set(
		components.filter((each) => each.includes('tools:node="remove"')).flatMap((each) => attributes(each, /android:name="(?<value>[^"]+)"/gu)),
	);
	const classes = components.flatMap((each) => attributes(each, /android:name="(?<value>[^"]+)"/gu));
	return {
		backsUpBeforeAndroid12: attributes(manifest, /android:allowBackup="(?<value>\w+)"/gu),
		classes: [...new Set(classes)].filter((name) => !removed.has(name)).map((name) => (name.startsWith(".") ? `${id}${name}` : name)),
		fileProvider: {
			authorities: attributes(manifest, /android:authorities="(?<value>[^"]+)"/gu),
			places: attributes((yield* textOf(root, `android/app/src/main/res/${providedPaths}.xml`)) ?? "", /<(?<value>[\w-]+-path) /gu),
		},
		findsAppsFor: attributes(
			attributes(manifest, /<queries>(?<value>[\s\S]*)<\/queries>/gu).join(""),
			/<action android:name="android\.media\.action\.(?<value>\w+)"/gu,
		),
		keepsFromCloud: excluded(rules, "cloud-backup"),
		keepsFromNextPhone: excluded(rules, "device-transfer"),
		links: filters.map((filter) => ({
			opens: attributes(filter, /<data (?<value>[^/]*(?:\/(?!>)[^/]*)*) \/>/gu),
			verified: filter.includes('android:autoVerify="true"'),
		})),
		name: attributes(strings, /<string name="app_name"[^>]*>(?<value>.*)<\/string>/gu).join(""),
		permissions: attributes(manifest, /<uses-permission android:name="(?<value>[^"]+)"/gu),
		pluginClasses: attributes(plugins, /"classpath": "(?<value>[^"]+)"/gu),
		pluginPermissions: pluginManifests.flatMap((text) => attributes(text ?? "", /<uses-permission android:name="(?<value>[^"]+)"/gu)),
		plugins: linked,
		// The release build's, then the debug build's.
		schemes: attributes(gradle, /manifestPlaceholders = \[appScheme: '(?<value>[^']+)'\]/gu),
		statements: attributes(strings, /<string name="asset_statements"[^>]*>(?<value>.*)<\/string>/gu).map((text) =>
			text.replaceAll(String.raw`\&quot;`, '"'),
		),
		statusBarText: /"style": "DARK"/u.test(config) ? "light" : "dark",
		worksWithout: attributes(manifest, /<uses-feature android:name="(?<value>[^"]+)" android:required="false"/gu),
	};
});

const iosExtensions = Effect.fn("NativeStory.iosExtensions")(function* (root: string, project: string) {
	const path = yield* Path.Path;
	const names = attributes(project, /path = (?<value>\w+)\.appex;/gu);
	const codes = attributes(project, /isa = PBXFileSystemSynchronizedRootGroup;\s*path = "(?<value>[^"]+)";/gu);
	const ids = [...new Set(attributes(project, /PRODUCT_BUNDLE_IDENTIFIER = (?<value>[^;]+);/gu))].slice(1);
	const entries = yield* Effect.forEach(names, (name, index) =>
		Effect.gen(function* () {
			const info = (yield* textOf(root, `ios/App/${name}/Info.plist`)) ?? "";
			const entitlements = plistEntries((yield* textOf(root, `ios/App/${name}/${name}.entitlements`)) ?? "");
			return [
				name,
				{
					code: path.join("ios/App", codes[index] ?? ""),
					id: ids[index],
					keychain: entitlements["keychain-access-groups"],
					runs: attributes(info, /<key>NSExtensionPointIdentifier<\/key>\s*<string>(?<value>[^<]+)</gu).join(""),
				},
			] as const;
		}),
	);
	return Object.fromEntries(entries);
});

export const iosClaims = Effect.fn("NativeStory.iosClaims")(function* (root: string) {
	const entitlements = yield* textOf(root, "ios/App/App/App.entitlements");
	const info = (yield* textOf(root, "ios/App/App/Info.plist")) ?? "";
	const privacy = (yield* textOf(root, "ios/App/App/PrivacyInfo.xcprivacy")) ?? "";
	const project = (yield* textOf(root, "ios/App/App.xcodeproj/project.pbxproj")) ?? "";
	const swift = (yield* textOf(root, "ios/App/CapApp-SPM/Package.swift")) ?? "";
	const window = (yield* textOf(root, "ios/App/App/SceneDelegate.swift")) ?? "";
	const page = (yield* textOf(root, "ios/App/App/CapacitorView.swift")) ?? "";
	const [controller = ""] = attributes(window, /rootViewController = (?<value>\w+)\(\)/gu);
	const released = new RegExp(`class ${controller}: CAPBridgeViewController \\{[^}]*scrollView\\.backgroundColor = nil`, "u").test(page);
	return {
		accessReasons: attributes(privacy, /<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>\s*<string>(?<value>[^<]+)<\/string>/gu),
		aroundPage: released ? "the page's color" : "a color of the app",
		collects: attributes(privacy, /<string>NSPrivacyCollectedDataType(?!Purpose)(?<value>[^<]+)<\/string>/gu),
		domains: attributes(entitlements ?? "", /<string>(?<value>[^<]+)<\/string>/gu),
		entitled: entitlements !== undefined && project.includes("CODE_SIGN_ENTITLEMENTS"),
		entitlements: Object.entries(plistEntries(entitlements ?? "")),
		extensions: yield* iosExtensions(root, project),
		minimum: [...new Set(attributes(project, /IPHONEOS_DEPLOYMENT_TARGET = (?<value>[^;]+);/gu))],
		name: attributes(info, /<key>CFBundleDisplayName<\/key>\s*<string>(?<value>[^<]+)<\/string>/gu).join(""),
		opensSignIn: signInClaim(page, controller),
		placesTabs: tabPlacementClaim(page, controller),
		plugins: attributes(swift, /\.package\(name: "(?<value>[^"]+)"/gu).filter((name) => name !== "capacitor-ios"),
		purposes: Object.entries(plistEntries(info)).filter(([name]) => isPurposeName(name)),
		saysSafeArea: safeAreaClaim(page, controller),
		schemes: attributes(info, /<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>(?<value>[^<]+)<\/string>/gu),
		statusBarText: info.includes("<string>UIStatusBarStyleLightContent</string>") ? "light" : "dark",
		themesTabBars: tabBarThemeClaim(page, controller),
	};
});
