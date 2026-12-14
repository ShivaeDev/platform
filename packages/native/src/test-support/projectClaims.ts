import { Effect, FileSystem, Path } from "effect";

function attributes(text: string, pattern: RegExp): readonly string[] {
	return [...text.matchAll(pattern)].map(({ groups: { value = "" } = {} }) => value);
}

const textOf = Effect.fn("NativeStory.textOf")(function* (root: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return (yield* fs.exists(path.join(root, file))) ? yield* fs.readFileString(path.join(root, file)) : undefined;
});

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

export const androidClaims = Effect.fn("NativeStory.androidClaims")(function* (root: string) {
	const manifest = (yield* textOf(root, "android/app/src/main/AndroidManifest.xml")) ?? "";
	const strings = (yield* textOf(root, "android/app/src/main/res/values/strings.xml")) ?? "";
	const plugins = (yield* textOf(root, "android/app/src/main/assets/capacitor.plugins.json")) ?? "";
	const filters = attributes(manifest, /<intent-filter(?<value>[\s\S]*?)<\/intent-filter>/gu).filter((filter) =>
		filter.includes("android.intent.action.VIEW"),
	);
	return {
		links: filters.map((filter) => ({
			opens: attributes(filter, /<data (?<value>[^/]*(?:\/(?!>)[^/]*)*) \/>/gu),
			verified: filter.includes('android:autoVerify="true"'),
		})),
		name: attributes(strings, /<string name="app_name"[^>]*>(?<value>.*)<\/string>/gu).join(""),
		permissions: attributes(manifest, /<uses-permission android:name="(?<value>[^"]+)"/gu),
		pluginClasses: attributes(plugins, /"classpath": "(?<value>[^"]+)"/gu),
		plugins: attributes(plugins, /"pkg": "(?<value>[^"]+)"/gu),
		statements: attributes(strings, /<string name="asset_statements"[^>]*>(?<value>.*)<\/string>/gu).map((text) =>
			text.replaceAll(String.raw`\&quot;`, '"'),
		),
	};
});

export const iosClaims = Effect.fn("NativeStory.iosClaims")(function* (root: string) {
	const entitlements = yield* textOf(root, "ios/App/App/App.entitlements");
	const info = (yield* textOf(root, "ios/App/App/Info.plist")) ?? "";
	const privacy = (yield* textOf(root, "ios/App/App/PrivacyInfo.xcprivacy")) ?? "";
	const project = (yield* textOf(root, "ios/App/App.xcodeproj/project.pbxproj")) ?? "";
	const swift = (yield* textOf(root, "ios/App/CapApp-SPM/Package.swift")) ?? "";
	return {
		collects: attributes(privacy, /<string>NSPrivacyCollectedDataType(?!Purpose)(?<value>[^<]+)<\/string>/gu),
		domains: attributes(entitlements ?? "", /<string>(?<value>[^<]+)<\/string>/gu),
		entitled: entitlements !== undefined && project.includes("CODE_SIGN_ENTITLEMENTS"),
		name: attributes(info, /<key>CFBundleDisplayName<\/key>\s*<string>(?<value>[^<]+)<\/string>/gu).join(""),
		plugins: attributes(swift, /\.package\(name: "(?<value>[^"]+)"/gu),
		schemes: attributes(info, /<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>(?<value>[^<]+)<\/string>/gu),
		usageReasons: attributes(info, /<key>(?<value>NS\w+UsageDescription)<\/key>/gu),
	};
});
