import { Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { filesUnder } from "#files.ts";
import type { Installed } from "#installed.ts";
import type { Platform } from "#projects/platform.ts";
import { SyncFailed } from "#SyncFailed.ts";

interface TemplateShape {
	readonly archive: string;
	readonly kept: readonly string[];
	// What this package or `cap sync` writes instead, or the project does without.
	readonly replaced: readonly string[];
}

const SHAPES: Readonly<Record<Platform, TemplateShape>> = {
	android: {
		archive: "android-template.tar.gz",
		kept: [
			".gitignore",
			"app/.gitignore",
			"app/proguard-rules.pro",
			"build.gradle",
			"gradle.properties",
			"gradle/wrapper/gradle-wrapper.jar",
			"gradle/wrapper/gradle-wrapper.properties",
			"gradlew",
			"gradlew.bat",
			"settings.gradle",
			"variables.gradle",
		],
		replaced: ["app/build.gradle", "app/build/", "app/src/"],
	},
	ios: {
		archive: "ios-spm-template.tar.gz",
		kept: [
			".gitignore",
			"App/App.xcodeproj/project.pbxproj",
			"App/App.xcodeproj/project.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist",
			"App/App/AppDelegate.swift",
			"App/App/Assets.xcassets/AppIcon.appiconset/Contents.json",
			"App/App/Assets.xcassets/Contents.json",
			"App/App/Base.lproj/Main.storyboard",
			"App/App/SceneDelegate.swift",
			"App/CapApp-SPM/.gitignore",
			"App/CapApp-SPM/README.md",
			"App/CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift",
			"debug.xcconfig",
		],
		replaced: [
			"App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
			"App/App/Assets.xcassets/Splash.imageset/",
			"App/App/Base.lproj/LaunchScreen.storyboard",
			"App/App/Info.plist",
			"App/CapApp-SPM/Package.swift",
		],
	},
};

// The template of the installed Capacitor, refused when it lost a file the project needs or gained one nobody decided about.
export const readTemplate = Effect.fn("Native.readTemplate")(function* (platform: Platform, capacitor: Installed) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { archive, kept, replaced } = SHAPES[platform];
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "shivaedev-native-" });
	yield* commandOutput("tar", ["-xzf", path.join(capacitor.folder, "assets", archive), "-C", folder]);
	const found = yield* filesUnder(folder);
	const missing = kept.filter((file) => !found.includes(file));
	const unknown = found.filter(
		(file) => !(kept.includes(file) || replaced.some((known) => file === known || (known.endsWith("/") && file.startsWith(known)))),
	);
	if (missing.length > 0 || unknown.length > 0) {
		const changes = [...missing.map((file) => `${file} is gone`), ...unknown.map((file) => `${file} is new`)];
		return yield* new SyncFailed({
			message: `The ${platform} project template of Capacitor ${capacitor.version} has changed: ${changes.join(", ")}, so this version of @shivaedev/native cannot generate projects from it`,
		});
	}
	const contents = yield* Effect.forEach(kept, (file) => Effect.map(fs.readFile(path.join(folder, file)), (content) => [file, content] as const));
	return new Map<string, Uint8Array>(contents);
}, Effect.scoped);
